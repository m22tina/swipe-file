import CardBoard from "@/components/CardBoard";
import PageHead from "@/components/PageHead";
import { getSettings } from "@/lib/store";
import { cardsInState } from "@/lib/views";

export default async function Page() {
  const [cards, settings] = await Promise.all([cardsInState("analyse"), getSettings()]);
  return (
    <>
      <PageHead eyebrow="Cards to explore further" title="To analyse" />
      <CardBoard cards={cards} mode="analyse" webhooks={settings.webhooks.map(({ id, name }) => ({ id, name }))} />
    </>
  );
}
