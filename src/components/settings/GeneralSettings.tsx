"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DISCIPLINES, type Discipline } from "@/config/settings";
import type { MonthSpend, RunLog, Settings, Webhook } from "@/lib/types";
import { patchSettings } from "./api";

type Props = {
  settings: Settings;
  spend: MonthSpend;
  budgetUsd: number;
  model: string;
  lastRun: RunLog | null;
  digestAvailable: boolean;
};

const usd = (n: number) => `$${n.toFixed(2)}`;

export default function GeneralSettings({ settings, spend, budgetUsd, model, lastRun, digestAvailable }: Props) {
  const router = useRouter();
  const [disciplines, setDisciplines] = useState<Discipline[]>(settings.disciplines);
  const [webhooks, setWebhooks] = useState<Webhook[]>(settings.webhooks);
  const [digest, setDigest] = useState(settings.digestEnabled);
  const [hookName, setHookName] = useState("");
  const [hookUrl, setHookUrl] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [testing, setTesting] = useState(false);

  async function save(patch: Partial<Settings>, okText: string) {
    const result = await patchSettings(patch);
    setMessage(result.ok ? { ok: true, text: okText } : { ok: false, text: result.error });
    if (result.ok) router.refresh();
    return result.ok;
  }

  function toggleDiscipline(d: Discipline) {
    const next = disciplines.includes(d) ? disciplines.filter((x) => x !== d) : [...disciplines, d];
    if (next.length === 0) {
      setMessage({ ok: false, text: "Keep at least one discipline." });
      return;
    }
    setDisciplines(next);
    void save({ disciplines: next }, "Disciplines saved. The next collection uses them.");
  }

  async function addWebhook(e: React.FormEvent) {
    e.preventDefault();
    const hook = { id: crypto.randomUUID().slice(0, 8), name: hookName.trim(), url: hookUrl.trim() };
    const next = [...webhooks, hook];
    if (await save({ webhooks: next }, `Webhook "${hook.name}" added.`)) {
      setWebhooks(next);
      setHookName("");
      setHookUrl("");
    }
  }

  async function removeWebhook(id: string) {
    const next = webhooks.filter((w) => w.id !== id);
    if (await save({ webhooks: next }, "Webhook removed.")) setWebhooks(next);
  }

  async function toggleDigest() {
    const next = !digest;
    if (await save({ digestEnabled: next }, next ? "The Friday digest is on." : "The Friday digest is off.")) setDigest(next);
  }

  async function sendTestDigest() {
    setTesting(true);
    const res = await fetch("/api/digest/test", { method: "POST" });
    const body = (await res.json().catch(() => ({}))) as { error?: string; sentTo?: string };
    setTesting(false);
    setMessage(res.ok ? { ok: true, text: `Test digest sent to ${body.sentTo}.` } : { ok: false, text: body.error ?? "Could not send" });
  }

  const share = budgetUsd > 0 ? Math.min(100, (spend.usd / budgetUsd) * 100) : 0;

  return (
    <div className="stack">
      {message && (
        <div className="panel banner" role="status">
          <span className={message.ok ? "ok" : "bad"}>{message.text}</span>
        </div>
      )}

      <section className="panel section">
        <h2>Disciplines</h2>
        <p className="muted" style={{ margin: 0 }}>Cards are only collected for the disciplines you keep switched on.</p>
        <div className="toolbar">
          {DISCIPLINES.map((d) => (
            <button key={d} className="chip" aria-pressed={disciplines.includes(d)} onClick={() => toggleDiscipline(d)}>
              {d}
            </button>
          ))}
        </div>
      </section>

      <section className="panel section">
        <h2>Webhooks</h2>
        <p className="muted" style={{ margin: 0 }}>
          A webhook sends a saved card to another tool, such as Zapier, Make or n8n. Nothing is sent until you press the button on a
          card.
        </p>
        {webhooks.length > 0 && (
          <table className="table">
            <tbody>
              {webhooks.map((w) => (
                <tr key={w.id}>
                  <td><strong>{w.name}</strong></td>
                  <td className="muted" style={{ wordBreak: "break-all" }}>{w.url}</td>
                  <td style={{ textAlign: "right" }}>
                    <button className="btn btn-small" onClick={() => removeWebhook(w.id)}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <form className="row" onSubmit={addWebhook}>
          <input type="text" placeholder="Name, for example Zapier" value={hookName} onChange={(e) => setHookName(e.target.value)} required style={{ maxWidth: 220 }} />
          <input type="url" placeholder="https://hooks.zapier.com/..." value={hookUrl} onChange={(e) => setHookUrl(e.target.value)} required style={{ flex: 1, minWidth: 220 }} />
          <button className="btn btn-hard btn-primary">Add webhook</button>
        </form>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>Slack, Microsoft Teams and Notion are coming soon, with a guided setup.</p>
      </section>

      <section className="panel section">
        <h2>Friday digest</h2>
        {digestAvailable ? (
          <>
            <p className="muted" style={{ margin: 0 }}>
              Every Friday at 08:00 UTC, an email with your saved cards and the cards waiting in To analyse.
            </p>
            <div className="row">
              <button className="btn btn-hard" aria-pressed={digest} onClick={toggleDigest}>
                {digest ? "Turn the digest off" : "Turn the digest on"}
              </button>
              <button className="btn" onClick={sendTestDigest} disabled={testing}>
                {testing ? "Sending…" : "Send a test digest"}
              </button>
            </div>
          </>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            The digest is optional. To use it, add RESEND_API_KEY and DIGEST_TO_EMAIL in Netlify and redeploy. The setup guide
            explains both.
          </p>
        )}
      </section>

      <section className="panel section">
        <h2>Claude spend this month</h2>
        <div className="row">
          <div className="progress" aria-label="Share of budget used"><span style={{ width: `${share}%` }} /></div>
          <span>
            <strong>{usd(spend.usd)}</strong> of {budgetUsd > 0 ? usd(budgetUsd) : "no budget set"} · {spend.calls} calls · {model}
          </span>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>
          The collector stops when the next batch would pass your budget. Change MONTHLY_CLAUDE_BUDGET_USD in Netlify to raise it.
        </p>
      </section>

      <section className="panel section">
        <h2>Last collection</h2>
        {lastRun ? (
          <>
            <table className="table">
              <tbody>
                <tr><td>Started</td><td>{new Date(lastRun.startedAt).toLocaleString("en-GB")}</td></tr>
                <tr><td>Status</td><td className={lastRun.status === "done" ? "ok" : lastRun.status === "running" ? "" : "bad"}>{statusLabel(lastRun.status)}</td></tr>
                <tr><td>Sources read</td><td>{lastRun.sourcesChecked} ({lastRun.sourcesFailed} failed)</td></tr>
                <tr><td>Articles found</td><td>{lastRun.itemsFound}</td></tr>
                <tr><td>Cards made</td><td>{lastRun.cardsMade}</td></tr>
                <tr><td>Cost</td><td>{usd(lastRun.costUsd)}</td></tr>
              </tbody>
            </table>
            {lastRun.errors.length > 0 && (
              <details>
                <summary>{lastRun.errors.length} problems</summary>
                <ul style={{ fontSize: 13 }}>
                  {lastRun.errors.slice(0, 50).map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </details>
            )}
          </>
        ) : (
          <p className="muted" style={{ margin: 0 }}>No collection has run yet.</p>
        )}
      </section>

      <section className="panel section">
        <h2>Account</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await fetch("/api/logout", { method: "POST" });
            router.push("/login");
          }}
        >
          <button className="btn btn-hard">Sign out</button>
        </form>
      </section>
    </div>
  );
}

function statusLabel(s: RunLog["status"]) {
  return { running: "Running", done: "Finished", "stopped-budget": "Stopped at the budget", failed: "Failed", "awaiting-cards": "Articles collected, waiting for your Claude task to write the cards" }[s];
}
