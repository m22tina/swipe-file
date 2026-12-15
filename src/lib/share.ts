import type { Card } from "./types";

/** A card as clean Markdown, for copying into any tool. */
export function cardMarkdown(c: Card): string {
  return [
    `**${c.takeaway}**`,
    "",
    `*Why it matters for your team:* ${c.whyItMatters}`,
    "",
    `*Talking point:* ${c.talkingPoint}`,
    "",
    `Source: [${c.sourceName}](${c.url}), ${c.discipline}`,
  ].join("\n");
}

export function cardPlainText(c: Card): string {
  return [
    c.takeaway,
    "",
    `Why it matters for your team: ${c.whyItMatters}`,
    "",
    `Talking point: ${c.talkingPoint}`,
    "",
    `Source: ${c.sourceName} (${c.discipline})`,
    c.url,
  ].join("\n");
}

/** A mailto: link with the card already written in. Needs no email service. */
export function cardMailto(c: Card): string {
  const subject = encodeURIComponent(c.title || c.takeaway);
  const body = encodeURIComponent(cardPlainText(c));
  return `mailto:?subject=${subject}&body=${body}`;
}

/** The JSON a webhook receives, which suits Zapier and Make. */
export function cardWebhookPayload(c: Card) {
  return {
    event: "card.shared",
    sharedAt: new Date().toISOString(),
    card: {
      id: c.id,
      title: c.title,
      url: c.url,
      source: c.sourceName,
      sourceType: c.sourceType,
      discipline: c.discipline,
      publishedAt: c.publishedAt,
      takeaway: c.takeaway,
      whyItMatters: c.whyItMatters,
      talkingPoint: c.talkingPoint,
      imageUrl: c.imageUrl,
      markdown: cardMarkdown(c),
    },
  };
}
