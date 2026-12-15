// Fills the local store with sample cards so the interface can be tried
// without running a collection. Run with: npx tsx scripts/seed-demo.ts
import { saveCard, setWeek, setTriage } from "../src/lib/store";
import { isoWeekKey } from "../src/lib/week";
import type { Card } from "../src/lib/types";

const week = isoWeekKey();
const now = new Date().toISOString();
const samples: Omit<Card, "id" | "rank" | "weekKey" | "createdAt">[] = [
  { title: "Claude.ai adds an Explore section", url: "https://www.anthropic.com/news", sourceName: "Anthropic News", sourceType: "Company", official: true, discipline: "AI", publishedAt: now, imageUrl: null, takeaway: "Claude.ai now has an Explore section where people browse shared projects and prompts.", whyItMatters: "Teams can copy working setups instead of starting every AI workflow from a blank page.", talkingPoint: "Discovery inside AI tools is becoming as important as the model behind them.", contentType: "product update" },
  { title: "AI Mode ads come to Performance Max", url: "https://blog.google/products/ads-commerce", sourceName: "Google Ads and Commerce Blog", sourceType: "Company", official: true, discipline: "Paid media", publishedAt: now, imageUrl: null, takeaway: "Performance Max campaigns can now show ads inside Google's AI Mode answers in the US.", whyItMatters: "Budgets may shift toward AI answers, so reporting needs a view of where these ads appear.", talkingPoint: "Search ads are moving into the answer itself, not just around it.", contentType: "product update" },
  { title: "Gmail tightens bulk sender rules", url: "https://support.google.com/a/answer/81126", sourceName: "Gmail sender guidelines", sourceType: "Company", official: true, discipline: "CRM and email", publishedAt: now, imageUrl: null, takeaway: "Gmail will reject more mail from bulk senders without one-click unsubscribe from February.", whyItMatters: "Email teams should audit unsubscribe headers before the next big campaign send.", talkingPoint: "Deliverability is now a compliance task as much as a creative one.", contentType: "policy change" },
  { title: "Users scan, they do not read", url: "https://www.nngroup.com/articles", sourceName: "Nielsen Norman Group", sourceType: "Institute", official: true, discipline: "UX", publishedAt: now, imageUrl: null, takeaway: "New eye-tracking work shows people read about a fifth of the words on a typical page.", whyItMatters: "Landing pages should front-load the offer in headings rather than in body copy.", talkingPoint: "If the heading does not sell it, the paragraph will not either.", contentType: "research" },
  { title: "Threads opens ads to all advertisers", url: "https://www.socialmediatoday.com", sourceName: "Social Media Today", sourceType: "Company", official: false, discipline: "Social and creators", publishedAt: now, imageUrl: null, takeaway: "Meta has opened Threads ads to every advertiser worldwide, with image and video formats.", whyItMatters: "There is a new placement to test while costs are still low and competition is thin.", talkingPoint: "Early ad inventory is cheapest before everyone else turns it on.", contentType: "product update" },
  { title: "Distinctive assets beat rebrands", url: "https://www.marketingweek.com", sourceName: "Mark Ritson", sourceType: "Person", official: false, discipline: "Branding", publishedAt: now, imageUrl: null, takeaway: "Ritson argues most rebrands throw away years of recognition for very little gain.", whyItMatters: "Before approving a refresh, measure which brand assets customers already recognise.", talkingPoint: "Consistency is boring to us and invisible to nobody.", contentType: "opinion" },
];
(async () => {
  const ids: string[] = [];
  for (const [i, s] of samples.entries()) {
    const id = `demo${i}`;
    ids.push(id);
    await saveCard({ ...s, id, rank: i + 1, weekKey: week, createdAt: now });
  }
  await setWeek(week, ids);
  await setTriage("demo3", "saved");
  console.log(`Seeded ${ids.length} demo cards into ${week}`);
})();
