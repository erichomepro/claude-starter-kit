---
name: hallucination-detector
description: "Fact-check AI-generated marketing content before publishing. Catches false statistics, fabricated quotes, wrong company details, and unverifiable claims. Run before SEO quality gate."
trigger: Before publishing ANY blog post, newsletter, social post, or client proposal. After content generation but before SEO quality gate.
---

# Hallucination Detector & Claim Verifier

## Why This Exists

AI-generated marketing content regularly fabricates statistics ("73% of businesses..."), invents quotes, and makes claims that sound authoritative but have no basis. Publishing false claims destroys credibility and can create legal liability. This skill catches them before they go live.

## Verification Protocol

### Step 1: Extract All Claims

Read the content and extract every factual claim into this table:

| # | Claim | Type | Needs Verification? |
|---|-------|------|-------------------|
| 1 | "73% of small businesses..." | Statistic | YES |
| 2 | "AI is transforming marketing" | Common knowledge | NO |
| 3 | "Founded in 2019" | Company fact | YES |

**Claim types:**
- **Statistic** — any number, percentage, or quantified claim → ALWAYS verify
- **Quote** — attributed to a named person → ALWAYS verify
- **Company fact** — founding date, revenue, employee count, location → ALWAYS verify
- **Product claim** — feature, capability, pricing → ALWAYS verify
- **Award/ranking** — "award-winning", "#1 rated", "top 10" → ALWAYS verify
- **Date/event** — specific dates, events, milestones → ALWAYS verify
- **Common knowledge** — widely accepted facts → EXEMPT
- **Opinion** — clearly stated as perspective → EXEMPT

### Step 2: Verify Each Claim

For each claim requiring verification, search for corroboration:
1. Use web search to find the original source
2. Check if the claim matches what the source says
3. Check if the source is credible (not another AI-generated page)

### Step 3: Score Each Claim

| Verdict | Meaning | Action |
|---------|---------|--------|
| VERIFIED | Source found, claim matches | Keep as-is, add citation |
| PLAUSIBLE | Common knowledge or reasonable inference | Keep, consider adding "generally" or similar qualifier |
| UNVERIFIABLE | No source found, can't confirm or deny | Rewrite to remove specific claim, or add qualifier |
| FALSE | Source found, contradicts claim | MUST remove or correct |

### Step 4: Issue Verdict

| Overall Verdict | Condition | Action |
|----------------|-----------|--------|
| **PASS** | All claims VERIFIED or PLAUSIBLE | Safe to publish |
| **FLAG** | 1+ UNVERIFIABLE claims, zero FALSE | Review needed — rewrite unverifiable claims |
| **BLOCK** | Any FALSE claim found | Do NOT publish until corrected |

## High-Risk Patterns to Catch

These patterns almost always indicate hallucination:

| Pattern | Why It Fails | Fix |
|---------|-------------|-----|
| "X% of businesses..." | AI invents plausible-sounding stats | Remove or find real source |
| "Studies show..." | Which studies? Almost never cited | Name the study or remove |
| "According to research..." | Vague attribution = no attribution | Cite specific research |
| "The average small business..." | Average from what dataset? | Specify source or remove |
| "Leading provider of..." | By what metric? Self-declared? | Remove superlative or cite ranking |
| "Award-winning..." | What award? When? Who gave it? | Name the award or remove |
| "Experts agree..." | Which experts? | Name them or remove |
| "Industry-leading..." | By what measure? | Be specific or remove |
| "Trusted by thousands..." | Prove it with a real number | Use actual customer count or remove |
| "Revenue grew by X%..." | For which company, which period? | Cite source or remove |
| "As [Famous Person] said..." | AI fabricates quotes constantly | Verify exact quote or remove |
| "Founded in [year]..." | AI gets founding dates wrong often | Verify on company website |

## Rewrite Templates

When a claim is UNVERIFIABLE, soften it:

| Before | After |
|--------|-------|
| "73% of businesses use AI" | "A growing number of businesses are adopting AI" |
| "Studies show that..." | "Many business owners find that..." |
| "The average ROI is 300%" | "Businesses report significant ROI improvements" |
| "Leading provider" | "Established provider" |
| "Award-winning service" | "Professional service" |

## Verification Agent Prompt

When running the verification, use this prompt structure:

```
You are a fact-checker for marketing content. Extract every factual claim from the following content, then verify each one.

For each claim:
1. State the exact claim
2. Search for corroboration
3. Rate: VERIFIED / PLAUSIBLE / UNVERIFIABLE / FALSE
4. Provide evidence (source URL or reasoning)

Content to verify:
---
{content}
---

Return as JSON:
{
  "claims": [
    {
      "claim": "73% of small businesses...",
      "type": "statistic",
      "verdict": "UNVERIFIABLE",
      "evidence": "No credible source found for this statistic",
      "suggestion": "Rewrite as: 'Many small businesses...'"
    }
  ],
  "overall_verdict": "FLAG",
  "false_count": 0,
  "unverifiable_count": 2,
  "verified_count": 5,
  "summary": "2 unverifiable statistics need rewriting before publish"
}
```

## Pipeline Integration

Run order for content publishing:
1. **Content generation** (article-generator, content-engine, newsletter)
2. **Hallucination detector** (this skill) ← catches false claims
3. **Brand voice scorer** ← checks tone and terminology
4. **SEO content quality gate** ← checks links, E-E-A-T, structure
5. **Publish**

## Rules

- NEVER skip this gate because "it's just a social post" — social posts get screenshotted
- FALSE claims are non-negotiable — they must be fixed or removed
- When in doubt, soften the claim rather than leaving it unverified
- A claim without a source is not a fact — it's marketing copy pretending to be a fact
