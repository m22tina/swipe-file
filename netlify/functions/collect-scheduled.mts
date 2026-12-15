import type { Config } from "@netlify/functions";
import { newRun, triggerBackground } from "../../src/lib/collect/run";
import { saveRun } from "../../src/lib/store";
import { setupComplete } from "../../src/lib/env";

// Wednesday 06:00 UTC. Netlify reads this value as written, so keep it a
// plain string; it matches COLLECTION.cron in src/config/settings.ts.
export const config: Config = { schedule: "0 6 * * 3" };

// Scheduled functions stop after 30 seconds, so this only starts the run
// and hands the work to the background function.
export default async function collectScheduled() {
  if (!setupComplete()) return new Response("Setup incomplete", { status: 200 });
  const run = newRun("schedule");
  await saveRun(run);
  const siteUrl = process.env.URL;
  if (!siteUrl) return new Response("Missing site URL", { status: 500 });
  await triggerBackground(siteUrl, run.id);
  return new Response("Started", { status: 202 });
}
