import { env, digestAvailable } from "./env";
import { getSettings } from "./store";
import type { CardWithTriage } from "./store";
import { cardsInState } from "./views";

const WEEK_MS = 7 * 86400000;

export type Digest = { subject: string; html: string; text: string; saved: number; analyse: number };

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function safeHref(u: string): string {
  return /^https?:\/\//i.test(u) ? esc(u) : "#";
}

function cardHtml(c: CardWithTriage): string {
  return `
  <tr><td style="padding:0 0 16px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid #141414;border-radius:10px;background:#fffdfb">
      <tr><td style="padding:16px 18px;font-family:Arial,Helvetica,sans-serif;color:#141414">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#5b5566;font-weight:bold">${esc(c.discipline)} · ${esc(c.sourceName)}</div>
        <div style="font-size:18px;line-height:1.3;font-weight:bold;margin:6px 0 10px">${esc(c.takeaway)}</div>
        <div style="font-size:14px;line-height:1.5;margin:0 0 8px"><strong>Why it matters for your team:</strong> ${esc(c.whyItMatters)}</div>
        <div style="font-size:14px;line-height:1.5;margin:0 0 12px"><strong>Talking point:</strong> ${esc(c.talkingPoint)}</div>
        <a href="${safeHref(c.url)}" style="font-size:14px;color:#141414;font-weight:bold">Read the source</a>
      </td></tr>
    </table>
  </td></tr>`;
}

function section(title: string, cards: CardWithTriage[], empty: string): string {
  return `
  <tr><td style="padding:22px 0 10px;font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:bold;color:#141414">${esc(title)} (${cards.length})</td></tr>
  ${cards.length ? cards.map(cardHtml).join("") : `<tr><td style="padding:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#5b5566">${esc(empty)}</td></tr>`}`;
}

function cardText(c: CardWithTriage): string {
  return `- ${c.takeaway}\n  Why it matters: ${c.whyItMatters}\n  Talking point: ${c.talkingPoint}\n  ${c.sourceName}: ${c.url}`;
}

/** Builds the Friday email: saved cards from the past seven days, and everything waiting in To analyse. */
export async function buildDigest(now = Date.now(), siteUrl = process.env.URL ?? ""): Promise<Digest> {
  const [savedAll, analyse] = await Promise.all([cardsInState("saved"), cardsInState("analyse")]);
  const saved = savedAll.filter((c) => now - Date.parse(c.triage.updatedAt) <= WEEK_MS);
  const date = new Date(now).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const subject = `Your Swipe File for ${date}: ${saved.length} saved, ${analyse.length} to analyse`;
  const open = /^https?:\/\//.test(siteUrl)
    ? `<tr><td style="padding:8px 0 0"><a href="${esc(siteUrl)}" style="display:inline-block;padding:10px 16px;border:2px solid #141414;border-radius:8px;background:#ff7aa8;color:#141414;font-family:Arial,Helvetica,sans-serif;font-weight:bold;text-decoration:none">Open The Swipe File</a></td></tr>`
    : "";

  const html = `<!DOCTYPE html><html lang="en-GB"><body style="margin:0;padding:0;background:#f3e1f7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3e1f7"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
  <tr><td style="font-family:Arial,Helvetica,sans-serif;color:#141414">
    <div style="font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#5b5566;font-weight:bold">Friday digest · ${esc(date)}</div>
    <div style="font-size:28px;font-weight:bold;margin:4px 0 0">The Swipe File</div>
  </td></tr>
  ${section("Saved this week", saved, "You saved nothing this week.")}
  ${section("Waiting in To analyse", analyse, "Nothing is waiting. Well done.")}
  ${open}
  <tr><td style="padding:22px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#5b5566">You get this email because the Friday digest is switched on in your copy's Settings.</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    `The Swipe File, Friday digest, ${date}`,
    "",
    `SAVED THIS WEEK (${saved.length})`,
    saved.length ? saved.map(cardText).join("\n\n") : "You saved nothing this week.",
    "",
    `WAITING IN TO ANALYSE (${analyse.length})`,
    analyse.length ? analyse.map(cardText).join("\n\n") : "Nothing is waiting.",
    siteUrl ? `\nOpen The Swipe File: ${siteUrl}` : "",
  ].join("\n");

  return { subject, html, text, saved: saved.length, analyse: analyse.length };
}

export type SendResult = { ok: true; id: string; sentTo: string } | { ok: false; error: string };

export async function sendDigest(digest: Digest): Promise<SendResult> {
  const e = env();
  if (!digestAvailable()) return { ok: false, error: "Add RESEND_API_KEY and DIGEST_TO_EMAIL in Netlify first." };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${e.resendKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: e.digestFrom, to: [e.digestTo], subject: digest.subject, html: digest.html, text: digest.text }),
    signal: AbortSignal.timeout(15000),
  });
  const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok) return { ok: false, error: `Resend said: ${body.message ?? res.statusText}` };
  return { ok: true, id: body.id ?? "", sentTo: e.digestTo };
}

/** What the Friday schedule calls. It sends only when the owner has switched the digest on. */
export async function runScheduledDigest(): Promise<string> {
  if (!digestAvailable()) return "Digest not set up";
  if (!(await getSettings()).digestEnabled) return "Digest switched off";
  const digest = await buildDigest();
  if (digest.saved === 0 && digest.analyse === 0) return "Nothing to send";
  const result = await sendDigest(digest);
  return result.ok ? `Sent ${result.id}` : result.error;
}
