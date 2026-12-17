"use client";

import { ArrowUpRight, ChevronLeft, ChevronRight, CircleHelp, ThumbsDown, ThumbsUp } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DISCIPLINE_COLOURS } from "@/lib/appearance";
import { cardMailto, cardMarkdown } from "@/lib/share";
import type { CardWithTriage } from "@/lib/store";
import type { TriageState, Webhook } from "@/lib/types";

type Mode = "week" | "saved" | "analyse" | "ignored" | "archive";

type Props = {
  cards: CardWithTriage[];
  mode: Mode;
  webhooks: Pick<Webhook, "id" | "name">[];
};

const DISCIPLINE_ORDER = Object.keys(DISCIPLINE_COLOURS);

function formatDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export default function CardBoard({ cards: initial, mode, webhooks }: Props) {
  const router = useRouter();
  const [cards, setCards] = useState(initial);
  const [query, setQuery] = useState("");
  const [discipline, setDiscipline] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const [sharing, setSharing] = useState<string | null>(mode === "saved" ? "all" : null);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cellRefs = useRef<(HTMLElement | null)[]>([]);

  // Take fresh cards from the server after a refresh, without an effect.
  const [prevInitial, setPrevInitial] = useState(initial);
  if (initial !== prevInitial) {
    setPrevInitial(initial);
    setCards(initial);
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter((c) => {
      if (discipline && c.discipline !== discipline) return false;
      if (mode !== "week" && mode !== "archive" && c.triage.state !== mode) return false;
      if (!q) return true;
      return [c.title, c.takeaway, c.whyItMatters, c.talkingPoint, c.sourceName].join(" ").toLowerCase().includes(q);
    });
  }, [cards, discipline, query, mode]);

  const disciplinesPresent = useMemo(
    () => DISCIPLINE_ORDER.filter((d) => cards.some((c) => c.discipline === d)),
    [cards],
  );

  const showToast = useCallback((text: string, undo?: () => void) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ text, undo });
    toastTimer.current = setTimeout(() => setToast(null), 6000);
  }, []);

  /** Saves a triage state, updating the screen first and rolling back on failure. */
  const persist = useCallback(
    async (cardId: string, state: TriageState, previous: TriageState): Promise<boolean> => {
      setCards((cs) => cs.map((c) => (c.id === cardId ? { ...c, triage: { ...c.triage, state } } : c)));
      const res = await fetch("/api/triage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cardId, state }),
      });
      if (!res.ok) {
        setCards((cs) => cs.map((c) => (c.id === cardId ? { ...c, triage: { ...c.triage, state: previous } } : c)));
        showToast("That did not save. Please try again.");
        return false;
      }
      router.refresh();
      return true;
    },
    [router, showToast],
  );

  const setState = useCallback(
    async (cardId: string, state: TriageState) => {
      const previous = cards.find((c) => c.id === cardId)?.triage.state ?? "new";
      if (!(await persist(cardId, state, previous))) return;
      const labels: Record<TriageState, string> = {
        saved: "Saved",
        analyse: "Moved to To analyse",
        ignored: "Ignored",
        new: "Restored",
      };
      showToast(labels[state], () => void persist(cardId, previous, state));
    },
    [cards, persist, showToast],
  );

  // This week shows one story at a time, like leafing through a swipe file.
  const deck = mode === "week";

  /** The next story still waiting for a decision, after the one at `from`; visible.length when none is left. */
  const nextOpen = useCallback(
    (from: number) => {
      for (let step = 1; step <= visible.length; step++) {
        const j = (from + step) % visible.length;
        if (j !== from && visible[j].triage.state === "new") return j;
      }
      return visible.length;
    },
    [visible],
  );

  const act = useCallback(
    (card: CardWithTriage, state: TriageState) => {
      void setState(card.id, state);
      if (deck) {
        if (state !== "new") setActive(nextOpen(visible.indexOf(card)));
        return;
      }
      if (state === "saved") setSharing(card.id);
      else if (sharing === card.id) setSharing(null);
    },
    [setState, sharing, deck, nextOpen, visible],
  );

  // Keyboard: S save, E explore later, I ignore, arrows move between cards.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
      const card = visible[active];
      const key = e.key.toLowerCase();
      if (["arrowright", "arrowdown", "j"].includes(key)) {
        e.preventDefault();
        setActive((a) => Math.min(deck ? visible.length : visible.length - 1, a + 1));
      } else if (["arrowleft", "arrowup", "k"].includes(key)) {
        e.preventDefault();
        setActive((a) => Math.max(0, a - 1));
      } else if (card && mode !== "ignored" && mode !== "archive") {
        if (key === "s") act(card, "saved");
        else if (key === "e") act(card, "analyse");
        else if (key === "i") act(card, "ignored");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, active, act, mode, deck]);

  useEffect(() => {
    if (deck) return;
    cellRefs.current[active]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [active, deck]);

  // A new filter or search starts the pile again from its first story.
  const [prevVisibleKey, setPrevVisibleKey] = useState(`${query}|${discipline}`);
  if (`${query}|${discipline}` !== prevVisibleKey) {
    setPrevVisibleKey(`${query}|${discipline}`);
    setActive(0);
  }

  async function copy(card: CardWithTriage) {
    await navigator.clipboard.writeText(cardMarkdown(card));
    showToast("Copied as Markdown");
  }

  async function sendWebhook(card: CardWithTriage, hook: Pick<Webhook, "id" | "name">) {
    const res = await fetch("/api/share/webhook", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cardId: card.id, webhookId: hook.id }),
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    showToast(res.ok ? `Sent to ${hook.name}` : body.error ?? `Could not send to ${hook.name}`);
  }

  const done = cards.filter((c) => c.triage.state !== "new").length;

  // The click handlers below only run on click; the refs rule cannot see that inside a render helper.
  /* eslint-disable react-hooks/refs */
  const renderCard = (card: CardWithTriage, i: number) => {
            const colour = DISCIPLINE_COLOURS[card.discipline] ?? "#e5e7eb";
            const isDone = mode === "week" && card.triage.state !== "new";
            return (
              <article
                key={card.id}
                ref={(el) => {
                  cellRefs.current[i] = el;
                }}
                className={`${deck ? "panel story" : "panel cell"}${!deck && i === active ? " active" : ""}${!deck && isDone && sharing !== card.id ? " done" : ""}`}
                tabIndex={0}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
              >
                {card.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="media" src={card.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />
                ) : null}
                <div className="meta">
                  <span className="tag" style={{ "--dot": colour } as React.CSSProperties}>
                    {card.discipline}
                  </span>
                  <span>
                    <strong>{card.sourceName}</strong> · {card.sourceType} · {formatDate(card.publishedAt)}
                  </span>
                  {isDone && <span>· {card.triage.state === "analyse" ? "to analyse" : card.triage.state}</span>}
                </div>
                <h2 className="takeaway">{card.takeaway}</h2>
                <div>
                  <div className="label">Why it matters for your team</div>
                  {card.whyItMatters}
                </div>
                <div>
                  <div className="label">Talking point</div>
                  {card.talkingPoint}
                </div>
                <a className="source-link" href={card.url} target="_blank" rel="noopener noreferrer">
                  Read the original <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden />
                </a>

                {(sharing === card.id || (mode === "saved" && card.triage.state === "saved")) && (
                  <div className="share inner" aria-label="Save and share">
                    <button className="btn btn-small" onClick={() => copy(card)}>Copy</button>
                    <a className="btn btn-small" href={cardMailto(card)}>Email</a>
                    {webhooks.map((h) => (
                      <button key={h.id} className="btn btn-small" onClick={() => sendWebhook(card, h)}>
                        {h.name}
                      </button>
                    ))}
                    {webhooks.length === 0 && (
                      <a className="btn btn-small" href="/settings">Add a webhook</a>
                    )}
                    <span className="btn btn-small soon" title="Coming soon">Slack · soon</span>
                    <span className="btn btn-small soon" title="Coming soon">Teams · soon</span>
                    <span className="btn btn-small soon" title="Coming soon">Notion · soon</span>
                  </div>
                )}

                {mode === "ignored" || mode === "archive" ? (
                  mode === "ignored" && (
                    <div className="triage">
                      <button className="btn btn-hard" onClick={() => act(card, "new")}>Restore</button>
                    </div>
                  )
                ) : (
                  <div className="triage">
                    <button
                      className="btn btn-hard"
                      aria-pressed={card.triage.state === "saved"}
                      title="Save and share (S)"
                      onClick={() => act(card, "saved")}
                    >
                      <ThumbsUp size={16} strokeWidth={1.5} aria-hidden /> Save <span className="kbd">S</span>
                    </button>
                    <button className="btn btn-hard" title="Explore later (E)" onClick={() => act(card, "analyse")}>
                      <CircleHelp size={16} strokeWidth={1.5} aria-hidden /> Later <span className="kbd">E</span>
                    </button>
                    <button className="btn btn-hard" title="Ignore (I)" onClick={() => act(card, "ignored")}>
                      <ThumbsDown size={16} strokeWidth={1.5} aria-hidden /> Ignore <span className="kbd">I</span>
                    </button>
                  </div>
                )}
              </article>
            );
  };
  /* eslint-enable react-hooks/refs */

  return (
    <>
      <div className="toolbar">
        <input type="search" placeholder="Search cards" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search cards" />
        <button className="chip" aria-pressed={discipline === null} onClick={() => setDiscipline(null)}>
          All
        </button>
        {disciplinesPresent.map((d) => (
          <button key={d} className="chip" aria-pressed={discipline === d} onClick={() => setDiscipline(discipline === d ? null : d)}>
            {d}
          </button>
        ))}
        {mode === "week" && cards.length > 0 && (
          <span className="row" style={{ marginLeft: "auto", gap: 8 }}>
            <span className="progress" aria-hidden>
              <span style={{ width: `${(done / cards.length) * 100}%` }} />
            </span>
            <span className="tally">
              {done} of {cards.length} done
            </span>
          </span>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="panel empty">
          <p className="muted" style={{ margin: 0 }}>
            {query || discipline ? "No cards match that filter." : "Nothing here yet."}
          </p>
        </div>
      ) : deck ? (
        <section className="deck" aria-label="This week's stories">
          <div className="deck-nav">
            <button className="btn" onClick={() => setActive((a) => Math.max(0, a - 1))} disabled={active === 0} aria-label="Previous story">
              <ChevronLeft size={16} strokeWidth={1.5} aria-hidden /> Previous
            </button>
            <span className="tally">
              {active < visible.length ? `Story ${active + 1} of ${visible.length}` : `${visible.length} of ${visible.length} read`}
            </span>
            <button
              className="btn"
              onClick={() => setActive((a) => Math.min(visible.length, a + 1))}
              disabled={active >= visible.length}
              aria-label="Next story"
            >
              Next <ChevronRight size={16} strokeWidth={1.5} aria-hidden />
            </button>
          </div>
          <div className="pile" data-left={Math.min(2, visible.length - active - 1)}>
            {active < visible.length ? (
              renderCard(visible[active], active)
            ) : (
              <div className="panel story story-end" key="end">
                <h2 className="takeaway">That is this week done</h2>
                <p className="muted" style={{ margin: 0 }}>
                  {cards.filter((c) => c.triage.state === "saved").length} saved,{" "}
                  {cards.filter((c) => c.triage.state === "analyse").length} to analyse and{" "}
                  {cards.filter((c) => c.triage.state === "ignored").length} ignored
                </p>
                <div className="row">
                  <a className="btn btn-hard btn-primary" href="/saved">Share what you saved</a>
                  <button className="btn" onClick={() => setActive(0)}>Go through again</button>
                </div>
              </div>
            )}
          </div>
        </section>
      ) : (
        <section className="grid" aria-label="Cards">
          {visible.map((card, i) => renderCard(card, i))}
        </section>
      )}

      {toast && (
        <div className="panel toast" role="status">
          <span>{toast.text}</span>
          {toast.undo && (
            <button
              className="btn btn-small"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </>
  );
}
