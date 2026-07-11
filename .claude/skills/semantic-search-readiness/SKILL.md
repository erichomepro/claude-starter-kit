---
name: semantic-search-readiness
description: "Audit and upgrade content so Google's TurboQuant vector indexing + AI Overviews + Perplexity-style engines can extract meaning, not just match keywords. Use when: planning a new content cluster, auditing an existing client site for AIO readiness, a page that used to rank is losing zero-click share, building a pillar page, preparing content for the AI Overview era, asking 'why aren't we getting cited', reviewing a blog post before publish, onboarding a new client site to Acme's content engine. Produces an intent-coverage score, entity density check, answer-first structure verdict, and schema recommendations per URL."
metadata:
  version: 1.0.0
  category: seo
  source_upgrade: f59efa9c-afd7-4c12-bb24-3f17aa660014
---

# Semantic Search Readiness Workflow

Google's TurboQuant indexing (2026) makes semantic understanding near-instant. Keyword matching is dead; intent + entity coverage is how AI Overviews, Perplexity, and ChatGPT Search decide who to cite. This skill audits content for that and plans new content for it.

## When to invoke

- Planning a pillar page or content cluster for Acme or a client
- Auditing a site that's losing traffic despite stable impressions (zero-click erosion)
- Before publishing any blog post — run the audit, fix what it flags
- After a Google core update
- When onboarding a new client — baseline audit + remediation roadmap

## The four dimensions

Every page the audit touches is scored on 4 dimensions, 0-10 each:

### 1. Intent coverage (answer-first structure)

Does the page answer the core question in the first 150 words? Does it cover the sub-questions a searcher would ask next (People Also Ask parallels)? 

**Score 10:** Core question answered in para 1, 4+ follow-up questions answered with clear headings.
**Score 0:** No clear question answered, rambling intro, no PAA-style structure.

### 2. Entity density (semantic depth)

How many distinct, relevant entities (people, places, products, concepts) does the page cover? Thin content = low entity density. TurboQuant rewards high entity density when entities co-occur in ways consistent with the query topic.

**Score 10:** 15+ relevant entities, each appearing in meaningful context (not just mentioned).
**Score 0:** One entity repeated 20 times, no supporting concepts.

### 3. Schema.org richness

Is structured data present and correct? Key types for local/B2B/content:
- `Organization` + `LocalBusiness` on the org's pages
- `Article` + `Author` + `datePublished` on blog posts
- `FAQPage` on Q&A sections
- `HowTo` on tutorials
- `Service` on service pages
- `Review` / `AggregateRating` where applicable

**Score 10:** All applicable types present, validated, with proper nesting.
**Score 0:** No structured data.

### 4. Server-rendered HTML

AI crawlers (ChatGPT-User, PerplexityBot, ClaudeBot) don't render JS. If the content only appears after hydration, it's invisible to answer engines.

**Score 10:** Full article body in the initial HTML payload.
**Score 0:** SPA with content loaded via client-side fetch.

## Procedure

### Step 1 — Run the audit

```bash
npx tsx scripts/seo/semantic-readiness-audit.ts --url https://example.com/blog/some-post
```

Or a whole site:

```bash
npx tsx scripts/seo/semantic-readiness-audit.ts --sitemap https://example.com/sitemap.xml --max 50
```

Flags:
- `--url <u>` — audit a single URL
- `--sitemap <u>` — audit all URLs in a sitemap (limit with `--max`)
- `--max <n>` — cap number of URLs (default 20)
- `--json` — emit JSON for CI
- `--target-query "<query>"` — optional focus query to weight intent coverage

Output: per-URL scorecard with the 4 dimensions, an overall 0-40 score, and a remediation list.

### Step 2 — Act on findings

| Finding | Fix |
| :--- | :--- |
| Intent coverage < 6 | Rewrite intro so the core question is answered in the first paragraph. Add a PAA-style H2 section with 4-6 question headings. |
| Entity density < 6 | Add named entities — tools, people, places, processes, metrics. Link to authoritative pages that define them. |
| Schema < 6 | Use the `schema-markup` skill to add the missing types. Validate with https://validator.schema.org. |
| Server-rendered < 10 | Either SSR the content (Next.js: use a Server Component), prerender, or accept you won't be indexed by AI crawlers. |

### Step 3 — Plan new content with intent clusters

When planning a new page, don't start with a keyword. Start with an intent cluster — a parent question + 5-10 follow-up questions that real users ask.

Sources for the follow-up questions:
- Google "People Also Ask" on the parent question
- Reddit / Quora threads on the topic
- AnswerThePublic-style tools
- The `ai-seo` skill's intent-cluster workflow
- Perplexity: ask Perplexity the parent question, screenshot the "related" sidebar

Then structure the page as: parent question answered first, H2 per follow-up question, each answered in 100-200 words with a clear fact → elaboration → example rhythm.

### Step 4 — Track AIO visibility

Use the `geo-monitoring` skill weekly to check whether the page is getting cited in AI Overviews, Perplexity, ChatGPT Search. If it scores 32+/40 but isn't getting cited within 4 weeks, the issue is authority / backlinks, not semantic readiness.

## Integration with existing workflows

- **article-generator** — add the audit as a post-generate gate: if score < 28/40, don't publish, send back to the LLM with the remediation list
- **content-engine** — use the intent-cluster planner to pick topics instead of random keyword chasing
- **seo-audit** — after the traditional SEO audit, run this one as the semantic layer

## Iron law

> **Nothing gets published with a semantic readiness score below 28/40.** That's the floor where AIO citation becomes mathematically plausible. Below that you are paying publishing cost for content that will be invisible to the engines that matter most in 2026.

## References

- [scripts/seo/semantic-readiness-audit.ts](../../scripts/seo/semantic-readiness-audit.ts) — the audit CLI
- Related skills: `ai-seo` (optimization techniques), `schema-markup` (structured data), `geo-monitoring` (citation tracking), `seo-content-quality-gate` (structural validation)
