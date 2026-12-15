/** Default model for writing cards. Owners can override it with CLAUDE_MODEL. */
export const DEFAULT_MODEL = "claude-opus-5-5";

export function env() {
  const budget = Number(process.env.MONTHLY_CLAUDE_BUDGET_USD);
  return {
    anthropicKey: process.env.ANTHROPIC_API_KEY ?? "",
    password: process.env.APP_PASSWORD ?? "",
    monthlyBudgetUsd: Number.isFinite(budget) && budget > 0 ? budget : 0,
    model: process.env.CLAUDE_MODEL || DEFAULT_MODEL,
    resendKey: process.env.RESEND_API_KEY ?? "",
    digestTo: process.env.DIGEST_TO_EMAIL ?? "",
    digestFrom: process.env.DIGEST_FROM_EMAIL || "The Swipe File <onboarding@resend.dev>",
  };
}

export type SetupCheck = { key: string; label: string; ok: boolean; required: boolean };

export function setupChecks(): SetupCheck[] {
  const e = env();
  return [
    { key: "ANTHROPIC_API_KEY", label: "Claude API key", ok: Boolean(e.anthropicKey), required: true },
    { key: "APP_PASSWORD", label: "App password", ok: e.password.length >= 8, required: true },
    { key: "MONTHLY_CLAUDE_BUDGET_USD", label: "Monthly Claude budget", ok: e.monthlyBudgetUsd > 0, required: true },
    { key: "RESEND_API_KEY", label: "Resend key (only for the Friday digest)", ok: Boolean(e.resendKey), required: false },
    { key: "DIGEST_TO_EMAIL", label: "Digest email address (only for the Friday digest)", ok: Boolean(e.digestTo), required: false },
  ];
}

export function setupComplete(): boolean {
  return setupChecks().every((c) => !c.required || c.ok);
}

export function digestAvailable(): boolean {
  const e = env();
  return Boolean(e.resendKey && e.digestTo);
}
