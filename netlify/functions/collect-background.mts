import { verifyInternalKey } from "../../src/lib/auth";
import { runCollection } from "../../src/lib/collect/run";

// The "-background" suffix gives this function up to 15 minutes and two
// automatic retries. Only the app's own functions can call it.
export default async function collectBackground(req: Request) {
  if (!verifyInternalKey(req.headers.get("x-swipe-key"))) {
    return new Response("Forbidden", { status: 403 });
  }
  const { runId } = (await req.json().catch(() => ({}))) as { runId?: string };
  if (!runId) return new Response("Missing runId", { status: 400 });
  await runCollection(runId, { siteUrl: process.env.URL ?? new URL(req.url).origin });
  return new Response("OK");
}
