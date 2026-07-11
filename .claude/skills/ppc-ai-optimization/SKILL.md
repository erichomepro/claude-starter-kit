---
name: ppc-ai-optimization
description: "Run client Google Ads / Meta Ads accounts as AI-driven auction systems, not manual bid-management accounts. Builds profit-based KPI dashboards that replace raw clicks/CTR, identifies underperforming keywords/products for AI Max migration, and automates the adjustments that AI bidders expect. Use when: onboarding a PPC client, auditing stale Google Ads campaigns, preparing the monthly PPC report, a client asks 'why is our ROAS dropping', a DSA campaign needs migration to AI Max, budget reallocation between campaigns, new Performance Max launch, or the founder asks 'is this account set up for the AI-bidding era'. Consolidates the AI-Enhanced PPC KPI Dashboard + AI-Driven Paid Media Optimization + Profit-Aligned PPC Strategy proposals from research-intel."
metadata:
  version: 1.0.0
  category: paid-ads
  source_upgrade: "b7abc665-1eac-438e-8cbe-157a15e5467c, 75f085eb-c2f5-41b4-a399-7880f90eb335, ffd831e3-2b84-4dcc-85a7-ecc86fbd3847"
---

# PPC AI Optimization

Google Ads and Meta Ads are fully-automated auction engines now. Manual bid management is dead weight. The only levers that still matter are:

1. **Feeding the AI clean conversion signal** (profit-based, not last-click)
2. **Giving the AI the right guardrails** (location controls, brand safety, asset variety)
3. **Measuring outcomes the AI can't see** (incremental lift, offline conversions, margin)

This skill is how Acme runs every paid media account in that reality.

## When to invoke

- Onboarding any new paid-ads client
- Monthly PPC report production
- After a Google Ads migration announcement (DSA → AI Max Sept 2026 is the live one)
- Budget reallocation across campaigns
- A client asks "why is our CPA going up" when conversions are actually rising

## Part A — The 6 profit-based KPIs

Replace the traditional (CTR, CPC, clicks, impressions) dashboard with these:

| KPI | Definition | Why it matters |
| :--- | :--- | :--- |
| **Profit ROAS** | Revenue × margin ÷ ad spend | True profit attribution; raw ROAS hides margin erosion |
| **Incremental Conversions** | Conversions where the ad was the deciding touch (holdout test) | Raw conversion count inflates with branded search |
| **Target CPA by Segment** | Different CPA targets for new-customer vs repeat, high-LTV vs low | One CPA number lies; segmented CPA tells the truth |
| **Search Query Health Rate** | % of matched queries that are on-intent (manual or LLM classification) | AI Max expands match — need to verify what it's matching |
| **Asset Variety Score** | Distinct headlines/descriptions/creatives rotating in the last 30 days | AI bidders reward variety; running 3 ads forever = creative fatigue |
| **Budget Pace + Lift** | Actual spend ÷ budgeted, weighted by lift from brand-awareness KPIs | Spend pacing alone is a vanity metric |

The monthly report template from `aeo-reporting-workflow` has a section for PPC — use these 6 KPIs there.

## Part B — AI Max migration (urgent: Sept 2026 deadline)

Google is force-migrating all Dynamic Search Ads to AI Max starting September 2026, with new DSA creation disabled immediately. Voluntary upgrade is better than forced.

### Before migration (for each DSA campaign)

1. **Snapshot baseline**: 90-day CTR, CPA, conversion volume, top 20 search terms converting, landing-page distribution
2. **Audit asset inventory**: headlines (target 15+ per ad group), descriptions (target 4+), sitelinks, callouts, structured snippets. If under target, generate with `hyper-efficient-asset-generation` FIRST.
3. **Classify the campaign**: high-volume evergreen (migrate early, 30-day learning window), seasonal (migrate after peak), new (wait for data)

### Migration settings (Acme defaults)

- **Final URL expansion**: ON — AI Max matches queries to landing pages
- **Search term matching expansion**: ON — broader but gated by negative keywords
- **Text customization**: ON — AI-generated headline variants
- **Brand controls**: ON, with explicit include + exclude brand lists
- **Location controls**: ON, tight radius for local service clients (electricians, HVAC, contractors, dental)

