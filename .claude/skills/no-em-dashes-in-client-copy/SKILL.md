---
name: no-em-dashes-in-client-copy
description: Strip em-dashes from any client-facing copy — they read as an AI tell to readers. Triggers on edits to website copy, email templates, social posts, presentations, partner pages, articles, newsletter content, or any string that ships to a client / principal / prospect. Use periods, commas, colons, or rephrase instead.
---

# No Em-Dashes in Client Copy

Em-dashes (—) and en-dashes (–) read as AI-generated to modern readers. ChatGPT and Claude default to them; humans rarely type them; the moment a reader sees one in marketing copy, they flag it as "an AI wrote this" and trust drops.

Memory note `feedback_no_em_dashes.md` (the founder, 2026-04-XX): *"Never use em-dashes in client copy — they're an AI tell. Use periods/commas/colons or rephrase."*

## When this applies

Triggers on any edit that produces or modifies copy for an external audience:

- Website copy (homepages, partner pages, calendar pages, blog posts, articles, marketing pages)
- Email templates (newsletter, drip, outreach, supplier emails, follow-ups)
- Social media posts (Facebook, LinkedIn, Instagram, X)
- Presentations / proposals / pitch decks
- AI agent system prompts that produce client-facing output (newsletter generation, article generation, social-media repurpose, lead-gen drafter, ai-receptionist)
- Email signatures and disclaimers
- Any string in the codebase that ends up in front of a principal, prospect, or external partner

Does NOT apply to:
- Internal code comments
- Staff-only Discord messages
- Internal docs (CLAUDE.md, intel notes, build plans)
- Memory files
- Commit messages

## The rule

**Replace every em-dash and en-dash in client copy with one of:**

- A period (most common — splits the sentence)
- A comma (when the dash was loose punctuation)
- A colon (when the dash introduced a list or clarification)
- Parentheses (when the dash was an aside)
- A rewrite that drops the dash entirely

If the original sentence was: *"Acme is a private lifestyle fixer — discreet, fast, precise."*
Replace with: *"Acme is a private lifestyle fixer. Discreet, fast, precise."*

Or: *"Acme is a private lifestyle fixer: discreet, fast, precise."*

## The audit step

Before claiming any client-copy fix or content change is done:

1. Grep the affected file(s) for the em-dash character: `—` (U+2014) AND the en-dash: `–` (U+2013)
2. If found, verify each one is in code-comment-only territory or replace it
3. For LLM prompt templates that produce client-facing strings, ALSO add the rule to the prompt itself: *"Do not use em-dashes or en-dashes. Use periods, commas, or colons."*
4. If you're editing a generator (newsletter prompts, article prompts, etc.), scan the example outputs — the LLM follows examples more than instructions, so demonstrate the no-dash rule in any example you provide

## Source memory

- `feedback_no_em_dashes.md` — origin rule
- Related: `feedback_sirr_outcomes_not_options.md`, `feedback_no_luxury_jargon.md`

## Common slip patterns

- AI-generated marketing copy (Claude default behavior includes em-dashes)
- Pasted content from ChatGPT or other LLMs
- Imported templates from agencies / consultants
- Press releases (PR style guides love em-dashes)
- Blog posts pulled from an outline that an AI wrote

When in doubt: search the file before commit, swap the dash, ship.
