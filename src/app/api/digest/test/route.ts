import { NextResponse } from "next/server";
import { buildDigest, sendDigest } from "@/lib/digest";

/** Sends the digest now, whatever the switch says, so the owner can see it. */
export async function POST(req: Request) {
  const digest = await buildDigest(Date.now(), process.env.URL ?? new URL(req.url).origin);
  const result = await sendDigest({ ...digest, subject: `[Test] ${digest.subject}` });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ sentTo: result.sentTo });
}
