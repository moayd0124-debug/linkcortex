"""Generate the Arabic narration, one WAV per scene, with Gemini speech (Google AI Studio key).

Usage: py -3.11 video/narration.py <env_file> <out_dir>
The key is read from the env file and never printed.
"""
import base64, io, json, sys, time
from pathlib import Path
import requests, soundfile as sf, numpy as np

ENV, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
env = dict(l.split("=", 1) for l in ENV.read_text(encoding="utf-8").splitlines() if "=" in l and not l.startswith("#"))
KEY = env["GEMINI_API_KEY"].strip().strip('"')
API = "https://generativelanguage.googleapis.com/v1beta"
VOICE = sys.argv[3] if len(sys.argv) > 3 else "Charon"
STYLE = ("[Director's note, never spoken: Modern Standard Arabic product-film narrator, confident, warm and cinematic, one continuous smooth take, steady even volume, "
         "clear diction, natural pauses. Speak ONLY the Arabic lines below.]")

SCENES = json.loads((Path(__file__).parent / "scenes.json").read_text(encoding="utf-8"))

model = (sys.argv[4] if len(sys.argv) > 4 else env.get("GEMINI_TTS_MODEL", "")).strip()
if not model:
    r = requests.get(f"{API}/models", headers={"x-goog-api-key": KEY}, params={"pageSize": 300}, timeout=60)
    tts = sorted(m["name"].split("/")[-1] for m in r.json().get("models", []) if "tts" in m["name"])
    model = ([m for m in tts if "pro" not in m and "lite" not in m] or tts)[-1]
print("model", model, "voice", VOICE, flush=True)

for sc in SCENES:
    out = OUT / f"{sc['id']}.wav"
    if out.exists():
        continue
    body = {"contents": [{"parts": [{"text": STYLE + "\n" + sc["say"]}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICE}}}}}
    for attempt in range(5):
        r = requests.post(f"{API}/models/{model}:generateContent", headers={"x-goog-api-key": KEY}, json=body, timeout=300)
        if r.status_code == 200:
            parts = r.json()["candidates"][0].get("content", {}).get("parts", [])
            blob = next((p["inlineData"] for p in parts if "inlineData" in p), None)
            raw = base64.b64decode(blob["data"])
            if raw[:4] == b"RIFF":
                a, sr = sf.read(io.BytesIO(raw), dtype="float32")
            else:
                a, sr = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768, 24000
            sf.write(out, a, sr)
            print(sc["id"], round(len(a) / sr, 1), "s", flush=True)
            break
        print(sc["id"], "status", r.status_code, r.text[:160].replace(KEY, "***"), flush=True)
        time.sleep(20 * (attempt + 1))
