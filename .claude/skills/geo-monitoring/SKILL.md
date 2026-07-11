---
name: geo-monitoring
description: "Track brand presence in AI search engines (ChatGPT, Perplexity, Gemini). Monitor whether clients appear in AI-generated answers. Proves AI SEO value."
---

# GEO Monitoring — Generative Engine Optimization

## What Is GEO?

GEO (Generative Engine Optimization) is SEO for AI search engines. When someone asks ChatGPT "best marketing agency in Your City" or Perplexity "electrician near Your City," does your client show up in the AI-generated answer?

This is different from traditional SEO:
- **SEO** = ranking in Google's blue links
- **GEO** = being cited in AI-generated answers (ChatGPT, Perplexity, Gemini, Copilot)

## Why This Matters for Us

We sell AI marketing services. If we can show clients: "Before us, AI search engines didn't know you existed. Now you're mentioned in 8 out of 10 relevant queries" — that's an undeniable proof point.

## How the Agent Works

The GEO monitor agent (`src/agents/geo-monitor-agent.ts`) runs weekly:

1. **Load queries** from Supabase `geo_monitoring` table per org
2. **Search AI engines** using Jina search (free): `https://s.jina.ai/{query}`
3. **Check for brand mentions** in the AI-generated results
4. **Store results** with: query, found/not found, context snippet, timestamp
5. **Track trends** — are mentions increasing or decreasing over time?

## What Queries to Monitor

### For Each Client
- `{brand name}` — direct brand search
- `{service} in {city}` — "electrician in Your City"
- `{service} near {city}` — "plumber near Your City"
- `best {service} {city}` — "best contractor Edmonton"
- `{service} reviews {city}` — "marketing agency reviews Alberta"
- `{competitor name} vs {brand name}` — head-to-head comparison
- `{industry} recommendations {region}` — "home renovation companies Alberta"

### For Acme (Our Agency)
- "AI marketing agency Alberta"
- "best marketing agency Your City"
- "AI SEO services Edmonton"
- "marketing automation for local business"
- "Acme Studio"

## Interpreting Results

| Metric | Good | Needs Work |
|--------|------|-----------|
| Brand mention rate | 60%+ of queries | Below 30% |
| Mention trend | Increasing week over week | Declining or flat |
| Context quality | Mentioned as recommendation | Mentioned in a list or tangentially |
| Competitor comparison | Mentioned favorably | Competitor mentioned, you're not |

## Using Results for Sales

### In Audit Reports
"We checked 10 AI search queries relevant to your business. You appeared in 2 out of 10. Your competitor appeared in 7 out of 10. Here's what we do about that."

### In Progress Reports
"Before our work: 2/10 AI mentions. After 3 months: 8/10 AI mentions. Your business is now visible to the growing number of people using AI search."

### In Proposals
"AI search engines are replacing Google for a growing segment of consumers. We monitor your brand's presence in ChatGPT, Perplexity, and Gemini — and optimize your content to appear in those answers."

## Running the Agent

```bash
npx tsx src/agents/geo-monitor-agent.ts
```

Schedule weekly. Results go to Supabase for dashboard display and client reports.

## Technical Notes

- Uses Jina search (free tier) — no API costs
- Results are approximate (AI answers vary by session/user)
- Run the same queries monthly for trend tracking
- Store raw response snippets for evidence in client reports
