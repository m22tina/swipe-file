export type Candidate = {
  id: string;
  sourceId: string;
  sourceName: string;
  sourceType: "Company" | "Institute" | "Person";
  official: boolean;
  disciplines: string[];
  title: string;
  url: string;
  publishedAt: string | null;
  imageUrl: string | null;
  text: string;
};

export function normaliseUrl(u: string): string {
  try {
    const url = new URL(u);
    url.hash = "";
    for (const k of [...url.searchParams.keys()]) if (/^(utm_|ref$|source$|fbclid|gclid)/i.test(k)) url.searchParams.delete(k);
    url.host = url.host.replace(/^www\./, "");
    return url.toString().replace(/\/$/, "");
  } catch {
    return u;
  }
}

const STOP = new Set(["the", "a", "an", "and", "or", "of", "to", "in", "for", "on", "with", "is", "its", "at", "by", "from", "new", "how"]);

function tokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2 && !STOP.has(t)),
  );
}

export function titleSimilarity(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  if (!ta.size || !tb.size) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  return inter / (ta.size + tb.size - inter);
}

/** The better of two copies of the same news: the official source, then the longer text. */
function better(a: Candidate, b: Candidate): Candidate {
  if (a.official !== b.official) return a.official ? a : b;
  return b.text.length > a.text.length ? b : a;
}

/** Merges items with the same URL or a near-identical title. */
export function dedupe(items: Candidate[], threshold = 0.6): Candidate[] {
  const kept: Candidate[] = [];
  for (const item of items) {
    const key = normaliseUrl(item.url);
    const idx = kept.findIndex(
      (k) => normaliseUrl(k.url) === key || titleSimilarity(k.title, item.title) >= threshold,
    );
    if (idx === -1) kept.push(item);
    else kept[idx] = better(kept[idx], item);
  }
  return kept;
}
