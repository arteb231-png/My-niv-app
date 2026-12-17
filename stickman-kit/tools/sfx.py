#!/usr/bin/env python3
"""tools/sfx.py — offline SFX library (procedural, deterministic, numpy only) + cue lists + mixing onto the voice track.
Sound-EFFECTS library only (no score, no constant bed).

  python3 tools/sfx.py list                                   # the library names
  python3 tools/sfx.py render whip out/whip.wav [--var 2]     # one effect -> wav (48 kHz mono)
  python3 tools/sfx.py lib out/sfx_lib                        # every effect (3 variants each) -> wav files + preview sheet
  python3 tools/sfx.py cues --scene cake --out out/cake_sfx.json     # cue list: camera whips (autoCamera plan) + the scene's META.sfx
  python3 tools/sfx.py mix out/cake_vo.wav out/cake_sfx.json --out out/cake_mix.wav [--frames 895]
  SFX=out/cake_sfx.json tools/mux.sh out/cake_film out/cake.mp4 out/cake_vo.wav      # mux.sh mixes the cues itself

Cue file (sfx.json):  {"fps":30, "cues":[{"f":120,"name":"whip"}, {"t":4.2,"name":"thud","gain":-3,"var":1}, ...]}
  f = frame (or t = seconds), name = library effect, gain = dB relative to the effect's default level, var = variant seed,
  rate = pitch/speed factor (0.7–1.4), pan is ignored (mono film audio).
Mix rules: every effect has a default level well under the voice; SFX are ducked by 6 dB while the voice is speaking,
the sum is peak-limited to -1 dBFS (soft knee, no clipping). The voice is never changed.
In a scene: window.META.sfx=[{f:BITE,name:'pop'}, ...] (story frames), whips come from META.camPlan automatically.
"""
import sys, os, json, math, argparse, wave
import numpy as np
SR=48000
def _rng(name,var): return np.random.default_rng(abs(hash_s(name))%(2**31)+var*7919)
def hash_s(s):
    h=2166136261
    for c in s.encode(): h=((h^c)*16777619)&0xffffffff
    return h
def t_(d): return np.arange(int(SR*d))/SR
def env(n,a=0.005,r=0.1,shape=4.0):
    t=np.arange(n)/SR; e=np.minimum(1,t/max(a,1e-4))*np.exp(-np.maximum(0,t-a)*shape/max(r,1e-3)); return e
