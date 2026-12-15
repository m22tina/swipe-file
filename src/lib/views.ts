import { allCards, getCards, getWeek, latestWeek, listRuns, listWeeks, withTriage, type CardWithTriage } from "./store";
import type { TriageState } from "./types";

export async function thisWeek(): Promise<{ weekKey: string | null; cards: CardWithTriage[] }> {
  const weekKey = await latestWeek();
  if (!weekKey) return { weekKey: null, cards: [] };
  const cards = await withTriage(await getCards(await getWeek(weekKey)));
  return { weekKey, cards: cards.sort((a, b) => a.rank - b.rank) };
}

export async function cardsInState(state: TriageState): Promise<CardWithTriage[]> {
  return (await allCards())
    .filter((c) => c.triage.state === state)
    .sort((a, b) => b.triage.updatedAt.localeCompare(a.triage.updatedAt));
}

export async function sectionCounts() {
  const [week, all, weeks, runs] = await Promise.all([thisWeek(), allCards(), listWeeks(), listRuns(1)]);
  return {
    week: week.cards.filter((c) => c.triage.state === "new").length,
    saved: all.filter((c) => c.triage.state === "saved").length,
    analyse: all.filter((c) => c.triage.state === "analyse").length,
    ignored: all.filter((c) => c.triage.state === "ignored").length,
    archive: weeks.length,
    lastRun: runs[0] ?? null,
  };
}
