---
name: ai-email-personalization
description: "Produce email sequences where each recipient gets a genuinely different email, not a mail-merged template — using behavioral signals, CRM attributes, and local business context to drive dynamic subject lines, opening lines, offer angles, and send-time. Use when: setting up an onboarding sequence for a client's customers, running an abandoned-quote follow-up, launching a seasonal campaign, migrating from Mailchimp to Resend, a client says 'our email results are flat', or planning drip campaigns for a client's prospects. Consolidates the Advanced AI Email Personalization proposal with Acme's existing Resend + Supabase + cold-email stack."
metadata:
  version: 1.0.0
  category: email
  source_upgrade: d56501da-7155-40f2-a3b1-50bae1065e94
---

# AI Email Personalization

"Hi {{first_name}}" is table stakes. Real personalization varies the core content — subject, opener, offer, send time — based on what the recipient has actually done. This skill lays out how to do that with Acme's existing Resend + Supabase + Ollama/OpenRouter stack, without paid tools like Instantly or Smartlead.

## When to invoke

- Onboarding a new client and designing their first drip
- Refactoring a flat-performing campaign (open rate < 25%, reply rate < 1%)
- Planning a seasonal or post-event sequence
- Automating the abandoned-quote follow-up (quote sent, no response in 48h)
- Cold outreach sequences — tied to `cold-email` skill but with heavier personalization

## The personalization hierarchy (5 levels)

| Level | What varies | Data required |
| :--- | :--- | :--- |
| 0 — Blast | Nothing | None |
| 1 — Merge | Name, city | Any CRM |
| 2 — Segment | Subject + opener per segment | Tags/lifecycle stage |
| 3 — Signal | Send time, subject, opener based on recent behavior | Web tracking + email engagement |
| 4 — Generated | LLM-drafted opener using 3+ specific recipient facts | CRM + web activity + rich profile |
| 5 — Conversational | Each send is a bespoke LLM draft responding to the last interaction | Level 4 + thread history |

Acme target for paying clients: **Level 3 for drips, Level 4 for high-stakes sequences (abandoned quote, post-pitch follow-up), Level 5 for the top 20% of leads by ICP score.**

## Part A — The data layer

Minimum fields per contact in Supabase:

```sql
contacts:
  id, email, first_name, last_name, phone
  city, province, postal_code                  -- for local context
  source, first_touch_at, last_touch_at        -- sequence entry trigger
  lifecycle_stage                              -- lead/mql/sql/customer/lost
  industry, company_size                        -- B2B
  quote_amount, quote_stage, quote_sent_at     -- trade clients
  last_email_opened_at, last_email_clicked_at  -- engagement recency
  last_page_visited, last_page_visited_at      -- web signal
  tracked_events (jsonb)                       -- last 20 events for Level 3+
  icp_score (numeric)                          -- computed field, 0-100
  timezone                                      -- for send-time optimization
```

If a client is missing fields, start with Level 2 personalization only. Don't fake data.

## Part B — The personalization engine

One TypeScript function: `buildPersonalizedEmail(contact, template)` in `src/workflows/email-personalize.ts` (to be built).

```
1. Load contact + last 20 tracked_events from Supabase
2. Resolve template variables (Level 1)
3. Pick variant by segment (Level 2): new lead vs returning vs dormant
4. Adjust subject + opener using most-recent event (Level 3):
     - visited pricing page → "Still comparing options?"
     - downloaded case study → "Curious if X is your situation too?"
     - opened last email 3x without clicking → "The link that goes with this..."
5. For high-stakes templates, invoke Ollama/OpenRouter with a locked brief:
     {
       recipient_facts: 3 specific facts from their profile,
       desired_action: from the template,
       constraints: brand voice reference, hard max 120 words,
     }
6. Gate the LLM draft through hallucination-detector + brand-voice-scorer
7. Send via Resend with the custom subject + body + computed send-time
```

Brief for the LLM MUST lock 3 recipient facts into the opener. Not 0 (generic). Not 10 (overwrought). 3 specific, true, relevant facts.

## Part C — Send-time optimization

