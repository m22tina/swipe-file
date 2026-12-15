import type { Settings } from "@/lib/types";

export async function patchSettings(patch: Partial<Settings>): Promise<{ ok: true; settings: Settings } | { ok: false; error: string }> {
  const res = await fetch("/api/settings", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(patch),
  });
  const body = (await res.json().catch(() => ({}))) as { settings?: Settings; error?: string };
  return res.ok && body.settings ? { ok: true, settings: body.settings } : { ok: false, error: body.error ?? "Could not save" };
}
