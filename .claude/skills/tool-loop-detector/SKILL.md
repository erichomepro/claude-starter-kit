---
name: tool-loop-detector
description: Detect and break infinite retry loops when agents repeatedly call the same tool with similar arguments without making progress. Critical for autonomous agents (especially the CEO agent) to avoid burning cycles.
triggers:
  - agent retrying the same operation multiple times
  - same error message appearing repeatedly
  - same API endpoint called with no change in outcome
  - same file edited back and forth without resolution
  - agent stuck in a fix-fail-fix cycle
---

# Tool Loop Detector

## Overview

Autonomous agents can get stuck in infinite retry loops — calling the same tool, hitting the same error, and trying again with minor variations. This wastes compute, burns API quotas, and blocks real work. The CEO agent and its 30+ sub-agents are especially vulnerable because they run unattended.

**Core principle:** If you have called the same tool 3+ times with similar arguments and gotten the same class of result, you are in a loop. Stop. Change strategy.

## The Iron Law

```
3 SIMILAR CALLS WITHOUT PROGRESS = LOOP DETECTED → CHANGE STRATEGY OR ESCALATE
```

No exceptions. "One more try" after three failures is the definition of a loop.

---

## Detection Heuristics

Track every tool call during a task. A loop is detected when ANY of these patterns appear:

### 1. Same Tool, Same Arguments

The agent calls the same tool 3+ times with identical or near-identical arguments.

**Examples:**
- Calling `supabase.from('table').select()` three times expecting different results
- Running `npx tsx src/agents/some-agent.ts` repeatedly after the same crash
- Hitting the same API endpoint with the same payload

**Detection:** Compare tool name + argument hash. Arguments are "similar" if they share 80%+ of their key-value pairs.

### 2. Same Error Repeated

The same error message (or same error class) appears 3+ times in sequence.

**Examples:**
- `ECONNREFUSED` on the same host three times
- `401 Unauthorized` on the same API after re-auth attempts
- `TypeError: Cannot read property 'x' of undefined` on the same line

**Detection:** Normalize error messages (strip timestamps, request IDs, variable data). If the normalized message matches 3+ times, it is a loop.

### 3. Same File Edit Oscillation

The agent edits the same file 3+ times, especially if changes overlap or revert previous edits.

**Examples:**
- Adding an import, removing it, adding it back
- Changing a config value back and forth
- Fixing line 42, then line 42 breaks again after another change

**Detection:** Track file paths in edit operations. If the same file appears in 3+ consecutive edit cycles, flag it.

### 4. Cascading Fix-Break Cycle

Fixing one thing breaks another, fixing that breaks the first. The agent ping-pongs between two failure states.

**Examples:**
- Fix type error in file A, causes import error in file B, fix B breaks A again
- Adjusting retry logic fixes timeout but causes duplicate processing, reverting causes timeout again

**Detection:** Track the set of failing components. If the failure set oscillates between the same 2-3 states, it is a loop.

---

## Action Protocol

When a loop is detected, execute these steps in order:

### Step 1: Log the Loop Detection

Record what happened so the system learns.

```
LOOP DETECTED:
- Tool: [tool name]
- Call count: [N]
- Error pattern: [normalized error or "no error, same result"]
- Arguments summary: [key args]
- Duration in loop: [time or call count]
```

For agents writing to Supabase, log this to the `agent_logs` table with `level: 'warn'` and `event: 'loop_detected'`.

### Step 2: Stop and Analyze (Do NOT Retry)

Before trying anything else:

1. **Re-read the error** — Are you actually reading the full error, or just the first line?
2. **Check assumptions** — Is the resource you are calling actually available? Is the schema what you think it is?
3. **Check recent changes** — Did something change upstream that invalidates your approach?
4. **Check the self-annealing log** — Has this exact failure been documented before with a known fix?

### Step 3: Try an Alternative Approach

Pick ONE alternative strategy. Do not shotgun multiple changes.

| Loop Type | Alternative Strategies |
|-----------|----------------------|
| API call failing | Check if endpoint changed, try a different endpoint, verify auth token freshness, check rate limits |
| File edit oscillation | Step back and redesign the approach, read more surrounding code for context, check if there is a dependency conflict |
| Script crash on run | Read the full stack trace, check environment variables, verify dependencies are installed, check Node version |
| Same query returning empty | Verify table/column names, check RLS policies, try a simpler query first, check if data actually exists |
| Auth/permission errors | Verify token expiry, check scopes, try refreshing credentials, verify the service is up |

### Step 4: If Alternative Fails — Try a Second Alternative

