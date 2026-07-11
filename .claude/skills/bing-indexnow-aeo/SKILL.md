---
name: bing-indexnow-aeo
description: "Accelerate non-Google AI answer-engine visibility (Perplexity, ChatGPT with Search, Copilot, Claude with Brave) by submitting fresh URLs via Bing's IndexNow protocol and actively managing off-site mentions on Reddit, Quora, G2, Trustpilot, and YouTube. Use when: publishing a new blog post or landing page, adding a client site, getting a GSC low-indexation alert, running a zero-click / AEO audit, setting up a new client, seeing a drop in AI citations, asking 'how do I get into Perplexity / ChatGPT answers', or monitoring review platforms where answer engines pull from. Complements ai-seo (on-site) by handling the off-site + Bing submission layer."
metadata:
  version: 1.0.0
  category: seo
  source_upgrade: d598d6ab-e1c3-4a9c-9245-aec4858180d3
---

# Bing IndexNow & Off-Site AEO Management

Google AI Overviews get most of the airtime, but Bing is the distribution backbone for the other answer engines — Perplexity, ChatGPT Search, Copilot, and (via Brave) Claude. IndexNow is the one lever that makes Bing indexation nearly instant. Off-site AEO is the other — because answer engines weight Reddit, Quora, G2, Trustpilot, and YouTube far more than Google ever did.

## Part A — IndexNow (instant Bing submission)

### When to submit

- Immediately after publishing a blog post or landing page on Acme or a client site
- After updating a page that changes the SERP-visible content (title, intro, FAQ)
- When a sitemap lists URLs you know aren't yet indexed on Bing (check `site:domain.com` on bing.com)
- Weekly batch of all new URLs from the last 7 days (cron)
- After a redesign / URL migration — submit every new URL + every old URL (so Bing updates the canonical)

### One-time setup per domain

IndexNow requires a key file on the host to prove ownership.

1. Generate a 32-char hex key:
   ```bash
   node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
   ```
2. Save the key in an env var for the project: `INDEXNOW_KEY_<DOMAIN_SLUG>=abc123...`
3. Publish the key at `https://<domain>/<key>.txt` — the file's only content is the key itself (no quotes, no newline at end is fine). For Vercel/Next.js: put it in `public/<key>.txt`. For Astro: in `public/<key>.txt`. For a static Vite build: `public/<key>.txt`.
4. Deploy. Verify the file loads: `curl https://<domain>/<key>.txt` should return just the key.

Domains currently onboarded (track here):

| Domain | Key location | Env var |
| :--- | :--- | :--- |
| example.com | `/INDEXNOW_KEY.txt` (to be generated) | `INDEXNOW_KEY_AIP` |
| *(add client domains as they onboard)* | | |

### Submit URLs

```bash
npx tsx scripts/seo/indexnow-submit.ts \
  --host example.com \
  --key $INDEXNOW_KEY_AIP \
  --urls "https://example.com/blog/post-1,https://example.com/blog/post-2"
```

Or submit from a sitemap (reads and filters URLs updated in the last N days):

```bash
npx tsx scripts/seo/indexnow-submit.ts \
  --host example.com \
  --key $INDEXNOW_KEY_AIP \
  --sitemap https://example.com/sitemap.xml \
  --since 7
```

Flags:
- `--host` — bare hostname (no scheme)
- `--key` — your IndexNow key
- `--urls` — comma-separated list (alternative to sitemap)
- `--sitemap` — sitemap URL to read
- `--since <days>` — only submit URLs with `<lastmod>` within N days
- `--engine <indexnow|bing|yandex>` — default is `indexnow` (the shared gateway); `bing` posts directly to `www.bing.com/indexnow`
- `--dry-run` — print what would be submitted without hitting the API

Response handling:
- HTTP 200 or 202 → submitted successfully
- 400 → bad request (check the payload fields the script logs)
- 403 → key file not reachable at `<key>.txt` on the host
- 422 → URL host doesn't match the declared host (catch for subdomain/apex mismatches)
- 429 → rate limited (script backs off; try again in an hour)

### Wire into the article-generator

Add a post-publish hook to `src/workflows/article-generator/` that calls the script with the published URL. This closes the loop: publish → submit → Bing indexes within minutes.

## Part B — Off-Site AEO Monitoring

Answer engines cite Reddit, Quora, G2, Trustpilot, and YouTube heavily. You can't buy your way in, but you can earn placement by:

1. **Being present** on each platform with a non-spammy, value-first profile
2. **Finding the threads where your client keywords come up** and giving a genuinely helpful answer
3. **Watching for negative mentions** and engaging constructively
4. **Adding your client to the comparison / review pages** on G2 and Trustpilot

### Daily / weekly monitoring

Use the existing `geo-monitoring` skill for Perplexity/ChatGPT/Gemini citation checks. This skill adds the *input side*: where answer engines pick up signals.

Monitoring targets per client:

| Platform | Frequency | Query pattern |
| :--- | :--- | :--- |
| Reddit | weekly | `site:reddit.com <client vertical> <client city>` — look at subreddit-specific threads (r/Edmonton, r/personalfinance, etc.) |
| Quora | weekly | `site:quora.com <client service>` + "best X in <city>" |
| G2 | monthly | `<client competitor> alternatives` — add client to comparison pages |
| Trustpilot | weekly | Direct brand search; monitor review velocity |
| YouTube | weekly | Comments on `<client vertical> <city>` videos |
| LinkedIn | weekly | Engagement on founder / the founder's posts about the vertical |

### Action playbook per platform

**Reddit:** Build a real account (6+ months old, non-zero karma on non-promotional posts) before engaging on client vertical. When someone asks "who's the best dryer vent cleaner in Sherwood Park?" — recommend client honestly, disclose if relevant, share the client's answer-first blog post as a link. This is how Perplexity picks up client name.

**Quora:** Same pattern. Create long-form answers (300-800 words) that answer the question thoroughly AND reference the client when genuinely relevant. Answer engines pull long, on-topic answers over short promotional ones.

**G2 / Trustpilot:** The existence of a profile matters. Make sure client has:
- A claimed G2 profile with 3-5 recent reviews
- A claimed Trustpilot profile
- Listings on any vertical-specific review site (HomeStars for trades in Canada, Yelp for consumer services, Clutch for B2B services)

**YouTube:** Comment on top-ranking videos in the vertical with genuinely helpful comments. Don't link client. Just be present.

### Sentiment triage with Gemini

When the monitoring script returns mentions, pipe each one through a quick Gemini prompt:

```
Classify this mention: POSITIVE | NEUTRAL | NEGATIVE | OPPORTUNITY.
OPPORTUNITY = asker is looking for the service the client provides and hasn't been answered yet.
Return one word.
```

Opportunities → immediate engagement. Negatives → draft a constructive reply and route to the founder for approval. Positives → amplify (thank the commenter, share to client's socials).

## Iron law

> **Publish → submit to IndexNow within 5 minutes.** Not a daily batch, not end-of-week. The whole point of IndexNow is instant. Any lag between publish and submit is lost AEO surface area.

## References

- [scripts/seo/indexnow-submit.ts](../../scripts/seo/indexnow-submit.ts) — IndexNow submission CLI
- IndexNow spec: https://www.indexnow.org/documentation
- Bing: https://www.bing.com/indexnow
- Related skills: `ai-seo` (on-site AEO), `geo-monitoring` (output tracking), `seo-fact-check` (source-level trust)