def noise(n,rng): return rng.standard_normal(n)
def lpf(x,fc):  # fast FFT brick-ish low-pass with soft edge (vectorised, deterministic)
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=1/(1+(f/max(fc,1))**4); return np.fft.irfft(X,len(x))
def hpf(x,fc):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=1/(1+(max(fc,1)/np.maximum(f,1))**4); return np.fft.irfft(X,len(x))
def bpf(x,f0,q=2.0): return hpf(lpf(x,f0*(1+1/q)),f0/(1+1/q))
def sweep_noise(d,f0,f1,rng,q=1.5,steps=24):
    n=int(SR*d); x=noise(n,rng); out=np.zeros(n); seg=n//steps+1
    for k in range(steps):
        fc=f0*(f1/f0)**(k/(steps-1)); a,b=k*seg,min(n,(k+1)*seg+seg//2)
        if a>=n: break
        w=np.hanning(b-a) if b-a>2 else np.ones(b-a); out[a:b]+=bpf(x[a:b],fc,q)*w
    return out
def tone(f,d,ph=0.0,kind='sin'):
    t=t_(d); 
    if callable(f): ph_=2*np.pi*np.cumsum(f(t))/SR
    else: ph_=2*np.pi*f*t
    if kind=='tri': return 2/np.pi*np.arcsin(np.sin(ph_+ph))
    return np.sin(ph_+ph)
# ---------- the library (every function returns a float array, peak ≈ 1) ----------
def fx_whip(r,v):
    d=0.32+0.05*r.random(); x=sweep_noise(d,500,6500,r,q=1.2); e=np.sin(np.linspace(0,np.pi,len(x)))**2.2; return x*e
def fx_swoosh(r,v):
    d=0.55+0.1*r.random(); x=sweep_noise(d,300,2400,r,q=0.9); e=np.sin(np.linspace(0,np.pi,len(x)))**1.6; return x*e
def fx_whoosh(r,v):
    d=0.8; x=sweep_noise(d,180,1400,r,q=0.8)+0.3*sweep_noise(d,1400,180,r,q=0.8); e=np.sin(np.linspace(0,np.pi,len(x)))**1.4; return x*e
def fx_step(r,v):
    n=int(SR*0.16); x=lpf(noise(n,r),900+200*r.random())*env(n,0.002,0.05,5)+0.6*np.sin(2*np.pi*(90+20*r.random())*t_(0.16))*env(n,0.002,0.04,6); return x
def fx_footsteps(r,v):
    out=np.zeros(int(SR*1.3))
    for k in range(4):
        s=fx_step(np.random.default_rng(v*31+k),v)*(0.8+0.2*(k%2)); a=int(SR*(0.05+k*0.3)); out[a:a+len(s)]+=s
    return out
def fx_thud(r,v):
    d=0.45; n=int(SR*d); f=lambda t:55+70*np.exp(-t*25); body=tone(f,d)*env(n,0.002,0.25,5); click=lpf(noise(n,r),2500)*env(n,0.001,0.02,6); return body+0.5*click
def fx_impact(r,v):
    d=0.6; n=int(SR*d); th=np.zeros(n); t0=fx_thud(r,v); th[:len(t0)]=t0[:n]; return th+0.6*lpf(noise(n,r),5000)*env(n,0.001,0.08,5)
def fx_pop(r,v):
    d=0.14; n=int(SR*d); f=lambda t:380+900*np.exp(-t*60)+60*r.random(); return tone(f,d)*env(n,0.001,0.06,6)
def fx_plop(r,v):
    d=0.3; n=int(SR*d); f=lambda t:240+700*np.exp(-t*18); return tone(f,d)*env(n,0.002,0.15,5)+0.15*lpf(noise(n,r),1500)*env(n,0.001,0.02,5)
def fx_cough(r,v):
    out=np.zeros(int(SR*0.9))
    for k,a0 in enumerate([0.0,0.27,0.5][:2+v%2]):
        n=int(SR*0.22); x=bpf(noise(n,r),650+120*k,1.1)*env(n,0.004,0.12,4); x+=0.4*np.sin(2*np.pi*(140+10*k)*t_(0.22))*env(n,0.004,0.06,5)
        a=int(SR*a0); out[a:a+n]+=x*(1-0.18*k)
    return out
def fx_ding(r,v):
    d=1.4; n=int(SR*d); f0=880*(1+0.06*(v%3)); x=sum(a*np.sin(2*np.pi*f0*m*t_(d))*np.exp(-t_(d)*k) for a,m,k in [(1,1,3.2),(0.45,2.76,5),(0.25,5.4,8),(0.12,8.9,12)])
    return x*np.minimum(1,np.arange(n)/(SR*0.002))
def fx_bell(r,v):
    d=2.0; f0=520; x=sum(a*np.sin(2*np.pi*f0*m*t_(d))*np.exp(-t_(d)*k) for a,m,k in [(1,1,1.6),(0.6,2.0,2.2),(0.4,2.4,2.8),(0.3,3.0,3.5),(0.2,4.2,5)])
    return x*np.minimum(1,np.arange(len(x))/(SR*0.003))
def _vowel(d,f0,form,r,jit=0.02):
    t=t_(d); vib=1+jit*np.sin(2*np.pi*5.5*t); ph=2*np.pi*np.cumsum(f0*vib)/SR; src=sum(np.sin(ph*k)/k for k in range(1,14))
    return sum(g*bpf(src,fc,6) for fc,g in form)
def fx_laugh(r,v):
    out=np.zeros(int(SR*1.3)); n0=5+v%2
    for k in range(n0):
        d=0.13; seg=_vowel(d,210-12*k+8*r.random(),[(750,1),(1200,0.6),(2600,0.25)],r)+0.5*bpf(noise(int(SR*d),r),1800,1)
        seg*=np.sin(np.linspace(0,np.pi,len(seg)))**1.2; a=int(SR*(0.03+k*0.2)); out[a:a+len(seg)]+=seg*(1-0.08*k)
    return out
def fx_chuckle(r,v):
    out=np.zeros(int(SR*0.8))
    for k in range(3):
        d=0.1; seg=_vowel(d,150-6*k,[(600,1),(1000,0.5)],r)*np.sin(np.linspace(0,np.pi,int(SR*d)))**1.5; a=int(SR*(0.02+k*0.17)); out[a:a+len(seg)]+=seg
    return out
def fx_gasp(r,v):
    d=0.45; n=int(SR*d); x=bpf(noise(n,r),1500,0.9)*np.concatenate([np.linspace(0,1,int(n*0.25))**2,np.exp(-np.linspace(0,4,n-int(n*0.25)))]); return x
def fx_paper(r,v):
    d=0.7; n=int(SR*d); x=hpf(noise(n,r),2500)*(0.3+0.7*np.abs(lpf(noise(n,r),18))); g=np.ones(n)
    for k in range(9): a=int(r.random()*n); g[a:a+int(SR*0.02)]+=3
    return x*g*np.sin(np.linspace(0,np.pi,n))
def fx_rustle(r,v): return fx_paper(r,v)
def fx_door(r,v):
    d=1.0; n=int(SR*d); f=lambda t:180+90*np.sin(2*np.pi*1.3*t)+40*r.random(); creak=tone(f,0.6,kind='tri')
    creak=bpf(creak,1200,1.5)*np.sin(np.linspace(0,np.pi,len(creak)))
    out=np.zeros(n); out[:len(creak)]+=0.7*creak; th=fx_thud(r,v); a=int(SR*0.55); m=min(n-a,len(th)); out[a:a+m]+=th[:m]; return out
def fx_splash(r,v):
    d=0.9; n=int(SR*d); x=bpf(noise(n,r),2200,0.7)*env(n,0.004,0.4,4)
    for k in range(6):
        b=fx_plop(np.random.default_rng(v*13+k),v); a=int(SR*(0.05+0.1*k*r.random())); m=min(n-a,len(b)); x[a:a+m]+=0.35*b[:m]
    return x
def fx_pour(r,v):
    d=1.6; n=int(SR*d); base=bpf(noise(n,r),1700,0.9)*0.5; bub=np.zeros(n)
    for k in range(26):
        f0=500+900*r.random(); dd=0.04+0.04*r.random(); s=np.sin(2*np.pi*np.cumsum(f0*(1+np.linspace(0,0.5,int(SR*dd))))/SR)*np.exp(-np.linspace(0,5,int(SR*dd)))
        a=int(r.random()*(n-len(s))); bub[a:a+len(s)]+=s*0.5
    e=np.minimum(1,np.arange(n)/(SR*0.15))*np.minimum(1,(n-np.arange(n))/(SR*0.25)); return (base+bub)*e
def fx_boing(r,v):
    d=0.8; t=t_(d); f=lambda t:220*(1+0.35*np.sin(2*np.pi*11*t)*np.exp(-t*3))*(1+0.5*np.exp(-t*12)); x=tone(f,d,kind='tri')*env(len(t),0.002,0.6,3.5); return x
def fx_comic_boing(r,v): return fx_boing(r,v)
def fx_beep(r,v):
    d=0.22; n=int(SR*d); x=np.sign(np.sin(2*np.pi*1000*t_(d)))*0.6; x=lpf(x,5000); e=np.minimum(1,np.arange(n)/(SR*0.004))*np.minimum(1,(n-np.arange(n))/(SR*0.01)); return x*e
def fx_alarm(r,v):
    out=[]
    for k in range(4):
        d=0.18; out.append(lpf(np.sign(np.sin(2*np.pi*(1300 if k%2==0 else 950)*t_(d)))*0.6,6000)*np.minimum(1,(int(SR*d)-np.arange(int(SR*d)))/(SR*0.01))); out.append(np.zeros(int(SR*0.04)))
    return np.concatenate(out)
LIB={'whip':(fx_whip,-14,'camera whip pan (3–4 frames)'),'swoosh':(fx_swoosh,-16,'quick move / hand swipe'),'whoosh':(fx_whoosh,-17,'big fly-through / reveal'),
     'step':(fx_step,-18,'one footstep'),'footsteps':(fx_footsteps,-18,'4 steps (walk-in)'),'thud':(fx_thud,-10,'body/object hits the floor'),'impact':(fx_impact,-10,'hit, slam'),
     'pop':(fx_pop,-14,'idea / appear'),'plop':(fx_plop,-14,'drop into liquid / soft land'),'cough':(fx_cough,-12,'cough (2–3 bursts)'),'ding':(fx_ding,-16,'idea bell / correct'),
     'bell':(fx_bell,-18,'door / school bell'),'laugh':(fx_laugh,-14,'short laugh "ha-ha-ha"'),'chuckle':(fx_chuckle,-15,'small chuckle'),'gasp':(fx_gasp,-13,'gasp (shock)'),
     'paper':(fx_paper,-17,'paper / page'),'rustle':(fx_rustle,-18,'rustle (clothes, bag)'),'door':(fx_door,-14,'door creak + shut'),'splash':(fx_splash,-14,'splash'),
     'pour':(fx_pour,-17,'pour (glass, salt)'),'boing':(fx_boing,-15,'comic boing'),'comic_boing':(fx_comic_boing,-15,'alias of boing'),'beep':(fx_beep,-24,'phone / UI beep'),'alarm':(fx_alarm,-24,'alarm / timer')}
NAMES=list(LIB)
def synth(name,var=1,rate=1.0):
    if name not in LIB: raise SystemExit(f'unknown sfx "{name}" — library: {", ".join(NAMES)}')
    fn,db,_=LIB[name]; x=np.asarray(fn(_rng(name,var),var),dtype=np.float64); x=x-np.mean(x)
    if rate!=1.0: idx=np.arange(0,len(x)-1,rate); x=np.interp(idx,np.arange(len(x)),x)
    fade=int(SR*0.004); x[:fade]*=np.linspace(0,1,fade); x[-fade:]*=np.linspace(1,0,fade)
    pk=np.max(np.abs(x)) or 1; return x/pk*10**(db/20)
def write_wav(path,x):
    os.makedirs(os.path.dirname(os.path.abspath(path)) or '.',exist_ok=True); y=np.clip(x,-1,1); w=wave.open(path,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype('<i2').tobytes()); w.close()
def read_wav(path):
    w=wave.open(path); sr=w.getframerate(); ch=w.getnchannels(); sw=w.getsampwidth(); raw=w.readframes(w.getnframes()); w.close()
    x=np.frombuffer(raw,dtype={2:'<i2',4:'<i4',1:'u1'}[sw]).astype(np.float64); x=x.reshape(-1,ch).mean(1)
    x=x/(32768.0 if sw==2 else 2**31 if sw==4 else 128.0)-(1.0 if sw==1 else 0)
    if sr!=SR: x=np.interp(np.arange(0,len(x),sr/SR),np.arange(len(x)),x)
    return x
def load_cues(path):
    J=json.load(open(path,encoding='utf-8')); fps=J.get('fps',30); out=[]
    for c in J.get('cues',J if isinstance(J,list) else []):
        t=c['t'] if 't' in c else c['f']/fps; out.append(dict(t=float(t),name=c['name'],gain=float(c.get('gain',0)),var=int(c.get('var',1)),rate=float(c.get('rate',1.0))))
    return out
def mix(voice,cues,dur=None,duck_db=6.0,ceiling_db=-1.0):
    n=int(SR*(dur if dur else max([len(voice)/SR]+[c['t']+3 for c in cues]))); v=np.zeros(n); m=min(n,len(voice)); v[:m]=voice[:m]
    fx=np.zeros(n)
    for c in cues:
        s=synth(c['name'],c['var'],c['rate'])*10**(c['gain']/20); a=int(c['t']*SR)
        if a>=n or a+len(s)<=0: continue
        lo=max(0,a); hi=min(n,a+len(s)); fx[lo:hi]+=s[lo-a:hi-a]
    # duck the effects while the voice speaks (voice envelope, 30 ms attack / 250 ms release)
    hop=int(SR*0.01); fr=np.sqrt(np.convolve(v**2,np.ones(hop)/hop,mode='same')); act=(fr>10**(-38/20)).astype(float)
    k=int(SR*0.25); act=np.convolve(act,np.ones(k)/k,mode='same'); act=np.clip(act*3,0,1)
    fx*=10**(-duck_db*act/20)
    y=v+fx; pk=np.max(np.abs(y)) or 1; lim=10**(ceiling_db/20)
    if pk>lim:   # soft limiter on the SUM (only where needed): gain curve smoothed over 5 ms
        g=np.minimum(1,lim/np.maximum(np.abs(y),1e-9)); w=int(SR*0.005); g=-np.convolve(-g,np.ones(1),mode='same')
        gm=np.minimum.reduce([np.roll(g,s) for s in range(-w,w+1,max(1,w//8))]); g=np.convolve(gm,np.ones(w)/w,mode='same'); y=y*np.minimum(g,1)
        y=np.clip(y,-lim,lim)
    return y
def cues_from_scene(scene,q=''):
    sys.path.insert(0,os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'engine'))
    from kitserve import serve, browser, open_page
    with serve() as base, browser() as b:
        pg=open_page(b,f'{base}/scene/{scene}/index.html?draft=1'+('&'+q if q else ''),270,480,[]); M=pg.evaluate('window.META')
    cues=[]
    for p in (M.get('camPlan') or []):
        if p.get('whip'): cues.append({'f':int(p['start']),'name':'whip','src':'camera whip '+str(p.get('label') or '')})
        if p.get('cut') and p.get('sfx'): cues.append({'f':int(p['at']),'name':p['sfx'],'src':'cut'})
    for c in (M.get('sfx') or []): cues.append(c)
    return {'fps':30,'total':M.get('total'),'cues':sorted(cues,key=lambda c:c.get('f',c.get('t',0)*30))}
def main():
    ap=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter); sp=ap.add_subparsers(dest='cmd',required=True)
    sp.add_parser('list')
    p=sp.add_parser('render'); p.add_argument('name'); p.add_argument('out'); p.add_argument('--var',type=int,default=1); p.add_argument('--rate',type=float,default=1.0)
    p=sp.add_parser('lib'); p.add_argument('dir'); p.add_argument('--vars',type=int,default=3)
    p=sp.add_parser('cues'); p.add_argument('--scene',required=True); p.add_argument('--out',required=True); p.add_argument('--q',default='')
    p=sp.add_parser('mix'); p.add_argument('voice',help='voice wav (or "none" for SFX on silence)'); p.add_argument('cues'); p.add_argument('--out',required=True)
    p.add_argument('--frames',type=int,default=0); p.add_argument('--fps',type=float,default=30); p.add_argument('--duck',type=float,default=6.0)
    a=ap.parse_args()
    if a.cmd=='list':
        for k,(fn,db,doc) in LIB.items(): print(f'  {k:12s} {db:4d} dB  {doc}')
    elif a.cmd=='render': x=synth(a.name,a.var,a.rate); write_wav(a.out,x); print('sfx',a.name,f'{len(x)/SR:.2f}s ->',a.out)
    elif a.cmd=='lib':
        for k in NAMES:
            for v in range(1,a.vars+1): write_wav(os.path.join(a.dir,f'{k}_{v}.wav'),synth(k,v))
        print('lib',a.dir,len(NAMES)*a.vars,'files')
    elif a.cmd=='cues':
        J=cues_from_scene(a.scene,a.q); os.makedirs(os.path.dirname(os.path.abspath(a.out)),exist_ok=True); json.dump(J,open(a.out,'w',encoding='utf-8'),ensure_ascii=False,indent=1); print('cues',a.out,len(J['cues']),[ (c.get('f'),c['name']) for c in J['cues']][:12])
    elif a.cmd=='mix':
        voice=read_wav(a.voice) if a.voice!='none' and os.path.exists(a.voice) else np.zeros(0)
        cues=load_cues(a.cues); dur=a.frames/a.fps if a.frames else None; y=mix(voice,cues,dur,a.duck); write_wav(a.out,y)
        pk=20*math.log10(max(1e-9,np.max(np.abs(y)))); print(f'mix {a.out}: {len(y)/SR:.2f}s, {len(cues)} cues, peak {pk:.2f} dBFS')
if __name__=='__main__': main()
