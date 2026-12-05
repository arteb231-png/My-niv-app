#!/bin/bash
# Голос (дубль B): прибрати 0,12 с паузи, atempo 1,05, зсув 0,1 с, компресор 3:1; далі стеми й двопрохідний loudnorm −14 LUFS / TP −2.
set -e
cd "$(dirname "$0")"
ffmpeg -hide_banner -loglevel error -y -i voice_b.mp3 -filter_complex "[0:a]atrim=0:2.95,asetpts=PTS-STARTPTS[a];[0:a]atrim=3.07,asetpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=0:a=1,aresample=48000,atempo=1.05,adelay=100:all=1,highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=2,apad=whole_dur=10,atrim=0:10" -ar 48000 -ac 1 voice.wav
python3 build_audio.py
ffmpeg -hide_banner -loglevel error -y -i voice.wav -i stem_sfx.wav -i stem_mus.wav -filter_complex "[0:a]pan=stereo|c0=c0|c1=c0[v];[1:a]volume=-9.5dB[s];[2:a]volume=-22.4dB[m];[v][s][m]amix=inputs=3:normalize=0:duration=first[mx]" -map "[mx]" -ar 48000 premix.wav
J=$(ffmpeg -hide_banner -nostats -i premix.wav -af loudnorm=I=-14:TP=-2:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
LN=$(echo "$J" | python3 -c "import json,sys; d=json.load(sys.stdin); print('loudnorm=I=-14:TP=-2:LRA=11:measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s:linear=true'%(d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'],d['target_offset']))")
ffmpeg -hide_banner -loglevel error -y -i premix.wav -af "$LN" -ar 48000 final_audio.wav
