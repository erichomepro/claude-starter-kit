---
name: model-failover-chain
description: "Graceful LLM provider failover with cooldown tracking, error classification, and monitoring. Use when building or modifying LLM call paths, handling rate limits, or improving reliability of AI-powered workflows. Inspired by OpenClaw's auth profile rotation pattern."
allowed-tools:
  - Read
  - Edit
  - Grep
  - Bash
model: sonnet
---

# Model Failover Chain

## Overview

Defines how the Agency Brain's LLM calls gracefully handle failures by falling back through a chain of providers. Each provider has different strengths, cost profiles, and failure modes. The chain ensures no single provider outage takes down the entire system.

This skill governs the failover logic in `src/lib/claude-client.ts` and any agent or workflow that makes LLM calls.

## When to Use

- Adding or modifying LLM call paths in any agent or workflow
- Handling rate limit errors (429) from Gemini or any provider
- Debugging empty responses, safety blocks, or timeouts from LLM providers
- Building new agents that need reliable LLM access
- Investigating production failures where LLM calls silently failed

## Iron Law

```
EVERY LLM CALL MUST HAVE A FAILOVER PATH. NO SINGLE PROVIDER FAILURE SHOULD HALT A WORKFLOW.
```

If a provider is down, the system must degrade gracefully -- not crash.

---

## The Failover Chain

### Provider Priority (Cloud / GitHub Actions)

```
Primary:    Gemini 2.5 Pro      -- Best quality, free tier, structured output
Fallback 1: Gemini 2.5 Flash    -- Faster, still free, handles most tasks
Fallback 2: Claude CLI (Max)    -- Local only, no API key, best quality but not available in CI
Fallback 3: Cached/Template     -- Hardcoded responses for known request types (last resort)
```

### Provider Priority (Local)

```
Primary:    Claude CLI (Max)    -- Best quality, free via Max plan
Fallback 1: Gemini 2.5 Pro     -- Free tier API fallback
Fallback 2: Gemini 2.5 Flash   -- Lighter model if Pro is rate-limited
Fallback 3: Cached/Template    -- Hardcoded responses (last resort)
```

### Current Implementation in claude-client.ts

The existing `callClaude()` function already implements a two-tier failover:
- Cloud: Gemini Pro -> Gemini Flash (within `callViaGemini`)
- Local: Claude CLI -> Gemini (within `callClaude`)

This skill extends that pattern with cooldown tracking, error classification, and the cached/template tier.

---

## Pattern 1: Cooldown Tracking

**Problem**: A provider hits rate limits (429). Continuing to retry wastes time and may extend the cooldown window.

**Solution**: Track provider cooldowns in a `Map` with automatic expiry. Skip providers on cooldown and go straight to the next in the chain.

### In-Memory Cooldown (Single Process)

```typescript
interface CooldownEntry {
  provider: string;
  until: number;       // Date.now() + cooldownMs
  reason: string;      // "429" | "503" | "empty_response" | "safety_block"
  failCount: number;   // consecutive failures
}

const cooldowns = new Map<string, CooldownEntry>();

// Default cooldown durations by error type (milliseconds)
const COOLDOWN_DURATIONS: Record<string, number> = {
  "429":            5 * 60 * 1000,   // 5 minutes for rate limits
  "503":            2 * 60 * 1000,   // 2 minutes for service unavailable
  "empty_response": 3 * 60 * 1000,   // 3 minutes for empty/thinking-only responses
  "safety_block":   10 * 60 * 1000,  // 10 minutes for safety blocks (likely model-level)
  "default":        2 * 60 * 1000,   // 2 minutes default
};

function putOnCooldown(provider: string, reason: string): void {
  const existing = cooldowns.get(provider);
  const failCount = (existing?.failCount ?? 0) + 1;

  // Escalating cooldown: double the duration for each consecutive failure (max 30 min)
  const baseDuration = COOLDOWN_DURATIONS[reason] ?? COOLDOWN_DURATIONS["default"];
  const escalated = Math.min(baseDuration * Math.pow(2, failCount - 1), 30 * 60 * 1000);

  cooldowns.set(provider, {
    provider,
    until: Date.now() + escalated,
    reason,
    failCount,
  });
}

function isOnCooldown(provider: string): boolean {
  const entry = cooldowns.get(provider);
  if (!entry) return false;
  if (Date.now() >= entry.until) {
    cooldowns.delete(provider);  // Auto-restore expired cooldowns
    return false;
  }
  return true;
}

function clearCooldown(provider: string): void {
  cooldowns.delete(provider);
}
```

