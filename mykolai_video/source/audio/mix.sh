#!/bin/bash
# Зведення: голос (ФВЧ 80 Гц, компресор 3:1) + підкладка з приглушенням під мовлення → loudnorm −14 LUFS, TP −2 (два проходи).
set -e; cd "$(dirname "$0")"
FC="[0:a]highpass=f=80,acompressor=threshold=-22dB:ratio=3:attack=5:release=90:makeup=3,apad,atrim=0:60.5,asplit=2[v][sc];[1:a]volume=-7dB[b];[b][sc]sidechaincompress=threshold=0.04:ratio=3:attack=25:release=350[bd];[v]pan=stereo|c0=c0|c1=c0[vs];[vs][bd]amix=inputs=2:normalize=0,atrim=0:60.5"
ffmpeg -hide_banner -loglevel error -y -i voice_cut.wav -i bed.wav -filter_complex "$FC" -ar 48000 premix.wav
J=$(ffmpeg -hide_banner -nostats -i premix.wav -af loudnorm=I=-14:TP=-2:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -hide_banner -loglevel error -y -i premix.wav -af "loudnorm=I=-14:TP=-2:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -ar 48000 final_audio.wav
ffmpeg -hide_banner -nostats -i final_audio.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|LRA:|Peak:" | tail -3
