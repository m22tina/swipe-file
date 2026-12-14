// One settings file for the whole app. Owners change their copy here (or,
// later, in the Settings screens) without touching the rest of the code.

export const DISCIPLINES = [
  "AI",
  "Marketing",
  "Paid media",
  "Social and creators",
  "Search and AI search",
  "CRM and email",
  "Customer experience",
  "Branding",
  "Design",
  "UX",
] as const;

export type Discipline = (typeof DISCIPLINES)[number];

export type SourceType = "Company" | "Institute" | "Person";

export type Source = {
  name: string;
  /** Home page of the source. The collector finds the RSS feed from here. */
  url: string;
  type: SourceType;
  disciplines: Discipline[];
};

// Starter source list, agreed on 15 December 2026.
// Each URL is checked, and its feed confirmed, when the collector is built.
export const STARTER_SOURCES: Source[] = [
  // AI
  { name: "Anthropic News", url: "https://www.anthropic.com/news", type: "Company", disciplines: ["AI"] },
  { name: "OpenAI blog", url: "https://openai.com/news", type: "Company", disciplines: ["AI", "Search and AI search"] },
  { name: "Google DeepMind", url: "https://deepmind.google/discover/blog", type: "Company", disciplines: ["AI"] },
  { name: "Google Gemini updates", url: "https://blog.google/products/gemini", type: "Company", disciplines: ["AI"] },
  { name: "Ethan Mollick (One Useful Thing)", url: "https://www.oneusefulthing.org", type: "Person", disciplines: ["AI"] },

  // Marketing and branding
  { name: "Marketing Week", url: "https://www.marketingweek.com", type: "Company", disciplines: ["Marketing", "Branding"] },
  { name: "The Drum", url: "https://www.thedrum.com", type: "Company", disciplines: ["Marketing", "Branding"] },
  { name: "Adweek", url: "https://www.adweek.com", type: "Company", disciplines: ["Marketing"] },
  { name: "Marketing Brew", url: "https://www.marketingbrew.com", type: "Company", disciplines: ["Marketing"] },
  { name: "Mark Ritson", url: "https://www.marketingweek.com/author/markritson", type: "Person", disciplines: ["Branding"] },
  { name: "Kantar", url: "https://www.kantar.com/inspiration", type: "Institute", disciplines: ["Branding"] },
  { name: "Ipsos", url: "https://www.ipsos.com/en/insights-hub", type: "Institute", disciplines: ["Branding"] },

  // Paid media
  { name: "Google Ads and Commerce Blog", url: "https://blog.google/products/ads-commerce", type: "Company", disciplines: ["Paid media"] },
  { name: "Meta for Business News", url: "https://www.facebook.com/business/news", type: "Company", disciplines: ["Paid media"] },
  { name: "Meta Newsroom", url: "https://about.fb.com/news", type: "Company", disciplines: ["Paid media", "Social and creators"] },
  { name: "Exchangewire", url: "https://www.exchangewire.com", type: "Company", disciplines: ["Paid media"] },
  { name: "Jon Loomer", url: "https://www.jonloomer.com", type: "Person", disciplines: ["Paid media"] },

  // Social and creators
  { name: "TikTok for Business blog", url: "https://www.tiktok.com/business/en/blog", type: "Company", disciplines: ["Social and creators", "Paid media"] },
  { name: "LinkedIn Marketing Blog", url: "https://www.linkedin.com/business/marketing/blog", type: "Company", disciplines: ["Social and creators", "Paid media"] },
  { name: "Social Media Today", url: "https://www.socialmediatoday.com", type: "Company", disciplines: ["Social and creators"] },

  // Search and AI search
  { name: "Google Search Central Blog", url: "https://developers.google.com/search/blog", type: "Company", disciplines: ["Search and AI search"] },
  { name: "Search Engine Land", url: "https://searchengineland.com", type: "Company", disciplines: ["Search and AI search", "Paid media"] },
  { name: "Search Engine Roundtable", url: "https://www.seroundtable.com", type: "Company", disciplines: ["Search and AI search", "Paid media"] },
  { name: "Rand Fishkin (SparkToro)", url: "https://sparktoro.com/blog", type: "Person", disciplines: ["Search and AI search"] },
  { name: "Lily Ray", url: "https://lilyraynyc.substack.com", type: "Person", disciplines: ["Search and AI search"] },
  { name: "Aleyda Solís", url: "https://www.aleydasolis.com", type: "Person", disciplines: ["Search and AI search"] },

  // CRM and email
  { name: "Zoho Campaigns blog", url: "https://www.zoho.com/campaigns/blog", type: "Company", disciplines: ["CRM and email"] },
  { name: "Salesforce research and newsroom", url: "https://www.salesforce.com/news", type: "Company", disciplines: ["CRM and email"] },
  { name: "HubSpot", url: "https://blog.hubspot.com", type: "Company", disciplines: ["CRM and email", "Marketing"] },
  { name: "Klaviyo", url: "https://www.klaviyo.com/blog", type: "Company", disciplines: ["CRM and email"] },
  { name: "Braze", url: "https://www.braze.com/resources/articles", type: "Company", disciplines: ["CRM and email"] },
  { name: "Omnisend", url: "https://www.omnisend.com/blog", type: "Company", disciplines: ["CRM and email"] },
  { name: "Litmus", url: "https://www.litmus.com/blog", type: "Company", disciplines: ["CRM and email", "Customer experience"] },
  { name: "Gmail sender guidelines", url: "https://support.google.com/a/answer/81126", type: "Company", disciplines: ["CRM and email"] },
  { name: "Yahoo sender best practices", url: "https://senders.yahooinc.com/best-practices", type: "Company", disciplines: ["CRM and email"] },

  // Customer experience
  { name: "Validity", url: "https://www.validity.com/blog", type: "Company", disciplines: ["Customer experience", "CRM and email"] },
  { name: "Zendesk", url: "https://www.zendesk.com/blog", type: "Company", disciplines: ["Customer experience"] },
  { name: "Intercom", url: "https://www.intercom.com/blog", type: "Company", disciplines: ["Customer experience"] },
  { name: "Forrester CX", url: "https://www.forrester.com/blogs/category/customer-experience-cx", type: "Institute", disciplines: ["Customer experience"] },

  // Design
  { name: "Figma", url: "https://www.figma.com/blog", type: "Company", disciplines: ["Design"] },
  { name: "Adobe", url: "https://blog.adobe.com", type: "Company", disciplines: ["Design"] },
  { name: "Canva", url: "https://www.canva.com/newsroom", type: "Company", disciplines: ["Design"] },
  { name: "Framer", url: "https://www.framer.com/updates", type: "Company", disciplines: ["Design"] },

  // UX
  { name: "Nielsen Norman Group", url: "https://www.nngroup.com/articles", type: "Institute", disciplines: ["UX"] },
  { name: "Baymard Institute", url: "https://baymard.com/blog", type: "Institute", disciplines: ["UX"] },
];

export const COLLECTION = {
  /** Wednesday at 06:00 UTC. */
  cron: "0 6 * * 3",
  minCards: 20,
  maxCards: 30,
  lookbackDays: 7,
};
