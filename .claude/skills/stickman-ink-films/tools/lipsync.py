#!/usr/bin/env python3
"""tools/lipsync.py — audio-driven mouth envelope for lip-sync (per frame, 0..1) from a voice WAV.
  python3 tools/lipsync.py out/film_vo.wav --timing out/film_vo_timing.json        # adds "lipsync":{fps,env:[...]} to the timing JSON
  python3 tools/lipsync.py out/film_vo.wav --out out/film_lipsync.json [--fps 30]  # or a separate file
tools/vo.py calls this automatically after it writes the voice. In a scene: story.js / storykit talkTrack(T, lineIds) reads
T.lipsync.env (loadTiming keeps it); without an envelope (silent / estimated timing) talkTrack falls back to a deterministic
procedural syllable pattern, so mouths still move on the right lines.
Envelope v2 (default): RMS of the frame's own audio + ½ frame look-ahead, speech band 200–3500 Hz; 0.35·level + 0.65·syllable
contrast against the ±0.2 s local peak, zero-phase smoothing, normalised so loud syllables open fully: no lag, the mouth closes
between syllables. Plus 'shape' (-1 round о/у … +1 wide і/е) from the spectral tilt. --v1 = the old envelope.
"""
import sys, os, json, math, argparse
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
def envelope(path,fps=30,lead=None,v=2):
    """v2 (Dec 2026): zero-lag, high-contrast envelope. Each frame reads the audio it is shown with plus a small look-ahead
    (the lips shape a syllable ~1 frame before it sounds), syllable contrast is measured against a ±0.2 s local peak, and the
    attack/release smoothing runs forward AND backward (zero phase), so the mouth neither lags nor hovers half-open."""
    if v==1: return envelope_v1(path,fps)
    from sfx import read_wav, SR, hpf, lpf
    x=hpf(lpf(read_wav(path),3500),200); hop=SR/fps; n=int(len(x)/hop)+1; env=np.zeros(n); ld=LEAD if lead is None else lead
    for i in range(n):
        a=int((i+ld-0.25)*hop); b=int((i+ld+1.0)*hop); seg=x[max(0,a):min(len(x),b)]
        env[i]=math.sqrt(float(np.mean(seg**2))) if len(seg) else 0.0
    db=20*np.log10(env+1e-9)
    k=6; pad=np.pad(db,(k,k),mode='edge'); slow=np.array([pad[i:i+2*k+1].max() for i in range(n)])
    a_=np.clip((db+30)/18,0,1); b_=np.clip((db-(slow-12))/12,0,1); e=np.where(db>-44,0.35*a_+0.65*b_,0.0)
    def onepole(z,al):
        o=np.zeros(len(z)); s=0.0
        for i in range(len(z)): s=s+(z[i]-s)*al; o[i]=s
        return o
    e=0.5*(onepole(e,0.85)+onepole(e[::-1],0.85)[::-1])        # zero-phase
    e=np.clip(e/max(0.35,np.percentile(e[e>0.02],95) if np.any(e>0.02) else 1),0,1)   # normalise: loud syllables open fully
    return [round(float(v),2) for v in e]
LEAD=0.5   # frames of look-ahead
def shape_track(path,fps=30,lead=None):
    """mouth SHAPE per frame, -1 = round (о, у) … +1 = wide (і, е, и): spectral tilt of the voiced sound
    (energy 1.6–3.4 kHz against 250–900 Hz), centred per film, zero-phase smoothed; 0 in silence."""
    from sfx import read_wav, SR, hpf, lpf
    x=read_wav(path); lo=lpf(hpf(x,250),900); hi=lpf(hpf(x,1600),3400); hop=SR/fps; n=int(len(x)/hop)+1; ld=LEAD if lead is None else lead
    r=np.zeros(n); lv=np.zeros(n)
    for i in range(n):
        a=max(0,int((i+ld-0.25)*hop)); b=min(len(x),int((i+ld+1.0)*hop))
        if b<=a: continue
        el=float(np.mean(lo[a:b]**2)); eh=float(np.mean(hi[a:b]**2)); lv[i]=el+eh; r[i]=10*np.log10((eh+1e-12)/(el+1e-12))
    on=lv>1e-5
    if not np.any(on): return [0.0]*n
    m=np.median(r[on]); s=np.clip((r-m)/8,-1,1)*on
    o=np.zeros(n); q=0.0
    for i in range(n): q+=(s[i]-q)*0.6; o[i]=q
    o2=np.zeros(n); q=0.0
    for i in range(n-1,-1,-1): q+=(s[i]-q)*0.6; o2[i]=q
    return [round(float(v),2) for v in 0.5*(o+o2)]
