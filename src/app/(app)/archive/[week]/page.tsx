import Link from "next/link";
import { notFound } from "next/navigation";
import CardBoard from "@/components/CardBoard";
import PageHead from "@/components/PageHead";
import { getCards, getSettings, getWeek, withTriage } from "@/lib/store";
import { weekLabel } from "@/lib/week";

export default async function ArchiveWeekPage({ params }: { params: Promise<{ week: string }> }) {
  const { week } = await params;
  if (!/^\d{4}-W\d{2}$/.test(week)) notFound();
  const [ids, settings] = await Promise.all([getWeek(week), getSettings()]);
  if (!ids.length) notFound();
  const cards = (await withTriage(await getCards(ids))).sort((a, b) => a.rank - b.rank);
  return (
    <>
      <PageHead eyebrow="Archive" title={weekLabel(week)}>
        <Link className="btn" href="/archive">All weeks</Link>
      </PageHead>
      <CardBoard cards={cards} mode="archive" webhooks={settings.webhooks.map(({ id, name }) => ({ id, name }))} />
    </>
  );
}
