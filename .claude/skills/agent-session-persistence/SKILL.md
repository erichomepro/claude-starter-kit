---
name: agent-session-persistence
description: "Checkpoint-and-resume pattern for long-running agents. Agents save state snapshots to Supabase so they can resume from where they left off after crashes, timeouts, or restarts. Use when building or modifying any agent that processes batches of items or runs multi-phase workflows."
allowed-tools:
  - Read
  - Edit
  - Grep
  - Bash
model: sonnet
---

# Agent Session Persistence

## Overview

Inspired by the ACPX crash-reconnect pattern: long-running agents checkpoint their progress to Supabase at key milestones. If an agent crashes at item 15 of 41, it resumes at item 16 on the next run instead of starting over. This eliminates wasted API calls, duplicate processing, and lost work.

## When to Use

- Any agent that processes a list of items (videos, leads, posts, pages, emails)
- Multi-phase workflows where each phase takes significant time or API calls
- Agents that run on cron schedules and may be interrupted by deployments or crashes
- Any workflow where restarting from scratch is wasteful or produces duplicate side effects

## Iron Law

```
NO BATCH AGENT WITHOUT A CHECKPOINT STRATEGY
```

If the agent processes more than 5 items or runs for more than 60 seconds, it must checkpoint its progress. Crashes are not exceptional -- they are expected.

---

## SQL Schema

Create the `agent_checkpoints` table in Supabase:

```sql
CREATE TABLE agent_checkpoints (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_name    TEXT NOT NULL,
  run_id        TEXT NOT NULL,
  phase         TEXT NOT NULL DEFAULT 'init',
  progress      JSONB NOT NULL DEFAULT '{}',
  state         JSONB NOT NULL DEFAULT '{}',
  status        TEXT NOT NULL DEFAULT 'running'
                CHECK (status IN ('running', 'completed', 'failed', 'interrupted')),
  started_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  checkpoint_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at  TIMESTAMPTZ,
  error_message TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Fast lookups by agent + status
CREATE INDEX idx_checkpoints_agent_status ON agent_checkpoints (agent_name, status);

-- Fast lookups by run
CREATE UNIQUE INDEX idx_checkpoints_run ON agent_checkpoints (run_id);

-- Auto-clean completed runs older than 30 days (run via pg_cron or a cleanup script)
-- DELETE FROM agent_checkpoints
--   WHERE status = 'completed' AND completed_at < now() - INTERVAL '30 days';
```

### Column Reference

| Column | Type | Purpose |
|:---|:---|:---|
| `agent_name` | TEXT | Identifies which agent (e.g., `youtube-intel`, `lead-gen`, `content-engine`) |
| `run_id` | TEXT | Unique per execution, typically `{agent_name}-{ISO date}` or a UUID |
| `phase` | TEXT | Current phase (e.g., `scraping`, `enrichment`, `generating`, `publishing`) |
| `progress` | JSONB | Items processed/remaining: `{ "processed": 15, "total": 41, "last_item_id": "abc" }` |
| `state` | JSONB | Agent-specific data needed to resume (partial results, cursor positions, API tokens) |
| `status` | TEXT | `running` / `completed` / `failed` / `interrupted` |
| `started_at` | TIMESTAMPTZ | When this run began |
| `checkpoint_at` | TIMESTAMPTZ | Last checkpoint timestamp (updated on every save) |
| `completed_at` | TIMESTAMPTZ | When the run finished (null while running) |
| `error_message` | TEXT | Error details if status is `failed` |

---

## TypeScript Helper Patterns

### Core Functions

