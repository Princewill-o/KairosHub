"""Records every film line with Kokoro (Apache-2.0, runs on this computer) into public/voice.

  pip install kokoro-onnx soundfile ; ffmpeg must be on the PATH
  node scripts/voices/lines.mjs > lines.json
  python3 scripts/voices/record.py lines.json <folder with kokoro-v1.0.onnx and voices-v1.0.bin>

Lines already recorded are kept, lines nobody says any more are removed.
"""
import json, pathlib, subprocess, sys
import numpy as np
from kokoro_onnx import Kokoro

lines, model = json.load(open(sys.argv[1])), pathlib.Path(sys.argv[2])
out = pathlib.Path(__file__).resolve().parents[2] / "public" / "voice"; out.mkdir(exist_ok=True)
kokoro = Kokoro(str(model / "kokoro-v1.0.onnx"), str(model / "voices-v1.0.bin"))
want, index = {l["key"] for l in lines}, {}
for old in out.glob("*.mp3"):
    if old.stem not in want: old.unlink()
for n, l in enumerate(lines):
    f = out / f"{l['key']}.mp3"
    if not f.exists():
        pitch = l.get("pitch", 1)
        sound, rate = kokoro.create(l["say"], voice=l["v"], speed=min(2, l["speed"] / pitch), lang="en-gb" if l["v"][0] == "b" else "en-us")
        loud = np.where(np.abs(sound) > 0.01)[0]
        if len(loud): sound = sound[max(0, loud[0] - 900): loud[-1] + 2400]
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(int(rate * pitch)), "-ac", "1", "-i", "-", "-af", "loudnorm=I=-17:TP=-2:LRA=9", "-ar", "24000", "-b:a", "32k", str(f)], input=sound.astype("float32").tobytes(), check=True)
        print(n + 1, "/", len(lines), l["voice"], l["text"][:60], flush=True)
    index[l["key"]] = 1
(out / "index.json").write_text(json.dumps(index, separators=(",", ":")))
print("done", len(index))
