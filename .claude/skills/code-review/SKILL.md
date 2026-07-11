---
name: code-review
description: "Multi-agent code review — 5 parallel agents examine code from different perspectives (bugs, security, quality, tests, performance), then aggregate and rank findings. Our DIY version of Anthropic's Claude Code Review."
---

# Code Review — 5-Agent Multi-Perspective Review

Inspired by [Anthropic's Claude Code Review](https://code.claude.com/docs/en/code-review). Five specialized agents examine your code changes in parallel, each looking for a different class of issue. An aggregation step deduplicates, scores, and ranks findings.

## The 5 Review Agents

| Agent | File | Focus |
|-------|------|-------|
| **Bug & Logic** | `.claude/agents/review-bugs.md` | Logic errors, edge cases, regressions, type mismatches |
| **Security** | `.claude/agents/review-security.md` | Injection, auth, secrets, input validation, SSRF |
| **Quality & Style** | `.claude/agents/review-quality.md` | CLAUDE.md compliance, dead code, duplication, conventions |
| **Test Quality** | `.claude/agents/review-tests.md` | Coverage gaps, flaky tests, happy-path-only, mock quality |
| **Performance** | `.claude/agents/review-performance.md` | N+1 queries, blocking ops, memory leaks, hot paths |

## How to Use

### Quick: Review staged changes
```
/code-review
```

### Review specific files
```
/code-review src/agents/ceo-agent.ts src/lib/claude-client.ts
```

### Review a git diff range
```
/code-review HEAD~3..HEAD
```

## Orchestration Protocol

### Step 1: Gather the diff

Determine what to review:
- If files are specified: use those files
- If a git range is specified: `git diff <range>`
- If nothing specified: `git diff` (staged + unstaged changes)
- If no changes: `git diff HEAD~1..HEAD` (last commit)

Collect the full list of changed files and the diff content.

### Step 2: Launch 5 agents in parallel

Spawn all 5 review agents simultaneously using the Agent tool. Each agent gets:
- The list of changed files
- The diff content (or instruction to read the files)
- Their specific review focus (defined in their agent .md file)

**Prompt template for each agent:**
```
Review the following code changes. Read each changed file in full for context.

Changed files:
{file_list}

Diff:
{diff_content}

Follow your agent instructions. Return findings as the JSON array format specified in your agent definition.
```

**Agent configuration:**
- `subagent_type`: Use each agent name (review-bugs, review-security, review-quality, review-tests, review-performance)
- `model`: sonnet (good balance of speed and quality for review)
- `run_in_background`: true (all 5 run in parallel)

### Step 3: Aggregate findings

Once all 5 agents complete, combine their results:

1. **Parse** each agent's JSON array output
2. **Deduplicate** — if two agents flag the same file:line, keep the higher-confidence one
3. **Filter** — drop anything below 70 confidence
4. **Sort** — by severity (critical > high > medium > low), then by confidence descending
5. **Group** — by file for readability

### Step 4: Present the review report

Format as a markdown report:

```markdown
## Code Review Report

**Files reviewed:** {count}
**Findings:** {total} ({critical} critical, {high} high, {medium} medium, {low} low)
**Agents:** 5/5 completed

### Critical & High Findings

#### {file_path}

| Line | Severity | Agent | Issue | Suggestion |
|------|----------|-------|-------|------------|
| 42 | critical | security | SQL injection via unsanitized input | Use parameterized query |
| 87 | high | bugs | Off-by-one in loop boundary | Change < to <= |

### Medium & Low Findings

{same table format, collapsed if many}

### Summary

{2-3 sentence summary of overall code health and top priorities}
```

## Confidence Scoring

Each finding has a 0-100 confidence score:
- **90-100**: Almost certainly a real issue — concrete evidence in the code
- **70-89**: Likely a real issue — pattern matches known problems
- **Below 70**: Filtered out — too speculative

## When to Use This

**Always use before:**
- Merging to main
- Creating a PR
- Completing a major feature

**Optionally use for:**
- Reviewing someone else's code
- Pre-refactoring baseline
- Learning what patterns exist in unfamiliar code

## Cost

Uses your existing Max subscription tokens. Each review spawns 5 Sonnet agents in parallel — roughly equivalent to 5 normal Claude conversations. Typical review of 5-10 changed files takes ~30 seconds.

## Compared to Anthropic's Code Review

| Feature | Anthropic's | Ours |
|---------|------------|------|
| Agents | 5 | 5 |
| Perspectives | bugs, security, git history, PR comments, code comments | bugs, security, quality, tests, performance |
| Confidence scoring | Yes (80+ threshold) | Yes (70+ threshold) |
| Deduplication | Yes | Yes |
| GitHub PR integration | Yes (inline comments) | No (terminal report) |
| Cost | $15-25/review (Team/Enterprise) | Included in Max tokens |
| Availability | Team/Enterprise only | Works now |
