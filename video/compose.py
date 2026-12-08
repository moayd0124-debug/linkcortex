"""Assemble the 2-minute explainer: trailer footage + cards + narration -> mp4.

Usage: py -3.11 video/compose.py <cards_dir> <vo_dir> <trailer.mp4> <out.mp4>
Each scene lasts its narration + padding; scenes fade through black. No music (licence-safe).
"""
import json, subprocess, sys
from pathlib import Path

CARDS, VO, TRAILER, OUT = map(Path, sys.argv[1:5])
TMP = OUT.parent / "_parts"; TMP.mkdir(parents=True, exist_ok=True)
FPS, PAD, FADE, TEMPO = 30, 0.8, 0.35, 1.07
scenes = [s["id"] for s in json.loads((Path(__file__).parent / "scenes.json").read_text(encoding="utf-8"))]
# footage scenes: (trailer start, trailer end) stretched to fit the narration, with the card laid over
FOOT = {"s1": (0.0, 9.0), "s7": (9.0, 22.0)}


def dur(p):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]))


def run(args):
    subprocess.run(["ffmpeg", "-v", "error", "-y"] + args, check=True)


parts = []
for sid in scenes:
    vo = VO / f"{sid}.wav"
    d = dur(vo) / TEMPO + PAD + (0.6 if sid == "s9" else 0)
    out = TMP / f"{sid}.mp4"
    fade = f"fade=t=in:st=0:d={FADE},fade=t=out:st={d - FADE:.3f}:d={FADE}"
    afilter = f"[1:a]atempo={TEMPO},adelay=350|350,apad=whole_dur={d:.3f},afade=t=out:st={d - 0.25:.3f}:d=0.25[a]"
    if sid in FOOT:
        a, b = FOOT[sid]
        k = d / (b - a)
        v = (f"[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)*{k:.4f},fps={FPS},scale=1920:1080[bg];"
             f"[2:v]format=rgba,fade=t=in:st=0.4:d=0.6:alpha=1[ov];[bg][ov]overlay=0:0,{fade},format=yuv420p[v]")
        run(["-i", str(TRAILER), "-i", str(vo), "-loop", "1", "-t", f"{d:.3f}", "-i", str(CARDS / f"{sid}.png"),
             "-filter_complex", v + ";" + afilter, "-map", "[v]", "-map", "[a]", "-t", f"{d:.3f}",
             "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", str(out)])
    else:
        n = int(d * FPS)
        v = (f"[0:v]scale=3840:2160,zoompan=z='1+0.06*on/{n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s=1920x1080:fps={FPS},"
             f"{fade},format=yuv420p[v]")
        run(["-loop", "1", "-i", str(CARDS / f"{sid}.png"), "-i", str(vo), "-filter_complex", v + ";" + afilter,
             "-map", "[v]", "-map", "[a]", "-t", f"{d:.3f}", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
             "-c:a", "aac", "-b:a", "192k", "-ar", "48000", str(out)])
    parts.append(out)
    print(sid, round(d, 1), "s", flush=True)

lst = TMP / "list.txt"
lst.write_text("".join(f"file '{p.as_posix()}'\n" for p in parts), encoding="utf-8")
run(["-f", "concat", "-safe", "0", "-i", str(lst), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:v", "copy",
     "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(OUT)])
print("total", round(dur(OUT), 1), "s ->", OUT)
