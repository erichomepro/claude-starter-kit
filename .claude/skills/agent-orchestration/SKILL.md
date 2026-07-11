---
name: agent-orchestration
description: Use when starting any multi-agent workflow that maps to a known pattern (publish content, fire outreach, deliver audit, send newsletter, handle inbound lead, respond to review, run weekly client report). Provides deterministic chain definitions instead of ad-hoc agent dispatch every time. Pattern stolen from Levi's Option Brain BID_BUILD / BD_TOUCHPOINT / GC_DOC_INBOUND library.
---

# Agent Orchestration

## Overview

The Acme brain has 15 specialist subagents and 46 runtime agents. Without named chains, every "publish a blog post" or "fire outreach to a prospect" is re-derived from scratch — which agents to spawn, in what order, with which gates between them.

This skill is the chain library: each named chain is a deterministic sequence of `Agent({ subagent_type: ... })` invocations + verification gates + Discord checkpoints, codified once and replayed.

Pattern adopted from Levi's Option Brain after the v2 cross-audit (2026-05-09). Levi has BID_BUILD, BD_TOUCHPOINT, GC_DOC_INBOUND chains; the Acme analogues are below.

## The Iron Law

```
NAMED CHAINS ARE THE DEFAULT. AD-HOC ORCHESTRATION IS THE EXCEPTION.
```

If your workflow matches a chain below, run that chain. Don't re-derive the steps.

## When to use

- Any time the user describes a workflow that fits one of the named chains below
- Any time the CEO subagent needs to spawn 2+ specialists in coordinated sequence
- Any time the same agent dispatch pattern is appearing in 3+ different scripts (codify it as a new chain)

## When NOT to use

- True one-off tasks that don't match any chain
- Single-specialist tasks (just spawn the agent directly)
- Pure-research or information-retrieval requests

## The Chains

### CONTENT_PUBLISH
**Trigger:** User asks for a blog article OR scheduled `article-publish` cron fires.

```
1. research-intel-agent      → topic + keywords + competitor angle from upgrade_queue / RSS
2. content-lead              → draft the article (Levi-grade persona handles SEO + structure)
3. seo-content-quality-gate  → score ≥85 required (skill, not agent)
4. runPrePublishGate()       → server/lib/quality-gates.ts (semantic readiness + AI-review log)
5. premium-blog-design       → magazine layout transformation (skill)
6. social-image-variety      → topic-metaphor hero image + per-section visuals (skill)
7. INSERT articles row       → status='published' OR status='scheduled' depending on date
8. social-media              → 3-5 platform-specific cross-posts queued to social_posts
9. notifyDiscord             → "Blog published: <title>" + URL
```

### NEWSLETTER_SEND
**Trigger:** Daily 6 AM MT cron `newsletter-send.yml` (when GH Actions live) OR manual.

```
1. content-lead              → aggregate week's top articles + intel-digest highlights
2. runPrePublishGate         → quality gate
3. social-image-variety      → hero image (no workstation cliché, no abstract blob)
4. Render dark-template      → cyber-luxe (deep indigo + cyan, Unbounded/Inter)
5. Resend send               → email_campaigns row, recipients = subscribers
6. Auto-distribute (per project_newsletter_distribution):
   - Facebook Page post
   - LinkedIn post (token expires 2026-05-13 — verify still valid)
   - Facebook Group draft → Discord ping for the founder's review
7. notifyDiscord             → "Newsletter sent — <N> subscribers"
```

### OUTREACH_FIRE
**Trigger:** User says "send outreach to <prospect>" OR drip cadence fires.

```
1. growth-lead               → audit prospect (geography-locked: the founder=Your City/Your City/Edmonton, Lisa=Ontario)
2. cold-email skill          → draft per cold-email patterns
3. never-name-clients-in-outreach → strip any client names (HARD)
4. no-em-dashes-in-client-copy   → strip — and –
5. no-cost-leak              → no infra/API/operational cost numbers (per feedback_no_cost_details_to_partners)
6. **HUMAN GATE: Discord post → the founder approves**   ← MANDATORY, never auto-send
7. (on green light) Resend send + idempotency-key (side_effect_claims table)
8. INSERT interactions row   → category='outreach' or 'drip-step-N'
9. (if drip) Enroll in email_sequences for next cadence step
```

### AUDIT_DELIVER
**Trigger:** User submits audit form on Acme website OR Sheldon/Nicole/Lisa request via CLI.

```
1. audit-email-gate          → email-first (per feedback_audit_email_gate)
2. lead-discovery-agent      → scrape + enrich (Apify removed; Firecrawl + Jina Reader free-tier)
3. scoring engine            → src/auditing/scoring/ produces score breakdown
4. PDF render                → src/auditing/reporting/ + audit-pdf.service.ts
5. Resend send PDF + summary email
6. Auto-enroll in drip       → email_sequences with audit-followup track
7. INSERT audit_reports row + interactions row
8. notifyDiscord             → "Audit delivered to <email>" (NEVER name client in Discord either)
```

