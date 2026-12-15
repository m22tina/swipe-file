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
