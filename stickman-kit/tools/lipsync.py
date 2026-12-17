#!/usr/bin/env python3
"""tools/lipsync.py — audio-driven mouth envelope for lip-sync (per frame, 0..1) from a voice WAV.
  python3 tools/lipsync.py out/film_vo.wav --timing out/film_vo_timing.json        # adds "lipsync":{fps,env:[...]} to the timing JSON
  python3 tools/lipsync.py out/film_vo.wav --out out/film_lipsync.json [--fps 30]  # or a separate file
tools/vo.py calls this automatically after it writes the voice. In a scene: story.js / storykit talkTrack(T, lineIds) reads
T.lipsync.env (loadTiming keeps it); without an envelope (silent / estimated timing) talkTrack falls back to a deterministic
procedural syllable pattern, so mouths still move on the right lines.
Envelope: RMS per frame (1.5-frame window), speech band 200–3500 Hz; 0.45·level (-26..-10 dBFS) + 0.55·syllable contrast against
the local peak (±0.3 s), silence (< -42 dBFS) = 0, fast attack / slower release. The character quantises it to 3 shapes: closed / mid / open.
"""
import sys, os, json, math, argparse
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
def envelope(path,fps=30):
    from sfx import read_wav, SR, hpf, lpf
    x=read_wav(path); x=hpf(lpf(x,3500),200); hop=SR/fps; n=int(len(x)/hop)+1; env=np.zeros(n)
    for i in range(n):
        a=int(i*hop-hop*0.5); b=int(i*hop+hop*1.0); seg=x[max(0,a):min(len(x),b)]
        env[i]=math.sqrt(float(np.mean(seg**2))) if len(seg) else 0.0
    db=20*np.log10(env+1e-9)
    # absolute level (-26..-10 dBFS) + syllable contrast against the local peak (±9 frames): mouths open on syllables, close between
    k=9; pad=np.pad(db,(k,k),mode='edge'); slow=np.array([pad[i:i+2*k+1].max() for i in range(n)])
    a_=np.clip((db+26)/16,0,1); b_=np.clip((db-(slow-14))/14,0,1); e=np.where(db>-42,0.45*a_+0.55*b_,0.0)
    out=np.zeros(n); s=0.0
    for i in range(n): s=s+(e[i]-s)*(0.75 if e[i]>s else 0.55); out[i]=s
    return [round(float(v),2) for v in out]
def main():
    ap=argparse.ArgumentParser(); ap.add_argument('wav'); ap.add_argument('--timing',default=''); ap.add_argument('--out',default=''); ap.add_argument('--fps',type=int,default=30)
    a=ap.parse_args(); env=envelope(a.wav,a.fps); L={'fps':a.fps,'source':os.path.basename(a.wav),'env':env}
    if a.timing:
        T=json.load(open(a.timing,encoding='utf-8')); T['lipsync']=L; json.dump(T,open(a.timing,'w',encoding='utf-8'),ensure_ascii=False,indent=1); print('lipsync ->',a.timing,len(env),'frames')
    if a.out: json.dump(L,open(a.out,'w',encoding='utf-8')); print('lipsync ->',a.out,len(env),'frames')
    if not a.timing and not a.out: print(json.dumps(L)[:300])
    act=sum(1 for v in env if v>0.35); print(f'open > 0.35 on {act}/{len(env)} frames')
if __name__=='__main__': main()