```typescript
import { supabase } from "../lib/supabase.js";

interface CheckpointData {
  agent_name: string;
  run_id: string;
  phase: string;
  progress: Record<string, unknown>;
  state: Record<string, unknown>;
  status: "running" | "completed" | "failed" | "interrupted";
  error_message?: string;
}

/**
 * Save a checkpoint. Call this after each meaningful unit of work.
 * Uses upsert on run_id so repeated saves for the same run just update.
 */
async function saveCheckpoint(data: CheckpointData): Promise<void> {
  const { error } = await supabase
    .from("agent_checkpoints")
    .upsert(
      {
        ...data,
        checkpoint_at: new Date().toISOString(),
        ...(data.status === "completed" || data.status === "failed"
          ? { completed_at: new Date().toISOString() }
          : {}),
      },
      { onConflict: "run_id" }
    );

  if (error) {
    console.error(`[checkpoint] Failed to save: ${error.message}`);
    // Do NOT throw -- checkpoint failure should not kill the agent
  }
}

/**
 * Load the latest interrupted or running checkpoint for an agent.
 * Returns null if no resumable run exists.
 */
async function loadLatestCheckpoint(
  agentName: string
): Promise<CheckpointData | null> {
  const { data, error } = await supabase
    .from("agent_checkpoints")
    .select("*")
    .eq("agent_name", agentName)
    .in("status", ["running", "interrupted"])
    .order("checkpoint_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error(`[checkpoint] Failed to load: ${error.message}`);
    return null;
  }

  return data;
}

/**
 * Mark a run as complete. Keeps the record for 30-day auditing.
 */
async function markRunComplete(runId: string): Promise<void> {
  await saveCheckpoint({
    agent_name: "", // ignored on upsert, run_id is the key
    run_id: runId,
    phase: "done",
    progress: {},
    state: {},
    status: "completed",
  });
}

/**
 * Mark a run as failed with an error message.
 */
async function markRunFailed(runId: string, errorMsg: string): Promise<void> {
  const { error } = await supabase
    .from("agent_checkpoints")
    .update({
      status: "failed",
      error_message: errorMsg,
      checkpoint_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
    })
    .eq("run_id", runId);

  if (error) {
    console.error(`[checkpoint] Failed to mark failed: ${error.message}`);
  }
}

/**
 * Mark any stale "running" checkpoints as interrupted.
 * Call at agent startup to handle previous unclean exits.
 * Threshold: if checkpoint_at is older than the given minutes, it's stale.
 */
async function markStaleRunsInterrupted(
  agentName: string,
  staleMinutes: number = 60
): Promise<void> {
  const cutoff = new Date(Date.now() - staleMinutes * 60_000).toISOString();

  const { error } = await supabase
    .from("agent_checkpoints")
    .update({ status: "interrupted" })
    .eq("agent_name", agentName)
    .eq("status", "running")
    .lt("checkpoint_at", cutoff);

  if (error) {
    console.error(`[checkpoint] Failed to mark stale runs: ${error.message}`);
  }
}
```

### Usage Pattern in an Agent

```typescript
async function runYouTubeIntelAgent() {
  const AGENT = "youtube-intel";
  const runId = `${AGENT}-${new Date().toISOString().slice(0, 10)}`;

  // Step 1: Mark old stale runs as interrupted
  await markStaleRunsInterrupted(AGENT);

  // Step 2: Check for a resumable run
  const existing = await loadLatestCheckpoint(AGENT);
  let startIndex = 0;
  let partialState: Record<string, unknown> = {};

  if (existing && existing.run_id === runId) {
    startIndex = (existing.progress.processed as number) || 0;
    partialState = existing.state;
    console.log(`[${AGENT}] Resuming from item ${startIndex}`);
  }

  // Step 3: Fetch work items
  const videos = await fetchVideoList();

  // Step 4: Process with checkpoints
  for (let i = startIndex; i < videos.length; i++) {
    try {
      const result = await analyzeVideo(videos[i]);
      partialState[videos[i].id] = result;

      // Checkpoint after each item
      await saveCheckpoint({
        agent_name: AGENT,
        run_id: runId,
        phase: "analyzing",
        progress: {
          processed: i + 1,
          total: videos.length,
          last_item_id: videos[i].id,
        },
        state: partialState,
        status: "running",
      });
    } catch (err) {
      await markRunFailed(runId, (err as Error).message);
      throw err; // Next run will resume from last successful checkpoint
    }
  }

  // Step 5: Mark complete
  await markRunComplete(runId);
}
```

