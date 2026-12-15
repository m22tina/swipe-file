import Sidebar from "@/components/Sidebar";
import { sectionCounts } from "@/lib/views";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const counts = await sectionCounts();
  return (
    <div className="shell">
      <Sidebar counts={counts} />
      <main className="main">
        {counts.lastRun?.status === "stopped-budget" && (
          <div className="panel banner" role="status">
            <strong>The last run stopped at your monthly Claude budget.</strong> The cards made before it stopped are here. Raise
            the budget in Netlify, or wait for next month.
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
