import { beforeEach, describe, expect, it } from "vitest";
import { rmSync } from "node:fs";
import { isoWeekKey } from "@/lib/week";
import { getSettings, getSources, saveSettings, setTriage, getTriage, addSpend, getSpend } from "@/lib/store";

beforeEach(() => rmSync(process.env.SWIPE_DATA_DIR!, { recursive: true, force: true }));

describe("week keys", () => {
  it("uses ISO weeks", () => {
    expect(isoWeekKey(new Date("2026-12-16T06:00:00Z"))).toBe("2026-W51");
    expect(isoWeekKey(new Date("2027-01-01T06:00:00Z"))).toBe("2026-W53");
  });
});

describe("store", () => {
  it("starts with the starter sources and default settings", async () => {
    const sources = await getSources();
    expect(sources.length).toBe(45);
    expect(sources.find((s) => s.name === "Social Media Today")?.official).toBe(false);
    expect(sources.find((s) => s.name === "Anthropic News")?.official).toBe(true);
    const settings = await getSettings();
    expect(settings.disciplines).toHaveLength(10);
    expect(settings.appearance.style).toBe("neo-brutalist");
  });

  it("saves settings and triage", async () => {
    await saveSettings({ digestEnabled: true });
    expect((await getSettings()).digestEnabled).toBe(true);
    await setTriage("abc", "saved");
    expect((await getTriage("abc")).state).toBe("saved");
  });

  it("adds up spend per month", async () => {
    await addSpend(0.25, "2026-12");
    await addSpend(0.5, "2026-12");
    expect((await getSpend("2026-12")).usd).toBeCloseTo(0.75);
  });
});

describe("Friday digest", () => {
  it("lists recent saved cards and To analyse, with every field escaped", async () => {
    const { saveCard, setWeek } = await import("@/lib/store");
    const { buildDigest } = await import("@/lib/digest");
    const base = {
      url: "https://example.com/a",
      sourceName: "Example <News>",
      sourceType: "Company" as const,
      official: true,
      discipline: "AI" as const,
      publishedAt: new Date().toISOString(),
      imageUrl: null,
      whyItMatters: "It changes how teams buy media.",
      talkingPoint: "Ask your agency about it.",
      contentType: "product update" as const,
      rank: 1,
      weekKey: "2026-W51",
      createdAt: new Date().toISOString(),
    };
    await saveCard({ ...base, id: "s1", title: "One", takeaway: "Saved <script>alert(1)</script> card" });
    await saveCard({ ...base, id: "a1", title: "Two", takeaway: "Card to analyse", url: "javascript:alert(1)" });
    await setWeek("2026-W51", ["s1", "a1"]);
    await setTriage("s1", "saved");
    await setTriage("a1", "analyse");
    const d = await buildDigest(Date.now(), "https://my-copy.netlify.app");
    expect(d.saved).toBe(1);
    expect(d.analyse).toBe(1);
    expect(d.html).not.toContain("<script>");
    expect(d.html).toContain("&lt;script&gt;");
    expect(d.html).not.toContain("javascript:");
    expect(d.subject).toContain("1 saved, 1 to analyse");
  });

  it("does not send when the digest is not set up", async () => {
    const { runScheduledDigest } = await import("@/lib/digest");
    expect(await runScheduledDigest()).toBe("Digest not set up");
  });
});

describe("settings validation", () => {
  it("rejects webhooks that are not https and accepts a valid appearance", async () => {
    const { SettingsPatch } = await import("@/lib/schemas");
    expect(SettingsPatch.safeParse({ webhooks: [{ id: "a", name: "Z", url: "http://x.com" }] }).success).toBe(false);
    expect(SettingsPatch.safeParse({ webhooks: [{ id: "a", name: "Z", url: "https://x.com/h" }] }).success).toBe(true);
    const { STYLE_PRESETS } = await import("@/lib/appearance");
    expect(SettingsPatch.safeParse({ appearance: STYLE_PRESETS.editorial.defaults }).success).toBe(true);
    expect(SettingsPatch.safeParse({ appearance: { ...STYLE_PRESETS.editorial.defaults, accent: "red" } }).success).toBe(false);
  });
});
