import argparse
import json
import os
import subprocess
import sys

import imageio_ffmpeg
import numpy as np


def get_ffmpeg() -> str:
    return imageio_ffmpeg.get_ffmpeg_exe()


def cmd_audio(args: argparse.Namespace) -> None:
    ff = get_ffmpeg()
    out_dir = os.path.dirname(os.path.abspath(args.out_mp3))
    os.makedirs(out_dir, exist_ok=True)
    wav_path = args.out_mp3 + ".tmp.wav"

    af_filters = []
    if args.fade_out > 0 and args.duration > args.fade_out:
        st = max(0.0, args.duration - args.fade_out)
        af_filters.append(f"afade=t=out:st={st:.3f}:d={args.fade_out:.3f}")

    cmd = [ff, "-y", "-ss", str(args.start), "-t", str(args.duration), "-i", args.input]
    if af_filters:
        cmd += ["-af", ",".join(af_filters)]
    cmd += ["-c:a", "libmp3lame", "-b:a", "192k", args.out_mp3]
    subprocess.run(cmd, check=True)

    subprocess.run(
        [ff, "-y", "-i", args.out_mp3, "-ac", "1", "-ar", "24000", "-f", "f32le", wav_path],
        check=True,
    )

    data = np.fromfile(wav_path, dtype=np.float32)
    fps = args.fps
    n_frames = int(round(args.duration * fps))
    spf = len(data) / max(1, n_frames)

    rms, bass = [], []
    kernel = np.ones(24) / 24.0
    for i in range(n_frames):
        s = int(i * spf)
        e = min(len(data), int((i + 1) * spf))
        seg = data[s:e]
        val = float(np.sqrt(np.mean(seg * seg))) if len(seg) else 0.0
        rms.append(round(val, 5))
        if len(seg) > 32:
            low = np.convolve(seg, kernel, mode="valid")
            bval = float(np.sqrt(np.mean(low * low)))
        else:
            bval = val
        bass.append(round(bval, 5))

    os.remove(wav_path)
    env_path = args.out_env or os.path.join(out_dir, "audio_env.json")
    with open(env_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "fps": fps,
                "frames": n_frames,
                "duration": args.duration,
                "rms": rms,
                "max": max(rms) or 1.0,
                "bass": bass,
                "bass_max": max(bass) or 1.0,
            },
            f,
        )
    print(f"Wrote {args.out_mp3} and {env_path} ({n_frames} frames @ {fps}fps)")


def cmd_clip(args: argparse.Namespace) -> None:
    ff = get_ffmpeg()
    os.makedirs(args.out_dir, exist_ok=True)
    w = args.width or args.size
    h = args.height or args.size
    vf = f"fps={args.fps},scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h}"
    subprocess.run(
        [
            ff,
            "-y",
            "-ss",
            str(args.start),
            "-t",
            str(args.duration),
            "-i",
            args.input,
            "-vf",
            vf,
            "-q:v",
            "3",
            os.path.join(args.out_dir, "f_%04d.jpg"),
        ],
        check=True,
    )
    count = len([f for f in os.listdir(args.out_dir) if f.endswith(".jpg")])
    print(f"Extracted {count} frames ({w}x{h} @ {args.fps}fps) to {args.out_dir}")


def cmd_yt_clip(args: argparse.Namespace) -> None:
    ff = get_ffmpeg()
    os.makedirs(os.path.dirname(os.path.abspath(args.out_mp4)), exist_ok=True)
    subprocess.run(
        [
            sys.executable,
            "-m",
            "yt_dlp",
            "--js-runtimes",
            "node",
            "-f",
            "bv*[height<=720]/b" if not args.audio_only else "ba/b",
            "--merge-output-format",
            "mp4",
            "--ffmpeg-location",
            ff,
            "-o",
            args.out_mp4,
            args.url,
        ],
        check=True,
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Prepare sliced audio, RMS/bass envelopes, and 30fps video clip frames.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    pa = sub.add_parser("audio", help="Slice audio MP3 and write audio_env.json")
    pa.add_argument("--input", required=True)
    pa.add_argument("--start", type=float, required=True)
    pa.add_argument("--duration", type=float, required=True)
    pa.add_argument("--out-mp3", required=True)
    pa.add_argument("--out-env", default=None)
    pa.add_argument("--fps", type=int, default=30)
    pa.add_argument("--fade-out", type=float, default=0.5)

    pc = sub.add_parser("clip", help="Extract cropped JPG frames at target fps from video clip")
    pc.add_argument("--input", required=True)
    pc.add_argument("--start", type=float, default=0.0)
    pc.add_argument("--duration", type=float, required=True)
    pc.add_argument("--out-dir", required=True)
    pc.add_argument("--fps", type=int, default=30)
    pc.add_argument("--size", type=int, default=960)
    pc.add_argument("--width", type=int, default=None)
    pc.add_argument("--height", type=int, default=None)

    py = sub.add_parser("yt", help="Download YouTube video or audio cleanly using node JS runtime")
    py.add_argument("--url", required=True)
    py.add_argument("--out", dest="out_mp4", required=True)
    py.add_argument("--audio-only", action="store_true")

    args = parser.parse_args()
    if args.cmd == "audio":
        cmd_audio(args)
    elif args.cmd == "clip":
        cmd_clip(args)
    elif args.cmd == "yt":
        cmd_yt_clip(args)


if __name__ == "__main__":
    main()
