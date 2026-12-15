import type { Card } from "../types";

const TYPE_SCORE: Record<string, number> = {
  "product update": 15,
  "policy change": 15,
  research: 10,
  event: 4,
  opinion: 2,
};

export type RankInput = Omit<Card, "rank"> & { isRecap: boolean; actionability: number };

/** Higher is better. Official, new, actionable news ranks first. */
export function score(c: RankInput, now = Date.now()): number {
  let s = 0;
  if (c.official) s += 30;
  else if (c.sourceType === "Person") s += 8;
  if (c.sourceType === "Institute") s += 5;
  s += TYPE_SCORE[c.contentType] ?? 0;
  s += c.isRecap ? -15 : 10;
  s += c.actionability * 5;
  const ageDays = (now - Date.parse(c.publishedAt)) / 86400000;
  if (Number.isFinite(ageDays)) s += Math.max(0, 7 - ageDays);
  return s;
}

/**
 * Keeps the best cards for the owner's disciplines, at most `max`, and
 * spreads them so one discipline cannot fill the week.
 */
export function rankCards(cards: RankInput[], disciplines: string[], max: number, now = Date.now()): Card[] {
  const allowed = new Set(disciplines);
  const sorted = cards
    .filter((c) => allowed.has(c.discipline))
    .map((c) => ({ c, s: score(c, now) }))
    .sort((a, b) => b.s - a.s);
  const perDiscipline = Math.max(3, Math.ceil(max / Math.max(1, allowed.size)) + 2);
  const counts = new Map<string, number>();
  const picked: typeof sorted = [];
  const overflow: typeof sorted = [];
  for (const x of sorted) {
    const n = counts.get(x.c.discipline) ?? 0;
    if (n < perDiscipline) {
      picked.push(x);
      counts.set(x.c.discipline, n + 1);
    } else overflow.push(x);
  }
  const final = [...picked, ...overflow].slice(0, max).sort((a, b) => b.s - a.s);
  return final.map(({ c }, i) => {
    const card: Card = {
      id: c.id,
      title: c.title,
      url: c.url,
      sourceName: c.sourceName,
      sourceType: c.sourceType,
      official: c.official,
      discipline: c.discipline,
      publishedAt: c.publishedAt,
      imageUrl: c.imageUrl,
      takeaway: c.takeaway,
      whyItMatters: c.whyItMatters,
      talkingPoint: c.talkingPoint,
      contentType: c.contentType,
      rank: i + 1,
      weekKey: c.weekKey,
      createdAt: c.createdAt,
    };
    return card;
  });
}
