---
name: seo-content-quality-gate
description: Mandatory quality gate that validates all content before publishing. Checks internal links, external links, E-E-A-T signals, and indexability. MUST be run before any blog post, article, or page goes live.
trigger: Before publishing ANY blog post, article, or web page content. Before declaring ANY new website build as "launched" or "complete." Also trigger when generating content with article-generator, content-creator, or any content workflow. Also trigger when building new client websites.
---

# SEO Content Quality Gate

## Purpose
This skill enforces mandatory SEO quality standards on ALL content before it gets published. It exists because Google rejected 95% of our pages for quality reasons — specifically: zero internal links, zero external links, and thin/promotional content.

## Blog Post Pre-Publish Checklist (Mandatory — Do Not Skip)

> This checklist was built from a real audit of 4 client blog posts on 2026-04-02. Every item here represents a live failure found on a published page. Apply this checklist to EVERY blog post before it goes live.

---

**Title**
- [ ] SEO `<title>` tag must be ≤60 chars (ideal) or ≤70 chars (hard maximum) — count manually or with `len()`
- [ ] Title must contain primary keyword + location
- [ ] If the H1 is naturally longer than 70 chars, write a SEPARATE shorter SEO title for the `<title>` tag / metadata — they do not need to match
- FAIL example: "Window Tinting in Your City & Your City: Alberta's Complete 2026 Guide" = 76 chars
- Fix: "Window Tinting Your City & Your City | Business Name" = 62 chars ✓

**Meta Description**
- [ ] Must be 120–155 chars exactly — not under, not over
- [ ] Must end on a complete sentence — no mid-sentence truncation
- [ ] Must contain primary keyword + location modifier
- [ ] Count character length before saving — use `len()` or count manually, never estimate

**Canonical URL**
- [ ] Must be set to the exact absolute URL the post will live at
- [ ] Match the trailing slash convention used by the rest of the site (check other pages before setting)

**og:type**
- [ ] Blog posts MUST use `og:type = "article"` — NOT "website"
- [ ] Check the site's base layout/template — if it hardcodes "website", fix the template to accept an `ogType` prop and pass "article" from the blog post page

**og:url**
- [ ] Must be explicitly set — do not rely on the template to auto-generate it unless you have verified the template actually does this

**og:image / Cover Image**
- [ ] Every blog post must have a cover image
- [ ] The image must be referenced in the `coverImage` field (or equivalent) so `og:image` is populated in the `<head>`
- [ ] Without this, social sharing previews are blank — a significant trust signal failure
- [ ] Generate with Gemini if no image exists, store in `/public/images/blog/`

**Schema Markup**
- [ ] Article schema must include: `headline`, `datePublished`, `author` (full name), `publisher` (org name + logo URL)
- [ ] FAQPage schema: required if the post has a FAQ section — must use structured `faqs` array, not just prose text
- [ ] Both schemas must be present on every substantial blog post

**Image Alt Text**
- [ ] Every `<img>` and Next.js `<Image>` tag must have descriptive alt text
- [ ] Alt text = describe what is in the image + include a keyword where it fits naturally
- [ ] Empty `alt=""` is only acceptable for purely decorative images with no informational value

**Internal Links (minimum 3)**
- [ ] Link to the primary service page for the topic at least twice
- [ ] Link to at least 1 other service page
- [ ] Link to /contact or the booking page once
- [ ] Links must use the correct component: `<Link>` from `next/link` for Next.js, `[text](url)` for Markdown/Astro

**External Links (minimum 2)**
- [ ] Must include `target="_blank"` and `rel="noopener noreferrer"` on every external link
- [ ] Link to authoritative sources: government (.gc.ca, .gov), industry associations, major publications
- [ ] Do NOT link to competitors

**FAQs**
- [ ] Minimum 5 questions, ideally 6–8
- [ ] Must be stored in a structured data format (array of `{ question, answer }` objects) so FAQPage schema can be auto-generated
- [ ] Do NOT write FAQs as plain prose paragraphs — they must be in the structured format

**Word Count**
- [ ] Minimum 1,500 words
- [ ] Aim for 2,500–3,000 words for competitive local keywords
- [ ] Count approximate words before publishing — never estimate

**Keyword Placement**
- [ ] Primary keyword (service + location) must appear in: title, meta description, H1, first 100 words, and at least 2 subheadings
- [ ] Do NOT keyword-stuff — natural usage only

**Duplicate Content Check**
- [ ] Before writing, list all existing posts on the same site
- [ ] New post must NOT cover the same topic/service as an existing post
- [ ] Different angle is OK — e.g., "cost guide" vs "warning signs" both about roofing are unique articles

**Robots / Indexability**
- [ ] Verify the page is NOT set to `noindex`
- [ ] Check both the page-level metadata AND the site's `robots.txt`

---

## HARD GATE — Content CANNOT be published unless ALL checks pass