Don't send at 9 AM because the book says so. Use the recipient's actual engagement pattern.

1. For each contact, compute `preferred_hour` = hour-of-day with highest email-open rate in last 60 days (fallback: their timezone's 9 AM)
2. Respect timezone (use the `timezone` field or infer from postal code)
3. Avoid weekends for B2B; prefer weekends for consumer trades
4. Cap sends at 1 per recipient per 48h unless sequence demands otherwise

## Part D — Sequence design templates

### Drip 1 — Post-quote follow-up (trade clients)

Trigger: `quote_sent_at` is > 48h ago AND `quote_stage` is still 'Sent'.

- Day 2: gentle bump, reference the specific job scope
- Day 5: value add (case study of similar job, timeline reminder)
- Day 10: urgency — "closing quote in 7 days, wanted to check"
- Day 20: breakup email — "closing this out, hope it went well with whoever you picked"

Each email's opener uses 3 specific facts: the service they quoted, the neighborhood they're in, and 1 of (a nearby project we did, seasonality concern, or competitor they mentioned).

### Drip 2 — Website form lead nurture (Acme)

Trigger: form submitted on example.com.

- Minute 5: auto-reply with audit link + calendar booking
- Hour 4: if no booking, "Here's what I'd look at first for a business like yours" — LLM-drafted using their industry + city
- Day 2: case study relevant to their stated goal
- Day 5: video Loom of what their audit actually found (requires Acme video pipeline)
- Day 10: breakup + downgrade to monthly newsletter

### Drip 3 — Post-audit send (Acme outbound)

Trigger: PDF audit just emailed to a prospect.

- Day 1: "Did the PDF come through OK?"
- Day 3: the 1 thing in the audit that would move the needle most for them (LLM selects based on their audit score breakdown)
- Day 7: video walkthrough of their audit
- Day 14: open offer to run the fix for $X
- Day 30: drop to newsletter cadence

## Part E — Test + iterate

| Test variable | Traffic needed | Win criteria |
| :--- | :--- | :--- |
| Subject line | 200 sends per variant | Open rate delta > 15% |
| Send-time | 500 sends per variant | Open rate delta > 10% |
| Opener angle | 500 sends per variant | Click rate delta > 20% |
| LLM-generated vs template | 500 sends per variant | Reply rate delta > 30% |
| Send frequency | 1 full sequence cycle | Unsubscribe rate + reply rate combined |

Log every send to Supabase `email_send_log` with the variant chosen so post-hoc analysis is possible. Without that log, you're guessing.

## Part F — Deliverability (non-negotiable before personalization matters)

If inbox placement is < 85%, ALL personalization effort is wasted. Check first:

- SPF, DKIM, DMARC correctly configured for `owner@example.com`
- Warm-up schedule for new sending domains (100 → 500 → 2000 → 10000 per day)
- Bounce rate < 2%, spam complaint rate < 0.1% — pause sends if either exceeds
- Use `Resend.com/settings/domains` daily for the first 30 days on a new domain

## Integration points

- Resend API: `src/workflows/newsletter/email.ts` (extend for drip sends)
- Supabase: add the extended `contacts` columns + `email_send_log` table
- `cold-email` skill — Level 4 personalization for cold outreach
- `email-sequence` skill — drip structure patterns
- `ai-copy-brief-lock` — locks the recipient-fact brief for Level 4+ generation
- `hallucination-detector` — gate for LLM-drafted content
- `brand-voice-scorer` — gate for brand consistency across personalized variants
- `human-evaluation-checkpoint` — approval gate for Level 4/5 cold outbound (every send, not just the template)
- `churn-prevention` — re-engagement drip patterns

## Iron law

> **Personalization without deliverability is invisible. Fix SPF/DKIM/DMARC + warm up the domain BEFORE writing the first personalized line.** Most "our emails don't work" problems are deliverability, not creative.

## References

- Resend docs: https://resend.com/docs
- Google Postmaster Tools: https://postmaster.google.com (monitor sender reputation)
- `email-systems`, `email-sequence`, `cold-email` skills
