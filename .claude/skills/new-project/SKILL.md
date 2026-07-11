---
name: new-project
description: Initialize a new project from this template using agent teams, clone template to new folder, set up project structure, never modify the template itself
allowed-tools:
  - Bash
  - Write
  - Read
  - AskUserQuestion
model: sonnet
---

# New Project Initialization

Creates a new project by cloning this template to a separate folder, keeping the template pristine.

## The Iron Law

```
NEVER MODIFY THE TEMPLATE FOLDER
```

This template at `d:\Claud Super Agent Template\` must remain untouched. All work happens in cloned project folders.

## When to Use

When the user says:
- "Start a new project"
- "Create a new project"
- "Initialize a project"
- "Use this template for a new project"

## The Process

### Step 1: Gather Project Information

Ask the user:

1. **Project Name** (required)
   - What should we call this project?
   - Use kebab-case (e.g., "my-awesome-app")

2. **Project Type** (optional)
   - Web app, CLI tool, API, mobile app, game, etc.
   - This helps select relevant skills from the extended library

3. **Tech Stack** (optional)
   - Languages, frameworks, tools
   - Examples: "Next.js + TypeScript", "Python + FastAPI", "React Native"

4. **Project Location** (optional)
   - Default: `d:\Projects\{project-name}`
   - User can specify different location

### Step 2: Verify Location

Before cloning:

1. Check if target directory exists
2. If exists, ask user to confirm overwrite or choose different name
3. Get final confirmation before proceeding

### Step 3: Clone Template

```bash
# Example
cp -r "d:\Claud Super Agent Template" "d:\Projects\my-awesome-app"
```

**Important**: Use `cp -r` or `xcopy` to clone, NOT `git clone`. This is a file template, not a git operation.

### Step 4: Clean Up Template Artifacts

Remove template-specific files from the new project:

```bash
cd "d:\Projects\my-awesome-app"
rm -f COMPLETE_SYSTEM.md
rm -f GSD_GUIDE.md  # Will be referenced from template location
rm -f SKILLS_INDEX.md  # Will be referenced from template location
```

Keep:
- `.claude/` directory (skills, MCP config)
- `docs/` directory
- `CLAUDE.md` (will be customized)
- `README.md` (will be customized)
- `SETUP.md` (reference material)

### Step 5: Create Project-Specific Files

#### 5.1 Create PROJECT_INFO.md

```markdown
# {Project Name}

**Type**: {project-type}
**Tech Stack**: {tech-stack}
**Created**: {current-date}
**Template Version**: Super Agent Template v1.0

## Project Overview

{User will fill this in during brainstorming}

## Goals

{To be defined in brainstorming phase}

## Architecture

{To be defined in planning phase}

## Getting Started

See [HOW_TO_USE.md](HOW_TO_USE.md) for complete instructions on using this super agent system.
```

#### 5.2 Create HOW_TO_USE.md

This file explains how to use the complete system for THIS project. See template below.

#### 5.3 Customize CLAUDE.md

Update the CLAUDE.md with project-specific information while keeping the core structure.

#### 5.4 Customize README.md

Replace template README with project-specific README.

### Step 6: Initialize Git (Optional)

Ask if user wants to initialize git:

```bash
cd "d:\Projects\my-awesome-app"
git init
echo "node_modules/" > .gitignore
echo ".env" >> .gitignore
echo ".tmp/" >> .gitignore
git add .
git commit -m "Initial commit from Claude Code Super Agent Template"
```

### Step 7: Propose Agent Team Structure

Based on project type and tech stack, suggest an agent team structure:

**Example for Web App**:
```
I recommend creating an agent team with:
- Architecture Lead: Overall design and coordination
- Frontend Specialist: UI/UX implementation
- Backend Specialist: API and database
- Test Engineer: Test coverage and QA
- DevOps Engineer: Deployment and infrastructure

Would you like me to create this team structure?
```

### Step 8: Run GSD Initialize

After project is set up, offer to run GSD:

```
Project structure is ready! Would you like me to run GSD to capture your vision and create a roadmap?

I'll run: /gsd:new-project
```

### Step 9: Confirm Completion

```markdown
✅ Project Created Successfully!

