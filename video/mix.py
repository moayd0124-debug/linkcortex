"""Build one continuous soundtrack (narration + soft synthesized pad, ducked) and the scene timings for Remotion.

Usage: python video/mix.py <vo_dir> <remotion_dir>
Writes <remotion_dir>/public/mix.wav and <remotion_dir>/src/timings.ts.
The pad is synthesized here (no third-party music, so no licence question).
"""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf

VO, RM = Path(sys.argv[1]), Path(sys.argv[2])
SR, FPS = 48000, 30
LEAD, TAIL, TEMPO = 0.25, 0.4, 1.18
scenes = json.loads((Path(__file__).parent / "scenes.json").read_text(encoding="utf-8"))


def load(p):
    import subprocess, tempfile, os
    tmp = os.path.join(tempfile.gettempdir(), "lc_tempo_" + Path(p).name)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(p), "-filter:a", f"atempo={TEMPO}", "-ar", "48000", tmp], check=True)
    a, sr = sf.read(tmp, dtype="float32")
    if a.ndim > 1: a = a.mean(1)
    if sr != SR:  # linear resample (voice is 24 kHz)
        n = int(len(a) * SR / sr); a = np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a).astype(np.float32)
    # trim silence at the ends, keep 40 ms
    env = np.abs(a) > 0.01
    idx = np.where(env)[0]
    if len(idx): a = a[max(0, idx[0] - int(0.04 * SR)): idx[-1] + int(0.08 * SR)]
    # short fades only at the clip edges (no fades inside speech)
    f = int(0.012 * SR); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
    return a / (np.max(np.abs(a)) + 1e-9) * 0.89


voice, timings, t = [], [], 0
for i, s in enumerate(scenes):
    v = load(VO / f"{s['id']}.wav")
    lead = 0.6 if i == 0 else LEAD
    tail = 1.6 if i == len(scenes) - 1 else TAIL
    seg = np.concatenate([np.zeros(int(lead * SR), np.float32), v, np.zeros(int(tail * SR), np.float32)])
    start_f = round(t * FPS); dur_f = round(len(seg) / SR * FPS)
    timings.append({"id": s["id"], "from": start_f, "dur": dur_f, "voiceStart": round(lead * FPS),
                    "voiceDur": round(len(v) / SR * FPS), "say": s["say"]})
    voice.append(seg); t += len(seg) / SR
voice = np.concatenate(voice)
N = len(voice)

# --- soft pad: slow chord progression, detuned sines, gentle attack ---
tt = np.arange(N) / SR
chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]  # Am F C G (MIDI)
bar = 8.0
pad = np.zeros(N, np.float32)
for k in range(int(np.ceil(N / SR / bar)) + 1):
    a0, a1 = int(k * bar * SR), min(N, int((k + 1) * bar * SR + 2 * SR))
    if a0 >= N: break
    seg_t = tt[a0:a1] - k * bar
    env = np.minimum(1, seg_t / 2.0) * np.minimum(1, np.maximum(0, (bar + 2 - seg_t) / 2.0))
    for m in chords[k % 4]:
        fr = 440 * 2 ** ((m - 69) / 12)
        for det in (-0.12, 0.12):
            pad[a0:a1] += (np.sin(2 * np.pi * fr * (1 + det / 100) * seg_t) * env * 0.06).astype(np.float32)
    root = 440 * 2 ** ((chords[k % 4][0] - 12 - 69) / 12)
    pad[a0:a1] += (np.sin(2 * np.pi * root * seg_t) * env * 0.05).astype(np.float32)
# gentle low-pass (moving average) to soften
def movavg(x, k):
    c = np.cumsum(np.concatenate([np.zeros(1), x]).astype(np.float64))
    y = (c[k:] - c[:-k]) / k
    pad_l = (len(x) - len(y)) // 2
    return np.pad(y, (pad_l, len(x) - len(y) - pad_l), mode="edge").astype(np.float32)
pad = movavg(pad, 24)
# ducking: pad lower while the voice speaks
ve = movavg(np.abs(voice), int(0.25 * SR))
duck = 1 - 0.55 * np.clip(ve / 0.05, 0, 1)
fade = np.minimum(1, tt / 2.5) * np.minimum(1, (tt[-1] - tt) / 3.0)
mix = voice + pad * duck * fade * 0.55
mix = mix / np.max(np.abs(mix)) * 0.92
(RM / "public").mkdir(parents=True, exist_ok=True)
sf.write(RM / "public" / "mix.wav", np.stack([mix, mix], 1), SR)
total = round(N / SR * FPS)
(RM / "src" / "timings.ts").write_text(
    "export const TIMINGS = " + json.dumps(timings, ensure_ascii=False, indent=1) + ";\nexport const TOTAL_FRAMES = " + str(total) + ";\n",
    encoding="utf-8")
print("total", round(N / SR, 1), "s;", len(timings), "scenes")
