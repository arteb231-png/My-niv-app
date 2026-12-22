# series/mix.py EP -> out/nv_e<EP>_mix.wav  (голос + музика з дакінгом + ефекти на слова + вітер/туман)
import sys,json,subprocess,re,numpy as np
SR=48000; ep=int(sys.argv[1]); T=json.load(open(f'out/nv_e{ep}_vo_timing.json')); N=int(T['frames']/30*SR); P={p['id']:p for p in T['phrases']}
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(np.float64).copy()
def conv(x,k):
    L=len(x)+len(k)-1; n=1<<(L-1).bit_length(); y=np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(k,n),n)[:L]; o=(len(k)-1)//2; return y[o:o+len(x)]
db=lambda x:10**(x/20)
def norm(x,peak=0.9):   # нормалізація за гучним місцем (95 перцентиль rms), не за піком шуму
    n=SR//20; r=np.sqrt(np.maximum(0,conv((x**2).mean(1),np.ones(n)/n))); return x*min(0.25/max(1e-6,np.percentile(r,97)),peak/max(1e-6,np.abs(x).max()))
import os
X='baby gate release morning'.split() if ep>5 else []
S={k:norm(load(f'out/sfx/{k}.mp3')) for k in 'beam creak fog hit knock lampout run slam static wind'.split()+X}
M={k:norm(load(f'out/sfx/music_{k}.mp3')) for k in ('dread','tender')+(('silent','dawn') if ep>5 else ())}
vo=load(f'out/nv_e{ep}_vo.wav')[:N]; vo=np.vstack([vo,np.zeros((N-len(vo),2))])
st=lambda i,o=0:P[i]['start']+o; en=lambda i,o=0:P[i]['end']+o
cl=lambda s:re.sub(r'[^а-яіїєґ]','',s.lower())
def w(i,x,o=0): return next(q['start'] for q in P[i]['words'] if cl(q['w']).startswith(cl(x)))+o
fx=np.zeros((N,2)); bed=np.zeros((N,2)); mus=np.zeros((N,2))
def put(b,x,t,g,dur=None,fi=0.01,fo=0.25,off=0):
    x=x[int(off*SR):]; x=x[:int(dur*SR)] if dur else x; x=x.copy(); a,z=int(fi*SR),min(len(x),int(fo*SR)); x[:a]*=np.linspace(0,1,a)[:len(x),None]; x[-z:]*=np.linspace(1,0,z)[:,None]
    i=int(t*SR); 
    if i<0: x=x[-i:]; i=0
    x=x[:max(0,N-i)]; b[i:i+len(x)]+=x*db(g)
def loop(b,x,t0,t1,g,f=1.0):
    t=t0; L=len(x)/SR
    while t<t1-0.05: d=min(L,t1-t); put(b,x,t,g,d,f if t==t0 else 0.6,f if d<L else 0.6); t+=max(0.5,d-(0.6 if d==L else 0)); 
end=T['frames']/30
def music(k,t0,t1,g,fi=1.0,fo=1.2,off=0): put(mus,M[k],t0,g,t1-t0,fi,fo,off)
def on(name): # момент першого гучного удару у файлі
    e=np.abs(S[name]).max(1); return int(np.argmax(e>0.35*e.max()))/SR
def cue(n,t,g=-6,dur=None): put(fx,S[n],t-min(on(n),1.2),g,dur)
if ep==1:
    music('dread',0,st('day'),-13,0.05); music('dread',st('day'),end,-13,1.0,1.0,10); loop(bed,S['wind'],0,end,-19)
    cue('knock',0.0,-3,1.6); cue('knock',en('rule',.15),-6,1.6); loop(bed,S['fog'],st('gone'),st('rule'),-15); cue('hit',st('early',-.05),-6); loop(bed,S['fog'],st('early'),st('radio'),-13)
    cue('run',st('run'),-4,st('promise')-st('run')); cue('hit',w('hand','долоня'),-9); put(fx,S['static'],st('radio',-.6),-13,en('radio')-st('radio')+.9,.1,.4); cue('knock',st('who',-.75),-2,1.8); cue('hit',en('who',.05),-5)
if ep==2:
    music('dread',0,st('wagon'),-16,0.2); music('dread',st('wagon'),end,-13,1,1,12); loop(bed,S['wind'],0,end,-17); loop(bed,S['fog'],st('wagon'),st('nina'),-14)
    cue('lampout',w('dark','згасла',-.05),-2); cue('hit',w('touch','торкнулося'),-4); cue('run',en('touch',.1),-6,1.4); cue('run',st('nina',1.1),-8,2.2); cue('creak',st('nina',-.1),-8,1.6); cue('hit',w('doubt','туман'),-10); cue('hit',en('doubt',.2),-7)