### Monitor post-migration (for 30 days)

- Search term report daily — add negatives aggressively in week 1-2
- Landing page report — flag any URL getting traffic that shouldn't (404s, staging pages, client-login pages)
- Conversion rate vs baseline — if down >15% after 14 days, pause and diagnose
- Auction insights — competitor impression share shifts

## Part C — The conversion signal pipeline

Feed the AI the best signal possible. Quality > volume.

### Server-side conversion tracking (Google Ads Enhanced Conversions)

Client-side (gtag) is lossy 20-40% due to browser restrictions. Server-side recovers that data.

1. Identify client's CRM / form handler (Supabase, HubSpot, Close, Mailchimp, etc.)
2. Wire a webhook: on form submission or purchase, POST to Google Ads Conversion API with user-hashed email + phone + purchase value
3. Verify in Google Ads → Conversions → Diagnostics: "Enhanced conversions match rate" should read > 60%
4. Repeat for Meta's Conversions API (CAPI) — same webhook, different endpoint

### Offline conversion imports (GCLID capture + CRM sync)

For clients with a sales call between click and close (home services, B2B):
1. Capture GCLID on first click, store in Supabase `contacts.first_gclid`
2. When the deal actually closes (CRM stage = Won), POST the GCLID + revenue back to Google Ads via Offline Conversion Import
3. Now the AI bidder knows which keyword + creative + device combo actually turns into money — not just form fills

### Profit-adjusted conversion value

Not all conversions are equal. A $500 job with 60% margin is worth 2.4x a $1000 job with 12% margin.

- Store margin-per-service in Supabase `service_packages.margin_pct`
- On conversion import, multiply `revenue × margin_pct` and send that as the conversion value
- Google's tCPA/tROAS will actually optimize for profit, not revenue

## Part D — Negative keyword + audience hygiene

AI Max's broader matching ONLY works if the negatives list is rich:

- Run `scripts/paid-ads/audit-search-terms.ts --client <slug> --since 90d` (not yet built — queued) to pull 90 days of search terms
- Classify with an LLM: on-intent vs off-intent
- Off-intent terms → negatives (exact or phrase)
- Review monthly for every active account

Audience hygiene:
- Exclude existing customers from prospecting campaigns (upload via Customer Match)
- Exclude `contacts.lost_deal_reason IN ('wrong_fit', 'out_of_service_area', 'spam')` from all remarketing
- Include high-LTV lookalikes in prospecting (>= $1000 LTV seed audience)

## Part E — Client communication template

Most clients panic when raw metrics move. Pre-empt that:

> "This month Google's AI-driven bidding changed how it matches your ads. Raw clicks are down 12% but *profit ROAS is up 18%* and *incremental conversions are up 9%*. Translation: we're paying for fewer worse clicks and more clicks from people who actually convert. This is what we optimized for."

If raw metrics AND profit metrics are both down, that's real — diagnose from the search term / landing page / auction insights reports in that order.

## Integration points

- `aeo-reporting-workflow` — monthly report structure (PPC section uses these 6 KPIs)
- `analytics-tracking` — GA4 event setup + Google Ads conversion tags
- `hyper-efficient-asset-generation` — produces the additional headlines/descriptions AI Max needs
- `ai-copy-brief-lock` — locks the brief for each new ad variant (no "Gemini write me 10 headlines" without a brief)
- `hallucination-detector` + `brand-voice-scorer` — gate new AI-generated ad copy before it runs live
- Supabase tables: `service_packages.margin_pct`, `contacts.first_gclid`, `contacts.lost_deal_reason`, `paid_ads_daily_kpis` (to be added)

## Iron law

> **If the client can't tell you the margin on their top 3 services, you can't run profit-based bidding for them.** Get the margin numbers at onboarding. Revenue-based ROAS is a lie because every client has different margins per service, and the AI bidder will optimize for the wrong thing.

## References

- Google Ads AI Max documentation (search "Google Ads AI Max overview")
- Google Ads Conversion API: https://developers.google.com/google-ads/api/docs/conversions/upload-clicks
- Meta Conversions API: https://developers.facebook.com/docs/marketing-api/conversions-api
- `paid-ads` skill (agency-general playbook) in `.claude/skills/paid-ads/`