### Mandatory Checklist

Every piece of content MUST have:

**1. Internal Links (minimum 3)**
- [ ] Links to 2-3 related blog posts on the same site
- [ ] Link to at least 1 relevant service page
- [ ] Link to contact/booking page
- Links must use natural, descriptive anchor text (NOT "click here")
- Links must be contextually placed within the content flow

**2. External Links (minimum 2)**
- [ ] Links to authoritative external sources that back up claims
- [ ] Any statistics cited MUST link to the original source
- [ ] External links should go to real, live URLs (verify they work)
- Use rel="noopener noreferrer" and target="_blank" for external links

**3. Content Quality (E-E-A-T)**
- [ ] Content provides genuine educational value, not just promotional material
- [ ] Minimum 1,000 words for blog posts, 500 for service pages
- [ ] Clear H2/H3 heading structure with keyword-relevant headings
- [ ] At least 1 original insight, data point, or unique perspective
- [ ] Author attribution (not anonymous)
- [ ] NOT a template with just city names swapped — must have genuinely unique content per page

**4. Technical SEO**
- [ ] Unique meta title (under 60 chars)
- [ ] Unique meta description (under 160 chars)
- [ ] Canonical URL set
- [ ] Open Graph tags present
- [ ] At least 1 image with descriptive alt text
- [ ] No duplicate content with other pages on the site

**5. No Duplicate/Template Content**
- [ ] If creating location-variant pages, each MUST have at least 40% unique content
- [ ] Do NOT create 14 service pages x 3 cities = 42 near-identical pages
- [ ] Instead: 1 comprehensive service page with location sections, OR genuinely unique content per location

## How to Validate

Before publishing, run this checklist against the actual HTML output:

```
1. grep -c '<a href="/' content.html   # Should be >= 3 (internal links)
2. grep -c 'href="https://' content.html  # Should be >= 2 (external links)
3. wc -w content.html  # Should be >= 1000 words
4. grep -c '<h2' content.html  # Should be >= 3 headings
```

## What Happens If Checks Fail

- Do NOT publish the content
- Fix the issues first
- Re-validate after fixes
- Log the failure so we can improve the content generation process

---

## Website Build SEO Checklist (Mandatory — Every New Site)

> This checklist was created after discovering Prista's site (pristachevalier.com) had ZERO Google-indexed pages after 5 months live. The site was technically sound but had no internal links, no external links, and no backlink signals. Apply this to EVERY site we build.

### Before Launch (During Build)

**Internal Linking (EVERY page must link to other pages)**
- [ ] Homepage links to: services, about, blog, contact, testimonials
- [ ] About page links to: services, blog posts, discovery/CTA page
- [ ] Services page links to: about, blog, testimonials, contact
- [ ] Blog listing links to: services, about, resources
- [ ] Contact page links to: services, discovery, resources
- [ ] Every blog post links to: 2-3 related pages + services + contact
- [ ] Footer contains links to ALL key pages (services, blog, contact, about, resources)
- [ ] NO orphan pages — every page must be reachable from at least 2 other pages

**External Authority Links (EVERY page should have at least 1)**
- [ ] Link to relevant industry associations/certifications
- [ ] Link to training institutions/credentials
- [ ] Link to authority sources backing any claims
- [ ] All external links: `target="_blank" rel="noopener noreferrer"`
- [ ] Do NOT link to competitors

**Schema Markup**
- [ ] LocalBusiness or ProfessionalService schema in root layout (global)
- [ ] Person schema on About page (name, jobTitle, alumni, worksFor)
- [ ] Service schema on Services page
- [ ] Article + FAQPage schema on every blog post
- [ ] AggregateRating schema on Testimonials page (if applicable)
- [ ] BreadcrumbList schema on all pages

**Technical SEO Fundamentals**
- [ ] Every page has unique meta title (≤60 chars) with keyword + location
- [ ] Every page has unique meta description (120-155 chars)
- [ ] Canonical URLs set on all pages
- [ ] Open Graph tags on all pages (title, description, image, type)
- [ ] robots.txt allows crawling, references sitemap
- [ ] sitemap.xml includes ALL pages with correct lastmod dates
- [ ] Google Search Console verification tag in layout
- [ ] No noindex tags on pages that should be indexed

### At Launch

**Google Search Console**
- [ ] Verify ownership via service account or HTML tag
- [ ] Submit sitemap.xml
- [ ] Submit ALL pages via Indexing API (priority crawl request)
- [ ] Verify indexing starts within 72 hours — re-submit if not

**Google Business Profile**
- [ ] Create GBP listing (or verify existing one)
- [ ] Add website URL, phone, address, hours, categories
- [ ] Add photos and business description
- [ ] Link GBP to website

