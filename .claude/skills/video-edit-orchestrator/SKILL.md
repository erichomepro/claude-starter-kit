---
name: video-edit-orchestrator
description: |
  Orchestrate end-to-end video editing on free-tier infrastructure: ingest a raw take, transcribe with faster-whisper,
  identify retakes/bloopers/filler/dead-air with a local LLM, lossless-cut with ffmpeg, generate a paradox / social-proof /
  confession-style 6-word hook overlay, burn in Mino Wee 2-words-at-a-time captions, export 9:16 1080x1920 h264, and
  archive the source. Built from Duncan Rogoff's "Claude Code cut 20 hours of video editing down to zero" workflow.
  Use when the user wants to: edit a podcast / talking-head / selfie take, turn a long take into a short-form social post,
  set up an automated video pipeline, "cut the boring parts" of a recording, or build a creator-style edit at zero cost.
trigger_keywords:
  - edit my video
  - cut the bloopers
  - clean up the take
  - turn this recording into a reel
  - faster-whisper
  - video pipeline
  - video editor agent
  - automate video editing
  - turn raw take into short-form
  - mino wee captions
  - duncan rogoff
when_to_use:
  - A raw long-take (selfie, talking-head, podcast clip, walkthrough) needs a clean edit
  - A short-form social post needs a hook overlay + captions + 9:16 crop
  - We need to drop a video pipeline into a client workflow at zero LLM cost
when_to_skip:
  - Multi-camera cinematic edits (use a real NLE)
  - Music video / motion-graphics work (out of scope; use frontend/motion tooling)
  - Clip needs voice-over generation (use voice-ai skill instead)
  - Client wants AI-generated B-roll (use video-prompt-builder skill)
---

# Video Edit Orchestrator

> **Iron law:** Cuts must never alter the speaker's intent. If the LLM is uncertain whether a stretch is bloopers vs deliberate, keep it.

> **Hard gate:** Every edit produced by this skill is a draft. A human reviewer (the founder or the client lead) approves before publish, per `human-evaluation-checkpoint`. Do not auto-publish.

This skill teaches Claude Code to act as an end-to-end video editor over a directory of raw recordings, using only free-tier infrastructure. Distilled from Duncan Rogoff's pattern: faster-whisper for transcription, a local LLM (Ollama llama3.1:8b primary) for cut decisions, ffmpeg for the actual edit, two text overlays for hook + captions, and a 9:16 export.

Target cost per video: **$0.00**.

---

## Pipeline (7 stages)

```
recordings/<client>/raw/take.mp4
    │
    ▼
1. INGEST          — watch dir or single file; record metadata (duration, fps, resolution)
2. TRANSCRIBE      — faster-whisper word-level → transcript.json
3. ANALYZE         — LLM reads transcript, returns a cut list (start/end ms) +
                     classification per stretch: keep | filler | retake | dead-air | repetition
4. CUT             — ffmpeg -ss/-to with -c copy (lossless) per kept segment, then
                     silenceremove pass on the concatenated result
5. HOOK            — generate 6-word overlay text (paradox / social-proof-gap / confession),
                     burn in top-third, Inter-Black 82px white with drop shadow
6. CAPTIONS        — Mino Wee style: 2 words at a time, bottom-third, white text + drop shadow,
                     pulled directly from word-timestamps in the transcript
7. EXPORT          — 1080x1920 9:16, h264 yuv420p, CRF 18, preset slow, +faststart
                     output → recordings/<client>/edited/<slug>.mp4
                     archive → recordings/<client>/archive/<timestamp>/take.mp4
```

---

## Backend priority

Per Acme free-tier rule, the LLM analyze step uses this order — **never call Anthropic API directly** unless ALLOW_CLAUDE_CLI_FALLBACK is set and the operator is interactively present:

1. **Ollama** `llama3.1:8b` — local, free, unlimited. Primary.
2. **OpenRouter free models** — fallback if Ollama is offline (cloud).
3. **Gemini Flash free tier** — last-resort fallback.

Set `clientFacing: true` on the `callClaude` invocation so the OAuth guardrail kicks in.

---

## Hook overlay patterns

The 6-word hook MUST say something different from the spoken first line. Pick one of three patterns:

| Pattern | Example | When to use |
|---|---|---|
| **Paradox** | "We deleted half our marketing." | Strong opening; creates curiosity gap |
| **Social-proof gap** | "31 clients did this. You haven't." | When the take has a stat or a "most people don't" frame |
| **Confession** | "I almost lost a client this way." | When the speaker shares a mistake or near-miss |

The LLM picks one based on the transcript. If unsure, default to paradox — it's the most reliable.

---

## Defaults (opinionated)