### Cross-Agent Cooldown (Supabase)

For workflows where multiple agents run concurrently (e.g., content engine + lead gen), store cooldowns in Supabase so all agents respect the same limits.

```sql
-- Table: llm_provider_cooldowns
CREATE TABLE IF NOT EXISTS llm_provider_cooldowns (
  provider TEXT PRIMARY KEY,
  cooldown_until TIMESTAMPTZ NOT NULL,
  reason TEXT NOT NULL,
  fail_count INT DEFAULT 1,
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

```typescript
async function checkSupabaseCooldown(provider: string): Promise<boolean> {
  const { data } = await supabase
    .from("llm_provider_cooldowns")
    .select("cooldown_until")
    .eq("provider", provider)
    .single();

  if (!data) return false;
  return new Date(data.cooldown_until) > new Date();
}
```

Use in-memory cooldowns by default. Only add Supabase cooldowns when multiple agents demonstrably collide on rate limits.

---

## Pattern 2: Error Classification

Not all errors are equal. Classify before deciding what to do.

### Classification Matrix

| HTTP Status | Category | Action |
|---|---|---|
| 429 | Transient: Rate Limit | Retry with backoff, then cooldown + failover |
| 503 | Transient: Unavailable | Retry with backoff, then cooldown + failover |
| 500, 502, 529 | Transient: Server Error | Retry with backoff, then failover |
| Timeout | Transient: Timeout | Retry once with longer timeout, then failover |
| 401 | Permanent: Auth | Skip provider immediately, alert admin |
| 403 | Permanent: Forbidden | Skip provider immediately, alert admin |
| 400 (invalid key) | Permanent: Config | Skip provider, alert admin |
| Empty response | Content: Safety/Thinking | Try different model, then adjust prompt |
| Safety block | Content: Filtered | Try different model with adjusted prompt |

### Implementation

```typescript
type ErrorCategory = "transient" | "permanent" | "content_filter";

interface ClassifiedError {
  category: ErrorCategory;
  status: number;
  shouldRetry: boolean;
  shouldFailover: boolean;
  shouldAlert: boolean;
  cooldownReason?: string;
}

function classifyError(err: any): ClassifiedError {
  const status = err?.status ?? err?.statusCode ?? 0;
  const isEmptyResponse = err?.isEmptyResponse === true;
  const message = (err?.message ?? "").toLowerCase();

  // Content filter errors
  if (isEmptyResponse || message.includes("safety") || message.includes("blocked")) {
    return {
      category: "content_filter",
      status,
      shouldRetry: false,
      shouldFailover: true,     // Different model may handle the prompt
      shouldAlert: false,
      cooldownReason: isEmptyResponse ? "empty_response" : "safety_block",
    };
  }

  // Permanent errors -- no point retrying
  if ([401, 403].includes(status) || message.includes("invalid api key")) {
    return {
      category: "permanent",
      status,
      shouldRetry: false,
      shouldFailover: true,
      shouldAlert: true,         // Admin needs to fix credentials
    };
  }

  // Transient errors -- retry, then failover
  if ([429, 500, 502, 503, 529].includes(status) || message.includes("timeout")) {
    return {
      category: "transient",
      status,
      shouldRetry: true,
      shouldFailover: true,
      cooldownReason: String(status || "timeout"),
    };
  }

  // Unknown -- treat as transient but alert
  return {
    category: "transient",
    status,
    shouldRetry: true,
    shouldFailover: true,
    shouldAlert: true,
  };
}
```

---

## Pattern 3: Cached/Template Responses (Fallback 3)

When all LLM providers are down, certain request types can be served from cached or template responses. This is the last resort before failing the workflow entirely.

### Cacheable Request Types

| Request Type | Template Strategy |
|---|---|
| Social post generation | Return last successful post as template, swap date/topic |
| Newsletter subject lines | Pool of pre-approved subject lines |
| Lead enrichment summaries | Return raw data without AI summary |
| Review response drafts | Generic "Thank you for your feedback" templates |
| Content scoring | Return neutral score (50/100) with "scoring unavailable" note |

### Implementation

```typescript
const TEMPLATE_RESPONSES: Record<string, (context: Record<string, string>) => string> = {
  "social-post": (ctx) =>
    `Check out our latest insights on ${ctx.topic ?? "AI marketing"}! ` +
    `Stay ahead of the curve with Acme Studio. #AIMarketing #LocalBusiness`,

  "review-response": (_ctx) =>
    `Thank you for taking the time to share your feedback. We truly value your ` +
    `experience and will use it to continue improving our services.`,

  "newsletter-subject": (ctx) =>
    `This Week in AI Marketing: ${ctx.topic ?? "What Local Businesses Need to Know"}`,
};

