---
name: short-form-video-repurposing
description: "Turn long-form client video (podcasts, testimonials, installation walkthroughs, webinars, lives) into a steady stream of 15-60 second short-form posts for YouTube Shorts, TikTok, Instagram Reels, and LinkedIn video. Use when: a client records a long video and needs weekly social content, a client's podcast drops a new episode, an install crew shot a timelapse, a webinar is in the can, or the founder asks 'how do we get more video content out of what we already have'. Builds on Acme's existing Playwright + Edge TTS + ffmpeg video pipeline rather than rebuilding it."
metadata:
  version: 1.0.0
  category: content
  source_upgrade: 0b42ac76-4495-4b41-aa21-9c27f5d47b91
---

# Short-Form Video Repurposing

Long-form video is high-effort, low-reach. Short-form is low-marginal-effort, high-reach. Repurposing turns one 30-minute recording into 8-15 short clips AND keeps the long form as the evergreen anchor — both go live, and each feeds the other (short drives attention, long drives trust).

This skill extends Acme's existing video pipeline (Playwright + Edge TTS + ffmpeg, already shipped per 2026-04-10 log). It does NOT rebuild video production from scratch.

## When to invoke

- A client drops a long-form video (podcast episode, webinar, install walkthrough, testimonial)
- Onboarding a client who wants social video but doesn't want to record weekly
- A monthly content calendar needs 4+ posts and the client has long-form in the archive
- A long video we produced for one client is evergreen content that could seed the whole month

## The 7-stage pipeline

```
1. INGEST    →  MP4 + transcript (Whisper)
2. MOMENT    →  LLM picks 8-15 candidate clips from the transcript
3. TRIM      →  ffmpeg cuts per-clip with 1s lead/trail
4. FORMAT    →  9:16 crop, auto-zoom on speaker's face, captions burned in
5. HOOK      →  LLM drafts a 6-word opener text overlay + teaser
6. GATE      →  human-evaluation-checkpoint: watch 3s of each clip, reject 2-3
7. PUBLISH   →  schedule across YouTube Shorts, Instagram Reels, TikTok, LinkedIn
```

## Stage 1 — Ingest

Input:
- MP4 or MOV file in `D:\Agency\recordings\<client>\<episode>\` (existing transcription agent watches this)
- Auto-transcription already wired via Groq Whisper (per 2026-04-10 log)

Output: `transcript.json` with word-level timestamps + speaker diarization if available.

## Stage 2 — Moment selection

The LLM picks candidate clips. Prompt scaffold (lock with `ai-copy-brief-lock`):

```
Read the attached transcript. Identify 8-15 moments that meet ALL of:
- 15-60 seconds long (count by word count: ~45-180 words)
- Self-contained: someone who hasn't seen the full video can understand the point
- Has a hook moment in the first 3 seconds (question, claim, or surprising stat)
- Topical: fits the client's service categories {list}

For each moment, return: start_ts, end_ts, hook_line (max 10 words), topic_tag,
why_it_works (1 sentence), and risk_flags (anything that needs human review —
names mentioned, competitive claims, etc.).

Output JSON array. Do NOT pick 15 if only 8 actually meet the bar.
```

Use Ollama (llama3.1:8b is sufficient for this — the transcript IS the data) or OpenRouter fallback.

## Stage 3 — Trim

ffmpeg per clip: `-ss <start-1s> -to <end+1s>` for breathing room. Save as `<moment-id>.mp4`.

## Stage 4 — Format for vertical

Short-form = 9:16 portrait.

- Crop the 16:9 source to 9:16 center-weighted on the speaker's face (use `ffmpeg crop` + mediapipe-style face detection or the existing Playwright capture crop)
- Auto-zoom: when the speaker is talking, gentle zoom-in over the clip; when music/cut, zoom-out
- Burn in word-level captions (big, readable on mobile) using the transcript word timestamps — TikTok-style
- Background should never be pure black: use a subtle gradient or the Acme brand dark-indigo (hsl 222 47% 11%) with cyan accent frame

Output per clip: 15-60s MP4, 9:16, burnt-in captions, hook-text overlay.

## Stage 5 — Hook overlay

Generate the opening 6-word text overlay (shown seconds 0-3) that will stop a scroll:

- Question format: "Why most dryer vents fail"
- Contrarian: "Everyone gets this one wrong"
- Stat: "73% of clogs come from this"
- Promise: "3 signs your vent is clogged"

Again a locked brief. Hook must be derivable from the clip's content — not clickbait.

## Stage 6 — Human evaluation checkpoint

Invoke the `human-evaluation-checkpoint` skill on every batch. the founder reviews the 8-15 generated clips and picks 6-8 to publish, rejecting 2-3. Batch-mode review is OK (one pass through the whole set) per that skill.

Red flags that always reject:
- Client named a specific competitor negatively (legal risk)
- Speaker mid-sentence at clip start or end (jarring)
- Background audio issue (music ducking, phone ring, cough)
- Hook overlay doesn't match what's actually said
- Generic wisdom that could be AI-generated (fails brand-voice-scorer)

## Stage 7 — Publish + schedule

Target platforms with different strengths:

| Platform | Best length | Caption style | Cadence |
| :--- | :--- | :--- | :--- |
| YouTube Shorts | 30-60s | Brief, SEO-keyword-loaded title | 3-5/wk |
| Instagram Reels | 15-30s | Emoji-friendly, trend-leaning | 3-5/wk |
| TikTok | 15-45s | Spoken-style, hook-first | 5-7/wk |
| LinkedIn video | 45-60s | Professional, include a point/takeaway | 2-3/wk |
| Facebook Reels | 30-60s | Same as Insta, include CTA | 2-3/wk |

Schedule via existing `social-publisher` workflow. Space the same clip 3-7 days apart across platforms (never same-day cross-post — signals low effort).

## Output volume expectations

From a 30-minute long-form video:
- 8-15 candidate clips generated
- 6-8 approved by human review
- 6-8 clips × 4 platforms = 24-32 social posts
- Spread over 4-6 weeks = 1+ post per day without recording anything new

## Where this saves time (and where it doesn't)

**Saves:** clip selection (manual = 2 hours per video), trimming (30 min), captioning (1 hour), scheduling (30 min). Total: ~4 hours per video → ~45 min with the pipeline.

**Does NOT save:** human-eval of the clips (the founder still watches 3s of each — 20 min) or the publishing cadence (still needs to be staggered manually or via social-publisher scheduler).

**Also does NOT replace:** fresh recording. Repurposed content is a multiplier on fresh content, not a substitute. Clients should still record monthly long-form.

## Integration points

- `src/workflows/video-pipeline/` — existing Playwright + Edge TTS + ffmpeg (established 2026-04-10)
- Groq Whisper transcription agent — already watching `D:\Agency\recordings\`
- `human-evaluation-checkpoint` — mandatory review gate
- `social-publisher` workflow — distribution
- `ai-copy-brief-lock` — briefs for moment selection + hook generation
- `video-prompt-builder` skill — when we need FRESH video generated (complementary, not overlapping)
- `creative-fatigue` skill — detect when repurposed content is getting stale

## Iron law

> **One long-form = one month of short-form. If a clip can't be understood without the full video context, reject it.** The short is complete on its own or it's not a short.

## References

- [video-prompt-builder](../video-prompt-builder/SKILL.md) — fresh AI video generation (pairs with this skill)
- [human-evaluation-checkpoint](../human-evaluation-checkpoint/SKILL.md) — mandatory review
- [creative-fatigue](../creative-fatigue/SKILL.md) — when to rotate
- Existing video pipeline scripts in `src/workflows/`
