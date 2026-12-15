import { createHash, randomUUID } from "node:crypto";
import { COLLECTION } from "../../config/settings";
import { internalKey } from "../auth";
import { writerMode } from "../env";
import { kv } from "../kv";
import {
  getCards,
  getRun,
  getSettings,
  getSources,
  getTriage,
  getWeek,
  saveCard,
  saveRun,
  saveSources,
  setWeek,
} from "../store";
import type { RunLog, SourceRecord } from "../types";
import { isoWeekKey } from "../week";
import { dedupe, normaliseUrl, type Candidate } from "./dedupe";
import { articleLinks, discoverFeed, extractArticle, fetchText, looksLikeFeed, parseFeed } from "./fetch";
import { rankCards, type RankInput } from "./rank";
import { BudgetExceededError } from "./spend";
import { cardProblems, writeBatch, type WrittenCard } from "./write";

const ITEMS_PER_SOURCE = 8;
const MAX_CANDIDATES = 90;
const BATCH_SIZE = 6;
/** Background functions stop at 15 minutes; hand over to a fresh one well before. */
const TIME_BUDGET_MS = 11 * 60 * 1000;

export function cardId(url: string): string {
  return createHash("sha1").update(normaliseUrl(url)).digest("hex").slice(0, 16);
}

async function pool<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

function withinLookback(iso: string | null, now: number): boolean {
  if (!iso) return false;
  const t = Date.parse(iso);
  return t <= now + 86400000 && now - t <= COLLECTION.lookbackDays * 86400000;
}

export type SourceResult = { source: SourceRecord; candidates: Candidate[]; error: string | null };

/** Reads one source. A broken source returns an error instead of throwing. */
export async function collectSource(source: SourceRecord, now = Date.now()): Promise<SourceResult> {
  try {
    let feedUrl = source.feedUrl;
    if (!feedUrl) feedUrl = await discoverFeed(source.url);
    let links: { url: string; title: string; publishedAt: string | null; summary: string }[] = [];

    if (feedUrl) {
      const body = await fetchText(feedUrl);
      if (!looksLikeFeed(body)) throw new Error("Feed address no longer returns a feed");
      links = parseFeed(body, feedUrl)
        .filter((i) => withinLookback(i.publishedAt, now))
        .slice(0, ITEMS_PER_SOURCE);
    } else {
      const html = await fetchText(source.url);
      links = articleLinks(html, source.url, ITEMS_PER_SOURCE * 2).map((url) => ({
        url,
        title: "",
        publishedAt: null,
        summary: "",
      }));
    }

    const candidates = (
      await pool(links, 4, async (l): Promise<Candidate | null> => {
        try {
          const article = extractArticle(await fetchText(l.url, 10000), l.url);
          const publishedAt = l.publishedAt ?? article.publishedAt;
          if (!withinLookback(publishedAt, now)) return null;
          const text = article.text.length > l.summary.length ? article.text : l.summary;
          if (text.length < 200) return null;
          return {
            id: cardId(l.url),
            sourceId: source.id,
            sourceName: source.name,
            sourceType: source.type,
            official: source.official,
            disciplines: source.disciplines,
            title: l.title || article.title,
            url: l.url,
            publishedAt,
            imageUrl: article.imageUrl,
            text,
          };
        } catch {
          // A single article failing should not fail the source.
          return l.summary.length >= 200 && withinLookback(l.publishedAt, now)
            ? {
                id: cardId(l.url),
                sourceId: source.id,
                sourceName: source.name,
                sourceType: source.type,
                official: source.official,
                disciplines: source.disciplines,
                title: l.title,
                url: l.url,
                publishedAt: l.publishedAt,
                imageUrl: null,
                text: l.summary,
              }
            : null;
        }
      })
    ).filter((c): c is Candidate => Boolean(c));

    return { source: { ...source, feedUrl }, candidates, error: null };
  } catch (err) {
    return { source, candidates: [], error: err instanceof Error ? err.message : String(err) };
  }
}

// ---------- run state, so a long run can continue in a fresh function ----------

type RunState = {
  runId: string;
  weekKey: string;
  pending: Candidate[];
  written: (WrittenCard & { candidate: Candidate })[];
};

async function loadState(runId: string) {
  return (await kv("runstate")).get<RunState>(runId);
}
async function saveState(state: RunState) {
  await (await kv("runstate")).set(state.runId, state);
}
async function clearState(runId: string) {
  await (await kv("runstate")).delete(runId);
}

