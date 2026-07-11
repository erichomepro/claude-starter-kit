---
name: brand-voice-scorer
description: "Audit content against brand voice guidelines. Scores tone, terminology, positioning, and style consistency across all channels. Run after hallucination detector, before SEO quality gate."
---

# Brand Voice Scorer

## Purpose

Every piece of content we publish — blog posts, social media, newsletters, proposals — must sound like it comes from the same brand. This skill scores content against a defined brand voice profile and flags violations.

## Scoring System (0-100)

| Dimension | Points | What It Measures |
|-----------|--------|-----------------|
| **Tone alignment** | 30 | Does the writing match the brand's personality? |
| **Terminology compliance** | 25 | Correct words used, forbidden words avoided? |
| **Style consistency** | 20 | Sentence structure, formatting, rhythm? |
| **Positioning accuracy** | 15 | Does it reinforce the brand's market position? |
| **Channel fit** | 10 | Adapted for the specific platform? |

**Verdicts:** 85+ = PASS, 60-84 = FLAG (review needed), below 60 = REWRITE

## Brand Voice Profile Structure

Each client gets a profile. Store in `config/clients/{client}/brand-voice.json`:

```json
{
  "brand": "Acme Studio",
  "tone": {
    "primary": ["confident", "direct", "data-driven"],
    "secondary": ["slightly provocative", "no-BS"],
    "never": ["apologetic", "wishy-washy", "corporate-speak"]
  },
  "terminology": {
    "required": ["AI-powered", "automated", "results", "ROI", "local business"],
    "forbidden": ["maybe", "might", "we think", "synergy", "leverage", "utilize", "cutting-edge", "world-class", "best-in-class"],
    "preferred": {
      "use": "smart",
      "instead_of": "intelligent"
    }
  },
  "style": {
    "sentence_length": "short",
    "paragraphs": "2-3 sentences max",
    "formatting": "bold claims backed by data, no fluff",
    "cta_style": "direct command, not suggestion"
  },
  "positioning": {
    "identity": "The AI marketing agency that actually delivers results for local businesses",
    "differentiator": "AI automation, not manual labor",
    "audience": "Local business owners in Alberta who are tired of agencies that overpromise"
  },
  "examples": {
    "on_brand": "Your competitor posted 3 times this week. You posted zero. Our AI fixes that — automatically.",
    "off_brand": "We believe that perhaps leveraging synergistic AI solutions might potentially help your business grow."
  }
}
```

## How to Score

### Step 1: Load the brand profile
Read the client's `brand-voice.json` or use the Acme default above.

### Step 2: Analyze each dimension

**Tone (30 pts):**
- Read the content aloud mentally. Does it sound like the brand?
- Check for tone words that match primary traits (+points) or "never" traits (-points)
- Score: 30 = perfect match, 20 = mostly right, 10 = off-tone, 0 = completely wrong voice

**Terminology (25 pts):**
- Scan for required terms — at least 2 should appear naturally
- Scan for forbidden terms — each one is -5 points
- Check preferred terms are used over alternatives
- Score: 25 = clean, -5 per forbidden term found

**Style (20 pts):**
- Measure average sentence length (target: under 20 words for Acme)
- Check paragraph length (target: 2-3 sentences)
- Verify formatting matches style guide (bold claims, data references)
- Score: 20 = matches perfectly, 10 = mostly right, 0 = wrong style entirely

**Positioning (15 pts):**
- Does the content reinforce the brand's identity and differentiator?
- Would the target audience recognize this as coming from the brand?
- Does it accidentally sound like a competitor?
- Score: 15 = reinforces positioning, 8 = neutral, 0 = undermines positioning

**Channel Fit (10 pts):**
- LinkedIn: professional but bold
- Facebook: conversational, local community focus
- Instagram: visual-first, punchy captions
- Blog: authoritative, detailed, SEO-structured
- Email: personal, direct, action-oriented
- Score: 10 = perfectly adapted, 5 = generic, 0 = wrong platform voice

### Step 3: Generate Report

```json
{
  "score": 78,
  "verdict": "FLAG",
  "breakdown": {
    "tone": { "score": 25, "max": 30, "notes": "Good energy but 'we believe' is wishy-washy" },
    "terminology": { "score": 15, "max": 25, "violations": ["leverage (line 12)", "cutting-edge (line 34)"] },
    "style": { "score": 18, "max": 20, "notes": "Sentence length good, paragraphs slightly long" },
    "positioning": { "score": 12, "max": 15, "notes": "Could emphasize automation more" },
    "channel_fit": { "score": 8, "max": 10, "notes": "LinkedIn post is slightly too casual" }
  },
  "violations": [
    { "line": 12, "text": "leverage our solutions", "issue": "Forbidden word: leverage", "fix": "use our solutions" },
    { "line": 34, "text": "cutting-edge AI", "issue": "Forbidden word: cutting-edge", "fix": "advanced AI" }
  ],
  "suggestions": [
    "Replace 'we believe' with a direct statement",
    "Add at least one data point or result metric",
    "Shorten paragraph 3 from 5 sentences to 2-3"
  ]
}
```

## Pipeline Position

1. Content generation
2. Hallucination detector
3. **Brand voice scorer** ← you are here
4. SEO content quality gate
5. Publish

## Default: Acme Brand Voice

**The voice:** Smart friend who knows tech AND business. Talks to local business owners like a trusted advisor, not a salesperson. Makes bold claims and backs them up. Never hedges. Never uses corporate buzzwords.

**The test:** Would the founder say this to a business owner over coffee? If yes, it's on-brand. If it sounds like it came from a marketing textbook, rewrite it.
