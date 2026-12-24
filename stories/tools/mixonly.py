"""mixonly.py <story>: mix the sound alone to out/mix.wav and print loudness per second."""
import runpy, subprocess, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, "/root/animation-engine")
from engine.audio import ffmpeg, mix
f = Path(sys.argv[1]).resolve()
s = runpy.run_path(str(f / "scene.py"))["scene"]
wav = f / "out" / "mix.wav"
mix(s, f / "voice.mp3", s.frames(), wav)
e = subprocess.run([ffmpeg(), "-hide_banner", "-i", str(wav), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
print(f.name, " ".join(e[e.rindex("Summary"):].split()))
x = np.frombuffer(subprocess.check_output([ffmpeg(), "-v", "error", "-i", str(wav), "-ac", "1", "-ar", "8000", "-f", "f32le", "-"]), "<f4")
print(" ".join(f"{20*np.log10(np.sqrt((x[i:i+4000]**2).mean())+1e-6):.0f}" for i in range(0, len(x) - 2000, 4000)))
