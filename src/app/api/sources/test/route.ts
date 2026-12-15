import { NextResponse } from "next/server";
import { z } from "zod";
import { collectSource } from "@/lib/collect/run";
import { getSources, updateSource } from "@/lib/store";

const Body = z.object({ id: z.string().min(1).max(80) });

/** Reads one source now, without writing cards or spending Claude credit. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const source = (await getSources()).find((s) => s.id === parsed.data.id);
  if (!source) return NextResponse.json({ error: "Source not found" }, { status: 404 });
  const result = await collectSource(source);
  const patch = {
    feedUrl: result.source.feedUrl,
    lastChecked: new Date().toISOString(),
    lastError: result.error,
    lastItemCount: result.error ? 0 : result.candidates.length,
  };
  await updateSource(source.id, patch);
  return NextResponse.json({
    source: { ...source, ...patch },
    sample: result.candidates.slice(0, 3).map((c) => ({ title: c.title, url: c.url })),
  });
}