- **CRF**: 18 (visually lossless for social)
- **Preset**: slow (better compression at the cost of encode time)
- **Silence threshold**: -40 dB
- **Min cut length**: 0.4s (shorter and the cut feels jarring)
- **Hook overlay**: Inter-Black 82px white, 6px drop shadow at 50% opacity, top-third, 1.2s on-screen, ease in/out
- **Captions**: Inter-Black 56px white, 4px drop shadow, bottom-third, 2 words at a time, pulled from word timestamps
- **Aspect**: 1080x1920 (9:16) for short-form; if input is 16:9, blur-fill the sides
- **Audio**: 192 kbps AAC stereo, normalize to -14 LUFS

---

## Dependencies

```
faster-whisper >= 1.0
ffmpeg (system) >= 6.0
ffmpeg-python (Python wrapper)
Inter font family (system)
```

Local Ollama running on :11434 with llama3.1:8b pulled.

---

## Worked example (90s the founder selfie take)

**Input:** `recordings/acme/raw/2026-04-28-owner-discord-bot-vs-email.mp4` (8m12s, 1920×1080, 30fps, 240MB).

**Step 1 — Ingest.** Read metadata, write `pipeline.log` entry, lock the file.

**Step 2 — Transcribe.**
```bash
faster-whisper --model small.en --output_format json \
  --word_timestamps True \
  recordings/acme/raw/2026-04-28-owner-discord-bot-vs-email.mp4 \
  > transcript.json
```
Result: 1,847 words, 8m12s, word-level timestamps.

**Step 3 — Analyze.** Send the transcript (with timestamps) to llama3.1:8b with a prompt asking it to label every stretch. Output:

```json
{
  "cuts": [
    { "start": 0,    "end": 1300,  "label": "filler",    "reason": "throat-clear, 'okay so'" },
    { "start": 1300, "end": 64200, "label": "keep",      "reason": "core take" },
    { "start": 64200,"end": 71800, "label": "retake",    "reason": "'wait let me say that again'" },
    { "start": 71800,"end": 198000,"label": "keep",      "reason": "rest of take" },
    { "start": 198000,"end":492000,"label": "dead-air",  "reason": "long pause, phone vibrate" }
  ],
  "hook_pattern": "confession",
  "hook_text": "I picked Discord over email yesterday."
}
```

**Step 4 — Cut.** ffmpeg lossless-cut the kept segments, concatenate, silence-remove pass. Result: 3m44s.

**Step 5 — Hook.** Burn `"I picked Discord over email yesterday."` top-third, on-screen 1.2s starting at 0:00.5.

**Step 6 — Captions.** Generate two-word overlays from word timestamps. ~110 caption events.

**Step 7 — Export.** ffmpeg final pass to 1080×1920 9:16 with the overlay drawtexts. Output: 18MB.

Total wall time: ~6 minutes (transcription is the long pole). Cost: $0.

---

## Sister skills

- **`short-form-video-repurposing`** — turns long client video (podcasts, testimonials) into a steady drip. Use when the input is an already-edited long-form piece, not a raw take.
- **`video-prompt-builder`** — generates Seedance 2.0 prompts for AI B-roll. Pair with this skill when a take needs cutaway shots.
- **`human-evaluation-checkpoint`** — required gate before publishing.
- **`ai-copy-brief-lock`** — when the hook text needs brand-voice constraints.

---

## Red flags

| Symptom | Likely cause | Fix |
|---|---|---|
| LLM marks every stretch as "keep" | Transcript too short or too rambling | Re-prompt with explicit min-cut budget ("aim to cut 25–40% of the runtime") |
| Captions out of sync | Word timestamps drift on long takes | Use VAD-based segment alignment from faster-whisper |
| Hook overlay text appears clipped | Font not installed or 6-word count exceeded | Install Inter, or have the LLM redraft within the limit |
| ffmpeg -c copy stutters at cut points | Keyframe boundary mismatch | Re-encode the cut points only (not the whole video) with `-c:v libx264 -force_key_frames` |
| Output > 50MB on a 60s clip | CRF or preset wrong | Check CRF stayed at 18 and preset at slow; do not switch to ultrafast |

---

## Anti-patterns (do not do these)

- Do **not** auto-publish without the human checkpoint
- Do **not** use Anthropic API for the analyze step (free-tier rule, OAuth guardrail)
- Do **not** burn the hook into the source — it goes on the export, not the master
- Do **not** delete archive files on success; keep raw takes for 90 days
- Do **not** chain to another skill that publishes (newsletter / social-publisher) — output is a draft

---

## Verification before completion

Before declaring an edit done:
1. Watch the first 10s and the last 10s of the export. Audio in sync?
2. Run `ffprobe -v error <output>` — must return clean
3. Confirm hook text matches the LLM-chosen pattern
4. Confirm caption density is 2 words at a time, not single words or full sentences
5. Confirm export is 1080×1920 (or correct target aspect)
6. Save the cut list + hook prompt to `pipeline.log` for reproducibility

---

## Source attribution

Pattern adapted from Duncan Rogoff, *"Claude Code Cut 20 Hours of Video Editing Down to Zero"* (April 2026). Transcript archived at `.context/transcript-xN1N0l6_a4Y.json`.
