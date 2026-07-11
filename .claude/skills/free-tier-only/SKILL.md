---
name: free-tier-only
description: All Acme agents must stay within free tiers across LLM, image, and external API providers. Triggers on edits to lib/claude-client.ts, lib/image-providers.ts, callClaude failover chains, model selection, OpenRouter model strings, image-provider config, or any new API integration. Hard cap on costs — paired rule with no-surprise-costs.
---

# Free Tier Only

Hard cap rule from the founder: zero ongoing API costs across the Acme stack. All agents must stay within free tiers. Memory `feedback_free_tier_only.md`: *"Zero API costs — all agents must stay within free tiers, $100 Google incident."*

This is paired with `no-surprise-costs` but distinct: no-surprise-costs blocks SETUP of paid APIs without approval. free-tier-only is the standing constraint that the system runs under in steady state.

## When this applies

Edits to:
- `src/lib/claude-client.ts` — LLM failover chain (Ollama → OpenRouter free → fallback)
- `src/lib/image-providers.ts` — image generation chain (KIE free tier → Gemini free → Pollinations free)
- Any new API integration (HTTP fetch with credentials)
- Model strings in any agent (`mistralai/...:free`, `meta-llama/...:free`, `google/...:free`)
- New env vars that look like billing-enabled API keys
- CRON / Routine / scheduled job changes that increase call volume

## The rule

The Acme system must function entirely within free tiers as the steady state. Specifically:

**LLM:**
- Local: Ollama (llama3.1:8b, qwen2.5:7b) — primary, unlimited, free
- Cloud primary: OpenRouter free models (DeepSeek, Qwen, Gemma, Llama via `:free` suffix)
- Last resort: Gemini free tier (limited daily quota — never the default)
- BLOCKED: Anthropic API direct (paid), Mistral paid models, Claude OAuth for client-facing work (TOS guardrail)

**Image generation:**
- KIE AI free tier (nano-banana-2)
- Pollinations.ai (free, unlimited)
- Gemini 2.5 Flash Image (free tier)
- BLOCKED: paid KIE plan, paid Gemini, OpenAI DALL-E

**Other APIs:**
- Resend free tier (3000 emails/month)
- Supabase free tier
- Vercel free tier
- Discord webhook (free)
- BLOCKED: Stripe live mode (test only unless approved), Twilio (per-msg cost), paid SendGrid

## The audit step

Before any new integration or change is committed:

1. Grep for the new endpoint domain — is it free-tier only?
2. Check the credentials in use — is the API key on a free-tier account?
3. Confirm `:free` suffix on OpenRouter model strings stays intact
4. Check call volume — daily × frequency × cost-per-call. If product > $0/day, halt.
5. For any new env var: verify it points to a free-tier resource

## Source memory

- `feedback_free_tier_only.md` — origin
- `feedback_no_surprise_costs.md` — paired enforcement
- `project_google_api_blocked.md`, `project_ollama_setup.md`, `project_openrouter_primary.md`
