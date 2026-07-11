---
name: skill-creator
description: Create new Claude Code skills with proper structure, YAML frontmatter, gates, and documentation
allowed-tools:
  - Read
  - Write
  - Glob
  - Grep
model: sonnet
---

# Skill Creator

Creates new, well-structured skills for Claude Code following best practices.

## Overview

This skill guides you through creating a new skill with proper:
- YAML frontmatter configuration
- Hard gates and iron laws
- Checklists and workflows
- Anti-patterns and red flags
- Documentation

## When to Use

Use when:
- User explicitly requests creating a new skill
- You've identified a reusable process that should be a skill
- You need to document a workflow for repeated use

## The Process

### Step 1: Understanding the Skill Purpose

Ask the user:
1. What task or workflow should this skill handle?
2. When should Claude invoke this skill?
3. What are the inputs and outputs?
4. What tools will this skill need?
5. Are there any non-negotiable rules (iron laws)?

### Step 2: Identify Skill Type

Determine the skill category:

**Process Skills** (HOW to work):
- Brainstorming, planning, debugging
- Quality gates (TDD, verification, code review)
- Workflow orchestration

**Domain Skills** (WHAT to build):
- Technology-specific (Next.js, React, PostgreSQL)
- Platform-specific (Vercel, AWS, Shopify)
- Task-specific (API design, database modeling)

**Tool Skills** (USING tools):
- MCP server integration
- CLI tool usage
- Service integration (GitHub, Stripe, etc.)

### Step 3: Design the Structure

```markdown
---
name: skill-name
description: "Trigger-rich description with keywords"
allowed-tools:
  - Read
  - Write
  - (list only needed tools)
model: sonnet  # or opus, haiku
disable-model-invocation: false  # true for dangerous ops
---

# Skill Title

## Overview
Brief explanation of what this skill does and when to use it.

## Iron Law (if applicable)
```
NON-NEGOTIABLE RULE IN CAPS
```

## When to Use
- Specific trigger scenarios
- Context where this applies

## The Process / Checklist
Step-by-step workflow

## Red Flags / Anti-Patterns
Things that indicate the user should STOP and reconsider

## Examples (if helpful)
Concrete usage examples

## Edge Cases
How to handle unusual situations
```

### Step 4: Add Appropriate Gates

#### Hard Gates (MUST do before proceeding)
```markdown
<HARD-GATE>
Do NOT proceed until [condition is met]
</HARD-GATE>
```

#### Iron Laws (Non-negotiable rules)
```markdown
## The Iron Law

\```
NO [BAD THING] WITHOUT [GOOD THING] FIRST
\```
```

#### Red Flags (Warning signs)
```markdown
## Red Flags — STOP

If you catch yourself thinking:
- "Quick fix for now"
- "Should work"
- "Just this once"

STOP. Return to [phase/step].
```

### Step 5: Define Tool Requirements

Only include tools you actually need:

```yaml
allowed-tools:
  - Read        # Reading files
  - Write       # Creating files
  - Edit        # Modifying files
  - Bash        # Running commands
  - Grep        # Searching code
  - Glob        # Finding files
  - Task        # Spawning subagents
  - WebFetch    # Fetching web content
  - WebSearch   # Searching web
```

### Step 6: Set Model Appropriately

- **haiku**: Quick, straightforward tasks (cheapest)
- **sonnet**: Most skills (balanced)
- **opus**: Complex reasoning, large context needs

### Step 7: Add Progressive Disclosure

For complex skills:
- Core instructions in SKILL.md
- Detailed docs in `references/`
- Link to references as needed

```markdown
See [detailed examples](references/examples.md) for more patterns.
```

### Step 8: Write the Skill File

1. Create directory: `.claude/skills/[skill-name]/`
2. Create `SKILL.md` with the structure above
3. Add `references/` directory if needed
4. Test trigger keywords in description

### Step 9: Test the Skill

Verify:
- Description has relevant trigger keywords
- YAML frontmatter is valid
- Tools list is minimal
- Instructions are clear and actionable
- Gates and laws are enforceable

## Skill Creation Checklist

- [ ] Name is clear and descriptive
- [ ] Description is trigger-rich with keywords
- [ ] Only necessary tools included
- [ ] Model selection is appropriate
- [ ] Has clear "When to Use" section
- [ ] Process is step-by-step
- [ ] Red flags / anti-patterns included
- [ ] Examples provided (if helpful)
- [ ] Edge cases documented
- [ ] Hard gates added (if needed)
- [ ] Iron laws stated (if applicable)
- [ ] File saved to `.claude/skills/[name]/SKILL.md`

## Template for Quick Start

```markdown
---
name: my-skill
description: "What this does, when to use, key terms"
allowed-tools:
  - Read
  - Write
model: sonnet
---

# My Skill Title

## Overview
What this skill does and why it exists.

## When to Use
- Scenario 1
- Scenario 2

## The Process

### Step 1: [Action]
Details...

### Step 2: [Action]
Details...

## Red Flags
- Warning sign 1
- Warning sign 2

## Examples

Example usage...
```

## Examples of Well-Structured Skills

### Process Skill Example
```markdown
---
name: verification-before-completion
description: Verify work before claiming complete
---

# Verification Before Completion

## The Iron Law

\```
NO COMPLETION CLAIMS WITHOUT VERIFICATION
\```

## The Gate Function
1. IDENTIFY verification command
2. RUN the command (fresh)
3. READ full output
4. VERIFY confirms claim
5. ONLY THEN make claim
```

### Domain Skill Example
```markdown
---
name: nextjs-best-practices
description: Next.js App Router patterns and best practices
allowed-tools:
  - Read
  - Write
  - Edit
---

# Next.js Best Practices

## When to Use
Working with Next.js 13+ App Router projects.

## Key Principles
1. Server Components by default
2. Client Components only when needed
3. Parallel data fetching
...
```

## Red Flags When Creating Skills

- Too broad (trying to do too much)
- No clear trigger conditions
- Missing tool permissions
- No examples or edge cases
- Vague instructions

## After Creating a Skill

1. Save to `.claude/skills/[name]/SKILL.md`
2. Test by asking Claude to use it
3. Refine based on usage
4. Add to documentation
5. Share with team (if applicable)

## Notes

- Skills should be focused and single-purpose
- Prefer checklists to prose
- Use gates to enforce quality
- Make anti-patterns explicit
- Keep updating skills as you learn

---

**Remember**: Good skills are discovered through use, not designed in advance. Start simple, refine based on real usage.