export function newRun(trigger: RunLog["trigger"]): RunLog {
  const now = new Date();
  return {
    id: `${now.toISOString()}_${randomUUID().slice(0, 8)}`,
    weekKey: isoWeekKey(now),
    trigger,
    status: "running",
    startedAt: now.toISOString(),
    finishedAt: null,
    sourcesChecked: 0,
    sourcesFailed: 0,
    itemsFound: 0,
    cardsMade: 0,
    costUsd: 0,
    errors: [],
  };
}

/** Asks Netlify to start (or continue) the background collector. */
export async function triggerBackground(siteUrl: string, runId: string) {
  const res = await fetch(new URL("/.netlify/functions/collect-background", siteUrl), {
    method: "POST",
    headers: { "content-type": "application/json", "x-swipe-key": internalKey() },
    body: JSON.stringify({ runId }),
    // A redirect means something (such as the login check) stood in the way.
    redirect: "manual",
  });
  if (res.status !== 200 && res.status !== 202) throw new Error(`Could not start the collector (HTTP ${res.status})`);
}

/**
 * The weekly run. Collects, removes duplicates, writes with Claude, ranks and
 * delivers. Returns "continue" when it handed the rest to a fresh function.
 */
export async function runCollection(
  runId: string,
  opts: { siteUrl?: string; startedAt?: number } = {},
): Promise<"done" | "continue"> {
  const started = opts.startedAt ?? Date.now();
  const run = (await getRun(runId)) ?? { ...newRun("manual"), id: runId };
  const settings = await getSettings();
  let state = await loadState(runId);

  try {
    if (!state) {
      // Collect
      const sources = await getSources();
      const enabled = sources.filter((s) => s.enabled);
      const results = await pool(enabled, 6, (s) => collectSource(s));
      const checkedAt = new Date().toISOString();
      const byId = new Map(results.map((r) => [r.source.id, r]));
      await saveSources(
        sources.map((s) => {
          const r = byId.get(s.id);
          if (!r) return s;
          return {
            ...s,
            feedUrl: r.source.feedUrl,
            lastChecked: checkedAt,
            lastError: r.error,
            lastItemCount: r.error ? s.lastItemCount : r.candidates.length,
          };
        }),
      );
      const all = results.flatMap((r) => r.candidates);
      run.sourcesChecked = results.length;
      run.sourcesFailed = results.filter((r) => r.error).length;
      run.itemsFound = all.length;
      run.errors.push(...results.filter((r) => r.error).map((r) => `${r.source.name}: ${r.error}`));

      // Remove duplicates, then keep the most promising before spending on Claude.
      const unique = dedupe(all)
        .sort((a, b) => Number(b.official) - Number(a.official) || Date.parse(b.publishedAt ?? "") - Date.parse(a.publishedAt ?? ""))
        .slice(0, MAX_CANDIDATES);
      state = { runId, weekKey: run.weekKey, pending: unique, written: [] };

      if (writerMode() !== "api") {
        // No Claude key: leave the articles for the scheduled Claude task to write up.
        await saveCandidates({ weekKey: run.weekKey, runId, collectedAt: new Date().toISOString(), candidates: unique });
        run.status = "awaiting-cards";
        run.finishedAt = new Date().toISOString();
        await saveRun(run);
        return "done";
      }
      await saveState(state);
      await saveRun(run);
    }

    // Write
    while (state.pending.length) {
      if (Date.now() - started > TIME_BUDGET_MS && opts.siteUrl) {
        await saveState(state);
        await saveRun(run);
        await triggerBackground(opts.siteUrl, runId);
        return "continue";
      }
      const batch = state.pending.slice(0, BATCH_SIZE);
      try {
        const result = await writeBatch(batch);
        run.costUsd += result.costUsd;
        run.errors.push(...result.rejected.map((r) => `Rejected ${r}`));
        const byId = new Map(batch.map((b) => [b.id, b]));
        state.written.push(...result.cards.map((c) => ({ ...c, candidate: byId.get(c.id)! })));
      } catch (err) {
        if (err instanceof BudgetExceededError) throw err;
        run.errors.push(`Claude call failed: ${err instanceof Error ? err.message : String(err)}`);
      }
      state.pending = state.pending.slice(BATCH_SIZE);
      await saveState(state);
    }

    await deliver(run, state, settings.disciplines);
    run.status = "done";
  } catch (err) {
    if (err instanceof BudgetExceededError) {
      run.status = "stopped-budget";
      run.errors.push(err.message);
      if (state) await deliver(run, state, settings.disciplines);
    } else {
      run.status = "failed";
      run.errors.push(err instanceof Error ? err.message : String(err));
    }
  }
  run.finishedAt = new Date().toISOString();
  await saveRun(run);
  await clearState(runId);
  return "done";
}

