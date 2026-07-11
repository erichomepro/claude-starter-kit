---
name: triage
description: Effort-tier classifier with token budgets per tier — TRIVIAL, QUICK, STANDARD, DEEP, STRATEGIC. Fires automatically as part of inbound brief construction. Token discipline at the architectural level. Use before spawning any subagent or composing any composite skill, so the chosen tier is honest and the spend is measured. Pattern stolen from Levi's Option Brain (2026-05-09).
---

# Triage — Effort-Tier Classifier

## Overview

Every inbound ask gets sized BEFORE any specialist is spawned. The wrong tier wastes tokens (over-spec'd) or ships garbage (under-spec'd). This skill makes the sizing call explicit.

Composes with `signal-amplifier` (which cleans the input first) and `agent-orchestration` (which routes the sized task to the right chain).

## The Iron Law

```
EVERY INBOUND ASK IS TIERED BEFORE ANY SPECIALIST IS SPAWNED.
The tier governs the token budget, the verification depth, and the structured-skepticism layer.
```

## The 5 Tiers

| Tier | Token budget | Verification | Examples (Acme-flavored) |
|---|---|---|---|
| **TRIVIAL** | < 500 tok | none — answer in line | "What's the migration number?" "Is X agent active?" "Pull last week's blog stats." |
| **QUICK** | 500 – 5K tok | one specialist, no review | "Draft a GBP post for a client." "Generate a social variant for last week's blog." "Run a competitor scan on one URL." |
| **STANDARD** | 5K – 30K tok | one specialist + verification | "Write a blog article on X with quality gate." "Run a full audit on a prospect." "Build a newsletter issue." |
| **DEEP** | 30K – 100K tok | multi-specialist chain + structured-skepticism | "Build a client weekly report from scratch." "Diagnose why the social cron is failing." "Refactor a workflow that touches 3 agents." |
| **STRATEGIC** | 100K – 200K tok | full cabinet (ceo + architect) + Observer team + verification | "Design a new agent." "Plan the next milestone." "Audit the brain end-to-end." "Build an investor deck for a partner." |

## How to invoke

The classifier should run inside the `signal-amplifier` brief, returning `EFFORT_TIER` as one of the five labels.

If the inbound ask is ambiguous between two tiers, **err one tier higher** — under-spending on a STRATEGIC ask costs far more than over-spending on a STANDARD ask.

## Tier-specific rules

### TRIVIAL
- No spawning. Answer in line in <3 sentences.
- Log nothing. Don't burn audit-trail noise on these.

### QUICK
- One specialist. One prompt. No review pass.
- If the specialist returns more than one screen of output, you mis-sized — bump to STANDARD next time.

### STANDARD
- One specialist + verification (verification-before-completion skill).
- Quality gate per `quality-gate-enforcement` matrix runs before publish.
- INFLIGHT.md gets one entry.

### DEEP
- Chain of 2-4 specialists in parallel where independent, sequential where dependent.
- Structured-skepticism pass (Observer team OR scope-assumptions skill).
- INFLIGHT.md gets a thread, updated through the run.
- Consider Builder + Observer dual-team pattern from `workflow-orchestrator`.

### STRATEGIC
- Full cabinet protocol. ceo + architect both review.
- Composite skills active throughout (COMPOSITE-EXECUTION-FUNNEL, COMPOSITE-STRUCTURED-SKEPTICISM at minimum).
- Observer team mandatory.
- the founder's signoff required at brainstorming gate AND before final commit.
- INFLIGHT.md gets a dedicated thread; SYSTEM-STATUS.md updates if architecture is touched.

## Common mis-sizing patterns

| Mis-sizing | Symptom | Fix |
|---|---|---|
| TRIVIAL → QUICK | Burning a specialist on a 1-line lookup | If it can be answered from memory or one tool call, in-line it. |
| QUICK → STANDARD | Wasting verification on a low-stakes draft | If publish/send is auto and stakes are low, skip the review pass. |
| STANDARD → DEEP | Burning structured-skepticism on a routine deliverable | If the deliverable is a known pattern with a published quality-gate row, no Observer team needed. |
| DEEP → STRATEGIC | Calling a cabinet meeting for a refactor | If only one domain is touched (just code, just content), no cabinet — single agent + verification. |
| Under-sizing STRATEGIC → DEEP | Missing the Observer pass on an irreversible call | Architect catches this in the cabinet review. If architect wasn't consulted, you under-sized. |

## Bottom line

**Size the ask first. Spend tokens accordingly. Don't pretend a strategic ask is a quick one to save 10 minutes — the rework costs days.**
