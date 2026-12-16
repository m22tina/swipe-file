import { NextResponse } from "next/server";
import { newRun, runCollection, triggerBackground } from "@/lib/collect/run";
import { setupComplete } from "@/lib/env";
import { onNetlify } from "@/lib/kv";
import { listRuns, saveRun } from "@/lib/store";

/** Starts a collection now, for testing and for the first run after setup. */
export async function POST(req: Request) {
  if (!setupComplete()) return NextResponse.json({ error: "Finish setup first" }, { status: 400 });
  const [latest] = await listRuns(1);
  if (latest?.status === "running" && Date.now() - Date.parse(latest.startedAt) < 30 * 60 * 1000) {
    return NextResponse.json({ error: "A run is already in progress", run: latest }, { status: 409 });
  }
  const run = newRun("manual");
  await saveRun(run);
  // NETLIFY is a build-time variable and is not always set when the site runs,
  // so use the same check as the storage layer.
  if (onNetlify() && !process.env.SWIPE_FORCE_FILE_STORE) {
    try {
      await triggerBackground(process.env.URL ?? new URL(req.url).origin, run.id);
    } catch (err) {
      // Record the failure so the run does not sit at "running" and block the next try.
      const message = err instanceof Error ? err.message : String(err);
      await saveRun({ ...run, status: "failed", finishedAt: new Date().toISOString(), errors: [message] });
      return NextResponse.json({ error: message }, { status: 502 });
    }
  } else {
    // Local development has no background functions, so run it in this process.
    void runCollection(run.id);
  }
  return NextResponse.json({ run }, { status: 202 });
}

export async function GET() {
  return NextResponse.json({ runs: await listRuns(5) });
}