// ---------- import mode: cards written by a scheduled Claude task ----------

export type CandidateSet = { weekKey: string; runId: string; collectedAt: string; candidates: Candidate[] };

const IMPORT_TEXT_CHARS = 2500;

async function saveCandidates(set: CandidateSet) {
  await (await kv("candidates")).set("latest", set);
}

export async function latestCandidates(): Promise<CandidateSet | null> {
  return (await kv("candidates")).get<CandidateSet>("latest");
}

/** What the Claude task reads: the week's articles, shortened, plus the rules. */
export async function importBrief() {
  const set = await latestCandidates();
  const settings = await getSettings();
  return {
    weekKey: set?.weekKey ?? null,
    collectedAt: set?.collectedAt ?? null,
    disciplines: settings.disciplines,
    maxCards: COLLECTION.maxCards,
    articles: (set?.candidates ?? []).map((c) => ({
      id: c.id,
      source: c.sourceName,
      sourceType: c.sourceType,
      official: c.official,
      likelyDisciplines: c.disciplines,
      title: c.title,
      url: c.url,
      publishedAt: c.publishedAt,
      text: c.text.slice(0, IMPORT_TEXT_CHARS),
    })),
  };
}

export type ImportResult = { weekKey: string; received: number; cardsMade: number; rejected: string[] };

/** Checks, ranks and delivers cards written outside the app. */
export async function importCards(cards: WrittenCard[]): Promise<ImportResult> {
  const set = await latestCandidates();
  if (!set) throw new Error("No articles have been collected yet. Run a collection first.");
  const byId = new Map(set.candidates.map((c) => [c.id, c]));
  const rejected: string[] = [];
  const written: RunState["written"] = [];
  for (const c of cards) {
    const candidate = byId.get(c.id);
    if (!candidate) {
      rejected.push(`${c.id}: not one of this week's articles`);
      continue;
    }
    const problems = cardProblems(c);
    if (problems.length) rejected.push(`${c.id}: ${problems.join("; ")}`);
    else if (c.keep) written.push({ ...c, candidate });
  }
  const run = (await getRun(set.runId)) ?? { ...newRun("schedule"), id: set.runId, weekKey: set.weekKey };
  await deliver(run, { runId: set.runId, weekKey: set.weekKey, pending: [], written }, (await getSettings()).disciplines);
  run.status = "done";
  run.errors.push(...rejected.map((r) => `Rejected ${r}`));
  run.finishedAt = new Date().toISOString();
  await saveRun(run);
  return { weekKey: set.weekKey, received: cards.length, cardsMade: run.cardsMade, rejected };
}

/** Ranks and saves the cards, keeping anything already triaged this week. */
async function deliver(run: RunLog, state: RunState, disciplines: string[]) {
  const createdAt = new Date().toISOString();
  const inputs: RankInput[] = state.written.map((w) => ({
    id: w.id,
    title: w.candidate.title,
    url: w.candidate.url,
    sourceName: w.candidate.sourceName,
    sourceType: w.candidate.sourceType,
    official: w.candidate.official,
    discipline: w.discipline,
    publishedAt: w.candidate.publishedAt ?? createdAt,
    imageUrl: w.candidate.imageUrl,
    takeaway: w.takeaway,
    whyItMatters: w.whyItMatters,
    talkingPoint: w.talkingPoint,
    contentType: w.contentType,
    weekKey: state.weekKey,
    createdAt,
    isRecap: w.isRecap,
    actionability: w.actionability,
  }));
  const ranked = rankCards(inputs, disciplines, COLLECTION.maxCards);
  run.cardsMade = ranked.length;
  // A run that made nothing (for example, every Claude call failed) leaves the week as it was.
  if (!ranked.length) return;

  const existingIds = await getWeek(state.weekKey);
  const existing = await getCards(existingIds);
  const keep = [];
  for (const c of existing) if ((await getTriage(c.id)).state !== "new") keep.push(c.id);

  for (const card of ranked) await saveCard(card);
  const ids = [...new Set([...keep, ...ranked.map((c) => c.id)])];
  await setWeek(state.weekKey, ids);
}
