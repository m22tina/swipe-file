# Set up your own Swipe File

This guide takes about 20 minutes. You do not need to write any code. At the end you will have your own private copy of The Swipe File at a web address only you know, protected by your own password.

## What you need

| Account | What it is for | Cost |
| --- | --- | --- |
| GitHub | Holds your copy of the code | Free |
| Netlify | Runs the app and stores your cards | Free plan is enough |
| Anthropic (Claude) | Writes the takeaways and talking points | Pay as you go, a few dollars a month |
| Resend (optional) | Sends the Friday digest email | Free plan is enough |

## Step 1: Create the accounts

1. Create a free account at **github.com** if you do not have one.
2. Create a free account at **netlify.com**. Choose "Sign up with GitHub" so the two are connected.
3. Create an account at **platform.claude.com** (Anthropic's developer console, separate from the Claude chat app). Add a payment card under Billing and buy a small amount of credit, such as $10.

## Step 2: Get your Claude API key

1. In platform.claude.com, open **API keys** and press **Create key**.
2. Name it "Swipe File" and copy the key. It starts with `sk-ant-`.
3. Keep it somewhere safe for the next step. Anyone with this key can spend your credit, so never paste it into a chat, an email or a document you share.

Tip: in the console you can also set a monthly spend limit on the whole account. That is a second safety net on top of the app's own budget.

## Step 3: Deploy

1. Press the **Deploy to Netlify** button in the README.
2. Netlify asks you to connect GitHub and name your copy of the repository. Keep the suggested name.
3. Fill in the three boxes:
   - **ANTHROPIC_API_KEY**: the key from step 2.
   - **APP_PASSWORD**: a password of at least 8 characters. You type it to open the app.
   - **MONTHLY_CLAUDE_BUDGET_USD**: the most the app may spend on Claude in a month. `10` covers the default settings with room to spare.
4. Press **Deploy**. The first build takes two to four minutes.
5. When it finishes, Netlify shows your site address, something like `https://your-name-swipe-file.netlify.app`. Bookmark it.

## Step 4: Get your first cards

1. Open your site address and sign in with your password.
2. You will see a short checklist. Every required line should say **Set**. If one says **Missing**, go to Netlify, open your site, then **Site configuration > Environment variables**, add the value, and press **Deploys > Trigger deploy**.
3. Press **Test key** to check that Claude answers.
4. Press **Run now**. The first collection takes 5 to 12 minutes, while the app reads 45 sources and writes the cards. You can close the tab and come back.

From then on, the app collects new cards by itself every **Wednesday at 06:00 UTC**.

## Step 5: Make it yours

Open **Settings**:

- **General**: switch off disciplines you do not need, add webhooks to send saved cards to Zapier, Make or n8n, and see what Claude has cost this month.
- **Sources**: switch sources on or off, add your own, and press **Test** to check a source can be read. The app reads blogs and news pages; it cannot read posts on X or LinkedIn.
- **Appearance**: pick one of four styles and fine-tune colours, fonts, corners and spacing.

## The free option: let a scheduled Claude task write the cards

If you already pay for a Claude plan, you can skip the Claude API key and its bill.

1. Leave `ANTHROPIC_API_KEY` and `MONTHLY_CLAUDE_BUDGET_USD` empty in Netlify.
2. Add `IMPORT_KEY`: a long random string of at least 24 characters. Treat it like a password.
3. Every Wednesday at 06:00 UTC the app still collects the week's articles for free, and the This week page shows "waiting for your Claude task".
4. A scheduled Claude task, set up once, runs shortly after. It reads the articles from `/api/import`, writes the cards on your plan, and sends them back to the same address with the import key.

The task uses part of your plan's usage each week instead of API credit.

## Optional: the Friday digest

The digest is an email every Friday at 08:00 UTC with the cards you saved that week and everything still waiting in To analyse.

1. Create a free account at **resend.com** and create an API key.
2. In Netlify, add two environment variables: `RESEND_API_KEY` (the key) and `DIGEST_TO_EMAIL` (your email address). Then trigger a new deploy.
3. In the app, open **Settings > General**, turn the digest on and press **Send a test digest**.

Without your own domain, Resend can only send to the email address you signed up to Resend with, so use that address for `DIGEST_TO_EMAIL`.

## What it costs

- **Netlify**: free. A weekly collection and normal daily use sit well inside the free plan.
- **Claude**: an estimated $1 to $2 a week with the default model and 45 sources, so roughly $4 to $8 a month. The real figure shows in Settings after the first run. The app stops before it passes your monthly budget and tells you on the This week page. To spend less, add `CLAUDE_MODEL=claude-sonnet-5-5` in Netlify.
- **Resend**: free for one email a week.

## If something goes wrong

- **"The last run stopped at your monthly Claude budget"**: raise `MONTHLY_CLAUDE_BUDGET_USD` in Netlify, or wait for next month.
- **A source shows an error**: some sites block automated readers. Switch it off, or edit it and point it at the site's blog or RSS feed address.
- **You forgot your password**: change `APP_PASSWORD` in Netlify and redeploy. Changing it signs out every browser.
