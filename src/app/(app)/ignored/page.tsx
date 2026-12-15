import CardBoard from "@/components/CardBoard";
import PageHead from "@/components/PageHead";
import { getSettings } from "@/lib/store";
import { cardsInState } from "@/lib/views";

export default async function Page() {
  const [cards, settings] = await Promise.all([cardsInState("ignored"), getSettings()]);
  return (
    <>
      <PageHead eyebrow="Restore anything you dismissed by mistake" title="Ignored" />
      <CardBoard cards={cards} mode="ignored" webhooks={settings.webhooks.map(({ id, name }) => ({ id, name }))} />
    </>
  );
}
