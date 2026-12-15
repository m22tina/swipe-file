import { XMLParser } from "fast-xml-parser";
import { parse } from "node-html-parser";
import { toPlainText, cleanText } from "./sanitize";

const UA = "TheSwipeFile/1.0 (+self-hosted news reader)";

export async function fetchText(url: string, timeoutMs = 12000): Promise<string> {
  const res = await fetch(url, {
    headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,application/rss+xml,application/atom+xml,application/xml;q=0.9,*/*;q=0.8" },
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
  const text = await res.text();
  return text.slice(0, 2_000_000);
}

export type FeedItem = { title: string; url: string; publishedAt: string | null; summary: string };

const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", processEntities: true });

function asArray<T>(v: T | T[] | undefined): T[] {
  return v === undefined ? [] : Array.isArray(v) ? v : [v];
}

function str(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (typeof v === "object" && "#text" in (v as Record<string, unknown>)) return String((v as Record<string, unknown>)["#text"]);
  return "";
}

function toIso(d: string): string | null {
  const t = Date.parse(d);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

export function looksLikeFeed(body: string): boolean {
  const head = body.slice(0, 600).toLowerCase();
  return head.includes("<rss") || head.includes("<feed") || head.includes("<rdf:rdf");
}

export function parseFeed(body: string, base: string): FeedItem[] {
  const doc = xml.parse(body);
  const items: FeedItem[] = [];
  const rssItems = asArray(doc?.rss?.channel?.item ?? doc?.["rdf:RDF"]?.item);
  for (const it of rssItems) {
    const link = str(it.link) || str(it.guid);
    if (!link) continue;
    items.push({
      title: cleanText(str(it.title), 300),
      url: new URL(link, base).toString(),
      publishedAt: toIso(str(it.pubDate) || str(it["dc:date"])),
      summary: cleanText(str(it["content:encoded"]) || str(it.description), 3000),
    });
  }
  for (const it of asArray(doc?.feed?.entry)) {
    const links = asArray(it.link);
    const alt = links.find((l: Record<string, string>) => !l["@_rel"] || l["@_rel"] === "alternate") ?? links[0];
    const href = alt?.["@_href"];
    if (!href) continue;
    items.push({
      title: cleanText(str(it.title), 300),
      url: new URL(href, base).toString(),
      publishedAt: toIso(str(it.published) || str(it.updated)),
      summary: cleanText(str(it.content) || str(it.summary), 3000),
    });
  }
  return items;
}

const COMMON_FEED_PATHS = ["feed", "rss", "feed.xml", "rss.xml", "atom.xml", "index.xml", "feed/"];

/** Finds a source's RSS or Atom feed from its home page, or returns null. */
export async function discoverFeed(pageUrl: string): Promise<string | null> {
  try {
    const html = await fetchText(pageUrl);
    if (looksLikeFeed(html)) return pageUrl;
    const root = parse(html);
    const link = root
      .querySelectorAll('link[rel="alternate"]')
      .find((l) => /rss|atom/i.test(l.getAttribute("type") ?? ""));
    const href = link?.getAttribute("href");
    if (href) return new URL(href, pageUrl).toString();
  } catch {
    // fall through to common paths
  }
  const base = pageUrl.endsWith("/") ? pageUrl : pageUrl + "/";
  const origin = new URL(pageUrl).origin + "/";
  const candidates = [...new Set([...COMMON_FEED_PATHS.map((p) => new URL(p, base).toString()), ...["feed", "rss", "feed/rss/", "rss.xml", "feed.xml"].map((p) => new URL(p, origin).toString())])];
  for (const candidate of candidates) {
    try {
      const body = await fetchText(candidate, 6000);
      if (looksLikeFeed(body)) return candidate;
    } catch {
      // try the next path
    }
  }
  return null;
}

/** When a source has no feed, pick likely article links from its page. */
export function articleLinks(html: string, pageUrl: string, limit = 15): string[] {
  const root = parse(html);
  const host = new URL(pageUrl).host;
  const basePath = new URL(pageUrl).pathname.replace(/\/$/, "");
  const seen = new Set<string>();
  for (const a of root.querySelectorAll("a[href]")) {
    try {
      const u = new URL(a.getAttribute("href")!, pageUrl);
      u.hash = "";
      if (u.host !== host) continue;
      const p = u.pathname.replace(/\/$/, "");
      if (p === basePath || p.split("/").filter(Boolean).length < 2) continue;
      if (/\/(tag|tags|category|author|page|search|login|signup)\b/i.test(p)) continue;
      if (a.text.trim().length < 20) continue;
      seen.add(u.toString());
      if (seen.size >= limit) break;
    } catch {
      // ignore malformed links
    }
  }
  return [...seen];
}

export type Article = { title: string; imageUrl: string | null; publishedAt: string | null; text: string };

export function extractArticle(html: string, url: string): Article {
  const root = parse(html);
  const meta = (sel: string) => root.querySelector(sel)?.getAttribute("content") ?? "";
  const image = meta('meta[property="og:image"]') || meta('meta[name="twitter:image"]');
  const published =
    meta('meta[property="article:published_time"]') ||
    meta('meta[name="date"]') ||
    root.querySelector("time[datetime]")?.getAttribute("datetime") ||
    "";
  const title = meta('meta[property="og:title"]') || root.querySelector("title")?.text || "";
  let imageUrl: string | null = null;
  try {
    imageUrl = image ? new URL(image, url).toString() : null;
  } catch {
    imageUrl = null;
  }
  return {
    title: cleanText(title, 300),
    imageUrl: imageUrl && imageUrl.startsWith("https://") ? imageUrl : null,
    publishedAt: published ? toIso(published) : null,
    text: toPlainText(html),
  };
}