**Directory Listings (Backlink Seeds)**
- [ ] Facebook Business Page with website link
- [ ] Industry-specific directories (e.g., TherapyTribe, Alignable, YellowPages)
- [ ] Local directories (e.g., Chamber of Commerce)
- [ ] At minimum 3-5 external sites linking to the new domain

### Post-Launch (First 30 Days)

- [ ] Verify Google has indexed homepage + key pages (site: search)
- [ ] Check GSC for crawl errors and fix immediately
- [ ] Publish at least 2 blog posts in first month
- [ ] Monitor indexing status weekly — re-submit via Indexing API if pages drop
- [ ] Set up weekly article publishing schedule

### HARD GATE — Site CANNOT be considered "launched" until:
1. All pages have internal links (minimum 2-3 per page)
2. External authority links on at least 5 pages
3. Schema markup on all key pages
4. Sitemap submitted to Google Search Console
5. All pages submitted via Indexing API
6. At least 3 external directory listings created

---

## AI Citation Rules (Mandatory — Added 2026-04-16)

> Source: research-intel ticket "AI Content Citation Optimization Module". Every blog post and long-form page must pass these checks BEFORE publish. The article-generator workflow now runs an automatic validator (`src/workflows/article-generator/citation-validator.ts`) that logs violations on every generation. Manual content must clear the same bar.

**1. Declarative intros (no hedging)**
- [ ] First 200 words contain ZERO instances of: "may help", "can sometimes", "might", "perhaps", "possibly", "in some cases", "generally", "often"
- [ ] Lead sentences are direct: "AI receptionists handle calls 24/7" — NOT "AI receptionists may help handle calls"
- Why: +14% citation lift across all verticals (universal positive signal)

**2. DATE entities (mandatory)**
- [ ] At least one date reference: a year ("Since 2018", "Established 2024"), or a date verb ("founded", "launched", "established")
- Why: Universal positive signal for AI citation

**3. NUMBER entities (minimum 3)**
- [ ] At least 3 specific numbers in the article: counts ("500+ clients"), percentages ("30% reduction"), multipliers ("3x faster"), durations ("24/7", "12-month")
- [ ] Generic vague qualifiers do NOT count: "many", "lots of", "significant", "several"
- Why: Strong positive signal across every vertical

**4. NO PRICE in intro (non-finance verticals)**
- [ ] First 200 words contain ZERO instances of: "$", "starting at", "from $X", "price", "cost", "pricing"
- [ ] All pricing discussion lives in a later section
- Exception: finance, insurance, mortgage, lending articles where price IS the topic
- Why: Strong negative signal in non-finance verticals

**5. Heading death zone (NEVER 3 or 4)**
- [ ] Count all H2/H3 headings in the article
- [ ] Total must be 0, 1, 2, OR 5+ — NEVER exactly 3 or 4
- [ ] Article-generator: count "content" + "comparison" + "interactive" sections (each renders as a heading)
- Why: Every vertical performs WORSE with 3-4 headings than with zero. The "death zone."

**6. Healthcare PHONE_NUMBER (conditional)**
- [ ] If the article topic involves dental, medical, clinic, therapy, healthcare, chiropractic, optometry, physio, or veterinary — include a phone number in the CTA or contact section
- Why: 1.41x citation lift in healthcare; AI uses it as a "real, locally-present provider" signal

**7. Avoid generic Knowledge-Graph entities**
- [ ] Do NOT build the article around big-brand entities (Amazon, Google, Apple, generic product categories) as the central subject
- [ ] Lead with unique, specific value: local expertise, proprietary methods, named first-hand outcomes, hyperlocal references
- Why: Knowledge-Graph-heavy content gets 0.81x lift (negative)

### Validator Integration

The article-generator workflow auto-runs `validateCitationRules()` after every Claude generation, before saving. High-severity violations are logged as workflow errors (visible in `automations_log`). The validator returns a `CitationReport` with:
- `score` (0-100, weighted by violation severity)
- `vertical` ("healthcare" | "finance" | "general")
- `violations[]` (rule, severity, location, detail, suggestion)

Future: violations can be fed back into the next generation prompt as negative examples (auto-improvement loop).

---

## Integration Points

This skill should be called by:
- Article Generator workflow (src/workflows/article-generator/)
- Content Intelligence agent (src/agents/content-intelligence.ts)
- Any script that creates or publishes blog content
- Pipeline Orchestrator when generating articles
- **ANY new website build** — run the Website Build checklist before declaring launch
- **Site audit tasks** — use both checklists to verify existing sites

## Why This Exists

On 2026-03-30, we discovered that Google had indexed only 2 out of 236 pages on example.com. The GSC URL Inspection API confirmed every page was "Discovered - currently not indexed" because:
1. Zero internal links between pages
2. Zero external links to cited sources
3. 42 location-variant pages that were near-identical templates
4. Content read as promotional rather than educational

This quality gate ensures we never ship content with these problems again.