**Location**: d:\Projects\my-awesome-app
**Template**: Cloned from Super Agent Template
**Next Steps**:

1. Read HOW_TO_USE.md - Complete system guide
2. Run /gsd:new-project - Capture vision and roadmap
3. Use brainstorming skill - Design your features
4. Create agent team - Parallel development

**Your project has**:
- 16 Superpowers process skills
- Access to 245+ extended skills
- GSD workflow system (5 phases)
- 15+ MCP servers configured
- Agent teams ready to use

Start building! 🚀
```

## HOW_TO_USE.md Template

When creating a new project, write this file:

```markdown
# How to Use This Super Agent System

This project was created from the **Claude Code Super Agent Template** and includes the most powerful development setup possible.

## 🎯 What You Have

### 1. Superpowers Process Skills (16 Skills)
**Location**: `.claude/skills/`

Your process discipline system. Key skills:
- `using-superpowers` - Enforces ALL skills (1% chance = must use)
- `brainstorming` - Design approval required before coding
- `test-driven-development` - RED-GREEN-REFACTOR, test first always
- `systematic-debugging` - Root cause analysis required
- `verification-before-completion` - Evidence-based completion

**Full list**: See [Template SKILLS_INDEX.md](d:\Claud Super Agent Template\SKILLS_INDEX.md)

### 2. GSD (Get Shit Done) v1.20.6
**Installed**: Globally at `~\.claude`

Context engineering system that prevents quality degradation.

**5-Phase Workflow**:
```
/gsd:new-project     → Initialize (capture vision)
/gsd:discuss-phase   → Discuss (clarify decisions)
/gsd:plan-phase      → Plan (research & task breakdown)
/gsd:execute-phase   → Execute (fresh context per task)
/gsd:verify-work     → Verify (test deliverables)
```

**Documentation**: [Template GSD_GUIDE.md](d:\Claud Super Agent Template\GSD_GUIDE.md)

### 3. Extended Skills Library (245+ Skills)
**Location**: `D:\Antigrativey Skill Sets\`

Domain expertise on-demand:
- AI/Agents, Web Dev, Marketing, Backend, Security, Voice AI, DevOps, Design, Games, etc.

**Catalog**: [AVAILABLE_AGENTS.md](D:\Antigrativey Skill Sets\AVAILABLE_AGENTS.md)

### 4. MCP Servers (15+ Configured)
**Location**: `.claude/mcp/mcp-settings.json`

Extended capabilities:
- GitHub, Sequential Thinking, Playwright, Filesystem, Memory, Time, etc.

**Guide**: [docs/MCP_SERVERS.md](docs/MCP_SERVERS.md)

### 5. Agent Teams
**Enabled**: Set `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` in settings

Multi-agent parallel execution for complex work.

**Guide**: [docs/AGENT_TEAMS.md](docs/AGENT_TEAMS.md)

---

## 🚀 Workflow: Building Features

### Phase 1: Initialize with GSD
```bash
/gsd:new-project
```
- Captures your vision
- Creates roadmap
- Defines architecture

### Phase 2: Design with Brainstorming
The `brainstorming` skill kicks in automatically (enforced by `using-superpowers`).

<HARD-GATE>
NO CODE will be written until:
1. Skills have been scanned (core + extended)
2. Design has been presented
3. You have approved it
</HARD-GATE>

### Phase 3: Plan with GSD
```bash
/gsd:plan-phase
```
- Researches best practices
- Creates XML task plan
- Uses relevant extended skills automatically

### Phase 4: Execute with Agent Teams + GSD

**Option A: GSD Execution (Recommended)**
```bash
/gsd:execute-phase
```
- Spawns executors with fresh 200k contexts
- Each task gets: TDD + verification + domain skills
- Runs in parallel waves
- Atomic commits per task

**Option B: Manual Agent Team**
```bash
"Create an agent team with:
- Frontend specialist
- Backend specialist
- Test engineer

