# PPC Audit Scorecard — [CLIENT NAME]

**Auditor:** [the founder / Lisa]
**Date:** [YYYY-MM-DD]
**Period reviewed:** [last 90 days]
**Accounts audited:** [ ] Google Ads [ ] Meta [ ] LinkedIn [ ] TikTok [ ] Bing

---

## Executive summary (fill last)

**Overall grade: _ / 100**

Three sentences max — what's working, what's bleeding money, what the #1 fix is.

---

## 1. Account structure (/10)

- [ ] Campaigns named clearly (brand / prospecting / remarketing / competitor / geo)
- [ ] Single theme per ad group (≤20 keywords, all semantically related)
- [ ] Negative keyword list applied at account + campaign level
- [ ] Shared budgets only where they make sense
- [ ] No orphan enabled campaigns with $0 spend and no clear purpose

**Score: _ /10**
**Biggest issue:** ___________

## 2. Conversion tracking integrity (/15 — CRITICAL)

- [ ] All primary conversion actions firing (test with dev tools)
- [ ] Enhanced Conversions set up server-side (match rate > 60%)
- [ ] Offline Conversion Import active (GCLID → CRM → Google Ads closed-won)
- [ ] Conversion values reflect margin, not revenue (per `ppc-ai-optimization` Part C)
- [ ] No duplicate conversions (multiple tags on same page)
- [ ] Cross-device conversions enabled

**Score: _ /15**
**Biggest issue:** ___________

## 3. Asset variety (/10)

- [ ] ≥15 headlines per Responsive Search Ad
- [ ] ≥4 descriptions per RSA
- [ ] Sitelinks (≥6 per campaign)
- [ ] Callouts (≥6 per campaign)
- [ ] Structured snippets (≥1 type)
- [ ] Images on ad groups (for PMax / Display / Demand Gen)
- [ ] Last new asset added within 30 days

**Score: _ /10**
**Biggest issue:** ___________

## 4. Profit ROAS (/15)

- [ ] Margin per service documented (Supabase `service_packages.margin_pct`)
- [ ] tROAS target matches profit floor, not revenue floor
- [ ] Revenue vs. profit gap measured ($ amount)
- [ ] Branded search separated from non-branded in reporting
- [ ] Incremental conversions measured (holdout test in last 90 days)

**Score: _ /15**
**Profit ROAS (actual):** ___________
**Biggest issue:** ___________

## 5. Search query health (/10)

- [ ] 90-day search term report pulled
- [ ] % on-intent vs off-intent measured
- [ ] Negative keywords added for the 10 worst wasted-spend queries in last 30 days
- [ ] Match types rational (broad only where AI Max is on with tight controls)
- [ ] Brand-term negatives excluded from prospecting campaigns

**Off-intent spend (%):** _____
**Score: _ /10**
**Biggest issue:** ___________

## 6. Bidding strategy (/10)

- [ ] Using automated bidding (tCPA, tROAS, or Max Conversions)
- [ ] Learning period complete (no bid changes in last 14 days)
- [ ] Budget not capping conversions (IS lost due to budget < 10%)
- [ ] CPA or ROAS target realistic given account history
- [ ] No manual bidding on campaigns with sufficient conversion volume

**Score: _ /10**

## 7. Audience + location (/10)

- [ ] Location settings: Presence, not "Interested in" (for local service)
- [ ] Geo radius tight enough for local clients
- [ ] Existing customers excluded from prospecting campaigns
- [ ] High-LTV lookalike audience uploaded
- [ ] Remarketing lists active + refreshed
- [ ] Schedule rules applied if business hours matter

**Score: _ /10**

## 8. Landing page + post-click (/10)

- [ ] LP matches ad promise (no bait-and-switch)
- [ ] Mobile LCP < 2.5s for ad destination URLs
- [ ] No unintended 404s in destination URL list
- [ ] Form fields minimized (name, phone, what-do-you-need)
- [ ] Thank-you page fires conversion tag

**Score: _ /10**

## 9. AI Max / PMax readiness (/10)

- [ ] DSA campaigns inventoried (force-migration Sept 2026)
- [ ] Baseline snapshot taken pre-migration (CTR, CPA, conversions, top search terms)
- [ ] Asset inventory meets AI Max minimums
- [ ] Brand controls configured (include + exclude brand lists)
- [ ] Location controls: tight for local service
- [ ] Final URL expansion + text customization + search term matching — settings documented and intentional

**Score: _ /10**

## 10. Reporting + attribution (/10 — often overlooked)

- [ ] Data-driven attribution enabled (not last-click)
- [ ] UTM tagging consistent across ads
- [ ] GA4 + Google Ads linked
- [ ] Dashboard / report delivered monthly with the 6 profit-based KPIs
- [ ] Client receives narrative explanation, not raw metrics

**Score: _ /10**

---

## Total: _ / 100

| Grade | Range | Meaning |
| :--- | :--- | :--- |
| A | 85-100 | Healthy; optimize at the edges |
| B | 70-84 | Working but leaving money on table |
| C | 55-69 | Material improvements available |
| D | 40-54 | Overhaul needed |
| F | <40 | Starting over is cheaper than fixing |

## Top 3 recommendations (ranked by projected $ impact)

1. **[Fix]** — projected impact: **$___/month** savings or additional profit
2. **[Fix]** — projected impact: **$___/month**
3. **[Fix]** — projected impact: **$___/month**

## Next steps

- [ ] Share scorecard with client (magazine-style HTML via `premium-blog-design`)
- [ ] Propose scope for the 3 recommendations
- [ ] If engagement signed: monthly PPC report using `aeo-reporting-workflow` PPC section
