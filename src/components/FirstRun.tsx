"use client";

import { useState } from "react";
import type { SetupCheck } from "@/lib/env";
import type { RunLog } from "@/lib/types";
import RunNow from "./RunControls";

/** Shown in This week before the first cards exist. */
export default function FirstRun({
  checks,
  lastRun,
  mode,
}: {
  checks: SetupCheck[];
  lastRun: RunLog | null;
  mode: "api" | "import" | "none";
}) {
  const [keyResult, setKeyResult] = useState<{ ok: boolean; text: string } | null>(null);
  const ready = checks.every((c) => !c.required || c.ok);

  async function testKey() {
    setKeyResult(null);
    const res = await fetch("/api/test-claude", { method: "POST" });
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean; model?: string; error?: string };
    setKeyResult(body.ok ? { ok: true, text: `Key works with ${body.model}` } : { ok: false, text: body.error ?? "Key test failed" });
  }

  return (
    <section className="panel section">
      <h2>Get your first cards</h2>
      <p className="muted" style={{ margin: 0 }}>
        Your copy collects news every Wednesday at 06:00 UTC. To see cards now, check the list below and press Run now.
      </p>
      <table className="table">
        <tbody>
          {checks.map((c) => (
            <tr key={c.key}>
              <td>
                {c.label}
                {!c.required && <span className="muted"> · optional</span>}
              </td>
              <td className={c.ok ? "ok" : c.required ? "bad" : "muted"}>{c.ok ? "Set" : c.required ? "Missing" : "Not set"}</td>
            </tr>
          ))}
          {mode === "api" && (
          <tr>
              <td>Claude key works</td>
              <td>
                <span className="row">
                  <button className="btn btn-small" onClick={testKey}>Test key</button>
                  {keyResult && <span className={keyResult.ok ? "ok" : "bad"}>{keyResult.text}</span>}
                </span>
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {mode === "import" && (
        <p className="muted" style={{ margin: 0 }}>
          Your cards are written by a scheduled Claude task on your own plan. Run now collects this week&apos;s articles; the
          cards appear once the task has run.
        </p>
      )}
      {ready ? (
        <RunNow initial={lastRun} label="Run now" />
      ) : (
        <p className="bad" style={{ margin: 0 }}>Add the missing settings in Netlify, then redeploy.</p>
      )}
    </section>
  );
}