### REVIEW_INBOUND
**Trigger:** Reputation manager monitor detects new Google or Facebook review on a tracked entity.

```
1. reputation                → classify sentiment + draft response in client brand voice
2. brand-voice-scorer        → confirm match
3. IF sentiment=NEGATIVE:
     **HUMAN GATE: Discord post → the founder approves before publish**
     (per reputation.md Prime Directive 1)
4. IF sentiment=POSITIVE:
     Auto-publish via Google/FB API
5. INSERT reviews row + interactions row
6. IF prospect (not client) AND review is bad:
     Signal to growth-lead → "low-review prospect, hot lead"
```

### CLIENT_REPORT_WEEKLY
**Trigger:** Monday morning cron `weekly-client-report.yml` per active client.

```
1. client-success            → gather live metrics (always-pull-live-gsc per feedback rule)
2. health-scoring service    → score against package targets
3. runPrePublishGate         → quality gate
4. PDF render                → magazine-grade per feedback_blog_design_standard
5. IF score < 28/40:
     Flag-and-hold; Discord post → "<client> at-risk, score <X>"
     **DO NOT auto-deliver to client**
6. ELSE: Resend deliver to client billing email
7. INSERT weekly_reports row
```

### LEAD_INBOUND
**Trigger:** Public site contact form submission (any client website using `client-form-pipeline`).

```
1. Resend confirmation       → "we got your inquiry" auto-reply (per client brand voice)
2. INSERT leads row          → org_id=<client>, source=<form_name>
3. Lead enrichment           → company lookup, geography, industry tag
4. notifyDiscord             → ping the founder (and client owner if applicable)
5. Pipeline trigger          → drip enroll OR manual-handoff based on lead_score
```

### CODE_SHIP
**Trigger:** User requests a code change — bug fix, feature, refactor.

```
1. scope-assumptions         → surface assumptions before plan (skill)
2. systematic-debugging IF bug → root cause first, no fixes without RCA
3. test-driven-development   → failing test before code (when applicable)
4. senior-developer          → Phase 1 Explore → Phase 2 Pre-Mortem → Phase 3 Build → Phase 4 Verify
5. secrets-leak-scan         → pre-commit (auto via .git/hooks/pre-commit)
6. tsc --noEmit + npm run lint + tests + build → senior-developer's hard gate
7. git commit + push
8. Trigger Vercel deploy hook (per feedback_deploy_after_changes)
9. Verify deploy URL responds 200
```

### MIGRATION_APPLY
**Trigger:** User requests schema change OR phantom-table audit surfaces a fix.

```
1. supabase-sql skill        → idempotent format (IF NOT EXISTS, guarded DO blocks)
2. RLS check                 → migration MUST enable RLS on new tables
3. Commented header          → what + why + Levi-grade reasoning
4. Write migration file      → supabase/migrations/NNN_description.sql
5. Commit                    → atomic, descriptive message
6. **HUMAN GATE: the founder applies via Supabase Dashboard SQL editor**
7. After apply: run scripts/db/audit-rls-coverage.ts to confirm zero new holes
8. Update INFLIGHT.md via scripts/brain-sync/update-inflight.mjs ship "<migration> applied"
```

## How to use

1. **Identify the trigger** — match the user's request or cron firing event to a chain above.
2. **Run the chain in order** — each step is either an `Agent({ subagent_type: ... })` spawn, a skill invocation, or a verification gate.
3. **Honor every HUMAN GATE** — never auto-fire a step marked HUMAN GATE.
4. **Stamp telemetry** — each chain run logs to `automations_log` with `node_id` so post-hoc forensics work.
5. **If the workflow doesn't fit any chain** — codify the new pattern as a new chain entry in this skill before running it twice (or you'll re-invent it on run #3).

## What's NOT a chain (by design)

- Pure research / Q&A / file reads — no orchestration needed
- Single-specialist tasks — direct `Agent({ subagent_type })` is fine
- Throwaway diagnostic dumps and one-off scripts
- Brainstorming / discussion before any work fires

## Adding a new chain

When you find yourself running the same multi-agent sequence 3+ times:

1. Open this SKILL.md
2. Add a new `### CHAIN_NAME` block with trigger + numbered steps + HUMAN GATEs
3. Reference the relevant agents/skills/feedback-rules
4. Commit the change

The chain library compounds. Every codified pattern is one less re-derivation in future sessions.

## Red Flags — STOP and check the chain

- About to spawn 3+ specialists with no chain in mind
- About to auto-fire a step that involves outreach, GBP post, negative-review response, or any client-facing publish without a HUMAN GATE
- About to skip the quality gate "just this once"
- About to apply a migration without first running `audit-rls-coverage.ts`
- About to commit code without senior-developer's Phase 4 hard gate

## The Bottom Line

**Look up the chain. Run the steps. Honor the gates. Stamp telemetry.** If no chain matches, surface the assumption that you're inventing a new pattern and ask before firing.
