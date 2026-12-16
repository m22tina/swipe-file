import { verifyInternalKey } from "../../src/lib/auth";
import { runCollection } from "../../src/lib/collect/run";

// The "-background" suffix gives this function up to 15 minutes and two
// automatic retries. Only the app's own functions can call it.
export default async function collectBackground(req: Request) {
  if (!verifyInternalKey(req.headers.get("x-swipe-key"))) {
    console.warn("[swipe-file] collector called without a valid key");
    return new Response("Forbidden", { status: 403 });
  }
  const { runId } = (await req.json().catch(() => ({}))) as { runId?: string };
  if (!runId) return new Response("Missing runId", { status: 400 });
  console.log(`[swipe-file] collector started for ${runId}`);
  try {
    const result = await runCollection(runId, { siteUrl: process.env.URL ?? new URL(req.url).origin });
    console.log(`[swipe-file] collector finished for ${runId}: ${result}`);
  } catch (err) {
    console.error(`[swipe-file] collector failed for ${runId}`, err);
    throw err;
  }
  return new Response("OK");
}