def envelope_v1(path,fps=30):
    from sfx import read_wav, SR, hpf, lpf
    x=read_wav(path); x=hpf(lpf(x,3500),200); hop=SR/fps; n=int(len(x)/hop)+1; env=np.zeros(n)
    for i in range(n):
        a=int(i*hop-hop*0.5); b=int(i*hop+hop*1.0); seg=x[max(0,a):min(len(x),b)]
        env[i]=math.sqrt(float(np.mean(seg**2))) if len(seg) else 0.0
    db=20*np.log10(env+1e-9)
    k=9; pad=np.pad(db,(k,k),mode='edge'); slow=np.array([pad[i:i+2*k+1].max() for i in range(n)])
    a_=np.clip((db+26)/16,0,1); b_=np.clip((db-(slow-14))/14,0,1); e=np.where(db>-42,0.45*a_+0.55*b_,0.0)
    out=np.zeros(n); s=0.0
    for i in range(n): s=s+(e[i]-s)*(0.75 if e[i]>s else 0.55); out[i]=s
    return [round(float(v),2) for v in out]
WIDE=set('іиеєїieyе'); ROUND=set('оуюou'); OPEN=set('аяa'); LIPS=set('мбпmbpвфvf')
def from_alignment(L,chars,fps=30):
    """refine an audio envelope with the TTS character timings (ElevenLabs alignment, film time):
    shape = the vowel actually spoken (і/е wide, о/у round, а open), lips close on м б п (and nearly on в ф)."""
    env=np.array(L['env'],dtype=float); n=len(env); shp=np.zeros(n); w=np.zeros(n); close=np.zeros(n)
    for c,s,e in chars:
        lc=c.lower(); a=int(s*fps); b=max(a+1,int(math.ceil(e*fps)))
        for f in range(max(0,a),min(n,b)):
            if lc in WIDE: shp[f]+=0.8; w[f]+=1
            elif lc in ROUND: shp[f]-=0.85; w[f]+=1
            elif lc in OPEN: w[f]+=1
            elif lc in LIPS: close[f]=max(close[f],1.0 if lc in 'мбпmbp' else 0.6)
    s=np.where(w>0,shp/np.maximum(w,1),0.0)
    k=np.array([1,2,1])/4; s=np.convolve(s,k,mode='same'); close=np.convolve(close,k,mode='same')
    env=env*(1-0.85*np.clip(close,0,1))
    out=dict(L); out['env']=[round(float(v),2) for v in env]; out['shape']=[round(float(v),2) for v in s]; return out
def main():
    ap=argparse.ArgumentParser(); ap.add_argument('wav'); ap.add_argument('--timing',default=''); ap.add_argument('--out',default=''); ap.add_argument('--fps',type=int,default=30)
    ap.add_argument('--v1',action='store_true',help='old envelope (lags 1 frame, low contrast)')
    a=ap.parse_args(); env=envelope(a.wav,a.fps,v=1 if a.v1 else 2); L={'fps':a.fps,'source':os.path.basename(a.wav),'env':env,'v':1 if a.v1 else 2}
    if not a.v1: L['shape']=shape_track(a.wav,a.fps)
    if a.timing:
        T=json.load(open(a.timing,encoding='utf-8')); T['lipsync']=L; json.dump(T,open(a.timing,'w',encoding='utf-8'),ensure_ascii=False,indent=1); print('lipsync ->',a.timing,len(env),'frames')
    if a.out: json.dump(L,open(a.out,'w',encoding='utf-8')); print('lipsync ->',a.out,len(env),'frames')
    if not a.timing and not a.out: print(json.dumps(L)[:300])
    act=sum(1 for v in env if v>0.35); print(f'open > 0.35 on {act}/{len(env)} frames')
if __name__=='__main__': main()
