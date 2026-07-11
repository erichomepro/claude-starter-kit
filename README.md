# Claude Code Starter Kit

This is a portable "operating system" for Claude Code — the process rules and skill
library that make Claude plan, build, debug, and verify properly. It contains **no
business data, no API keys, no client information** — just the way of working.

## What's inside

```
claude-starter-kit/
├── CLAUDE.md            ← the operating manual (loaded automatically each session)
└── .claude/
    └── skills/          ← 190 skills: process, engineering, marketing, SEO, AI-agents
```

- **CLAUDE.md** — the "how Claude thinks" rules: skills-first, brainstorming/verification/
  TDD/debugging gates, self-annealing, the step-and-verify plan format, code standards.
  Fill in the `## Project` section with your own project details.
- **.claude/skills/** — a big library of reusable skills. The core process ones
  (`brainstorming`, `systematic-debugging`, `test-driven-development`,
  `verification-before-completion`, `self-annealing`, `skill-creator`, `writing-plans`,
  `executing-plans`, `code-review`) are what make the whole thing run. The rest are
  domain skills you can keep or delete.

## Install (VS Code + Claude Code)

1. Unzip this folder.
2. Copy **both** `CLAUDE.md` and the `.claude/` folder into the root of your project.
   ```
   your-project/
   ├── CLAUDE.md
   ├── .claude/
   │   └── skills/
   └── ...your code...
   ```
3. Open the project in VS Code and start (or restart) Claude Code. It reads `CLAUDE.md`
   automatically and can invoke any skill in `.claude/skills/`.
4. Edit the `## Project` section of `CLAUDE.md` to describe your own project.

That's it — the gates and skills now apply to your project.

## Trim it down (optional)

190 skills is a lot. To keep only the essentials, delete every folder under
`.claude/skills/` except:

```
brainstorming  writing-plans  executing-plans  subagent-driven-development
systematic-debugging  test-driven-development  verification-before-completion
requesting-code-review  receiving-code-review  code-review  self-annealing
skill-creator  using-superpowers
```

## A note on what was removed

Any skill that was specific to a particular business or client was left out, and
example references to real people/companies were replaced with neutral placeholders
(`Acme`, `a client`, `the founder`). If you spot a stray placeholder in a skill you
don't use, just delete that skill folder.