Build the user authentication feature."
```

### Phase 5: Verify with GSD
```bash
/gsd:verify-work
```
- Tests each deliverable
- Uses `systematic-debugging` skill if failures
- Confirms success with evidence

### Phase 6: Review & Complete
- `requesting-code-review` skill
- `finishing-a-development-branch` skill
- `verification-before-completion` skill

---

## 🎯 Mandatory Quality Gates

These are ENFORCED by the system. No shortcuts allowed.

### Brainstorming Gate
```
NO CODE WITHOUT DESIGN APPROVAL
```

### TDD Gate
```
NO PRODUCTION CODE WITHOUT FAILING TEST FIRST
```

### Debugging Gate
```
NO FIXES WITHOUT ROOT CAUSE FIRST
```

### Verification Gate
```
NO COMPLETION CLAIMS WITHOUT VERIFICATION
```

---

## 💡 Best Practices for This Project

### 1. Always Start with GSD
```bash
/gsd:new-project  # For new features or major work
```

### 2. Let Skills Enforce Quality
When `brainstorming` blocks you from coding - **GOOD**.
When `test-driven-development` requires test first - **GOOD**.
These gates prevent wasted work.

### 3. Use Extended Skills Proactively
Before ANY task, check: [AVAILABLE_AGENTS.md](D:\Antigrativey Skill Sets\AVAILABLE_AGENTS.md)

Example: Building a Next.js app? Use `nextjs-best-practices` skill.

### 4. Use Agent Teams for Complex Work
- Multiple independent modules
- Cross-layer coordination (frontend/backend/tests)
- Parallel research or debugging
- New features spanning 5+ files

### 5. Trust the Process
- **Superpowers** = Process discipline
- **GSD** = Orchestration & context management
- **Extended Skills** = Domain expertise
- **Don't fight them** - they work together

---

## 🔧 Common Commands

### GSD Commands
```bash
/gsd:help              # Show all commands
/gsd:new-project       # Start new work
/gsd:plan-phase        # Create execution plan
/gsd:execute-phase     # Run tasks
/gsd:verify-work       # Test deliverables
```

### Agent Teams
```bash
# Create team
"Create an agent team for [task]"

# Check status
"Show team status"

# Message teammate
Press Shift+Down to cycle through teammates
```

### Finding Skills
Skills trigger automatically based on `using-superpowers` enforcement.

To manually invoke:
```bash
"Use the [skill-name] skill for this task"
```

---

## 📚 Documentation

- **Template System Overview**: [d:\Claud Super Agent Template\COMPLETE_SYSTEM.md](d:\Claud Super Agent Template\COMPLETE_SYSTEM.md)
- **GSD Guide**: [d:\Claud Super Agent Template\GSD_GUIDE.md](d:\Claud Super Agent Template\GSD_GUIDE.md)
- **Skills Index**: [d:\Claud Super Agent Template\SKILLS_INDEX.md](d:\Claud Super Agent Template\SKILLS_INDEX.md)
- **MCP Servers**: [docs/MCP_SERVERS.md](docs/MCP_SERVERS.md)
- **Agent Teams**: [docs/AGENT_TEAMS.md](docs/AGENT_TEAMS.md)
- **Best Practices**: [docs/BEST_PRACTICES.md](docs/BEST_PRACTICES.md)

---

## 🎉 You're Ready!

This project has the most powerful Claude Code setup possible. Every feature you build will be:
- ✅ Well-designed (brainstorming gate)
- ✅ Properly tested (TDD gate)
- ✅ Systematically debugged (root cause first)
- ✅ Verified with evidence (no assumptions)
- ✅ Built with expertise (245+ domain skills)

**Start building! The system will guide you.** 🚀

---

## ⚠️ Important Notes

### Template is Read-Only
The original template at `d:\Claud Super Agent Template\` should NEVER be modified.
All work happens in THIS project folder.

### Update GSD Regularly
```bash
npx get-shit-done-cc@latest
```

### Enable Agent Teams
If not enabled, add to settings:
```json
{
  "env": {
    "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1"
  }
}
```

---

**Built with**: [Claude Code Super Agent Template](d:\Claud Super Agent Template\)
```

## Notes

- This skill should be invoked with: "Start a new project" or "Create a new project"
- It will guide the user through the full setup process
- The template folder is NEVER modified
- Each new project is a complete clone with custom instructions
- GSD and agent teams are offered but not required