You get a maximum of **3 alternative approaches** total. Each one must be meaningfully different from the others — not a minor variation.

### Step 5: If 3 Alternatives Fail — Escalate

After 3 genuinely different approaches have all failed, the agent MUST stop and escalate:

**For the CEO agent and autonomous agents:**
```typescript
// Create a support ticket for human review
await supabase.from('support_tickets').insert({
  title: `Loop detected: ${toolName} failing on ${context}`,
  description: `Tried ${attempts.length} approaches:\n${attempts.map((a, i) => `${i+1}. ${a.strategy}: ${a.result}`).join('\n')}`,
  error_message: lastError,
  file_path: relevantFilePath,
  function_name: functionName,
  tool: toolName,
  status: 'open',
  priority: 'high',
  created_at: new Date().toISOString()
});
```

**For interactive Claude Code sessions:**
- Present the loop summary to the user
- Explain what was tried and why each failed
- Ask for guidance on a new direction

**Never:**
- Silently continue retrying
- Swallow the error and report success
- Try a 4th variation of the same fundamental approach

---

## Integration with Other Skills

| Skill | How It Connects |
|-------|----------------|
| **systematic-debugging** | Use Phase 1 (root cause investigation) during Step 2 analysis |
| **self-annealing** | After resolving a loop, document the pattern so future runs avoid it |
| **verification-before-completion** | Verify the alternative approach actually works before moving on |

---

## Implementation Guidance for Agent Code

When building agents that run autonomously, embed loop detection directly:

```typescript
class ToolLoopDetector {
  private callHistory: Array<{ tool: string; argsHash: string; error?: string; timestamp: number }> = [];
  private readonly THRESHOLD = 3;

  recordCall(tool: string, args: Record<string, unknown>, error?: string): void {
    const argsHash = this.hashArgs(args);
    this.callHistory.push({ tool, argsHash, error, timestamp: Date.now() });
  }

  isLooping(tool: string, args: Record<string, unknown>): boolean {
    const argsHash = this.hashArgs(args);
    const recentSimilar = this.callHistory
      .slice(-10)
      .filter(c => c.tool === tool && c.argsHash === argsHash);
    return recentSimilar.length >= this.THRESHOLD;
  }

  isErrorLooping(error: string): boolean {
    const normalized = this.normalizeError(error);
    const recentErrors = this.callHistory
      .slice(-10)
      .filter(c => c.error && this.normalizeError(c.error) === normalized);
    return recentErrors.length >= this.THRESHOLD;
  }

  private hashArgs(args: Record<string, unknown>): string {
    return JSON.stringify(Object.entries(args).sort());
  }

  private normalizeError(error: string): string {
    // Strip timestamps, request IDs, and variable numeric data
    return error
      .replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z?/g, '[TIMESTAMP]')
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '[UUID]')
      .replace(/\d{5,}/g, '[NUM]')
      .trim();
  }

  reset(): void {
    this.callHistory = [];
  }
}
```

Usage in an agent:

```typescript
const loopDetector = new ToolLoopDetector();

async function callToolSafely(tool: string, args: Record<string, unknown>) {
  if (loopDetector.isLooping(tool, args)) {
    throw new LoopDetectedError(`Loop detected: ${tool} called ${3}+ times with same args`);
  }

  try {
    const result = await callTool(tool, args);
    loopDetector.recordCall(tool, args);
    return result;
  } catch (error) {
    loopDetector.recordCall(tool, args, error.message);

    if (loopDetector.isErrorLooping(error.message)) {
      throw new LoopDetectedError(`Error loop detected: ${error.message}`);
    }

    throw error;
  }
}
```

---

## Red Flags — You Are Probably in a Loop

| Signal | What to Do |
|--------|-----------|
| "Let me try that one more time" (for the 3rd+ time) | You are looping. Stop. |
| Same stack trace appearing again | Read the FULL trace this time, not just the message. |
| Editing the same file you just edited | Step back. Your mental model of the code is wrong. |
| "This should work now" (again) | It did not work the last two times. Change approach. |
| Adding more try/catch or retry logic to fix a failure | You are masking the problem, not fixing it. |
| Copy-pasting the same fix with a small tweak | A tweak is not a new strategy. |

---

## Summary

1. **Track** every tool call: tool name, arguments, errors
2. **Detect** at threshold of 3 similar calls without progress
3. **Stop** immediately — do not retry
4. **Analyze** the root cause (use systematic-debugging)
5. **Try** up to 3 genuinely different alternative approaches
6. **Escalate** if all alternatives fail — create a support ticket or ask the human
7. **Document** the loop pattern so the system learns (use self-annealing)
