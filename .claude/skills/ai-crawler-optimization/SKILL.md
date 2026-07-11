---
name: ai-crawler-optimization
description: "Configure sites so AI retrieval crawlers (ChatGPT-User, GPTBot, ClaudeBot, PerplexityBot, CCBot, Google-Extended, anthropic-ai) can actually index them. Use when: onboarding a new client site, auditing why a client isn't appearing in Perplexity / ChatGPT Search, a client says 'we don't want Google training on us — but we do want Perplexity visibility', setting up robots.txt, switching a site to JS-heavy rendering, after the SEMrush / Cloudflare AI-crawler report, or when the founder asks 'are we letting the bots in'. Generates robots.txt directives + verifies content is server-rendered for JS-blind AI crawlers."
metadata:
  version: 1.0.0
  category: seo
  source_upgrade: a178534d-c0e9-4c20-a82c-690983cc2aad
---

# AI Crawler Optimization

AI retrieval crawlers now outpace Googlebot 3.6:1 on request volume (133k vs 37k requests on a 69-site dataset, 55-day window per Cloudflare radar). Most of those hits get 4xx'd because sites ship client-rendered SPAs that AI crawlers can't read. This skill fixes the two levers that actually matter:

1. **robots.txt** — per-crawler allow/deny, separate from Google's training
2. **Server-rendered HTML** — verify AI crawlers see content, not an empty `<div id="root">`

## The AI crawler taxonomy

| User-agent | Owner | Purpose | JS? | Training? |
| :--- | :--- | :--- | :--- | :--- |
| `ChatGPT-User` | OpenAI | Real-time ChatGPT search answers | No | No |
| `GPTBot` | OpenAI | Training data collection | No | Yes |
| `OAI-SearchBot` | OpenAI | Search indexing (distinct from ChatGPT-User) | No | No |
| `ClaudeBot` | Anthropic | Claude real-time + training mix | No | Sometimes |
| `anthropic-ai` | Anthropic | Legacy token, still honored | No | Sometimes |
| `PerplexityBot` | Perplexity | Real-time retrieval | No | No |
| `Perplexity-User` | Perplexity | Per-query fetching (honors robots opt-out? No — informational only) | No | No |
| `CCBot` | Common Crawl | Training dataset used by many orgs | No | Yes |
| `Google-Extended` | Google | Opt-out control for Gemini training (does NOT affect Search) | Yes | Yes |
| `GoogleOther` | Google | Misc non-Search Google crawlers | Yes | Mixed |
| `Amazonbot` | Amazon | Alexa + Amazon AI | No | Unclear |
| `Applebot-Extended` | Apple | Apple AI training opt-out | No | Yes |
| `Bytespider` | ByteDance | TikTok / Doubao AI | No | Yes |
| `meta-externalagent` | Meta | Meta AI training | No | Yes |

### Acme default policy

For Acme + client marketing sites (we WANT AI citations):
- **Allow**: ChatGPT-User, OAI-SearchBot, ClaudeBot, anthropic-ai, PerplexityBot, Perplexity-User, Google-Extended
- **Block**: GPTBot, CCBot, Bytespider, meta-externalagent, Applebot-Extended (training-only; no citation benefit, just free training data)
- **Amazonbot, GoogleOther**: allow (low risk, possible upside)

Logic: allow the crawlers that cite us, block the ones that only train on us without attribution.

If a client says "I don't want any AI training on my site" — flip everything to Disallow except the retrieval-only crawlers (ChatGPT-User, OAI-SearchBot, PerplexityBot, Perplexity-User).

## Procedure

### Step 1 — Generate robots.txt additions

```bash
npx tsx scripts/seo/ai-crawler-robots.ts --policy default > /tmp/ai-robots.txt
npx tsx scripts/seo/ai-crawler-robots.ts --policy no-training > /tmp/ai-robots.txt
```

Merge the output into the client's existing robots.txt. Do NOT replace their existing rules; append after.

### Step 2 — Verify server-rendered content for AI crawlers

```bash
npx tsx scripts/seo/ai-crawler-robots.ts --check https://client.com
```

Fetches the URL with each AI crawler's user-agent (no JS), extracts visible text length, and warns if under 200 words (likely client-rendered shell).

Expected output:
```
https://client.com
  ChatGPT-User    : 1,847 words visible  OK
  GPTBot          : 1,847 words visible  OK
  ClaudeBot       : 1,847 words visible  OK
  PerplexityBot   : 1,847 words visible  OK
  Google-Extended : 1,847 words visible  OK
```

If any crawler sees <200 words, the site is client-rendered for that bot. Fix options:
- Next.js: convert client components to Server Components for top-of-fold content
- Astro: keep `client:*` directives off the critical path
- Vite SPA: add `vite-plugin-ssr` / `vite-ssg` for prerendering
- Cannot change renderer? Add a `noscript` fallback with the article body

### Step 3 — Monitor crawler activity

For clients with server log access (Cloudflare, Vercel Analytics with logs, Netlify Analytics):

1. Filter access logs for AI crawler user-agents (use the taxonomy table above)
2. Track: request count per bot per week, response codes, URL patterns hit
3. Alert on: sudden 4xx spikes (URL pattern they expect no longer exists), bot traffic drop (probably blocked unintentionally at CDN)

This is essentially the "AI crawler analytics" play from the upgrade proposal.

### Step 4 — Annual audit

Once a year, re-run steps 1-3 for all client sites. New AI crawlers appear frequently (Bytespider, Applebot-Extended, meta-externalagent are all 2024+ additions). Update the taxonomy table above when a new one shows up in client logs.

## Integration with other skills

- `semantic-search-readiness` — the "server-rendered" dimension of that audit answers the same question as Step 2 here, for the default user-agent. This skill extends the check to AI-specific user-agents.
- `bing-indexnow-aeo` — submission happens via IndexNow; this skill controls what the crawlers see when they arrive.
- `ai-seo` — the content-level optimization layer. This skill is the access-level layer.
- `geo-monitoring` — measures output (are we cited?). This skill measures input (are we crawlable?).

## References

- [scripts/seo/ai-crawler-robots.ts](../../scripts/seo/ai-crawler-robots.ts) — robots.txt generator + server-render checker
- Spec refs: https://platform.openai.com/docs/bots, https://darkvisitors.com (crawler catalog), https://developers.google.com/search/docs/crawling-indexing/overview-google-crawlers

## Iron law

> **Allow citation crawlers, block training-only crawlers, verify server-render for every client at onboarding.** A client site that loads content via JS is invisible to 90% of AI crawlers — that is a one-time fix that pays back every single AI-driven visit.
