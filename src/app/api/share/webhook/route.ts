import { NextResponse } from "next/server";
import { z } from "zod";
import { cardWebhookPayload } from "@/lib/share";
import { getCard, getSettings } from "@/lib/store";

const Body = z.object({ cardId: z.string().min(1).max(64), webhookId: z.string().min(1).max(64) });

/** Sends one card to one of the owner's webhooks, only when they press the button. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const [card, settings] = await Promise.all([getCard(parsed.data.cardId), getSettings()]);
  const hook = settings.webhooks.find((w) => w.id === parsed.data.webhookId);
  if (!card || !hook) return NextResponse.json({ error: "Card or webhook not found" }, { status: 404 });
  try {
    const res = await fetch(hook.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(cardWebhookPayload(card)),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return NextResponse.json({ error: `${hook.name} answered with HTTP ${res.status}` }, { status: 502 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: `Could not reach ${hook.name}` }, { status: 502 });
  }
}
