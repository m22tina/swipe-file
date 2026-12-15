import { NextResponse } from "next/server";
import { NewSource, SourcePatch } from "@/lib/schemas";
import { getSources, newSourceId, saveSources } from "@/lib/store";
import type { SourceRecord } from "@/lib/types";

const MAX_SOURCES = 150;

function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
  return NextResponse.json({ sources: await getSources() });
}

export async function POST(req: Request) {
  const parsed = NewSource.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return bad(parsed.error.issues[0]?.message ?? "Invalid source");
  const sources = await getSources();
  if (sources.length >= MAX_SOURCES) return bad(`You can keep up to ${MAX_SOURCES} sources.`);
  if (sources.some((s) => s.url.replace(/\/$/, "") === parsed.data.url.replace(/\/$/, ""))) {
    return bad("That source is already on your list.", 409);
  }
  const source: SourceRecord = {
    ...parsed.data,
    id: newSourceId(parsed.data.name, sources),
    enabled: true,
    feedUrl: null,
    lastChecked: null,
    lastError: null,
    lastItemCount: null,
  };
  await saveSources([...sources, source]);
  return NextResponse.json({ source }, { status: 201 });
}

export async function PATCH(req: Request) {
  const parsed = SourcePatch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return bad(parsed.error.issues[0]?.message ?? "Invalid change");
  const { id, ...patch } = parsed.data;
  const sources = await getSources();
  const current = sources.find((s) => s.id === id);
  if (!current) return bad("Source not found", 404);
  // A new home page means the old feed address may be wrong, so find it again.
  const next: SourceRecord = { ...current, ...patch, id };
  if (patch.url && patch.url !== current.url && patch.feedUrl === undefined) next.feedUrl = null;
  await saveSources(sources.map((s) => (s.id === id ? next : s)));
  return NextResponse.json({ source: next });
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return bad("Missing source id");
  const sources = await getSources();
  if (!sources.some((s) => s.id === id)) return bad("Source not found", 404);
  await saveSources(sources.filter((s) => s.id !== id));
  return NextResponse.json({ ok: true });
}