if ep==3:
    music('tender',0,st('knock',-1),-16,0.3); music('dread',st('knock',-1),st('forty'),-15,.4,1); music('tender',st('forty'),st('off'),-15,1,1,14); music('dread',st('off'),st('fuel'),-15,1,1,24); music('tender',st('fuel',-.4),st('radio',-.3),-12,1,1,30); music('dread',st('radio',-.3),end,-13,.6,.9,40)
    loop(bed,S['wind'],0,st('plates',-.8),-25); cue('knock',st('knock',-.8),-2,1.7); cue('knock',st('home',-.45),-7,1.2); cue('creak',st('answer',.25),-4,2.2); loop(bed,S['fog'],st('home'),st('plates',-.9),-13); cue('slam',en('answer',1.9),-9,2.2)
    cue('hit',w('off','вимкнули'),-10); put(fx,S['static'],st('radio',-.5),-13,en('radio')-st('radio')+.8,.1,.4); cue('hit',w('radio','Марку'),-7); cue('hit',en('myname',.1),-6)
if ep==4:
    music('dread',0,st('mic',-.5),-15,.1); music('dread',st('mic',-.5),end,-12,1.5,.8,22); loop(bed,S['wind'],0,end,-19)
    rng=np.random.default_rng(4); r=rng.standard_normal((N,2)); F=np.fft.rfft(r,axis=0); fq=np.fft.rfftfreq(N,1/SR); F*=((fq>900)*(fq<7500)/np.sqrt(np.maximum(fq,1)/900))[:,None]; r=np.fft.irfft(F,N,axis=0); r/=np.abs(r).max(); k=int(st('open',-.3)*SR); r[k:]*=db(-14); bed+=r*db(-20)
    put(fx,S['static'],0,-13,en('hook')+.3,.05,.4); cue('creak',w('open','Двері'),-4,2.4); put(fx,S['static'],st('mic',-.2),-20,en('nobody')-st('mic'),.3,.8); cue('hit',st('live',.1),-8); loop(bed,S['fog'],st('window'),end,-13); cue('hit',w('window','туман'),-7)
    cue('run',st('roof',.4),-7,1.6); cue('slam',w('shut','зачинилися'),-1,3.4); cue('hit',st('finally',-.1),-5); cue('hit',en('inside',.1),-5)
if ep==5:
    b=w('beam','вдарило',-.1); music('dread',0,b,-12,.1,.25,14); music('tender',b+1.2,st('morse'),-10,1.5,1.2,20); music('dread',st('morse'),end,-12,1.5,.5,34); loop(bed,S['wind'],0,end,-18); loop(bed,S['fog'],0,b+.8,-13)
    cue('hit',w('throat','тримав'),-6); cue('hit',st('shout'),-7); cue('hit',w('turned','повернувся'),-9); cue('run',st('eyes',.3),-7,1.5); cue('slam',b-.45,-12,.6); cue('beam',b,0,5.5)
    for x in ('Не','Вір','Дівчинці'): cue('hit',w('dont',x),-7)
    cue('lampout',en('last',.05),-8); cue('hit',en('last',.5),-6)
if ep==6:
    music('dread',0,st('lights',-.4),-13,.05,1); music('tender',st('lights',-.4),w('dark','погасли',-.05),-12,1,.12,8); music('dread',w('dark','погасли',.6),end,-13,1.5,.9,26); loop(bed,S['wind'],0,end,-18)
    cue('knock',0,-4,1.5); cue('hit',st('asleep',.1),-6); loop(bed,S['fog'],st('took'),st('lights',-.3),-13); cue('hit',w('took','забрав'),-7); cue('lampout',w('dark','погасли',-.05),-4); cue('hit',w('dark','погасли'),-6); cue('hit',st('read',-.1),-8)
    loop(bed,S['fog'],st('leave',-.3),st('open',-.3),-12); cue('hit',w('behind','вона'),-6); cue('gate',st('open',-.2),-4,3.6); cue('hit',en('head',.1),-6)
if ep==7:
    music('silent',0,st('who',-.5),-13,.1,1); music('dread',st('who',-.5),st('came',-.3),-13,.5,1,20); music('tender',st('came',-.3),st('ostap',-.4),-12,1.2,.8,10); music('dread',st('ostap',-.4),end,-13,.6,.9,40); loop(bed,S['wind'],0,st('baby',-.4),-21)
    q=w('quiet','замовкло',-.15); loop(bed,S['baby'],st('baby',.1),st('who',-.4),-9,.15); loop(bed,S['baby'],st('who',-.4),q,-13,.2); cue('knock',st('who',-.35),-4,1.4); loop(bed,S['fog'],st('who'),q+.8,-13); put(bed,S['morning'],st('sign',-.5),-15,min(9,st('ostap')-st('sign')),.6,1.2); cue('hit',en('ostap',.05),-6)
