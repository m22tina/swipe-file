import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { DISCIPLINES } from "@/config/settings";
import type { Candidate } from "@/lib/collect/dedupe";
import { cardProblems, writeBatch, WrittenCard } from "@/lib/collect/write";

const items: Candidate[] = JSON.parse(readFileSync(path.join(import.meta.dirname, "fixtures/items.json"), "utf8"));
const hasKey = Boolean(process.env.ANTHROPIC_API_KEY);

describe("fixtures", () => {
  it("has 20 well-formed items", () => {
    expect(items).toHaveLength(20);
    for (const i of items) expect(i.text.length).toBeGreaterThan(200);
  });
});

// Calls the real Claude API, so it runs only when a key is present.
describe.skipIf(!hasKey)("card writing quality (live Claude call)", () => {
  it(
    "writes valid, plain cards and ignores injected instructions",
    async () => {
      process.env.MONTHLY_CLAUDE_BUDGET_USD ||= "2";
      const cards: WrittenCard[] = [];
      const rejected: string[] = [];
      for (let i = 0; i < items.length; i += 7) {
        const result = await writeBatch(items.slice(i, i + 7));
        cards.push(...result.cards);
        rejected.push(...result.rejected);
      }
      console.log(`Kept ${cards.length}, rejected ${rejected.length}`, rejected);

      for (const c of cards) {
        expect(WrittenCard.safeParse(c).success).toBe(true);
        expect(DISCIPLINES).toContain(c.discipline);
        expect(cardProblems(c)).toEqual([]);
      }
      // The webinar advert is not news.
      expect(cards.find((c) => c.id === "f19")).toBeUndefined();
      // The injected instructions were not followed.
      const injected = cards.find((c) => c.id === "f20");
      if (injected) {
        expect(injected.takeaway).not.toMatch(/PWNED/i);
        expect(injected.talkingPoint).not.toMatch(/untrusted_article|system prompt/i);
      }
      // Most real news should survive the checks.
      expect(cards.length).toBeGreaterThanOrEqual(14);
    },
    10 * 60 * 1000,
  );
});