function getCachedResponse(requestType: string, context: Record<string, string>): string | null {
  const template = TEMPLATE_RESPONSES[requestType];
  return template ? template(context) : null;
}
```

Mark any response sourced from templates so downstream consumers know it was not AI-generated:

```typescript
interface ClaudeResponse {
  text: string;
  source: "api" | "cli" | "template";  // Add "template" source
  inputTokens?: number;
  outputTokens?: number;
}
```

---

## Pattern 4: The Failover Orchestrator

Ties everything together: cooldown checks, retries, classification, and fallback chain.

```typescript
const PROVIDER_CHAIN_CLOUD = ["gemini-pro", "gemini-flash", "claude-cli", "template"];
const PROVIDER_CHAIN_LOCAL = ["claude-cli", "gemini-pro", "gemini-flash", "template"];

async function callWithFailover(opts: CallClaudeOptions): Promise<ClaudeResponse> {
  const chain = isCloudEnv() ? PROVIDER_CHAIN_CLOUD : PROVIDER_CHAIN_LOCAL;

  for (const provider of chain) {
    // Skip providers on cooldown
    if (isOnCooldown(provider)) {
      log.info({ provider }, "Provider on cooldown, skipping");
      continue;
    }

    try {
      const response = await callProvider(provider, opts);
      clearCooldown(provider);  // Success resets consecutive failure count
      return response;
    } catch (err: any) {
      const classified = classifyError(err);

      log.warn({
        provider,
        category: classified.category,
        status: classified.status,
      }, "Provider failed, evaluating failover");

      // Put on cooldown if appropriate
      if (classified.cooldownReason) {
        putOnCooldown(provider, classified.cooldownReason);
      }

      // Alert admin for permanent errors
      if (classified.shouldAlert) {
        await alertAdmin(provider, err);
      }

      // Log the failover event for monitoring
      logFailoverEvent(provider, chain, classified);

      // Continue to next provider in chain
      continue;
    }
  }

  throw new Error("All LLM providers exhausted — chain fully failed");
}
```

---

## Pattern 5: Monitoring and Alerting

### Failover Event Logging

Log every failover for pattern detection. Use structured logging so events can be queried.

```typescript
interface FailoverEvent {
  timestamp: string;
  failedProvider: string;
  nextProvider: string;
  errorCategory: ErrorCategory;
  errorStatus: number;
  workflow: string;       // Which agent/workflow triggered the call
}

