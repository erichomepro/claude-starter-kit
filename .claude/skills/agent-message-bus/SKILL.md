---
name: "agent-message-bus"
description: "Defines how agents in the Agency Brain communicate with each other via a Supabase-backed message queue. Implements request/response and broadcast patterns inspired by OpenClaw's ACPX agent-to-agent communication protocol."
triggers:
  - "agent communication"
  - "agent messaging"
  - "inter-agent"
  - "message bus"
  - "agent coordination"
  - "agent-to-agent"
---

<objective>
Enable structured, asynchronous communication between Agency Brain agents using a Supabase-backed message queue. Agents can send targeted requests to specific agents, receive responses, or broadcast messages to all agents. This replaces ad-hoc coordination (shared files, hardcoded handoffs) with a durable, queryable message bus.

**Key principle:** Agents are decoupled. A sender posts a message and moves on. The recipient picks it up on its next cycle. No agent blocks waiting for a reply. The bus is async-first, poll-based, and self-cleaning.
</objective>

<quick_start>
**Send a request to another agent:**
```typescript
import { sendAgentMessage } from "@/lib/agent-message-bus";

await sendAgentMessage({
  sender_agent: "content-engine",
  target_agent: "seo-health-agent",
  message_type: "request",
  payload: {
    action: "get_target_keywords",
    context: { industry: "hvac", location: "Your City" },
  },
  ttl_minutes: 60,
});
```

**Poll for messages addressed to your agent:**
```typescript
import { pollAgentMessages, markProcessed } from "@/lib/agent-message-bus";

const messages = await pollAgentMessages("seo-health-agent");
for (const msg of messages) {
  // Handle the request, then reply
  await sendAgentMessage({
    sender_agent: "seo-health-agent",
    target_agent: msg.sender_agent,
    message_type: "response",
    in_reply_to: msg.id,
    payload: { keywords: ["emergency plumber", "furnace repair near me"] },
  });
  await markProcessed(msg.id);
}
```

**Broadcast to all agents:**
```typescript
await sendAgentMessage({
  sender_agent: "ceo-agent",
  target_agent: "*",
  message_type: "broadcast",
  payload: {
    directive: "pause_outreach",
    reason: "Client onboarding in progress for GP Electric",
    resume_after: "2026-03-28T09:00:00Z",
  },
  ttl_minutes: 1440, // 24 hours
});
```
</quick_start>

<success_criteria>
The message bus is working correctly when:
- Agents can send and receive messages without direct coupling
- Request/response pairs are linked via `in_reply_to`
- Broadcasts reach all agents that poll the bus
- Expired messages are automatically cleaned up
- No message floods — rate limits are enforced per agent
- The `agent_messages` table stays lean (< 1000 rows at any time)
</success_criteria>

---

## SQL Schema

Create the `agent_messages` table in Supabase:

```sql
-- Agent-to-agent message bus
CREATE TABLE agent_messages (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_agent  TEXT NOT NULL,
  target_agent  TEXT NOT NULL,  -- agent name or '*' for broadcast
  message_type  TEXT NOT NULL CHECK (message_type IN ('request', 'response', 'broadcast')),
  in_reply_to   UUID REFERENCES agent_messages(id) ON DELETE SET NULL,
  payload       JSONB NOT NULL DEFAULT '{}',
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'expired')),
  priority      INT NOT NULL DEFAULT 5 CHECK (priority BETWEEN 1 AND 10),  -- 1 = highest
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at    TIMESTAMPTZ NOT NULL,
  processed_at  TIMESTAMPTZ,
  org_id        TEXT NOT NULL DEFAULT 'acme'
);

-- Index for polling: agent looks up its pending messages
CREATE INDEX idx_agent_messages_target_status
  ON agent_messages (target_agent, status)
  WHERE status = 'pending';

-- Index for cleanup job
CREATE INDEX idx_agent_messages_expires
  ON agent_messages (expires_at)
  WHERE status = 'pending';

-- Auto-expire old messages (run via pg_cron or a cleanup agent)
-- UPDATE agent_messages SET status = 'expired' WHERE expires_at < now() AND status = 'pending';
```

---

## TypeScript Interfaces

```typescript
/** Message types flowing through the agent bus */
type AgentMessageType = "request" | "response" | "broadcast";

/** Message status lifecycle */
type AgentMessageStatus = "pending" | "processed" | "expired";

/** A single message on the bus */
interface AgentMessage {
  id: string;
  sender_agent: string;
  target_agent: string; // agent name or "*" for broadcast
  message_type: AgentMessageType;
  in_reply_to?: string; // links response to original request
  payload: Record<string, unknown>;
  status: AgentMessageStatus;
  priority: number; // 1 (highest) to 10 (lowest)
  created_at: string; // ISO 8601
  expires_at: string; // ISO 8601
  processed_at?: string; // ISO 8601, set when status -> processed
  org_id: string;
}

/** Options when sending a message */
interface SendMessageOptions {
  sender_agent: string;
  target_agent: string; // use "*" for broadcast
  message_type: AgentMessageType;
  payload: Record<string, unknown>;
  in_reply_to?: string;
  priority?: number; // default: 5
  ttl_minutes?: number; // default: 60, max: 1440
}
```

---

## Message Patterns

### 1. Request / Response

Agent A needs information or action from Agent B.

```
content-engine → [request] → seo-health-agent
                              "What keywords should I target this week?"

seo-health-agent → [response, in_reply_to: <request_id>] → content-engine
                   { keywords: ["furnace repair", "emergency plumber"] }
```

