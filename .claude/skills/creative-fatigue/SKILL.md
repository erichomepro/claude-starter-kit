---
name: creative-fatigue
description: "Detect declining content/ad performance from audience oversaturation. Identifies fatigued themes, recommends rotation strategy."
---

# Creative Fatigue Predictor

## What Is Creative Fatigue?

When your audience sees the same content themes, formats, or messaging repeatedly, engagement drops. Not because the content is bad — because it's stale. This is creative fatigue.

## Warning Signs

- Engagement rate declining 3+ weeks in a row
- Same content format getting fewer likes/shares than it used to
- Click-through rates dropping while impressions stay flat
- Comments shifting from engagement to complaints ("seen this before")

## How the Agent Works

The creative fatigue agent (`src/agents/creative-fatigue-agent.ts`) analyzes the last 30 days of social post data per org:

1. **Calculate baselines** — rolling 7-day average engagement rate per content theme
2. **Detect decline** — 3+ consecutive declining periods = fatigue signal
3. **Categorize content** — group posts by theme/format (educational, promotional, testimonial, behind-scenes, tips, news)
4. **Score fatigue** — 0-100 scale (higher = more fatigued)
5. **Generate recommendations** — what to retire, what to double down on, what to try next

## Fatigue Score Interpretation

| Score | Status | Action |
|-------|--------|--------|
| 0-25 | Fresh | Keep going, content is performing well |
| 26-50 | Warming | Monitor closely, start planning new themes |
| 51-75 | Fatigued | Rotate tired formats, introduce 1-2 new themes |
| 76-100 | Burned out | Major content refresh needed — new formats, new angles, new visuals |

## Content Rotation Strategy

### When a Theme Is Fatigued
1. **Pause** it for 2-3 weeks (don't delete — archive)
2. **Replace** with a fresh theme from the backlog
3. **Revisit** after the break with a new angle or format

### Evergreen Rotation Calendar
- Week 1-2: Theme A (educational) + Theme B (social proof)
- Week 3-4: Theme C (behind-scenes) + Theme D (tips)
- Week 5-6: Theme A returns with new angle + Theme E (news/trends)
- Rotate continuously — no theme runs more than 3 weeks straight

### Format Rotation
Alternate between:
- Static images → Carousels → Video → Text-only → Polls
- Never post the same format 3 times in a row

## Using the Report

The agent stores fatigue reports in Supabase (`creative_fatigue_reports`). Each report contains:

```json
{
  "fatigue_score": 62,
  "status": "fatigued",
  "fatigued_themes": ["promotional", "tips"],
  "performing_themes": ["behind-scenes", "testimonial"],
  "recommendations": [
    "Pause promotional posts for 2 weeks — engagement dropped 40% over 3 weeks",
    "Double down on behind-the-scenes content — 3x average engagement",
    "Try: customer spotlight series (untested format)",
    "Try: local news + AI angle (trending in competitor analysis)"
  ],
  "trend_data": {
    "promotional": { "trend": "declining", "weeks_declining": 4, "drop_pct": -42 },
    "tips": { "trend": "declining", "weeks_declining": 3, "drop_pct": -28 },
    "behind-scenes": { "trend": "rising", "weeks_rising": 3, "gain_pct": 35 },
    "testimonial": { "trend": "stable", "avg_engagement": 4.2 }
  }
}
```

## Running the Agent

```bash
npx tsx src/agents/creative-fatigue-agent.ts
```

Schedule weekly (Monday morning) to inform content planning for the week.

## Integration

- Feeds into **Content Intelligence Agent** for topic planning
- Informs **Social Media Agent** content mix decisions
- Alerts via Discord when fatigue score exceeds 75