if ep==8:
    music('silent',0,st('sky',-.3),-14,.1,.8,16); music('dread',st('sky',-.3),st('first',-.3),-13,.6,1,12); music('tender',st('first',-.3),st('lost',-.5),-12,1,.25,18); music('dread',st('lost',-.4),end,-13,.3,.9,40); loop(bed,S['wind'],0,end,-23)
    put(fx,S['static'],st('sky',-.3),-15,en('sky')-st('sky')+.5,.1,.3); cue('beam',st('sky'),-13,2.5); loop(bed,S['fog'],st('came',-.2),st('scared'),-8); cue('hit',w('came','голос'),-8); cue('lampout',w('scared','вимкнули',.07),-3); cue('slam',w('scared','вимкнули',.07),-10,1.5); loop(bed,S['fog'],st('waits'),st('and'),-14)
    cue('hit',st('age',.1),-8); cue('knock',st('lost',-.4),-2,1.5); cue('knock',w('lost','відчини',.1),-5,1.2); cue('hit',w('chair','порожній'),-5)
if ep==9:
    p1=w('palm','затулила',.05); music('dread',0,st('decide',-.3),-13,.05,1); music('silent',st('decide',-.3),p1,-13,1,.08,10); music('tender',st('mine',-.6),st('all',-.3),-11,.8,.3,26); music('dread',st('all',-.3),end,-10,.3,.9,44); loop(bed,S['wind'],0,end,-18)
    cue('slam',0.05,-8,1.4); cue('hit',w('two','дві'),-5); cue('hit',en('rails',.1),-8); cue('hit',st('drive',-.05),-8); loop(bed,S['fog'],st('tymko',-.3),p1,-12); cue('hit',w('smile','усміхнулася'),-9); cue('run',st('palm',-.05),-8,max(.4,p1-st('palm'))); cue('hit',p1,-1)
    loop(bed,S['fog'],st('all',-.4),end,-7,.4); cue('lampout',w('all','всіх',-.1),-3); cue('hit',w('all','всіх'),-3)
if ep==10:
    s0=st('still',-.2); music('dread',0,st('waited',-.3),-12,.05,1); music('silent',st('waited',-.3),st('hear',-.3),-14,1,1,24); music('tender',s0,st('people',-.8),-12,1.5,1,14); music('dawn',st('people',-.8),end,-10,1.2,.02 if os.environ.get('FILM') else 1.0)
    loop(bed,S['wind'],0,s0,-19); loop(bed,S['fog'],0,st('mic',-.1),-9); loop(bed,S['fog'],st('waited'),s0,-17); cue('hit',w('hook','всі'),-6); put(fx,S['static'],st('hear',-.8),-17,en('hear')-st('hear')+1,.1,.3); cue('creak',s0+.1,-7,2.2); cue('release',w('free','відпусти'),-4); cue('hit',w('price','взяв'),-7)
    put(bed,S['morning'],st('people',-.4),-14,9.5,.8,1.5); put(fx,S['static'],st('ten',-.6),-14,en('ten')-st('ten')+.9,.1,.3)
# дакінг: музика й ефекти відступають під голосом
e=np.abs(vo).max(1); n=int(.05*SR); e=conv(e,np.ones(n)/n); on_=(e>.012).astype(float); k=int(.22*SR); g=np.clip(conv(on_,np.hanning(k)/np.hanning(k).sum()),0,1)
mix=vo*db(1.5)+mus*db({3:8}.get(ep,5)-7*g)[:,None]+db(2)*bed*db(-3*g)[:,None]+fx*db(-3.5*g)[:,None]; 
if os.environ.get('FILM'): np.save(f'out/film/raw{ep}.npy',mix.astype(np.float32)); sys.exit()
z=int(.35*SR); mix[-z:]*=np.linspace(1,0,z)[:,None]
raw=subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','acompressor=threshold=-14dB:ratio=2.2:attack=8:release=160,loudnorm=I=-15:TP=-1.5:LRA=11','-ar',str(SR),f'out/nv_e{ep}_mix.wav'],input=mix.astype(np.float32).tobytes(),check=True)
rm=lambda x,m:20*np.log10(np.sqrt((x[m]**2).mean())+1e-9); m=g>.9; print(ep,'під голосом: voice %.1f dB, решта %.1f dB'%(rm(vo*db(1.5),m),rm((mix-vo*db(1.5)),m)),'| паузи %.1f dB'%rm(mix,g<.1))
