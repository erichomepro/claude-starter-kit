---
name: no-surprise-costs
description: Block accidental paid-API usage that bills the founder without his explicit approval. Triggers on any code change that adds a paid API call, model upgrade from free to paid tier, removes a free-tier-only guard, enables billing on a service, or sets up auto-recurring usage. Two real incidents drove this rule — a $119 Gemini bill and a $100 Google API bill that hit before the founder noticed.
---

# No Surprise Costs

This skill exists because the Acme system has been hit by surprise bills twice: $119 Gemini and $100 Google API. Both were "I'll just enable this one thing" moments where a free-tier guardrail was lifted (or a paid API was wired in) without the founder's explicit prior approval. The cost was real money out of his pocket and broke trust.

## When this applies

Any time you are about to:
- Add a paid API call to any agent or workflow
- Upgrade a model from a free tier to a paid tier (e.g. switching from `mistralai/mistral-7b-instruct:free` to a paid Mistral, or moving from Ollama to Claude API for non-personal use)
- Remove a `:free` suffix from an OpenRouter model name
- Wire in a billing-enabled service (Stripe, Twilio, paid SendGrid tier, KIE paid plan, paid Gemini, etc.)
- Set up a CRON or recurring job that calls a paid API on each tick
- Turn on `extra usage` / metered overage on Anthropic
- Enable a feature that has a free quota AND a paid overage path (without explicit caps)

## The rule

**Never set up paid API usage without the founder's explicit prior approval, in writing, in the current conversation.**

Memory note `feedback_no_surprise_costs.md` says: *"NEVER set up paid API usage without the founder's explicit approval — $119 Gemini bill blindside."* Memory `feedback_free_tier_only.md` reinforces: *"Zero API costs — all agents must stay within free tiers."*

If a fix or feature requires paid usage, the protocol is:

1. **Stop.** Don't ship it.
2. **Tell the founder** the specific service, model, expected per-call cost, expected monthly cost, and what limit/cap is in place.
3. **Wait for explicit approval.** "Yes go ahead with that paid API" — not implicit, not "fix the comms," not "make it work." Specific approval to incur paid usage.
4. **If approved**, set hard caps before flipping on (max-spend env vars, daily quota limits, alert thresholds).
5. **If denied or unclear**, find a free-tier path (Ollama, OpenRouter free models, batch limits, alternative provider).

## The audit step

Before claiming any LLM/API integration is "done":

1. Grep the codebase for `:free` suffixes — confirm the free variants are still being used where expected
2. Check `claude-client.ts` failover order — confirm Ollama/OpenRouter free are still ahead of any paid backend
3. Confirm no environment variable was added that enables paid overage (e.g. Anthropic `extra_usage`, OpenRouter spend caps, Gemini billing-enabled key)
4. For any new external HTTP call: trace whether the endpoint has a free tier and whether the credentials in use are scoped to that free tier
5. Search for `process.env.STRIPE_*`, `RESEND_API_KEY`, `KIE_API_KEY`, `GEMINI_API_KEY` — verify each is configured for free-tier or pre-approved use only

## Where the rule lives in code

- `src/lib/claude-client.ts` — enforces free-tier failover order and the OAuth TOS guardrail
- `src/lib/image-providers.ts` — image-gen fallback chain (KIE → Gemini → Pollinations) — Pollinations is the free fallback
- `.env.example` and `.env.local` — environment keys are scoped intentionally; don't add new paid keys without approval

## Failure modes to watch for

- **"Free tier" that silently overflows to paid.** Some APIs (Gemini, Google APIs in general) have free tiers that bill once you exceed quota. Always set a hard cap or quota check, not just "stay under the daily limit."
- **OpenRouter `:free` model that gets renamed.** If a free model is deprecated, OpenRouter routes you to a paid replacement. Pin model names exactly and test failover.
- **CRON jobs that scale.** A daily call costs $X/day, an hourly call costs 24×$X/day. Make sure the schedule isn't multiplying the cost per call.
- **Cumulative usage during testing.** Running a test 50 times during dev = 50× the per-call cost. Use Ollama for local testing where possible.

## Related memory

- `feedback_no_surprise_costs.md` — origin
- `feedback_free_tier_only.md` — paired rule
- `project_google_api_blocked.md` — why Google APIs are off-limits
- `project_ollama_setup.md` — primary local-LLM path
- `project_openrouter_primary.md` — primary cloud-LLM path
