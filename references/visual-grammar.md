# Visual Grammar & Camera Math

Reference patterns for composing 1080x1920 vertical lyric motion graphics grounded in real Threads/Reels motion-design edits, with zero AI slop.

## 1. Video Positioning & Spatial Rhythm

**NEVER lock an entire video inside one static centered `960x960` box on flat white.** Shift frame geometry, scale, and negative space deliberately across musical sections:

- **Clean Poster Inset:** Full `1080x1920` borderless archival canvas (`#F2EFE9` or `#11100E`) with generous negative space, placing the real video clip inside an asymmetric cropped window (4:5 upper window, offset 16:9 widescreen strip, or corner cutout) paired directly with kinetic typography.
- **Tactile Collage & Filmstrip Band:** Multi-panel vertical strip insets, tilted 3D perspective frames (`rotateX/rotateY`), Polaroid/artifact borders, or a horizontal 35mm monochrome filmstrip running along a band while lyrics anchor above.
- **Split-Screen Diptych:** Cropped real video occupying one structural band (`50%` or `60%`) paired cleanly against solid editorial typography in the opposing band.
- **Full-Bleed Impact Cut (`1080x1920`):** Reserve edge-to-edge full-screen video (with a dark `.scrim`) for the **chorus or main drop** so the drop physically breaks out of the inset poster and expands the frame.
- **Artifact / Social UI Frames:** Tilted or grounded Snap, IG Close Friends, iOS Messages, thermal receipt, or CDJ hardware deck layouts used intentionally (at most 1-2 sections per edit, never back-to-back).

## 2. Anti-Slop Palette Discipline

- **Ban generic AI defaults:** Never use neon blue-purple-pink gradients, pure `#000000` with glowing radial orbs, or generic white backgrounds with rainbow accent splashes.
- **Use a curated 2-tone base + 1 spot accent (2-4 colors per frame):**
  - *Vinyl Editorial Light:* Archival Cream `#F2EFE9`, Film Carbon `#11100E`, Muted Stone `#6E685F`, Spot Vermilion `#FF4D1C`.
  - *Matte Club Dark:* Pitch Carbon `#0D0C0B` (or Deep Navy `#060D1E`), Warm Bone `#F2EFE9`, Slate Muted `#78716C`, Spot Signal Orange `#FF4D1C` (plus subtle Amber `#F4B400` strictly for hardware meters).
  - *Editorial Print Matte:* Deep Forest `#144835` or Thermal Paper `#EAE6DF`, Crisp Ink `#141210`, Crimson Spot `#DC2626`.
- **Polarity flips on musical transitions:** Flip cleanly between Light Archival Cream (`#F2EFE9`) and Matte Club Dark (`#0D0C0B`) or Signal Accent (`#FF4D1C`) on major kick entries and chorus drops instead of adding flashy particles.
- **Contrast (.scrim):** Whenever white type sits over moving video footage, layer a vertical dark gradient `.scrim` (`rgba(13,12,11,0.18)` center to `0.84` edges) so WCAG AA legibility holds on every frame.

## 3. Editorial Typography Rules

- **Ban AI-slop type:** Avoid uniform single-weight centered text, fuzzy multi-color `text-shadow` neon blooms, and wide-tracked monospace filler headings.
- **Mixed-Voice Inline Contrast:** Pair tightly tracked (`-0.04em`), heavy grotesque sans (`font-weight: 900`, `"Helvetica Neue", "Arial Black", "SF Pro Display"`) *inside the same phrase* with sharp Italic Serif (`Georgia, "Times New Roman", serif; font-style: italic`) on emotional or stretched syllables.
- **Tactile Emphasis Over Glow:** Highlight key words using **solid rectangular knockout blocks**, clean flat ink contrast shifts, underline rules (`transform-origin: left`), or tight 3D hard drop shadows, not blurry neon glow.
- **Clean Borderless Canvas (No HUD Clutter):** Never render outer wireframe box borders, repetitive top/bottom corner metadata bars (`ARTIST`, `BPM`, `00:00 - 00:05`), or unneeded status badges across scenes. Let the negative space, featured footage, and lyric typography carry the frame cleanly.

## 4. Kinetic Camera-Tracking World Pattern

Create a wide `.cam-world` (`width: 3400px; height: 1200px; transform-origin: 0 0;`) holding horizontal mixed-voice lyric rows (`white-space: nowrap; font-size: 112px-138px;`). Center camera focus `(wx, wy)` inside viewport center `(cx, cy)` (`540, 960` for full 9:16 canvas):

```javascript
const p = easeInOutSine(clamp((t - tStart) / span));
const wx = lerp(xFirstWord, xLastWord, p);
const wy = rowCenterY;
const z = lerp(1.18, 1.44, Math.sin(p * Math.PI));
const rot = lerp(-1.6, 1.4, p);
camEl.style.transform =
  `translate3d(${cx}px, ${cy}px, 0) scale(${z.toFixed(3)}) rotate(${rot.toFixed(2)}deg) translate3d(${(-wx).toFixed(1)}px, ${(-wy).toFixed(1)}px, 0)`;
```

- **Row-to-row whip transition:** Dip zoom (`z - Math.sin(whip * Math.PI) * 0.28`) while snapping `(wx, wy)` from the end of Line 1 to the start of Line 2.
- **Dim vs Lit tokens:** Keep upcoming words muted (`rgba(242,239,233,0.22)` on dark, `rgba(17,16,14,0.18)` on light) and snap active words to full ink contrast with spot accent or underline sweep.
