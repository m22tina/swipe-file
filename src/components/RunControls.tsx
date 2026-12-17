"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { RunLog } from "@/lib/types";

/** The Run now button, with live progress while a run is going. */
export default function RunNow({ initial, label = "Run now" }: { initial: RunLog | null; label?: string }) {
  const router = useRouter();
  const [run, setRun] = useState<RunLog | null>(initial);
  const [error, setError] = useState("");
  const running = run?.status === "running";

  useEffect(() => {
    if (!running) return;
    const t = setInterval(async () => {
      const res = await fetch("/api/run");
      if (!res.ok) return;
      const { runs } = (await res.json()) as { runs: RunLog[] };
      const latest = runs[0] ?? null;
      setRun(latest);
      if (latest && latest.status !== "running") router.refresh();
    }, 5000);
    return () => clearInterval(t);
  }, [running, router]);

  async function start() {
    setError("");
    const res = await fetch("/api/run", { method: "POST" });
    const body = (await res.json().catch(() => ({}))) as { run?: RunLog; error?: string };
    if (body.run) setRun(body.run);
    if (!res.ok && res.status !== 409) setError(body.error ?? "Could not start the run");
  }

  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="row">
        <button className="btn btn-hard btn-primary" onClick={start} disabled={running}>
          {running ? "Collecting…" : label}
        </button>
        {run && (
          <span className="muted" style={{ fontSize: 13 }}>
            {running
              ? "Reading your sources and writing cards. This usually takes a few minutes."
              : `Last run ${new Date(run.startedAt).toLocaleString("en-GB")}: ${run.cardsMade} cards from ${run.sourcesChecked} sources, $${run.costUsd.toFixed(2)}${run.status === "done" ? "" : ` (${run.status.replace("-", " ")})`}`}
          </span>
        )}
      </div>
      {error && <span className="bad">{error}</span>}
    </div>
  );
}
