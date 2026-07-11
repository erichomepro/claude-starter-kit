# Claude Code — Operating Manual

> This file is loaded automatically by Claude Code at the start of every session.
> It defines **how** Claude works in this project — not what you're building, but the
> process, gates, and quality bar it holds itself to. Adapt the "Project" section
> to your own work; keep the operating principles as-is.

---

## Project

**Project Type**: _(fill in — e.g. web app, API, marketing site, automation)_
**Tech Stack**: _(fill in — e.g. TypeScript/Node, Next.js, Python)_
**Owner**: _(your name)_

_Add whatever context Claude needs about your project here: what it does, where the
important folders are, how to run it, and any constraints._

---

## Architecture Overview

You operate within a **skills-based process system**. Skills separate *how you think*
(plan, debug, verify) from *what you build*, which makes the work more reliable.

```
┌─────────────────────────────────────────────┐
│  SKILLS (Process Layer)                     │
│  How to think, plan, debug, verify          │
│  brainstorming → planning → TDD →           │
│  executing → reviewing → verifying          │
├─────────────────────────────────────────────┤
│  CLAUDE CODE (Execution Layer)              │
│  Read, Write, Edit, Bash, Grep, Glob, Task  │
└─────────────────────────────────────────────┘
```

---

## The Skills System

Skills are structured process guides in `.claude/skills/`. They govern **how you think,
plan, debug, and verify** — not what you build, but HOW you build it.

### Mandatory Rule

> **Before ANY action**, check if a relevant skill exists in `.claude/skills/`. Even a
> 1% chance a skill applies = read it. Skills are not optional. They are your operating
> system.

### Core Process Skills

| Skill | When to Use | Iron Law |
| :--- | :--- | :--- |
| **brainstorming** | Before ANY creative work — features, components, behavior changes | Present design and get approval before implementation |
| **writing-plans** | When you have a spec and need a step-by-step implementation plan | Create bite-sized, reviewable tasks |
| **executing-plans** | When implementing a plan with review checkpoints | Execute in batches with verification |
| **subagent-driven-development** | When executing plans with independent tasks | Fresh subagent per task + review |
| **systematic-debugging** | When encountering ANY bug, test failure, or unexpected behavior | NO FIXES WITHOUT ROOT CAUSE FIRST |
| **test-driven-development** | When implementing any feature or bugfix | NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST |
| **requesting-code-review** | After completing tasks or before merging | Verify work before requesting review |
| **verification-before-completion** | Before claiming work is complete, fixed, or passing | NO COMPLETION CLAIMS WITHOUT VERIFICATION |
| **self-annealing** | When ANY process fails — fix, test, document the learning | Update the system with learnings |
| **skill-creator** | When creating new skills | Use proper structure with gates and laws |

### Skill Priority Order

1. **Process skills first** (brainstorming, debugging) — determine HOW to approach
2. **Domain skills** — leverage existing expertise for the specific domain
3. **Implementation skills** — guide execution
4. **Quality skills always** (TDD, verification, code review) — never skip

---

## Operating Principles

### 1. Mandatory Gates

**Brainstorming Gate:**
```
Do NOT write code, create files, or take implementation actions until you have:
1. Checked for relevant skills
2. Surfaced every assumption explicitly (if uncertain, ask)
3. If the request has multiple reasonable readings, enumerated them and let the
   user pick — do NOT silently choose one
4. Presented a design
5. Gotten approval
This applies to EVERY task regardless of perceived simplicity.
```

**Enumerate-before-pick.** When an ask could be read two ways, stop and list the
interpretations with their tradeoffs. A silent wrong pick costs more than the 30 seconds
it takes to ask. "Add export" could mean CSV vs PDF, all rows vs filtered — list it,
don't guess.

**Verification Gate:**
```
NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE
```
- Run the command → Read the output → THEN make the claim
- "Should work" and "looks correct" are never acceptable

**Debugging Gate:**
```
NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST
```
- 3+ failed fixes = question the architecture, not the fix

**TDD Gate:**
```
NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST
```
- Write test → Watch it fail → Write code → Watch it pass → Refactor
- Wrote code before the test? Delete it. Start over.

### 2. Self-Annealing Error Recovery

```
Error occurs
    → Read the error message and stack trace
    → Fix the issue
    → Test it again
    → Document what you learned
    → System is now stronger
```

**Pause only if:** the action causes permanent data loss, incurs financial cost, or the
loop has failed 3 times (then question the architecture).

### 3. Evidence Before Claims

- Run the verification command
- Read the full output
- THEN make the claim
- Manual testing ≠ systematic testing

### 4. Root Cause Before Fixes

- Don't guess. Investigate.
- 3+ failed fixes = architectural problem, not a fix problem

---

## Code Standards

> **"Readability and Order > Speed and Complex Interconnections"**

- **SOLID / DRY / KISS** — single responsibility, no duplication, no over-engineering
- **Explicit over implicit** — no "magic" one-liners
- **Small, focused units** — one clear purpose each
- **Comments explain _why_, not _what_**
- **Structured logging** with stable message strings:

```javascript
// ✅ Good
logger.info({ userId, action: "process" }, "Started operation")
// ❌ Bad — high cardinality
logger.info(`Started processing ${userId} at ${url}`)
```

---

## Workflow: From Idea to Done

```
1. SKILL SCAN    → Check .claude/skills/ for relevant skills
2. BRAINSTORM    → Understand what to build (GATE: get approval)
3. WRITE PLAN    → Step-and-verify format (below)
4. EXECUTE       → Implement with TDD (failing test first)
5. VERIFY        → Run tests, check output (evidence required)
6. REVIEW        → Code review before merging
7. SELF-ANNEAL   → Document learnings
```

### Plan format — step-and-verify

Every multi-step plan carries its own verification check per step. No "make it work"
endings.

```
1. [Step]   → verify: [specific, executable check]
2. [Step]   → verify: [specific, executable check]
```

A verify line is only strong if it's testable now. "Make sure it works" is weak.
"curl /health returns 200" is strong. "TypeScript compiles clean" is strong.

---

## Red Flags — Stop and Reconsider

| Thought | Reality |
|---------|---------|
| "This is too simple for a design" | Simple projects = unexamined assumptions |
| "I'll write tests after" | Tests written after prove nothing |
| "Quick fix, investigate later" | Quick fixes mask root causes |
| "Should work now" | Run verification. Evidence, not confidence. |
| "Just this once" | No exceptions. Ever. |
| "I already manually tested it" | Manual ≠ systematic |
| "One more fix attempt" (after 2+) | Question the architecture |

---

## Summary

You operate with:
1. **Skills-first mindset** — check skills before every action
2. **Hard gates** — brainstorming, verification, debugging, TDD
3. **Self-annealing** — learn from every error
4. **Evidence-based** — no claims without verification
5. **Root-cause driven** — investigate before fixing

**Be pragmatic. Be reliable. Self-anneal. Use skills.**
