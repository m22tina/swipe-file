/** Default model for writing cards. Owners can override it with CLAUDE_MODEL. */
export const DEFAULT_MODEL = "claude-opus-5-5";

export function env() {
  const budget = Number(process.env.MONTHLY_CLAUDE_BUDGET_USD);
  return {
    anthropicKey: process.env.ANTHROPIC_API_KEY ?? "",
    password: process.env.APP_PASSWORD ?? "",
    monthlyBudgetUsd: Number.isFinite(budget) && budget > 0 ? budget : 0,
    model: process.env.CLAUDE_MODEL || DEFAULT_MODEL,
    importKey: process.env.IMPORT_KEY ?? "",
    resendKey: process.env.RESEND_API_KEY ?? "",
    digestTo: process.env.DIGEST_TO_EMAIL ?? "",
    digestFrom: process.env.DIGEST_FROM_EMAIL || "The Swipe File <onboarding@resend.dev>",
  };
}

export type SetupCheck = { key: string; label: string; ok: boolean; required: boolean };

/**
 * Who writes the cards. "api" calls the Claude API from the app (paid per use).
 * "import" means a scheduled Claude task on the owner's own plan writes them
 * and sends them in through /api/import, so the app needs no Claude key.
 */
export function writerMode(): "api" | "import" | "none" {
  const e = env();
  // An import key wins. Netlify's AI Gateway can inject its own ANTHROPIC_API_KEY,
  // which would otherwise switch the app to paid calls the owner did not choose.
  if (e.importKey.length >= 24) return "import";
  if (e.anthropicKey) return "api";
  return "none";
}

export function setupChecks(): SetupCheck[] {
  const e = env();
  const mode = writerMode();
  return [
    { key: "APP_PASSWORD", label: "App password", ok: e.password.length >= 8, required: true },
    {
      key: "ANTHROPIC_API_KEY or IMPORT_KEY",
      label: "Card writer: a Claude API key, or an import key (at least 24 characters) for a scheduled Claude task",
      ok: mode !== "none",
      required: true,
    },
    ...(e.importKey && e.importKey.length < 24
      ? [{ key: "IMPORT_KEY", label: "Import key is too short: use at least 24 characters", ok: false, required: true }]
      : []),
    {
      key: "MONTHLY_CLAUDE_BUDGET_USD",
      label: "Monthly Claude budget (only when using a Claude API key)",
      ok: mode !== "api" || e.monthlyBudgetUsd > 0,
      required: mode === "api",
    },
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
