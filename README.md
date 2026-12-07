# creating-lyric-motion-videos

Agent skill for building deterministic, audio-synced `1080x1920` (`30fps` H.264/AAC) vertical lyric motion-graphic videos from HTML/CSS/JS scenes via headless Chrome CDP and FFmpeg, paired with anti-slop editorial visual grammar.

## Repository Layout

```text
creating-lyric-motion-videos/
├── SKILL.md                     # Core skill instructions & production pipeline
├── references/
│   └── visual-grammar.md        # Spatial framing, anti-slop palettes, typography & camera math
└── scripts/
    ├── prep_media.py            # YouTube download, audio slicing + RMS/bass envelope, clip frame extraction
    └── render_video.mjs         # Chrome CDP keyframe preview & full-frame MP4 muxer
```

## Requirements

- **Node.js 18+** (uses built-in `fetch` and `WebSocket`)
- **Google Chrome** or **Chromium** (override binary path with `CHROME_PATH` if needed)
- **Python 3.10+** with packages:
  ```bash
  pip install numpy imageio-ffmpeg yt-dlp
  ```

## Installation

Clone into your agent skills directory (global or workspace):

```bash
# Generic agent skills root
git clone https://github.com/bramafajar25-gif/creating-lyric-motion-videos.git ~/.agents/skills/creating-lyric-motion-videos

# Antigravity / Gemini config skills root
git clone https://github.com/bramafajar25-gif/creating-lyric-motion-videos.git ~/.gemini/config/skills/creating-lyric-motion-videos
```

## Quick CLI Usage

### 1. Download source audio or video clips

```bash
python scripts/prep_media.py yt --url "https://www.youtube.com/watch?v=..." --out raw/track.mp4
```

### 2. Slice exact audio segment and generate RMS/bass envelope

```bash
python scripts/prep_media.py audio --input raw/track.mp4 --start 42.0 --duration 60 --out-mp3 assets/audio.mp3
```

### 3. Extract cropped 30fps JPEG clip frames

```bash
# Square crop (960x960)
python scripts/prep_media.py clip --input raw/clip.mp4 --start 5 --duration 8 --out-dir assets/clips/vinyl --size 960

# Custom aspect crop (e.g. 960x720 or 1080x1920)
python scripts/prep_media.py clip --input raw/club.mp4 --start 0 --duration 8 --out-dir assets/clips/club --width 1080 --height 1920
```

### 4. Render keyframe previews before full export

```bash
node scripts/render_video.mjs --project ./my-video --keyframes --times "2.5,8.0,15.2,28.5"
```

### 5. Render full 1080x1920 MP4

```bash
node scripts/render_video.mjs --project ./my-video --out output.mp4
```
