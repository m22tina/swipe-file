import Link from "next/link";
import PageHead from "@/components/PageHead";
import { getCards, getWeek, listWeeks, withTriage } from "@/lib/store";
import { weekLabel } from "@/lib/week";

export default async function ArchivePage() {
  const weeks = await listWeeks();
  const rows = await Promise.all(
    weeks.map(async (w) => {
      const cards = await withTriage(await getCards(await getWeek(w)));
      return {
        week: w,
        total: cards.length,
        saved: cards.filter((c) => c.triage.state === "saved").length,
        analyse: cards.filter((c) => c.triage.state === "analyse").length,
      };
    }),
  );
  return (
    <>
      <PageHead eyebrow="Every past Wednesday" title="Archive" />
      {rows.length === 0 ? (
        <div className="panel empty"><p className="muted" style={{ margin: 0 }}>Past weeks will appear here.</p></div>
      ) : (
        <section className="panel section">
          <table className="table">
            <thead>
              <tr><th>Week</th><th>Cards</th><th>Saved</th><th>To analyse</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.week}>
                  <td><Link href={`/archive/${r.week}`}><strong>{weekLabel(r.week)}</strong></Link></td>
                  <td>{r.total}</td>
                  <td>{r.saved}</td>
                  <td>{r.analyse}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
