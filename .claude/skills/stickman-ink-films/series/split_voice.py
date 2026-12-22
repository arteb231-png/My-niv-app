# ріже пакетні записи ElevenLabs на репліки за таймінгами слів -> out/parts/e<N>/<id>.wav + .words.json (з обробкою голосів)
import json,glob,re,os,subprocess,sys
EP=[int(x) for x in os.environ.get('EPS','1 2 3 4 5').split()]   # EPS="6 7 8 9 10" для сезону 2
SRC=sys.argv[1:]
media={}
for s in SRC:
    d=json.load(open(s))
    for m in d.get('media',[]): media[m['generation_id']]=m
RAW='out/raw'; os.makedirs(RAW,exist_ok=True)
sc={n:json.load(open(f'scripts/nv_e{n}.json'))['phrases'] for n in EP}
norm=lambda s: re.sub(r'[^\w]','',s.lower().replace('\u0301','').replace('’','').replace("'",''))
want=[(n,p) for n in sc for p in sc[n]]
FX={'radio':'highpass=f=420,lowpass=f=3000,acompressor=threshold=-20dB:ratio=5,acrusher=bits=9:mode=log:aa=1:mix=0.25,volume=2dB',
 'tymko':'aecho=0.8:0.7:55|110|190:0.32|0.22|0.14,lowpass=f=6500','petro':'aecho=0.8:0.7:60|130|210:0.34|0.24|0.15,lowpass=f=5500',
 'iskra':'asetrate=48000*1.12,aresample=48000,atempo=0.93',
 'iskra_fog':'asetrate=48000*1.12,aresample=48000,atempo=0.93,aecho=0.8:0.7:55|110|190:0.28|0.18|0.12,lowpass=f=7000'}
done=set()
import numpy as np
_E={}
def env(f):  # обвідна 10 мс у дБ відносно піка
    if f not in _E:
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True,check=True).stdout,np.float32); n=len(x)//160; r=np.sqrt((x[:n*160].reshape(n,160)**2).mean(1)); _E[f]=20*np.log10(r/r.max()+1e-6)
    return _E[f]
def snap(f,t,d,lim):  # від t у бік d знайти тишу ≥70 мс, не далі lim
    q=env(f)<-36; i=int(t*100)
    while 0<=i<len(q) and (i/100-lim)*d<0:
        z=q[max(0,i-7):i] if d<0 else q[i:i+7]
        if len(z)==0 or z.all(): return i/100
        i+=d
    return lim
for gid,m in media.items():
    if not m.get('words'): continue
    f=f'{RAW}/{gid}.mp3'
    if not os.path.exists(f): subprocess.run(['curl','-sS','-f','-o',f,m['url']],check=True)
    # прибрати теги [..]
    W=[];tag=False
    for w in m['words']:
        if w['type']!='word': continue
        t=w['text']
        if t.startswith('['): tag=True
        if not tag and norm(t): W.append(w)
        if ']' in t: tag=False
    toks=[norm(w['text']) for w in W]
    for n,p in want:
        if (n,p['id']) in done: continue
        q=[norm(x) for x in p['text'].split() if norm(x)]
        vid={'narrator':'marko'}.get(p['speaker'],p['speaker'])
        for i in range(len(toks)-len(q)+1):
            if toks[i:i+len(q)]==q and (i==0 or W[i]['start']-W[i-1]['end']>0.28 or True):
                if json.load(open(f'scripts/nv_e{n}.json'))['voices'][p['speaker']]!=m['voice']['voice_id']: continue
                a=W[i]['start']; b=W[i+len(q)-1]['end']
                prev=W[i-1]['end'] if i else 0; nxt=W[i+len(q)]['start'] if i+len(q)<len(W) else m['duration_secs']
                if min(EP)>5:
                    a0=max(0,prev+.02 if i else 0,snap(f,a,-1,max(prev,a-.8))-0.05); b0=min(m['duration_secs'],(b+nxt)/2 if i+len(q)<len(W) and nxt-b<.3 else nxt if i+len(q)<len(W) else 1e9,snap(f,b,1,min(nxt,b+.9))+0.12)
                else: a0=max(a-0.12,(prev+a)/2 if i else 0); b0=min(b+0.35,(b+nxt)/2 if i+len(q)<len(W) else m['duration_secs'])
                D=f'out/parts/e{n}'; os.makedirs(D,exist_ok=True); o=f'{D}/{p["id"]}.wav'
                k=1/(1.12*0.93) if p['speaker'] in ('iskra','iskra_fog') else 1
                af=FX.get(p['speaker'],'anull')
                af=f'atrim={a0}:{b0},asetpts=PTS-STARTPTS,aresample=48000,afade=t=in:d=0.02,'+(af+',' )+'loudnorm=I=-17:TP=-2'
                subprocess.run(['ffmpeg','-y','-v','error','-i',f,'-af',af,'-ar','48000','-ac','1',o],check=True)
                json.dump([{'text':w['text'],'start':round((w['start']-a0)*k,3),'end':round((w['end']-a0)*k,3)} for w in W[i:i+len(q)]],open(o[:-4]+'.words.json','w'),ensure_ascii=False)
                done.add((n,p['id'])); print(n,p['id'],round(b0-a0,2),p['text'][:40]); break
print('MISSING',[(n,p['id']) for n,p in want if (n,p['id']) not in done])
