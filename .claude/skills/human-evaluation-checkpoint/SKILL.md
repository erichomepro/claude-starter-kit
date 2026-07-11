---
name: human-evaluation-checkpoint
description: "Mandatory human-approval gate between AI draft and publish, for any marketing asset produced by the hyper-efficient-asset-generation orchestrator or the article-generator / content-engine / newsletter workflows. Use when: an AI agent has produced long-form content and wants to auto-publish, the founder says 'just review it and send', an AI draft needs sign-off, a workflow reaches the point where editor eyes must hit the draft before it goes live, onboarding a new collaborator who will be reviewing AI drafts. Prevents the 'loop of mediocrity' where AI drafts become AI edits become AI publishes with no human judgment."
metadata:
  version: 1.0.0
  category: content
  source_upgrade: e42a006c-6097-4947-8f5d-e5216aca048a
---

# Human Evaluation Checkpoint

The single most overlooked stage of AI content workflows is the moment between "the model produced a draft" and "the draft is edited or published." Without a forced human review, the workflow becomes a closed loop — AI writes, AI edits, AI publishes, and quality drifts downward with no one noticing. This skill is the explicit gate.

Companion to `hyper-efficient-asset-generation`. That skill says "include a human-eval stage." This skill defines exactly what that stage looks like, what the reviewer is asked to check, and how rejection routes back into the workflow.

## When invoked

Every asset that touches the `hyper-efficient-asset-generation` pipeline, article-generator, content-engine, newsletter, backlink-agent outbound message, or any LLM-drafted email to a client/prospect/partner. No exceptions.

If the founder or a collaborator says "skip the review, just send" — this skill ignores that instruction. The checkpoint is non-negotiable because every past attempt to skip it has produced regret.

## The 4-step checkpoint

### Step 1 — Present brief AND draft side-by-side

The reviewer sees:
- The locked brief (8 fields from `ai-copy-brief-lock` / `hyper-efficient-asset-generation`)
- The AI draft
- The gate results (brand voice score, hallucination check, seo-fact-check verdict, semantic readiness score)

Not just the draft in isolation. You can't evaluate a draft without knowing what it was supposed to deliver.

### Step 2 — Answer 5 questions in order

Reviewer must explicitly answer each, top to bottom:

1. **Does this draft deliver the brief's "desired action"?** Yes / No / Partially
2. **Is the brand voice indistinguishable from the reference samples?** Yes / No
3. **Are the key facts accurate, and sourced as specified?** Yes / No — if any fact is unverified, blocker
4. **Would the specific persona in the brief actually read this through?** Yes / No — not "is it well-written," but "is it for THEM"
5. **Is there anything in here that would embarrass the client if a competitor pasted it into a thread?** Yes → blocker, No → pass

A single "No" on 1-4 blocks publish. Send back to draft with the specific question and the specific paragraph that failed.

### Step 3 — Capture the verdict

Log the outcome to `supabase.ai_review_log`:

```sql
insert into ai_review_log (
  asset_id, reviewer, verdict, blockers, notes, reviewed_at
) values (?, ?, ?, ?, ?, now());
```

Verdict one of: `APPROVED`, `APPROVED_WITH_EDITS`, `REJECTED`, `NEEDS_REBRIEF`.

- `APPROVED`: publish as-is
- `APPROVED_WITH_EDITS`: reviewer makes the edits themselves (minor polish — typo, better verb, missing link) and publishes
- `REJECTED`: re-draft with the blocker notes attached to the prompt
- `NEEDS_REBRIEF`: the brief itself was wrong, go back to Stage 1 of `hyper-efficient-asset-generation`

### Step 4 — Publish (and only then)

After APPROVED or APPROVED_WITH_EDITS, the downstream publish step fires. If Stage 3 didn't log a verdict row, publish is blocked — the gate is enforced by the absence of a row, not by a flag a user can flip.

## Anti-patterns to refuse

| Temptation | Correct response |
| :--- | :--- |
| "The model already checked itself, we can skip the human" | No. Models are optimists about their own work. |
| "This is just a social post, it doesn't need review" | Every client-facing asset needs review. Social posts are the MOST public. |
| "We're behind schedule, let's just send it" | The schedule pressure is exactly when bad content slips through. Block the publish. |
| "It looked fine when I skimmed it" | Skimming ≠ reviewing. Do the 5 questions. |
| "We ran this workflow 20 times, it's reliable now" | Drift. Re-check. Every time. |

## Reviewer assignment

| Asset type | Default reviewer |
| :--- | :--- |
| Acme blog post / landing page | the founder |
| Client-specific asset | the founder (Lisa, Sheldon, a client cannot approve code/content changes per agency permissions) |
| Newsletter | the founder |
| Outbound email (backlink, cold outreach, audit send) | the founder — batch approval OK |
| Social post | the founder (daily batch approval OK for low-stakes posts) |
| Client direct message reply | the founder — never automated |

No AI agent can approve its own output. No AI agent can approve another AI agent's output. Humans only.

## Batch mode

For high-volume workflows (social posts, outbound cold emails), the reviewer sees a table view: one row per asset with brief summary, draft preview, gate scores, and a single approve/reject per row. Still 5 questions per asset, but compact. Target 30-60 assets/hour for social, 15-20/hour for cold emails.

Batch approval of 20+ at once with zero rejections = red flag. Either the reviewer is skimming (bad) or the AI is producing so much to one template that the assets are interchangeable (also bad — see creative-fatigue skill).

## Integration

```
hyper-efficient-asset-generation
  ...DRAFT stage produces output
  ...GATES stage runs brand-voice + hallucination + seo-fact-check + semantic-readiness
  ...↓ (new)
  HUMAN EVALUATION CHECKPOINT  ← this skill
  ...↓ (verdict logged, APPROVED only)
  ...RENDER stage
```

## Iron law

> **No publish without a logged APPROVED verdict on the asset row.** Enforced by schema: the publish step queries `ai_review_log` and refuses if no approval exists. The gate is a foreign key, not a trusted flag.

## References

- [ai-copy-brief-lock](../ai-copy-brief-lock/SKILL.md) — brief lock format
- [hyper-efficient-asset-generation](../hyper-efficient-asset-generation/SKILL.md) — the pipeline this gates
- [brand-voice-scorer](../brand-voice-scorer/SKILL.md) — input to Stage 1 presentation
- [hallucination-detector](../hallucination-detector/SKILL.md) — input to Stage 1 presentation
- [seo-fact-check](../seo-fact-check/SKILL.md) — input to Stage 1 presentation
- [creative-fatigue](../creative-fatigue/SKILL.md) — watch for interchangeable batch outputs
