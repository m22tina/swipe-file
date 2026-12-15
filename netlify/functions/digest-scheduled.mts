import type { Config } from "@netlify/functions";
import { runScheduledDigest } from "../../src/lib/digest";

// Friday 08:00 UTC. Sends only when the digest is switched on in Settings
// and RESEND_API_KEY and DIGEST_TO_EMAIL are set.
export const config: Config = { schedule: "0 8 * * 5" };

export default async function digestScheduled() {
  const outcome = await runScheduledDigest();
  return new Response(outcome, { status: 200 });
}
