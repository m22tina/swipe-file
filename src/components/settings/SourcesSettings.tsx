"use client";

import { useMemo, useState } from "react";
import { DISCIPLINES, type Discipline, type SourceType } from "@/config/settings";
import type { RunLog, SourceRecord } from "@/lib/types";
import RunNow from "../RunControls";

type Draft = { name: string; url: string; type: SourceType; disciplines: Discipline[]; official: boolean };

const EMPTY: Draft = { name: "", url: "", type: "Company", disciplines: [], official: true };

function health(s: SourceRecord): { text: string; cls: string } {
  if (!s.lastChecked) return { text: "Not checked yet", cls: "muted" };
  if (s.lastError) return { text: s.lastError, cls: "bad" };
  if (s.lastItemCount === 0) return { text: "Working, nothing new this week", cls: "muted" };
  return { text: `Working, ${s.lastItemCount} new`, cls: "ok" };
}

export default function SourcesSettings({
  initial,
  activeDisciplines,
  lastRun,
}: {
  initial: SourceRecord[];
  activeDisciplines: string[];
  lastRun: RunLog | null;
}) {
  const [sources, setSources] = useState(initial);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const groups = useMemo(
    () =>
      DISCIPLINES.map((d) => ({ discipline: d, items: sources.filter((s) => s.disciplines[0] === d) })).filter(
        (g) => g.items.length > 0,
      ),
    [sources],
  );

  async function call(method: string, url: string, body?: unknown) {
    const res = await fetch(url, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json().catch(() => ({}))) as { source?: SourceRecord; error?: string; sample?: { title: string }[] };
    if (!res.ok) setMessage({ ok: false, text: json.error ?? "Something went wrong" });
    return res.ok ? json : null;
  }

  function replace(s: SourceRecord) {
    setSources((all) => all.map((x) => (x.id === s.id ? s : x)));
  }

  async function toggle(s: SourceRecord) {
    const result = await call("PATCH", "/api/sources", { id: s.id, enabled: !s.enabled });
    if (result?.source) replace(result.source);
  }

  async function test(s: SourceRecord) {
    setBusy(s.id);
    setMessage(null);
    const result = await call("POST", "/api/sources/test", { id: s.id });
    setBusy(null);
    if (result?.source) {
      replace(result.source);
      const h = health(result.source);
      const first = result.sample?.[0]?.title;
      setMessage({ ok: !result.source.lastError, text: `${s.name}: ${h.text}${first ? `. Latest: "${first}"` : ""}` });
    }
  }

  async function remove(s: SourceRecord) {
    if (!window.confirm(`Remove ${s.name} from your sources?`)) return;
    if (await call("DELETE", `/api/sources?id=${encodeURIComponent(s.id)}`)) {
      setSources((all) => all.filter((x) => x.id !== s.id));
      setMessage({ ok: true, text: `${s.name} removed.` });
    }
  }

  function startEdit(s: SourceRecord | null) {
    setMessage(null);
    if (s) {
      setEditing(s.id);
      setDraft({ name: s.name, url: s.url, type: s.type, disciplines: s.disciplines, official: s.official });
    } else {
      setEditing("new");
      setDraft(EMPTY);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (draft.disciplines.length === 0) {
      setMessage({ ok: false, text: "Pick at least one discipline." });
      return;
    }
    if (editing === "new") {
      const result = await call("POST", "/api/sources", draft);
      if (result?.source) {
        setSources((all) => [...all, result.source!]);
        setMessage({ ok: true, text: `${result.source.name} added. Press Test to check it can be read.` });
        setEditing(null);
      }
    } else if (editing) {
      const result = await call("PATCH", "/api/sources", { id: editing, ...draft });
      if (result?.source) {
        replace(result.source);
        setMessage({ ok: true, text: `${result.source.name} saved.` });
        setEditing(null);
      }
    }
  }

  const form = (
    <form className="panel section" onSubmit={submit}>
      <h2>{editing === "new" ? "Add a source" : "Edit source"}</h2>
      <div className="row">
        <label style={{ flex: 1, minWidth: 200 }}>
          <div className="label">Name</div>
          <input type="text" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
        </label>
        <label style={{ flex: 2, minWidth: 240 }}>
          <div className="label">Home page or blog address</div>
          <input type="url" placeholder="https://" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} required />
        </label>
        <label style={{ minWidth: 160 }}>
          <div className="label">Type</div>
          <select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as SourceType, official: e.target.value !== "Person" })}>
            <option>Company</option>
            <option>Institute</option>
            <option>Person</option>
          </select>
        </label>
      </div>
      <div>
        <div className="label">Disciplines (the first one picked is where it is grouped)</div>
        <div className="toolbar">
          {DISCIPLINES.map((d) => (
            <button
              type="button"
              key={d}
              className="chip"
              aria-pressed={draft.disciplines.includes(d)}
              onClick={() =>
                setDraft({
                  ...draft,
                  disciplines: draft.disciplines.includes(d) ? draft.disciplines.filter((x) => x !== d) : [...draft.disciplines, d],
                })
              }
            >
              {d}
            </button>
          ))}
        </div>
      </div>
      <label className="row">
        <input type="checkbox" checked={draft.official} onChange={(e) => setDraft({ ...draft, official: e.target.checked })} />
        This is the company or institute that makes the news (official sources rank higher than news sites)
      </label>
      <div className="row">
        <button className="btn btn-hard btn-primary">{editing === "new" ? "Add source" : "Save"}</button>
        <button type="button" className="btn" onClick={() => setEditing(null)}>Cancel</button>
      </div>
    </form>
  );

  return (
    <div className="stack">
      <section className="panel section">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <h2>Your sources</h2>
            <p className="muted" style={{ margin: 0 }}>
              {sources.filter((s) => s.enabled).length} of {sources.length} switched on. The collector reads each one every
              Wednesday. Sources cannot read posts on X or LinkedIn.
            </p>
          </div>
          <div className="row">
            <button className="btn btn-hard" onClick={() => startEdit(null)}>Add a source</button>
            <RunNow initial={lastRun} label="Run now" />
          </div>
        </div>
        {message && <p className={message.ok ? "ok" : "bad"} style={{ margin: 0 }}>{message.text}</p>}
      </section>

      {editing && form}

      {groups.map((g) => (
        <section key={g.discipline} className="panel section">
          <h3>
            {g.discipline}
            {!activeDisciplines.includes(g.discipline) && <span className="muted" style={{ fontSize: 13 }}> · discipline switched off in General</span>}
          </h3>
          <table className="table">
            <tbody>
              {g.items.map((s) => {
                const h = health(s);
                return (
                  <tr key={s.id} style={{ opacity: s.enabled ? 1 : 0.55 }}>
                    <td style={{ width: 44 }}>
                      <input type="checkbox" aria-label={`Use ${s.name}`} checked={s.enabled} onChange={() => toggle(s)} />
                    </td>
                    <td>
                      <strong>{s.name}</strong>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {s.type}
                        {s.official ? " · official" : ""} · {s.feedUrl ? "feed found" : "reads the page"}
                      </div>
                    </td>
                    <td className={h.cls} style={{ fontSize: 13 }}>{h.text}</td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <button className="btn btn-small" onClick={() => test(s)} disabled={busy === s.id}>
                        {busy === s.id ? "Testing…" : "Test"}
                      </button>{" "}
                      <button className="btn btn-small" onClick={() => startEdit(s)}>Edit</button>{" "}
                      <button className="btn btn-small" onClick={() => remove(s)}>Remove</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
