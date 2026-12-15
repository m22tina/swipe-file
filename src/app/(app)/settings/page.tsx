import Link from "next/link";
import AppearanceSettings from "@/components/settings/AppearanceSettings";
import GeneralSettings from "@/components/settings/GeneralSettings";
import SourcesSettings from "@/components/settings/SourcesSettings";
import PageHead from "@/components/PageHead";
import { digestAvailable, env } from "@/lib/env";
import { getSettings, getSources, getSpend, listRuns } from "@/lib/store";

const TABS = [
  { id: "general", label: "General" },
  { id: "sources", label: "Sources" },
  { id: "appearance", label: "Appearance" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: raw } = await searchParams;
  const tab: TabId = TABS.some((t) => t.id === raw) ? (raw as TabId) : "general";
  const settings = await getSettings();

  return (
    <>
      <PageHead eyebrow="Your copy" title="Settings" />
      <nav className="panel tabs" aria-label="Settings sections">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/settings?tab=${t.id}`}
            className="nav-link"
            aria-current={t.id === tab ? "page" : undefined}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {tab === "general" && <GeneralTab settings={settings} />}
      {tab === "sources" && <SourcesTab disciplines={settings.disciplines} />}
      {tab === "appearance" && <AppearanceSettings saved={settings.appearance} />}
    </>
  );
}

async function GeneralTab({ settings }: { settings: Awaited<ReturnType<typeof getSettings>> }) {
  const [spend, runs] = await Promise.all([getSpend(), listRuns(1)]);
  const e = env();
  return (
    <GeneralSettings
      settings={settings}
      spend={spend}
      budgetUsd={e.monthlyBudgetUsd}
      model={e.model}
      lastRun={runs[0] ?? null}
      digestAvailable={digestAvailable()}
    />
  );
}

async function SourcesTab({ disciplines }: { disciplines: string[] }) {
  const [sources, runs] = await Promise.all([getSources(), listRuns(1)]);
  return <SourcesSettings initial={sources} activeDisciplines={disciplines} lastRun={runs[0] ?? null} />;
}
