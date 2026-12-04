#!/usr/bin/env bash
# Звук: ефекти й музика (audio.py) + голос (voice.mp3) → audio.m4a, −14 LUFS, true peak < −1 dBFS.
set -euo pipefail
cd "$(dirname "$0")"
python3 audio.py fx.wav
ffmpeg -y -loglevel error -i voice.mp3 -ar 48000 -ac 2 voice.wav
ffmpeg -y -loglevel error -i voice.wav -i fx.wav -filter_complex "[0:a]acompressor=ratio=3.5:threshold=-18dB:attack=5:release=80,volume=1.0,apad=whole_dur=48.5[v];[1:a]volume=0.16[b];[v][b]amix=inputs=2:normalize=0:duration=longest[a]" -map "[a]" -t 48.5 mix.wav
ffmpeg -y -loglevel error -i mix.wav -af "loudnorm=I=-12.8:TP=-2:LRA=7,aresample=192000,alimiter=limit=0.66:attack=0.3:release=50:level=false,aresample=48000,lowpass=f=15500:p=2" -ar 48000 -c:a aac -b:a 256k audio.m4a
