#!/usr/bin/env bash
# series/finish.sh EP  -> out/final/ne-vidpovidai_s0<СЕЗОН>e0<N>.mp4 (+ .srt)   кадри out/full/e<EP>/f*.jpg + out/nv_e<EP>_mix.wav + субтитри + титр серії
set -euo pipefail; n=$1; D=${FR:-out/full}; T=("" "Не відповідай" "Іскра" "Вечеря на двох" "Станція дев’ять" "Світло" "Долина" "Німі" "Морзянка" "Два голоси" "Відповідь"); SE=$(( (n-1)/5+1 )); K=$(( (n-1)%5+1 )); mkdir -p out/final
A=out/nv_e${n}_final.ass; N=$(python3 -c "import json;print(json.load(open('out/nv_e${n}_vo_timing.json'))['frames'])")
C=$(ls $D/e$n/ | grep -c '^f[0-9]*\.jpg$'); [ "$C" = "$N" ] || { echo "серія $n: кадрів $C із $N"; exit 1; }
python3 tools/subs.py out/nv_e${n}_vo_timing.json --ass $A --w 1080 --h 1920 >/dev/null
python3 - "$A" "$n" "${T[$n]}" "$N" <<'P'
import sys
a,n,t,N=sys.argv[1:]; n=int(n); se=(n-1)//5+1; n=(n-1)%5+1; end=int(N)/30; ts=lambda s:'0:%02d:%05.2f'%(s//60,s%60); s=open(a).read().rstrip('\n')
st='\\an8\\bord5\\shad2\\1c&HFFFFFF&\\3c&H1E1410&'
s+=f"\nDialogue: 3,{ts(.25)},{ts(2.9)},Cap,,0,0,0,,{{{st}\\pos(540,150)\\fs44\\fsp5\\fad(200,350)}}НЕ ВІДПОВІДАЙ\\N{{\\fs66\\fsp1\\1c&H4AD8FF&}}{n}. {t}\n"
f='Далі буде' if n!=5 else {1:'Кінець першого сезону',2:'Кінець другого сезону'}[se]
s+=f"Dialogue: 3,{ts(end-1.5)},{ts(end-.05)},Cap,,0,0,0,,{{{st}\\pos(540,150)\\fs58\\fsp2\\fad(250,0)}}{f}\n"
open(a,'w').write(s)
P
O=out/final/ne-vidpovidai_s0${SE}e0$K.mp4
ffmpeg -y -v error -threads ${TH:-0} -framerate 30 -start_number 0 -i $D/e$n/f%04d.jpg -i out/nv_e${n}_mix.wav -vf "scale=1080:1920:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,subtitles=$A" -frames:v $N -c:v libx264 -crf ${CRF:-20} -preset medium -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -af apad -shortest -movflags +faststart $O
cp out/nv_e${n}_vo.srt ${O%.mp4}.srt; ffprobe -v error -show_entries stream=codec_type,width,height,nb_frames:format=duration,size -of compact $O; ffmpeg -v error -threads 2 -i $O -f null - && echo "decode OK $O"
