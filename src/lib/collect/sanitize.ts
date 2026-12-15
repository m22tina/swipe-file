import { parse } from "node-html-parser";

export const MAX_ARTICLE_CHARS = 6000;

/** Strips scripts, styles and markup, collapses whitespace and caps the length. */
export function toPlainText(html: string, max = MAX_ARTICLE_CHARS): string {
  const root = parse(html);
  root.querySelectorAll("script, style, noscript, iframe, svg, nav, header, footer, form, aside").forEach((n) => n.remove());
  const paragraphs = root.querySelectorAll("p, h1, h2, h3, li");
  const text = paragraphs.length
    ? paragraphs.map((p) => p.text.trim()).filter(Boolean).join("\n")
    : root.text;
  return cleanText(text, max);
}

export function cleanText(text: string, max = MAX_ARTICLE_CHARS): string {
  return text
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

/**
 * Wraps fetched text so Claude can tell it apart from instructions. Any
 * attempt inside the text to close the wrapper is neutralised.
 */
export function wrapUntrusted(id: string, text: string): string {
  const safe = text.replace(/<\/?\s*untrusted_article[^>]*>/gi, "[removed tag]");
  return `<untrusted_article id="${id}">\n${safe}\n</untrusted_article>`;
}
