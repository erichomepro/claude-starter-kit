---
name: config-gc
description: Garbage collection for the Agency Brain's Claude config. Periodically scans the skills library, memory store, hooks, permissions, and MCP servers for redundant, stale, orphaned, or low-value items, then walks you through a confirm-each-deletion cleanup. Use when the founder says "clean up my config", "config GC", "too many skills", "audit my setup", "my .claude is bloated", "trim the skills", or asks for a periodic config review. Run it after any big skill/agent sweep to reconcile overlaps.
origin: ECC (continuous-learning author Affaan Mustafa, MIT) — ported + path-adapted for D:\Agency
---

# Config GC — Garbage Collection for the Agency Brain

Borrowed from runtime garbage collection: periodically scan for objects that are no longer referenced, redundant, expired, or low-value, and reclaim the space. The critical difference: **here, collection requires a human in the loop. Never delete autonomously.**

This brain accumulates faster than most — 193 skills, 126 memory files, a dozen hooks, two settings files. Append-only configs leak; this is the subtractive counterpart to every sweep that *adds*.

## When to Activate

- the founder asks to clean up, audit, or slim down the Claude config
- He complains about too many skills, noisy hooks, or slow session startup
- A monthly/periodic config review is due
- **Immediately after a skill/agent/integration sweep** (e.g. the periodic Claude Code superpowers sweeps) — that's exactly when overlap with the existing 193 skills appears

