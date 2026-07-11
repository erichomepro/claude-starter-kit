---
name: social-image-variety
description: Enforce visual variety + topic-metaphor subjects across all auto-generated social media + newsletter images. Use when working on any image-generation prompt, image-generation pipeline, or LLM prompt template that produces an "imagePrompt" string. Triggers on changes to newsletter/prompts.ts, content-engine/images.ts, social-media generators, article-generator/prompts.ts, image-providers.ts, or any backfill script for image regeneration.
---

# Social Image Variety — The Hard Rules

This skill exists because the Acme social image pipeline regressed back to the "laptop-on-desk-with-circuit-overlay" cliche on 2026-04-29, despite a 2026-04-23 fix that introduced topic-metaphor + 6-style rotation. The regression vector was the newsletter prompt template at `src/workflows/newsletter/prompts.ts` lines 156 + 177, which explicitly told the LLM to output `imagePrompt` strings like *"modern tech scene, clean office, laptop screen, tech workspace"* — and the LLM faithfully complied. The image generator's `ANTI_CLICHE` block in `src/workflows/content-engine/images.ts` couldn't override an explicit subject description because modern image models prioritize the subject over negative instructions.

**This skill captures the rules permanently so the next prompt rewrite doesn't regress us back to the cliche.**

## When this applies

Any time you are touching:
- A prompt template that asks an LLM to produce an `imagePrompt` field
- The image-generator code that builds the final prompt sent to KIE / Gemini / Pollinations
- A backfill script that regenerates social or newsletter images
- The article-generator hero-image prompts
- The social-media repurpose generator that creates platform-specific posts from articles

## The rules — read these before editing image prompts

### Rule 1: Subject MUST visually metaphor the specific topic

The single most important question for any imagePrompt is: *"If a viewer glanced at this image for half a second with no caption, would they understand what the post is about?"* That is the only bar. Generic "AI vibes" / abstract gradients / vague tech aesthetics fail this bar.

The subject must be a **specific, tangible, nameable object or scene** that acts as a metaphor for the actual post topic. Not "AI," but "AI doing this specific thing."

Examples done right:
- Post about Canva replacing design tools → a color-palette fan unfolding like a hand of cards, design samples visibly emerging
- Post about Claude Opus 4.7 release → a precision-engineered brass mechanism with one new intricate gear snapping into place
- Post about Google AI for admin tasks → an hourglass where the falling sand becomes organized calendar blocks and tidy invoice stacks
- Post about a $297/mo subscription replaced by free tool → an ornate brass key cut in half on marble
- Post about model speed gains → a stopwatch frozen at 0.3 seconds with a chronograph dial
- Post about new regulation → leather-bound legal books with a brass scale of justice
- Post about a tool that organizes notes → a stack of color-coded index cards fanning out like a poker hand on linen

### Rule 2: STRICT BAN list — never let the LLM emit any of these

The following must be explicitly banned in every imagePrompt template, every image-generator system prompt, and every backfill subject-rewrite instruction:

- Laptops on desks
- People typing / hands on keyboards
- Circuit boards
- Glowing brains
- Neural networks (visualized as connected dots/lines)
- Holographic UI panels around a workstation
- Office interiors with blue lighting
- Generic "AI workstation" scenes
- Robots with human faces
- Abstract blobs / color gradients with no nameable subject
- Pure abstract blurs ("AI vibes" with no specific subject)
- Floating screens / monitors as the main subject
- Person looking at screen from behind

These are the failure modes that make the Acme feed look like a stock-photo blog. If you see any of these in a generated image, the prompt regressed.

### Rule 3: Negative-only instructions are not enough

A prompt that says *"a modern tech scene. AVOID laptops on desks"* will still produce a laptop on a desk. Image models weight explicit subject descriptions far more heavily than negatives. The fix is **always** to replace the explicit subject with a topic-metaphor subject. The ban list is reinforcement, not the primary mechanism.

If you find yourself writing `"AVOID X"` without ALSO replacing the explicit subject with a topic-metaphor, you've half-fixed the problem.

### Rule 4: 6-style deterministic rotation by day-of-year

The 6-style rotation in `src/workflows/content-engine/images.ts` (`STYLE_POOL`) ensures sequential posts hit different visual treatments. The rotation key is day-of-year, not random — random can land twice on the same style by chance. Don't replace this with random selection.

The 6 styles:
1. Editorial still-life photography (real physical objects as metaphor)
2. Flat vector illustration (Economist/WSJ op-ed style symbols)
3. Isometric clay-render diorama (3D miniature scene)
4. Paper-cut collage (layered tactile metaphor)
5. Overhead flat-lay product shot (objects as a literal diagram)
6. Architectural blueprint diagram (technical schematic of the topic)

Each style still requires a clear nameable subject — the style is the visual treatment, not the content.

### Rule 5: Brand colors are SHARED across styles, compositions are NOT

Brand palette (navy `#0f172a`, cyan `#06b6d4`, electric blue `#38bdf8`, gold `#f59e0b`) appears in every image. Compositions must vary dramatically. Same colors, never the same scene.

## Where the rules live in code

- `src/workflows/content-engine/images.ts` — `STYLE_POOL`, `ANTI_CLICHE`, `TOPIC_RELEVANCE`, `BRAND_COLORS`, `getNextStyle()`, `buildEnhancedPrompt()`. This is the canonical implementation.
- `src/workflows/newsletter/prompts.ts` — `imagePrompt` examples in the JSON template the LLM follows. **This is where the 2026-04-29 regression came from** — the example prompts must NOT describe the cliche subjects.
- `src/workflows/article-generator/prompts.ts` — same rule applies to article hero images.
- `scripts/social/backfill-image-variety.ts` — the backfill script with `SUBJECT_REWRITE_INSTRUCTION` that regenerates upcoming campaigns. Source of the rule examples above.

## How to verify before committing changes

1. Grep the prompt template for any of the banned terms: `laptop`, `circuit board`, `brain`, `workstation`, `holographic`, `robot`, `keyboard`, `monitor`, `screen`. If you find them in a SUBJECT description (not a ban list), that's a bug.
2. Run the image generator manually for 5 different topics (test-image-gen.ts) and visually inspect — would a viewer know the topic at a half-second glance?
3. Confirm `STYLE_POOL` rotation still hits all 6 styles across consecutive days.

## Failure mode to watch for going forward

The regression on 2026-04-29 happened because the newsletter generation prompt was edited at some point to include cliche subject descriptions in its JSON example. The LLM follows the example far more reliably than it follows the abstract instruction "be creative." So:

- **Examples in prompts override instructions.** If the example shows a workstation, the LLM produces workstations.
- **Always update example prompts when updating the rules.** The example must demonstrate the rule.
- **Search the entire codebase for `imagePrompt` template strings before declaring an image-variety fix complete.** Don't fix one and miss another.

## Related memory

- `project_social_image_variety.md` — original 2026-04-23 fix log
- `feedback_blog_design_standard.md` — adjacent rules for blog visuals
