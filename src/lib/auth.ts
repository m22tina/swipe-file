import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

export const SESSION_COOKIE = "swipe_session";
const SESSION_DAYS = 30;

function secret(purpose: string): string {
  // The signing secret is derived from the owner's password, so changing the
  // password signs everyone out.
  return createHmac("sha256", `swipe-file:${purpose}`).update(env().password).digest("hex");
}

function sign(value: string, purpose = "session"): string {
  return createHmac("sha256", secret(purpose)).update(value).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) {
    // Compare anyway so the time taken does not reveal the length.
    timingSafeEqual(ab, ab);
    return false;
  }
  return timingSafeEqual(ab, bb);
}

export function checkPassword(attempt: string): boolean {
  const pw = env().password;
  if (!pw) return false;
  // Hash both sides first so the comparison is always the same length.
  const h = (s: string) => createHmac("sha256", "swipe-file:compare").update(s).digest("hex");
  return safeEqual(h(attempt), h(pw));
}

export function createSessionToken(now = Date.now()): string {
  const expires = now + SESSION_DAYS * 86400000;
  const payload = String(expires);
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined, now = Date.now()): boolean {
  if (!token || !env().password) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  if (!safeEqual(sig, sign(payload))) return false;
  const expires = Number(payload);
  return Number.isFinite(expires) && expires > now;
}

export const sessionMaxAge = SESSION_DAYS * 86400;

/** Key that lets the app's own functions call the background collector. */
export function internalKey(): string {
  return sign("internal-collector", "internal");
}

export function verifyInternalKey(key: string | null): boolean {
  return Boolean(key && env().password && safeEqual(key, internalKey()));
}

// ---------- login rate limiting ----------

const attempts = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

/** Returns false when this client has failed too often in the last 15 minutes. */
export function loginAllowed(clientId: string, now = Date.now()): boolean {
  const a = attempts.get(clientId);
  if (!a || now - a.first > WINDOW_MS) return true;
  return a.count < MAX_ATTEMPTS;
}

export function recordFailedLogin(clientId: string, now = Date.now()) {
  const a = attempts.get(clientId);
  if (!a || now - a.first > WINDOW_MS) attempts.set(clientId, { count: 1, first: now });
  else a.count++;
}

export function clearFailedLogins(clientId: string) {
  attempts.delete(clientId);
}

/** Guards /api/import, which the owner's scheduled Claude task calls. */
export function verifyImportKey(key: string | null): boolean {
  const expected = env().importKey;
  if (!key || expected.length < 24) return false;
  const h = (v: string) => createHmac("sha256", "swipe-file:import").update(v).digest("hex");
  return safeEqual(h(key), h(expected));
}
