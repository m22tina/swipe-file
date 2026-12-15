import { DISCIPLINES, STARTER_SOURCES, type Discipline } from "../config/settings";
import { kv } from "./kv";
import type {
  Card,
  MonthSpend,
  RunLog,
  Settings,
  SourceRecord,
  Triage,
  TriageState,
} from "./types";
import { monthKey } from "./week";
import { STYLE_PRESETS } from "./appearance";

// ---------- cards and weeks ----------

export async function saveCard(card: Card) {
  await (await kv("cards")).set(card.id, card);
}

export async function getCard(id: string) {
  return (await kv("cards")).get<Card>(id);
}

export async function getCards(ids: string[]): Promise<Card[]> {
  const store = await kv("cards");
  const cards = await Promise.all(ids.map((id) => store.get<Card>(id)));
  return cards.filter((c): c is Card => Boolean(c));
}

export async function setWeek(weekKey: string, cardIds: string[]) {
  await (await kv("weeks")).set(weekKey, { weekKey, cardIds, updatedAt: new Date().toISOString() });
}

export async function getWeek(weekKey: string): Promise<string[]> {
  const w = await (await kv("weeks")).get<{ cardIds: string[] }>(weekKey);
  return w?.cardIds ?? [];
}

export async function listWeeks(): Promise<string[]> {
  return (await (await kv("weeks")).list()).sort().reverse();
}

export async function latestWeek(): Promise<string | null> {
  return (await listWeeks())[0] ?? null;
}

// ---------- triage ----------

export async function getTriage(cardId: string): Promise<Triage> {
  return (
    (await (await kv("triage")).get<Triage>(cardId)) ?? {
      cardId,
      state: "new",
      note: "",
      updatedAt: new Date(0).toISOString(),
    }
  );
}

export async function setTriage(cardId: string, state: TriageState, note?: string): Promise<Triage> {
  const current = await getTriage(cardId);
  const next: Triage = {
    cardId,
    state,
    note: note ?? current.note,
    updatedAt: new Date().toISOString(),
  };
  await (await kv("triage")).set(cardId, next);
  return next;
}

export type CardWithTriage = Card & { triage: Triage };

export async function withTriage(cards: Card[]): Promise<CardWithTriage[]> {
  return Promise.all(cards.map(async (c) => ({ ...c, triage: await getTriage(c.id) })));
}

/** Every card ever collected, with its triage state, newest week first. */
export async function allCards(): Promise<CardWithTriage[]> {
  const weeks = await listWeeks();
  const out: CardWithTriage[] = [];
  for (const w of weeks) out.push(...(await withTriage(await getCards(await getWeek(w)))));
  return out;
}

// ---------- sources ----------

const SOURCES_KEY = "list";

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

/** News sites and commentators rather than the company that made the news. */
const UNOFFICIAL = new Set([
  "Marketing Week",
  "The Drum",
  "Adweek",
  "Marketing Brew",
  "Exchangewire",
  "Social Media Today",
  "Search Engine Land",
  "Search Engine Roundtable",
]);

export function starterSourceRecords(): SourceRecord[] {
  return STARTER_SOURCES.map((s) => ({
    id: slug(s.name),
    name: s.name,
    url: s.url,
    type: s.type,
    disciplines: s.disciplines,
    enabled: true,
    official: s.type !== "Person" && !UNOFFICIAL.has(s.name),
    feedUrl: null,
    lastChecked: null,
    lastError: null,
    lastItemCount: null,
  }));
}

export async function getSources(): Promise<SourceRecord[]> {
  const stored = await (await kv("sources")).get<SourceRecord[]>(SOURCES_KEY);
  return stored ?? starterSourceRecords();
}

export async function saveSources(sources: SourceRecord[]) {
  await (await kv("sources")).set(SOURCES_KEY, sources);
}

export async function updateSource(id: string, patch: Partial<SourceRecord>) {
  const sources = await getSources();
  await saveSources(sources.map((s) => (s.id === id ? { ...s, ...patch, id: s.id } : s)));
}

export function newSourceId(name: string, existing: SourceRecord[]): string {
  const base = slug(name) || "source";
  let id = base;
  let n = 2;
  while (existing.some((s) => s.id === id)) id = `${base}-${n++}`;
  return id;
}

// ---------- settings ----------

export function defaultSettings(): Settings {
  return {
    disciplines: [...DISCIPLINES] as Discipline[],
    webhooks: [],
    digestEnabled: false,
    appearance: { ...STYLE_PRESETS["neo-brutalist"].defaults },
  };
}

export async function getSettings(): Promise<Settings> {
  const stored = await (await kv("settings")).get<Partial<Settings>>("settings");
  const d = defaultSettings();
  return {
    ...d,
    ...stored,
    appearance: { ...d.appearance, ...(stored?.appearance ?? {}) },
  };
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings()), ...patch };
  await (await kv("settings")).set("settings", next);
  return next;
}

// ---------- runs ----------

export async function saveRun(run: RunLog) {
  await (await kv("runs")).set(run.id, run);
}

export async function getRun(id: string) {
  return (await kv("runs")).get<RunLog>(id);
}

export async function listRuns(limit = 10): Promise<RunLog[]> {
  const store = await kv("runs");
  const keys = (await store.list()).sort().reverse().slice(0, limit);
  const runs = await Promise.all(keys.map((k) => store.get<RunLog>(k)));
  return runs.filter((r): r is RunLog => Boolean(r));
}

// ---------- spend ----------

export async function getSpend(month = monthKey()): Promise<MonthSpend> {
  return (await (await kv("spend")).get<MonthSpend>(month)) ?? { month, usd: 0, calls: 0 };
}

export async function addSpend(usd: number, month = monthKey()): Promise<MonthSpend> {
  const current = await getSpend(month);
  const next = { month, usd: current.usd + usd, calls: current.calls + 1 };
  await (await kv("spend")).set(month, next);
  return next;
}