Do NOT activate for: cleaning `src/` or client source code (that's refactoring), clearing Pulse/chat history, or touching anything under `D:\Clients\`.

## Design Philosophy

1. **Append-only configs leak.** Skills, memory files, hooks, and permission entries only ever get added. Without periodic review they rot silently.
2. **Regular audits beat one-time purges.** Scan every ~30 days, propose a small batch of candidates each time.
3. **Per-channel strategies.** Each accumulation type has its own staleness signals — don't apply one rule everywhere.
4. **Soft-delete first.** Rename to `.disabled` > move to `.claude/_gc_trash/<date>/` > real deletion. Always keep an undo path.
5. **Forced human-in-the-loop.** Every candidate gets its own `[y/n/skip]` confirmation. No "yes to all" shortcut.
6. **Keep a log.** Every GC run appends to `.claude/gc_log.md`: what was touched, why, and how to undo it.

## Scan Channels (mapped to this brain's real paths)

| # | Channel | Path | Staleness / redundancy signals |
|---|---------|------|--------------------------------|
| 1 | Skills | `D:\Agency\.claude\skills\*\` | Heavily overlapping names (e.g. multiple SEO/CRO/content variants); never triggered in recent transcripts; domain mismatch with actual work; broken or empty `SKILL.md` |
| 2 | Memory | `C:\Users\lisac\.claude\projects\d--Agency\memory\*.md` + `MEMORY.md` index | Multiple index lines for one topic; contents contradicting newer entries; absolute dates that have passed; orphan files missing from the `MEMORY.md` index; sub-100-word fragments that should merge into a sibling |
| 3 | Hooks | `D:\Agency\.claude\hooks\` + `settings.json` | Scripts on disk referenced by no hook config in `settings.json`; old versions superseded by rewrites |
| 4 | Permissions | `permissions.allow` in `.claude\settings.json` / `.claude\settings.local.json` | Duplicate entries; specific grants already covered by a wildcard; one-off grants from past experiments |
| 5 | MCP servers | `.claude\mcp\mcp-settings.json` | Servers that fail to connect; functional duplicates; long-unused |
| 6 | Runtime caches | `C:\Users\lisac\.claude\projects\d--Agency\` (file-history, shell-snapshots, logs, tool-results) | Sort by size and mtime; propose items >30 days old and large |

## Workflow

1. **Scan** all channels (or the subset the founder names). Collect candidates with: path, channel, the signal that flagged it, size, last-modified.
2. **Rank** by confidence (broken/orphaned = high; merely old = low) and present as a numbered table. Cap each run at ~20 candidates — GC is periodic, not exhaustive.
3. **Confirm one by one.** For each candidate show the evidence, then ask `[y/n/skip]`. the founder can stop at any point.
4. **Soft-delete confirmed items**: prefer `.disabled` rename for skills/hooks and `_gc_trash\<date>\` move for files. Permission entries live in JSON (no comments possible): back up the settings file, record each removed entry verbatim in `gc_log.md`, then remove it from the `allow` array with `jq`. Only hard-delete when the founder explicitly asks.
5. **Log** the run to `.claude\gc_log.md`: timestamp, items actioned, undo instructions.
6. **Report**: reclaimed size, channels still healthy, suggested next review date.

## Example Scan Commands

These use the Bash tool (works on this Windows machine). Paths are this brain's real paths.

Orphaned hook scripts (channel 3) — scripts on disk that `settings.json` references nowhere:

```bash
cd /d/Agency
for f in .claude/hooks/*; do
  name=$(basename "$f")
  grep -rq "$name" .claude/settings.json .claude/settings.local.json 2>/dev/null \
    || echo "ORPHAN: $f"
done
```

Redundant permission entries (channel 4) — duplicates, and specific grants shadowed by a wildcard:

```bash
cd /d/Agency
jq -r '.permissions.allow[]?' .claude/settings.local.json | sort | uniq -d
```

Memory index drift (channel 2) — memory files on disk with no line in `MEMORY.md`:

```bash
mem="C:/Users/lisac/.claude/projects/d--Agency/memory"
for f in "$mem"/*.md; do
  base=$(basename "$f")
  [ "$base" = "MEMORY.md" ] && continue
  grep -q "$base" "$mem/MEMORY.md" || echo "ORPHAN (not in index): $base"
done
```

Largest stale caches (channel 6):

```bash
proj="C:/Users/lisac/.claude/projects/d--Agency"
find "$proj/shell-snapshots" "$proj/tool-results" -type f -mtime +30 \
  -exec du -k {} + 2>/dev/null | sort -rn | head -20
```

Soft-delete a skill with an undo path (capture the date once so the log can't disagree with the directory):

```bash
cd /d/Agency
gc_date=$(date +%Y-%m-%d)
mkdir -p ".claude/_gc_trash/$gc_date"
mv ".claude/skills/dead-skill" ".claude/_gc_trash/$gc_date/"
echo "$(date -Iseconds) moved skills/dead-skill -> _gc_trash/$gc_date/ (undo: mv back)" >> .claude/gc_log.md
```

Removing a confirmed-redundant permission entry (JSON has no comments — back up, log, then edit):

```bash
cd /d/Agency
cp .claude/settings.local.json .claude/settings.local.json.bak
echo "$(date -Iseconds) removed permission entry: Bash(git push) (undo: restore from .bak)" >> .claude/gc_log.md
jq '.permissions.allow -= ["Bash(git push)"]' .claude/settings.local.json.bak \
  > .claude/settings.local.json
```

## Anti-Patterns

- **Bulk approval.** Asking "delete all 15? [y/n]" defeats the design. One item, one decision.
- **Hard-deleting on first pass.** If there's no `_gc_trash/` copy or `.disabled` rename, you did it wrong.
- **Treating "old" as "dead".** A skill untouched for 60 days may be seasonal (tax season for a client, quarterly client reviews, the ProjectCo/FieldApp construction cadence). Age is a signal, not a verdict — that's why a human confirms.
- **Cleaning memory by truncation.** Merging two contradicting memory files means reading both and keeping the newer truth, then fixing the `MEMORY.md` line — not deleting the longer file.
- **Touching anything outside `.claude/` or the memory dir.** Config GC never wanders into `src/`, `server/`, or `D:\Clients\`.
- **Deleting a hook without checking `settings.json`.** A script can look orphaned but be wired under a different matcher. Grep both settings files before flagging.

## Best Practices

- Run after big additions, not just on a calendar: installing or sweeping in a batch of skills is exactly when overlap with the existing 193 appears.
- When two skills overlap, prefer disabling the one with the weaker trigger description — it's the one that was probably never firing anyway.
- Permission cleanup is the highest-value channel per minute spent: redundant allow-entries make the security-registry harder to reason about.
- The memory channel is unique to this brain — most config-gc setups don't have a 126-file memory store with an index. Index drift (orphans, dead links, passed dates) is the highest-signal thing to catch here.
- Keep `gc_log.md` forever. It's tiny, and "when did I disable that hook and why" comes up more often than you'd think.
- This brain is shared across the founder's home machine and the Hetzner VPS via git. `_gc_trash/` and `gc_log.md` are committed like anything else — so a GC run on one machine is visible on the other after a pull.

## Related Skills

- `self-annealing` — produces process learnings; config-gc later audits whether they still hold.
- `skill-creator` — the additive counterpart. config-gc is the subtractive half of the same lifecycle.
- `security` / `secrets-leak-scanner` — pair well with the permissions channel.
