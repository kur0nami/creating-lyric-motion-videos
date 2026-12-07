---
name: creating-lyric-motion-videos
description: Use when creating vertical 9:16 kinetic lyric videos, TikTok or Reels song edits, social-UI music motion graphics, or audio-synced HTML-to-MP4 renders.
---

# Creating Lyric Motion Videos

## Overview

Build deterministic, audio-synced `1080x1920` vertical motion-graphic videos (`30fps` H.264/AAC MP4) combining real sourced clips, varied editorial/social framing, and kinetic camera-tracking typography via headless Chrome CDP and FFmpeg.

**REQUIRED SUB-SKILLS:** Read `motion-graphics`, `antislop`, and `antislop-ui` before designing scenes.

## Pipeline (Execute In Order)

1. **Source & Verify Exact Audio Cut**
   - Search lyrics first. Download audio/clips cleanly with `python scripts/prep_media.py yt` (uses `--js-runtimes node` and `imageio_ffmpeg.get_ffmpeg_exe()`; never scan `C:\` for FFmpeg).
   - Slice exact segment and compute `assets/audio_env.json` (`rms` + `bass` arrays) via `python scripts/prep_media.py audio --help`. Add a 0.5s fade-out *after* the final vocal phrase finishes, never cutting mid-word.
   - **Mandatory sync check:** Listen to `assets/audio.mp3` via `read_file` to map exact second-by-second vocal timing before writing timestamps.

2. **Prepare Real Footage & Anti-Slop Visual Direction**
   - Prefer real footage (music/club/cartoon/film clips or photos) over HTML/Canvas drawings or emoji spam. Extract `30fps` cropped JPEG sequences (`960x960`, `1080x1920`, or aspect window) with `python scripts/prep_media.py clip --help` or FFmpeg.
   - Lock **1 curated 2-tone archival/matte base + 1 spot accent** (max 2-4 colors per frame) with section polarity flips (`Light Editorial` vs `Dark Club`). Consult [references/visual-grammar.md](references/visual-grammar.md).

3. **Build Multi-Framing HTML Engine (`index.html`)**
   - Expose `window.setTime(t)` driven by `assets/audio_env.json` and non-linear easings.
   - **Vary spatial framing across sections:** alternate *Clean Poster Insets* (borderless 1080x1920 canvas + asymmetric inset clip), *Split-Screen Diptychs*, *Kinetic Camera-Tracking Rows* (mixed Heavy Sans + Italic Serif inline, solid knockouts over neon glows), *Artifact/Social Frames*, and save *Full-Bleed 1080x1920* clips for the chorus/drop. Apply a dark `.scrim` behind text over video.

4. **Preview Gate (Before Full Render)**
   - Render scene keyframes first: `node scripts/render_video.mjs --project <dir> --keyframes --times "..."`
   - Inspect EVERY keyframe with `read_file`. Fix clipped text, 4:3 letterbox bars, weak contrast, broken Windows glyphs (`▯`), or repetitive framing before full render.

5. **Full Render, Verify & Deliver**
   - Run `node scripts/render_video.mjs --project <dir> --out <name>.mp4` (wait asynchronously; never poll in a loop).
   - Watch the final MP4 with `read_file` to confirm beat sync and clean ending; adjust timestamps and re-render if any line drifts >0.3s.
   - Copy final `.mp4` to `~/Downloads/<name>.mp4` and delete temporary `frames/` and `keyframes/`.

## Hard Rules

- **Clean borderless UI:** Never stamp outer perimeter box borders, corner monospace HUD bars (`ARTIST`, `BPM`, timecode headers/footers), or persistent filler widgets on rendered videos; keep the canvas clean edge-to-edge.
- **Performance:** Never use CSS `backdrop-filter` or `filter: blur(>4px)` in rendered HTML scenes (stalls software Chrome `--disable-gpu`).
- **Token spacing:** Never use `display: flex` on inline-tokenized code/lyric lines; use `display: block; white-space: pre;` (or explicit `gap`).
- **Frame readiness:** `render_video.mjs` automatically awaits visible `<img>` frames (`complete && naturalWidth > 0`) before capture.
