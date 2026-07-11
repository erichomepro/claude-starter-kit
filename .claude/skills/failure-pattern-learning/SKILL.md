---
name: failure-pattern-learning
description: Composite meta-skill that wraps self-annealing + memory-write + skill-update into a single named workflow. When ANY system error or repeat failure is detected, this skill enforces the loop — detect → record (memory) → fix (workflow / skill / hook / agent prompt) → verify cannot recur. The bug doesn't get the privilege of repeating. Pattern stolen from Levi's Option Brain (2026-05-09).
---

# Failure Pattern Learning — Self-Annealing Meta-Skill

## Overview

The brain already has the `self-annealing` skill (fix → test → document). This skill is the **meta-wrapper** that ensures every failure becomes a permanent system improvement, not just a one-time fix.

Composes with `self-annealing` (the actual fix loop), `agent-memory-systems` (where the lesson lives), and the existing skill / hook / agent files (where the fix gets codified).

## The Iron Law

```
A FAILURE THAT CAN HAPPEN AGAIN HAS NOT BEEN FIXED.
Every failure becomes a permanent system change OR it gets re-classified as expected behavior.
There is no third option.
```

## The 4-step loop

### 1. DETECT

Trigger conditions:
- Tool/skill failure (error in execution, wrong output format, broken trigger)
- Specialist returns garbage (verification-before-completion catches this)
- the founder corrects something twice in a row (repeat correction = pattern)
- Same support ticket pattern recurring in `support_tickets` table
- Same RUNTIME error in `automations_log` showing up across sessions
- Memory recall returning stale or wrong context
- Cron / workflow silently not firing (caught by `agent-telemetry` / `quota-guardian`)

When triggered, immediately stop spawning new work in the affected area. The compounding cost of running on a broken system exceeds the cost of pausing.

### 2. RECORD

Write to one or more of these depending on the failure type:

| Failure type | Where it lives |
|---|---|
| the founder correction (preference / brand / scope rule) | `MEMORY.md` index → new feedback memory file |
| Skill malformed / trigger broken | Direct edit on `.claude/skills/<name>/SKILL.md` + run `heal-skill` |
| Agent producing bad output | Direct edit on `.claude/agents/<name>.md` (prime directive or hard gate) |
| Workflow silently failing | `support_tickets` Supabase row + `automations_log` entry |
| Code-level bug | git commit fixing root cause + test that reproduces it |
| Architectural pattern that breaks repeatedly | `.context/SYSTEM-STATUS.md` update + new hook in `.claude/hooks/` |

The record IS the fix's prerequisite. If you can't articulate the failure clearly enough to record it, you can't fix it permanently — you'll only patch the symptom.

### 3. FIX

Apply the actual change to the system layer that owns the failure:

- **Workflow:** Edit the `.ts` file or the cron config. Add a guard. Add a verification check.
- **Skill:** Edit `SKILL.md`. Tighten the trigger or the iron law or the matrix row.
- **Hook:** Add a new pre-commit / pre-publish / pre-tool-use hook in `.claude/hooks/`.
- **Agent prompt:** Edit `.claude/agents/<name>.md` prime directives. Add the gate that prevents the recurrence.
- **Memory:** Add the feedback file. Update the index. Other sessions will see the rule.
- **Database:** Add a constraint, an RLS policy, an audit trigger, an index that makes the bug structurally impossible.

The fix MUST live at the layer that prevents recurrence. A code fix for a missing-context error is wrong; the fix is a memory write or a hook. A memory fix for a tsc error is wrong; the fix is a build-step gate.

### 4. VERIFY CANNOT RECUR

Run a synthetic re-trigger:

- For a hook → submit a known-bad input, confirm the hook blocks
- For a skill → re-trigger the workflow that hit the original failure, confirm the skill now catches it
- For a memory rule → start a fresh session in your head, ask "would the rule fire on the same ask?" If no, the rule is too narrow.
- For a code fix → write the test that reproduces the failure, confirm it now passes

If verification fails, return to step 3. The fix is not done.

## Common Acme failure patterns + their canonical fixes

| Failure | Layer | Fix pattern |
|---|---|---|
| Em-dash leaks into client copy | Hook + skill | `no-em-dashes-in-client-copy` skill + pre-commit linter |
| Client name leaks into outreach | Hook + skill | `never-name-clients-in-outreach` skill + outreach pre-publish gate |
| Migration shipped without RLS | DB audit | `scripts/db/audit-rls-coverage.ts` + pre-commit guard |
| Paid API call accidentally fired | Code + skill | `quota-guardian` + `no-surprise-costs` skill |
| Secret leaked in commit | Hook | `secrets-leak-scanner` skill + pre-commit hook |
| Cron silently not firing | Telemetry | `agent-telemetry` + `automations_log` + ticket creation |
| Two Claude sessions racing on same thread | Memory | `.context/INFLIGHT.md` + `git pull --rebase` discipline |
| Worker offline but laptop sends to it | Heartbeat | `pulse_brain_sync_state` + TopBar dot |
| Skill triggers on wrong intent | Skill description | Tighten YAML description; add explicit "When NOT to use" |
| Same ticket pattern reappearing | Pattern recognition | Aggregate into a meta-ticket; fix at the system layer |

## What this skill does NOT do

- It does not catch failures in real-time. That's the job of telemetry, hooks, and `verification-before-completion`.
- It does not decide WHICH layer owns the fix. That's a judgment call — usually obvious, sometimes requires `architect` consultation.
- It does not skip the verification step. If verification doesn't run, the bug is not fixed.

## Anti-patterns

- "I'll just fix it for now" → the fix doesn't live at the layer that prevents recurrence; the bug returns
- "I'll document the failure in passing" → no memory write, no hook, no gate; the system has not learned
- "Verification feels excessive for this one" → if it's important enough to fix, it's important enough to verify
- Fixing the symptom (a wrong output) without fixing the cause (a wrong rule)
- Adding a memory rule so narrow it only catches the exact past failure (must catch the pattern, not the instance)

## Stop condition

All four steps run. The verification passes. INFLIGHT logged with `note` kind. STOP.
