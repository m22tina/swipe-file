import CardBoard from "@/components/CardBoard";
import PageHead from "@/components/PageHead";
import { getSettings } from "@/lib/store";
import { cardsInState } from "@/lib/views";

export default async function Page() {
  const [cards, settings] = await Promise.all([cardsInState("saved"), getSettings()]);
  return (
    <>
      <PageHead eyebrow="Cards you kept, ready to share" title="Saved" />
      <CardBoard cards={cards} mode="saved" webhooks={settings.webhooks.map(({ id, name }) => ({ id, name }))} />
    </>
  );
}