---

## Example Use Cases

### YouTube Intel Agent
Processes 30-50 videos per run. Checkpoint after each video analyzed. If it crashes at video 15/41, the next run sees `progress.processed = 15` and skips to video 16. The `state` JSONB holds the analysis results accumulated so far.

### Lead Gen Agent
Scrapes leads in batches of 10. Checkpoint after each batch with `progress: { processed: 30, total: 120, batch: 3 }`. The `state` holds enriched lead data collected so far. On resume, it skips already-scraped batches and continues enrichment.

### Content Engine
Generates posts for multiple platforms. Checkpoint after each platform completes: `phase: "instagram"` with `progress: { platforms_done: ["facebook", "linkedin"], remaining: ["instagram"] }`. If it crashes mid-Instagram, it only regenerates that one platform's content.

### Newsletter Workflow
Composes sections sequentially (intro, highlights, articles, CTA). Checkpoint after each section with `state: { intro: "...", highlights: "..." }`. On resume, it skips completed sections and picks up where it left off, saving API calls to the LLM.

---

## Checkpoint Frequency Guidelines

| Scenario | Checkpoint After | Rationale |
|:---|:---|:---|
| Processing individual items (videos, leads) | Every item | Each item is expensive (API call, scrape). Losing even one is wasteful. |
| Batch processing (10-50 items per batch) | Every batch | Per-item is too noisy. Replaying one batch on crash is acceptable. |
| Multi-phase workflow | Each phase transition | Phases are natural boundaries. State is clean between phases. |
| Fast operations (<1s per item) | Every 10-25 items | Checkpointing per item would be slower than the work itself. |
| Workflows with side effects (emails, posts) | Before each side effect | Side effects cannot be undone. Checkpoint so you never repeat them. |

### Rules of Thumb

1. **Checkpoint cost**: Each save is one Supabase upsert (~50-100ms). If your per-item work takes <100ms, batch your checkpoints.
2. **State size**: Keep `state` JSONB under 1MB. If you are accumulating large results, store them in their final destination table and only keep IDs/cursors in the checkpoint.
3. **Idempotency**: Design your processing to be idempotent where possible. If an item gets processed twice (edge case at the checkpoint boundary), it should produce the same result.
4. **Side effects are the danger zone**: Sending an email or publishing a post cannot be undone. Always checkpoint *before* the side effect, and mark the side effect as done *in* the checkpoint state. On resume, check `state.email_sent` or `state.post_published` before re-executing.
5. **Run ID convention**: Use `{agent-name}-{YYYY-MM-DD}` for daily agents. This naturally prevents duplicate runs on the same day. For agents that can run multiple times per day, append a sequence number or use a UUID.

---

## Cleanup Strategy

Completed and failed runs should be retained for auditing but not forever:

```sql
-- Run weekly via pg_cron or a cleanup script
DELETE FROM agent_checkpoints
WHERE status IN ('completed', 'failed')
  AND completed_at < now() - INTERVAL '30 days';
```

Interrupted runs should be reviewed, not auto-deleted. They indicate crashes that may need investigation.

---

## Anti-Patterns

| Anti-Pattern | Why It's Wrong | Do This Instead |
|:---|:---|:---|
| Checkpointing in a finally block only | If the process is killed (OOM, timeout), finally may not run | Checkpoint after each unit of work, not just at the end |
| Storing full results in `state` | JSONB bloats, queries slow down, hits size limits | Store results in their destination table, keep only IDs in state |
| Ignoring checkpoint save errors | Silent data loss if Supabase is down | Log the error, but do not throw -- let the agent continue |
| No stale run detection | A crashed "running" checkpoint blocks future runs | Use `markStaleRunsInterrupted()` at startup |
| Checkpointing every loop iteration for fast ops | Supabase round-trips dominate runtime | Batch checkpoints for operations that take <100ms each |
