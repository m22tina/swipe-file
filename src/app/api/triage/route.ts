import { NextResponse } from "next/server";
import { z } from "zod";
import { getCard, setTriage } from "@/lib/store";

const Body = z.object({
  cardId: z.string().min(1).max(64),
  state: z.enum(["new", "saved", "analyse", "ignored"]),
  note: z.string().max(2000).optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (!(await getCard(parsed.data.cardId))) return NextResponse.json({ error: "Card not found" }, { status: 404 });
  const triage = await setTriage(parsed.data.cardId, parsed.data.state, parsed.data.note);
  return NextResponse.json({ triage });
}
