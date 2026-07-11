---
name: api-resilience-patterns
description: "Handle API failures with retry logic, backoff, model fallbacks, and transient error recovery. Use when integrating external APIs, encountering 429/503/529 errors, or building workflows that call third-party services."
allowed-tools:
  - Read
  - Edit
  - Grep
model: sonnet
---

# API Resilience Patterns

## Overview

Patterns and solutions for making external API calls robust against transient failures. Born from real production issues — every pattern here solved an actual problem.

## When to Use

- Integrating any external API (Anthropic, Airtable, Resend, etc.)
- Encountering HTTP 429 (rate limit), 503 (unavailable), or 529 (overloaded) errors
- Building workflows that must complete reliably without manual intervention
- Any code that calls a service which can fail transiently

## Iron Law

```
NO EXTERNAL API CALL WITHOUT A RETRY STRATEGY
```

If the API can fail transiently (and they all can), the call must have retry logic.

## Pattern 1: Exponential Backoff Retry

**Problem**: API returns 529/503/429 — server overloaded or rate limited.

**Solution**: Retry with exponential backoff. Only retry on transient error codes.

```typescript
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 2000;

for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
  try {
    result = await apiCall();
    break;
  } catch (err) {
    const isRetryable = err instanceof APIError &&
      (err.status === 429 || err.status === 503 || err.status === 529);
    if (isRetryable && attempt < MAX_RETRIES) {
      const delay = BASE_DELAY_MS * 2 ** (attempt - 1); // 2s, 4s, 8s
      log.warn({ attempt, delayMs: delay, status: err.status }, "Retrying after backoff");
      await new Promise(resolve => setTimeout(resolve, delay));
      continue;
    }
    throw err; // Non-retryable or exhausted retries
  }
}
```

**Key rules**:
- Only retry on specific transient status codes (429, 503, 529)
- Never retry on 400, 401, 403, 404 — those are permanent failures
- Log every retry attempt with attempt number, delay, and status code
- Always have a max retry count to avoid infinite loops
- Throw the original error after exhausting retries

## Pattern 2: Model Fallback Chain

**Problem**: A specific AI model is overloaded (529) but others may be available.

**Solution**: Try models in preference order.

```typescript
const MODEL_CHAIN = [
  "claude-haiku-4-5-20251001",     // Fast + cheap (default)
  "claude-sonnet-4-5-20250929",    // Higher quality fallback
];
```

**When to use**: When the specific model doesn't matter as much as getting a response. Content generation is a good fit. Code generation or complex reasoning may not be.

**Lesson learned**: During the Content Engine build, `claude-sonnet-4-20250514` was persistently overloaded (529) but `claude-sonnet-4-5-20250929` worked fine, and `claude-haiku-4-5-20251001` was both faster and cheaper for the same task.

## Pattern 3: Non-Fatal Logging Wrapper

**Problem**: A logging/telemetry call fails and crashes the entire workflow.

**Solution**: Wrap non-critical operations so they can't take down the main flow.

```typescript
async function safeLogWorkflowRun(result: WorkflowResult): Promise<void> {
  try {
    await logWorkflowRun(result);
  } catch (err) {
    log.error({ err }, "Failed to log workflow run (non-fatal)");
  }
}
```

**Rule**: Only use this for truly non-critical operations. If the operation's failure means the workflow didn't actually succeed, it should NOT be wrapped.

## Pattern 4: Per-Item Error Isolation

**Problem**: Processing a batch of items — one failure kills the entire batch.

**Solution**: Wrap each item in its own try/catch, accumulate errors, continue processing.

```typescript
const errors: string[] = [];

for (const item of items) {
  try {
    await processItem(item);
    result.processed += 1;
  } catch (err) {
    const msg = `Failed to process "${item.name}": ${err instanceof Error ? err.message : String(err)}`;
    log.error({ err, itemId: item.id }, msg);
    errors.push(msg);
    // Continue — don't abort the entire batch
  }
}
```

**Key**: Always log the error AND continue. Report all errors in the final summary.

## Checklist for New API Integrations

- [ ] Identify which HTTP status codes are transient vs permanent
- [ ] Add retry with exponential backoff for transient errors
- [ ] Set reasonable max retries (3 is usually right)
- [ ] Log every retry attempt with structured fields
- [ ] Wrap non-critical side effects (logging, telemetry) as non-fatal
- [ ] Isolate per-item errors in batch operations
- [ ] Consider model/endpoint fallbacks where applicable
- [ ] Test with the API actually failing (don't just test happy path)

## Red Flags

- Retrying on ALL errors (including 401 auth failures) — wasteful and wrong
- No max retry limit — infinite loop risk
- Silent retry (no logging) — impossible to debug in production
- Wrapping critical operations as non-fatal — hides real failures
- Fixed delay instead of backoff — hammers the API when it's already struggling

## Lessons Learned Log

| Date | Issue | Root Cause | Solution |
|---|---|---|---|
| 2026-02-25 | Content Engine 529 errors | claude-sonnet-4-20250514 overloaded | Added retry + switched to haiku-4-5 (4x cheaper, 2.4x faster) |
| 2026-02-25 | Silent script failures | `env.ts` throws at import time, killing module load | Use env checks at call time, not import time, for optional deps |
