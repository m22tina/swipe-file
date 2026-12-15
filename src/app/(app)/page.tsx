import CardBoard from "@/components/CardBoard";
import FirstRun from "@/components/FirstRun";
import PageHead from "@/components/PageHead";
import { setupChecks, writerMode } from "@/lib/env";
import { getSettings, listRuns } from "@/lib/store";
import { thisWeek } from "@/lib/views";
import { weekLabel } from "@/lib/week";

export default async function ThisWeekPage() {
  const [{ weekKey, cards }, settings, runs] = await Promise.all([thisWeek(), getSettings(), listRuns(1)]);
  return (
    <>
      <PageHead eyebrow={weekKey ? weekLabel(weekKey) : "Welcome"} title="This week">
        <span className="muted keys-hint" style={{ fontSize: 13 }}>
          <span className="kbd">S</span> save · <span className="kbd">E</span> later · <span className="kbd">I</span> ignore ·{" "}
          <span className="kbd">←</span> <span className="kbd">→</span> move
        </span>
      </PageHead>
      {cards.length === 0 ? (
        <FirstRun checks={setupChecks()} lastRun={runs[0] ?? null} mode={writerMode()} />
      ) : (
        <CardBoard cards={cards} mode="week" webhooks={settings.webhooks.map(({ id, name }) => ({ id, name }))} />
      )}
    </>
  );
}
