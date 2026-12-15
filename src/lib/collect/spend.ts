import { addSpend, getSpend } from "../store";

/** US dollars per million tokens: [input, output]. Unknown models use a cautious high price. */
const PRICES: Record<string, [number, number]> = {
  "claude-opus-5-5": [4, 20],
  "claude-sonnet-5-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
};
const FALLBACK_PRICE: [number, number] = [10, 50];

export function priceFor(model: string): [number, number] {
  return PRICES[model] ?? FALLBACK_PRICE;
}

/** Rough token count: about four characters a token. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function costUsd(model: string, inputTokens: number, outputTokens: number): number {
  const [i, o] = priceFor(model);
  return (inputTokens * i + outputTokens * o) / 1_000_000;
}

export class BudgetExceededError extends Error {
  constructor(
    public spent: number,
    public budget: number,
  ) {
    super(`Monthly Claude budget reached ($${spent.toFixed(2)} of $${budget.toFixed(2)})`);
  }
}

/** Throws before a call that would take the month past the owner's budget. */
export async function assertWithinBudget(estimatedUsd: number, budgetUsd: number) {
  const { usd } = await getSpend();
  if (budgetUsd <= 0 || usd + estimatedUsd > budgetUsd) throw new BudgetExceededError(usd, budgetUsd);
}

export async function recordSpend(usd: number) {
  return addSpend(usd);
}