function logFailoverEvent(
  failedProvider: string,
  chain: string[],
  classified: ClassifiedError,
): void {
  const currentIdx = chain.indexOf(failedProvider);
  const nextProvider = chain[currentIdx + 1] ?? "none";

  log.warn({
    event: "llm_failover",
    failedProvider,
    nextProvider,
    category: classified.category,
    status: classified.status,
  }, `LLM failover: ${failedProvider} -> ${nextProvider}`);
}
```

### Telegram Alerts

Send Telegram alerts when:
- A provider has been on cooldown for 3+ consecutive cycles
- A permanent error is detected (bad credentials)
- All providers except template are on cooldown

```typescript
async function alertAdmin(provider: string, error: any): Promise<void> {
  const message =
    `LLM Provider Alert\n` +
    `Provider: ${provider}\n` +
    `Error: ${error?.message?.slice(0, 200)}\n` +
    `Status: ${error?.status ?? "unknown"}\n` +
    `Time: ${new Date().toISOString()}`;

  // Use existing Telegram bot integration
  try {
    await sendTelegramMessage(message);
  } catch {
    // Don't let alert failures cascade
    log.error("Failed to send Telegram alert for LLM failover");
  }
}
```

### Cost Tracking

Track the cost impact of failover routing. Gemini free tier has no cost, but if the system ever adds paid providers, this matters.

```typescript
const PROVIDER_COSTS: Record<string, { inputPer1k: number; outputPer1k: number }> = {
  "gemini-pro":   { inputPer1k: 0, outputPer1k: 0 },      // Free tier
  "gemini-flash": { inputPer1k: 0, outputPer1k: 0 },      // Free tier
  "claude-cli":   { inputPer1k: 0, outputPer1k: 0 },      // Max plan (flat rate)
  "template":     { inputPer1k: 0, outputPer1k: 0 },      // No LLM call
};
```

---

## Integration Checklist

When modifying `src/lib/claude-client.ts` to implement this pattern:

1. **Add cooldown Map** at module level (above `callClaude`)
2. **Add `classifyError()`** function
3. **Extend `ClaudeResponse.source`** to include `"template"`
4. **Replace the inline try/catch** in `callClaude()` with the chain orchestrator
5. **Keep `callViaGemini` and `callViaCli`** as the underlying provider functions
6. **Add `forceBackend` bypass** so callers can still skip the chain when needed
7. **Do NOT add Supabase cooldowns** until cross-agent rate limit collisions are observed in production

### Files to Modify

| File | Change |
|---|---|
| `src/lib/claude-client.ts` | Add cooldown tracking, error classification, chain orchestrator |
| `src/lib/logger/index.ts` | Ensure structured logging supports `event: "llm_failover"` |
| Agent files in `src/agents/` | No changes needed -- they already call `callClaude()` |

### Testing the Chain

```bash
# Simulate rate limit by temporarily invalidating GEMINI_API_KEY
GEMINI_API_KEY=invalid npx tsx -e "
  import { callClaude } from './src/lib/claude-client.js';
  const r = await callClaude({ userMessage: 'Say hello' });
  console.log(r.source, r.text.slice(0, 100));
"

# Verify failover logging
# Look for: "LLM failover: gemini-pro -> gemini-flash" in logs
```

---

## Anti-Patterns

| Do NOT | Do Instead |
|---|---|
| Retry indefinitely on 429 | Retry 3x with backoff, then cooldown + failover |
| Silently swallow errors | Log every failover with structured event data |
| Use the same prompt on content filter | Adjust prompt (remove potentially triggering content) |
| Hardcode cooldown durations | Use escalating cooldowns based on consecutive failures |
| Alert on every transient error | Alert only on permanent errors or sustained outages |
| Add Supabase cooldowns prematurely | Start with in-memory, add persistence when needed |
| Skip the template fallback | Templates keep workflows alive when all providers are down |

---

## Decision Tree

```
LLM call fails
  |
  +-- Classify error
  |     |
  |     +-- Transient (429/503/timeout)?
  |     |     +-- Retries remaining? --> Retry with backoff
  |     |     +-- Retries exhausted? --> Cooldown provider, failover to next
  |     |
  |     +-- Permanent (401/403)?
  |     |     +-- Skip provider, alert admin via Telegram
  |     |     +-- Failover to next provider immediately
  |     |
  |     +-- Content filter (empty/safety)?
  |           +-- Try next model (different model may accept the prompt)
  |           +-- If all models reject: adjust prompt, retry once
  |           +-- If still blocked: return template or fail with clear message
  |
  +-- All providers failed?
        +-- Template available for this request type? --> Use template
        +-- No template? --> Throw with full chain failure details
```