**Rules:**
- Every response MUST include `in_reply_to` linking to the original request
- The requester should set a reasonable TTL (default 60 min)
- If no response arrives before expiry, the requester proceeds with defaults
- A request should only produce ONE response

### 2. Broadcast

Agent A announces something all agents should know about.

```
ceo-agent → [broadcast, target: "*"] → all agents
            "Pause outreach — client onboarding in progress"
```

**Rules:**
- Only the CEO agent and pipeline orchestrator should broadcast (prevent noise)
- Broadcasts use longer TTLs (up to 24 hours)
- Each agent checks for broadcasts at the start of its cycle
- Agents do NOT reply to broadcasts (one-way)

---

## Use Cases for the Marketing Agency

| Sender | Receiver | Type | Example Payload |
|--------|----------|------|-----------------|
| Content Engine | SEO Health Agent | request | `{ action: "get_target_keywords", industry: "hvac" }` |
| Lead Gen Agent | Outreach Agent | request | `{ action: "enqueue_leads", lead_count: 23, list_id: "abc" }` |
| CEO Agent | * (all) | broadcast | `{ directive: "pause_outreach", reason: "client onboarding" }` |
| YouTube Intel | Content Engine | request | `{ action: "cover_topic", topic: "AI SEO trends 2026", urgency: "high" }` |
| Reputation Agent | CEO Agent | request | `{ action: "alert", review_platform: "google", rating: 1, business: "GP Electric" }` |
| Newsletter Agent | Content Engine | request | `{ action: "get_top_posts", period: "last_7_days", limit: 5 }` |
| Competitor Intel | Content Engine | request | `{ action: "counter_content", competitor: "rival-agency", topic: "local seo" }` |
| Pipeline Orchestrator | * (all) | broadcast | `{ directive: "weekly_cycle_starting", week: "2026-W13" }` |

---

## Message TTL and Cleanup

### TTL Defaults

| Message Type | Default TTL | Max TTL |
|-------------|-------------|---------|
| request | 60 minutes | 4 hours |
| response | 30 minutes | 2 hours |
| broadcast | 12 hours | 24 hours |

### Cleanup Strategy

Run a cleanup pass at the start of every agent cycle (or via pg_cron every 15 minutes):

```sql
-- Expire stale messages
UPDATE agent_messages
SET status = 'expired'
WHERE status = 'pending'
  AND expires_at < now();

-- Hard-delete messages older than 7 days (all statuses)
DELETE FROM agent_messages
WHERE created_at < now() - INTERVAL '7 days';
```

**Target state:** The table should stay under 1,000 rows at all times. If it exceeds this, the cleanup agent should fire immediately and log a warning.

---

## Preventing Message Floods

### Rate Limits

| Constraint | Limit |
|-----------|-------|
| Messages per agent per hour | 50 |
| Broadcasts per agent per hour | 5 |
| Max payload size | 10 KB |
| Max pending messages per agent | 100 |

### Enforcement

Before inserting a new message, check the sender's recent volume:

```typescript
async function canSendMessage(senderAgent: string): Promise<boolean> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  const { count } = await supabase
    .from("agent_messages")
    .select("id", { count: "exact", head: true })
    .eq("sender_agent", senderAgent)
    .gte("created_at", oneHourAgo);

  return (count ?? 0) < 50;
}
```

If the limit is exceeded, log the rejection and skip — never throw or crash the agent.

---

## Implementation Guidelines

### For Agent Developers

1. **Poll, don't subscribe.** Agents run on cron cycles. At the start of each cycle, poll for pending messages before doing regular work.

2. **Always check broadcasts first.** A `pause_outreach` broadcast from the CEO agent should halt work before the agent processes anything else.

3. **Fail gracefully.** If the bus is down or the query fails, the agent should continue its normal work. The bus is an enhancement, not a dependency.

4. **Mark messages processed.** After handling a message, call `markProcessed(msg.id)`. Never leave messages in `pending` forever.

5. **Keep payloads small.** Pass IDs and references, not full data blobs. If you need to share 23 leads, pass the list ID, not the lead objects.

6. **Use priority wisely.** Default is 5. Use 1-2 only for urgent alerts (negative review, system failure). Use 8-10 for "nice to have" suggestions.

7. **Idempotency.** Agents should handle receiving the same message twice without side effects. Use `in_reply_to` and `processed_at` checks.

### Polling Template

Every agent's main loop should include this at the top:

```typescript
// At the start of every agent cycle
const broadcasts = await pollAgentMessages("*", "broadcast");
for (const bc of broadcasts) {
  if (bc.payload.directive === "pause_outreach" && agentName === "outreach-agent") {
    logger.info({ broadcast: bc.id }, "Pausing outreach per CEO directive");
    return; // Exit cycle early
  }
  await markProcessed(bc.id);
}

const myMessages = await pollAgentMessages(agentName);
for (const msg of myMessages) {
  await handleMessage(msg);
  await markProcessed(msg.id);
}

// ... then do regular agent work
```

---

## Iron Laws

1. **No synchronous waiting.** Agents never block waiting for a response. Send the request, continue working, check for responses next cycle.
2. **No direct agent imports.** Agents communicate ONLY through the bus. Never import one agent's code into another.
3. **Bus is optional.** If the bus table is unreachable, agents must still function. The bus adds coordination, not core functionality.
4. **Clean up after yourself.** Every agent that reads messages must mark them processed. Orphaned pending messages are a bug.
5. **Broadcasts are read-only.** Never reply to a broadcast. If you need to acknowledge, send a separate request to the broadcaster.
