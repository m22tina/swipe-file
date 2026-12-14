# The Swipe File

A free, self-hosted web app for marketing directors. Every Wednesday it collects the week's official news across ten disciplines (AI, marketing, paid media, social and creators, search and AI search, CRM and email, customer experience, branding, design and UX) and turns it into 20 to 30 cards. Each card has a key takeaway, a talking point and a line on why it matters for your team. You triage each card with three buttons: save and share, explore later, or ignore.

Working name. Status: early build.

## How it works

Each person runs their own copy, with their own accounts and their own Claude API key. Nobody else sees your data or pays for your usage.

| Piece | Role | Needed? |
| --- | --- | --- |
| GitHub | Holds your copy of the code | Required |
| Netlify | Hosts the app, stores your cards in Netlify Blobs, and runs the Wednesday collection | Required (free plan) |
| Anthropic | Claude writes the takeaways and talking points | Required (pay as you go) |
| Resend | Sends the Friday digest email | Optional |

## Settings

Disciplines, the starter source list and the collection schedule live in `src/config/settings.ts`. Your keys and password go in environment variables, listed in `.env.example`.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

## Deploy

A one-click Deploy to Netlify button and a step-by-step setup guide will be added before the app is shared.
