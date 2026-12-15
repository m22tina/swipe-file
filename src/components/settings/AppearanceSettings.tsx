"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ACCENTS, appearanceVars, BACKGROUNDS, FONTS, STYLE_PRESETS } from "@/lib/appearance";
import type { Appearance, StyleId } from "@/lib/types";
import { patchSettings } from "./api";

/** Writes the appearance onto <html>, which every part of the app reads from. */
function apply(a: Appearance) {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(appearanceVars(a))) root.style.setProperty(k, v);
  root.dataset.style = a.style;
}

const OPTIONS = {
  corners: ["square", "soft", "round"],
  borders: ["none", "thin", "bold"],
  shadows: ["none", "soft", "hard"],
  density: ["compact", "comfortable", "spacious"],
} as const;

const LABELS: Record<keyof typeof OPTIONS, string> = {
  corners: "Corners",
  borders: "Outlines",
  shadows: "Shadows",
  density: "Spacing",
};

export default function AppearanceSettings({ saved }: { saved: Appearance }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Appearance>(saved);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [current, setCurrent] = useState<Appearance>(saved);
  const savedRef = useRef(saved);
  const dirty = JSON.stringify(draft) !== JSON.stringify(current);

  // Live preview: the whole app changes as you edit.
  useEffect(() => apply(draft), [draft]);
  // Leaving without saving puts the saved look back.
  useEffect(() => () => apply(savedRef.current), []);

  function set<K extends keyof Appearance>(key: K, value: Appearance[K]) {
    setMessage(null);
    setDraft((d) => ({ ...d, [key]: value }));
  }

  function pickStyle(id: StyleId) {
    setMessage(null);
    setDraft({ ...STYLE_PRESETS[id].defaults });
  }

  async function save() {
    const result = await patchSettings({ appearance: draft });
    if (result.ok) {
      savedRef.current = result.settings.appearance;
      setCurrent(result.settings.appearance);
      setMessage({ ok: true, text: "Appearance saved." });
      router.refresh();
    } else {
      setMessage({ ok: false, text: result.error });
    }
  }

  return (
    <div className="stack">
      <section className="panel section">
        <h2>Style</h2>
        <p className="muted" style={{ margin: 0 }}>Pick a whole-app style, then fine-tune it below. The app changes as you edit.</p>
        <div className="style-grid">
          {(Object.keys(STYLE_PRESETS) as StyleId[]).map((id) => (
            <button
              key={id}
              className="inner style-option"
              aria-pressed={draft.style === id}
              onClick={() => pickStyle(id)}
              style={{ background: BACKGROUNDS[STYLE_PRESETS[id].defaults.background as keyof typeof BACKGROUNDS].css }}
            >
              <strong style={{ fontFamily: `"${STYLE_PRESETS[id].defaults.headingFont}"` }}>{STYLE_PRESETS[id].label}</strong>
              <span style={{ fontSize: 13 }}>{STYLE_PRESETS[id].description}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel section">
        <h2>Fine-tune</h2>
        <div>
          <div className="label">Accent colour</div>
          <div className="toolbar">
            {ACCENTS.map((c) => (
              <button
                key={c}
                className="swatch"
                aria-label={`Accent ${c}`}
                aria-pressed={draft.accent.toLowerCase() === c}
                style={{ background: c }}
                onClick={() => set("accent", c)}
              />
            ))}
          </div>
        </div>
        <div>
          <div className="label">Background</div>
          <div className="toolbar">
            {Object.keys(BACKGROUNDS).map((b) => (
              <button key={b} className="chip" aria-pressed={draft.background === b} onClick={() => set("background", b)}>
                {b}
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <label style={{ flex: 1, minWidth: 200 }}>
            <div className="label">Heading font</div>
            <select value={draft.headingFont} onChange={(e) => set("headingFont", e.target.value)}>
              {FONTS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
          <label style={{ flex: 1, minWidth: 200 }}>
            <div className="label">Body font</div>
            <select value={draft.bodyFont} onChange={(e) => set("bodyFont", e.target.value)}>
              {FONTS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
        </div>
        {(Object.keys(OPTIONS) as (keyof typeof OPTIONS)[]).map((key) => (
          <div key={key}>
            <div className="label">{LABELS[key]}</div>
            <div className="toolbar">
              {OPTIONS[key].map((v) => (
                <button key={v} className="chip" aria-pressed={draft[key] === v} onClick={() => set(key, v as never)}>
                  {v[0].toUpperCase() + v.slice(1)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="panel section">
        <h2>Preview</h2>
        <div className="panel grid" style={{ maxWidth: 380, boxShadow: "var(--outer-shadow)" }}>
          <article className="cell">
            <div className="media-fallback" style={{ background: "#c7d2fe" }}>AI</div>
            <div className="meta">
              <span className="tag" style={{ background: "#c7d2fe" }}>AI</span>
              <span className="muted">Example source · Company</span>
            </div>
            <div className="takeaway">A sample takeaway shows how your cards will read.</div>
            <div>
              <div className="label">Talking point</div>
              <div>One sentence you could say in a meeting tomorrow.</div>
            </div>
            <div className="triage">
              <button className="btn btn-hard btn-primary">Save and share</button>
              <button className="btn btn-hard">Explore later</button>
              <button className="btn btn-hard">Ignore</button>
            </div>
          </article>
        </div>
      </section>

      <section className="panel section">
        <div className="row">
          <button className="btn btn-hard btn-primary" onClick={save} disabled={!dirty}>Save appearance</button>
          <button className="btn" onClick={() => { setMessage(null); setDraft(current); }} disabled={!dirty}>
            Undo changes
          </button>
          <button className="btn" onClick={() => pickStyle("neo-brutalist")}>Reset to the default style</button>
          {message && <span className={message.ok ? "ok" : "bad"}>{message.text}</span>}
        </div>
      </section>
    </div>
  );
}
