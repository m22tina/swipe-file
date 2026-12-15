import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyImportKey } from "@/lib/auth";
import { importBrief, importCards } from "@/lib/collect/run";
import { WrittenCard } from "@/lib/collect/write";

// Called by the owner's scheduled Claude task, not by the browser.
// GET returns this week's collected articles; POST sends back the written cards.

function authorised(req: Request) {
  const header = req.headers.get("authorization");
  const key = header?.startsWith("Bearer ") ? header.slice(7) : req.headers.get("x-swipe-import-key");
  return verifyImportKey(key);
}

export async function GET(req: Request) {
  if (!authorised(req)) return NextResponse.json({ error: "Wrong or missing import key" }, { status: 401 });
  return NextResponse.json(await importBrief());
}

const Body = z.object({ cards: z.array(WrittenCard).min(1).max(120) });

export async function POST(req: Request) {
  if (!authorised(req)) return NextResponse.json({ error: "Wrong or missing import key" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: `Invalid cards: ${issue?.path.join(".")} ${issue?.message}` }, { status: 400 });
  }
  try {
    return NextResponse.json(await importCards(parsed.data.cards));
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Import failed" }, { status: 409 });
  }
}
