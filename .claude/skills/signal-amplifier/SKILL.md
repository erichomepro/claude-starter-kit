---
name: signal-amplifier
description: Voice-to-text cleanup + memory anchoring + 100%-signal brief construction. Fires on every inbound message before triage and routing. Returns ASK_SUMMARY / PATTERN / IMPLIED_CHAIN / CONDITIONAL_TRIGGERS / CONTEXT_ANCHORS / MISSING_INTEL / EFFORT_TIER. the founder's input style is voice-first, multi-thread, often run-on — this skill turns chaos into a structured ask before a specialist sees it. Pattern stolen from Levi's Option Brain (2026-05-09).
---

# Signal Amplifier — Inbound Brief Constructor

## Overview

the founder talks fast. Voice-to-text drops punctuation. Asks bundle 3-5 implicit subtasks. Half the context lives in memory or INFLIGHT, not in the words on screen.

This skill is the cleanup layer. Before any specialist is spawned, the inbound message gets parsed into a structured brief that the rest of the system can act on without re-deriving intent.

Composes with `triage` (which sizes the brief) and `agent-orchestration` (which routes it).

## The Iron Law

```
NO SPECIALIST IS SPAWNED FROM RAW INBOUND TEXT.
Every ask passes through signal-amplifier first, comes out as a structured brief.
```

## Brief structure

For every inbound ask, return this block before deciding routing:

```
ASK_SUMMARY:        [one sentence, what is actually being requested]
PATTERN:            [is this a known recurring ask? if yes, name the workflow]
IMPLIED_CHAIN:      [what specialists/skills will likely be needed]
CONDITIONAL_TRIGGERS: [what only fires IF a precondition is met]
CONTEXT_ANCHORS:    [memory/INFLIGHT entries that are load-bearing here]
MISSING_INTEL:      [specific gaps — names, numbers, decisions the founder hasn't supplied]
EFFORT_TIER:        [TRIVIAL | QUICK | STANDARD | DEEP | STRATEGIC]
```

## Voice-to-text cleanup rules

the founder's input often looks like: *"this is just design time thinking time all that so don't actually build anything just brainstorm with me"*

Patterns to handle:

- **Run-on sentences** → split into 1-3 distinct sub-asks if separable
- **Implicit "and"** → look for topic shifts mid-sentence; promote each topic to a subtask
- **Filler words** ("just", "kind of", "all that") → strip from the structured ASK_SUMMARY but preserve in raw quote if it carries tone
- **Multi-target ambiguity** ("our system" / "the brain" / "the agency") → resolve against `.context/SYSTEM-STATUS.md`
- **Time anchors** ("yesterday", "last Friday", "before") → resolve to absolute dates
- **Imperative without subject** ("audit X") → infer the audit type from preceding context, OR flag as MISSING_INTEL

## Memory anchoring

Before constructing the brief, scan:

1. `.context/INFLIGHT.md` — what threads are already open
2. `.context/SYSTEM-STATUS.md` — current architecture state
3. `.context/RECENT-CHANGES.md` — last 20 session summaries
4. `MEMORY.md` index — surface relevant memories by topic

Pin the matched context as `CONTEXT_ANCHORS`. The downstream specialist gets these in the prompt so they don't re-derive history.

## Recognition patterns (Acme-specific)

Common inbound patterns that should be recognized and tagged immediately:

| Pattern | Trigger words | Implied chain |
|---|---|---|
| **Content engine fire** | "blog about X", "write an article on", "publish a post about" | `content-lead` → `seo-content-quality-gate` → `social-media` repurpose |
| **Newsletter build** | "newsletter for", "next issue", "this week's digest" | `content-lead` → newsletter template → FB+LinkedIn distribution + FB Group draft |
| **Outreach campaign** | "reach out to", "draft an email for", "follow up with" | `growth-lead` → `cold-email` skill → `never-name-clients-in-outreach` gate → Discord approval |
| **Audit a prospect** | "audit X", "score their site", "check their GBP" | `growth-lead` → `seo-audit` + `reputation` + `competitor-intel` parallel → audit PDF |
| **Client weekly** | "report for [client]", "weekly for X", "monthly rollup" | `client-success` → live data pull → brand DNA template → `quality-gate-enforcement` |
| **GBP post** | "google post for", "GBP for X", "review response for" | `google-business` → quota-aware draft-and-queue (case 5-4273000039854) |
| **System change / new tool** | "build agent", "new skill", "audit the brain" | `architect` (warehouse check) → cabinet review with `ceo` → unanimous |
| **Brainstorm only** | "thinking", "brainstorm", "don't build anything" | `brainstorming` skill, HARD GATE — no implementation |
| **Investor / partner deck** | "presentation for", "deck for", "pitch to" | `frontend-design` + brand cyber-luxe palette + `feedback_demo_pages_not_pptx` |

## Missing-intel discipline

`MISSING_INTEL` should list **specific gaps**, not vague requests for "more context."

Bad: "Need more info from the founder."
Good:
- Target client name (the ask says "the report" — which client?)
- Send-by date (no deadline given but copy says "this week")
- Whether to publish or queue for review (no approval gate stated)

If `MISSING_INTEL` is non-empty, downstream routing should be BLOCKED until the founder fills it. Do not guess the gaps — guessing creates the rework loop.

## What signal-amplifier does NOT do

- It does not answer the ask. That's the routed specialist's job.
- It does not decide who runs the ask. That's `agent-orchestration` after triage.
- It does not run quality gates. That's `quality-gate-enforcement` at publish time.
- It does not write to INFLIGHT. The specialist that runs the ask writes the entry.

## Stop condition

Brief constructed. Output the structured block. Pass to triage + orchestration. STOP.
