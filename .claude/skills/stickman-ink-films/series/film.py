# series/film.py plan|frames|audio|subs  -> повний фільм з обох сезонів (кадри out/full/e*, стеми out/film/raw*.npy: FILM=1 series/mix.py EP)
import sys,json,os,glob,subprocess,numpy as np
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageOps
W,H=1080,1920; FPS=30; SR=48000; O='out/film'; CUT=134
T={e:json.load(open(f'out/nv_e{e}_vo_timing.json')) for e in range(1,11)}; NF={e:T[e]['frames'] for e in T}
FO,FI,GAP=16,14,24            # згасання, поява, чорне між сценами
CARD=165; CARD2=135; ENDF=690; XF=22
def plan():
    """[(тип, старт на стрічці, ...)]: ep=(e,a,b,fi,fo) показує кадри a..b-1"""
    P=[]; t=12
    P.append(('ep',t,1,0,CUT,FI,8)); t+=CUT; P.append(('card',t,'title',CARD)); t+=CARD
    P.append(('ep',t,1,CUT,NF[1],FI,FO)); t+=NF[1]-CUT
    for e in range(2,11):
        if e==6: t+=6; P.append(('card',t,'part2',CARD2)); t+=CARD2
        elif e==10: t-=XF                       # біле в туман: 9 -> 10 напливом
        else: t+=GAP
        P.append(('ep',t,e,0,NF[e],0 if e==10 else FI,0 if e==9 else 30 if e==10 else FO)); t+=NF[e]
    t+=8; P.append(('card',t,'end',ENDF)); t+=ENDF
    return P,t
F=lambda n,s:ImageFont.truetype({'x':'/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'}[n],s)
_fog=None
def fog(i,warm=0.0):
    global _fog
    if _fog is None:
        r=np.random.default_rng(9); L=[]; fy=np.fft.fftfreq(480)[:,None]*480; fx=np.fft.rfftfreq(1080)*1080; q=np.sqrt((fy/1.0)**2+(fx/2.25)**2)   # періодичний шум: без швів
        for k in range(2):
            A=np.fft.rfft2(r.standard_normal((480,1080)))*np.where(q>0,1/np.maximum(q,1.5)**2.1,0)*np.exp(-(q/26)**2); a=np.fft.irfft2(A,(480,1080)); s=a.std(); L.append((np.fft.rfft2((a/s*.17+.5)),fx))
        _fog=L
    sh=lambda k,d:np.fft.irfft2(_fog[k][0]*np.exp(-2j*np.pi*_fog[k][1]*d/1080),(480,1080))
    a=sh(0,-i*.45)[:,:270]; b=sh(1,i*.3)[:,300:570]; m=np.clip((a*.6+b*.6-.38)*1.5,0,1)
    y=np.linspace(-1,1,480)[:,None]; m=m*(.35+.65*np.abs(y)**.8)
    c0=np.array([14,18,24]); c1=np.array([92,108,122]); w0=np.array([128,88,62]); w1=np.array([240,196,140])
    c0=c0+(w0-c0)*warm*.55; c1=c1+(w1-c1)*warm*.8
    im=Image.fromarray(np.uint8(c0+(c1-c0)*m[...,None])).resize((W,H),Image.BICUBIC)
    return im
ss=lambda a,b,x:(lambda u:u*u*(3-2*u))(min(1,max(0,(x-a)/(b-a))))
def text(im,s,y,size,al,col=(245,240,228),sp=0,x=W//2,anchor='m'):
    if al<=0: return
    L=Image.new('L',(W,H),0); d=ImageDraw.Draw(L); f=F('x',size); w=sum(d.textlength(c,font=f)+sp for c in s)-sp; xx=x-w/2 if anchor=='m' else x
    if sp==0: d.text((xx,y),s,font=f,fill=255,anchor='lm')
    else:
        for c in s: d.text((xx,y),c,font=f,fill=255,anchor='lm'); xx+=d.textlength(c,font=f)+sp
    sh=L.filter(ImageFilter.GaussianBlur(14)); im.paste((8,9,12),(0,0),sh.point(lambda v:int(min(255,v*1.5)*al*.75))); im.paste(col,(0,0),L.point(lambda v:int(v*al)))
RED=(214,66,48); YEL=(255,216,74)
CAST=[('Марко',9,830,.50,.33,.60),('Іскра',7,1385,.53,.33,.62),('Тимко',10,1225,.46,.36,.60),('Баба Ніна',3,790,.45,.35,.72),('Петро',10,1172,.55,.36,.62),('Остап',6,1572,.53,.33,.66)]
_por={}
def portrait(k):
    if k not in _por:
        n,e,f,cx,cy,s=CAST[k]; a=Image.open(f'out/full/e{e}/f{f:04d}.jpg').convert('RGB'); r=s*W/2; a=a.crop((int(cx*W-r),int(cy*H-r),int(cx*W+r),int(cy*H+r))).resize((430,430),Image.LANCZOS)
        m=Image.new('L',(1720,1720),0); ImageDraw.Draw(m).ellipse((20,20,1700,1700),fill=255); m=m.resize((430,430),Image.LANCZOS)
        q=Image.new('L',(1720,1720),0); ImageDraw.Draw(q).ellipse((4,4,1716,1716),outline=255,width=46); q=q.resize((430,430),Image.LANCZOS); a.paste((30,20,16),(0,0),q); _por[k]=(a,m)
    return _por[k]
def card(kind,i,n):
    if kind=='title':
        im=fog(i); a=ss(12,40,i)*(1-ss(n-30,n-10,i)); g=1+.04*i/n
        text(im,'НЕ',820,int(170*g),a,RED,6); text(im,'ВІДПОВІДАЙ',1000,int(118*g),a,(245,240,228),4)
        text(im,'Частина перша. Туман',1160,46,ss(58,80,i)*(1-ss(n-30,n-10,i)),YEL,2)
    elif kind=='part2':
        im=fog(i+900,.25); a=ss(12,34,i)*(1-ss(n-28,n-10,i)); text(im,'ЧАСТИНА ДРУГА',880,54,a,(245,240,228),8); text(im,'Долина',1010,150,ss(26,50,i)*(1-ss(n-28,n-10,i)),YEL,2)
    else:
        im=fog(i+2000,ss(0,120,i)*.9); pages=[(10,135),(130,255),(250,375)]
        for p,(a0,b0) in enumerate(pages):
            al=ss(a0,a0+20,i)*(1-ss(b0-20,b0,i))
            if al<=0: continue
            for j in (0,1):
                q,m=portrait(p*2+j); y=330+j*690+int(24*(1-ss(a0,a0+28,i))); im.paste(q,((W-430)//2,y),m.point(lambda v:int(v*al))); text(im,CAST[p*2+j][0],y+505,72,al)
        al=ss(372,394,i)*(1-ss(486,506,i))
        for s,y,z,c in (('Намальовано кодом,',850,58,None),('кадр за кадром.',930,58,None),('Голоси створено синтезом мовлення.',1070,40,YEL)): text(im,s,y,z,al,c or (245,240,228))
        al=ss(506,532,i)*(1-ss(n-50,n-14,i)); text(im,'НЕ ВІДПОВІДАЙ',900,92,al,RED,4); text(im,'Кінець',1040,84,ss(530,556,i)*(1-ss(n-50,n-14,i)))
    k=ss(0,12,i)*(1-ss(n-14,n-1,i)); return Image.blend(Image.new('RGB',(W,H)),im,k) if k<1 else im
def save(im,t): im.save(f'{O}/f/{t:05d}.jpg',quality=96,subsampling=2)
def job(a):
    if a[0]=='card': _,t,kind,n,i=a; save(card(kind,i,n),t+i)
    elif a[0]=='fade': _,t,src,k=a; save(Image.blend(Image.new('RGB',(W,H)),Image.open(src).convert('RGB'),k),t)
    elif a[0]=='mix': _,t,A,B,k=a; save(Image.blend(Image.open(A).convert('RGB'),Image.open(B).convert('RGB'),k),t)
    elif a[0]=='black': save(Image.new('RGB',(W,H)),a[1])
def frames():
    P,N=plan(); os.makedirs(f'{O}/f',exist_ok=True); only=sys.argv[2:]; J={}; src=lambda e,f:os.path.abspath(f'out/full/e{e}/f{f:04d}.jpg')
    if not only: [os.remove(x) for x in glob.glob(f'{O}/f/*.jpg')]
    link={}
    for p in P:
        if p[0]=='card':
            for i in range(p[3]): J[p[1]+i]=('card',p[1],p[2],p[3],i)
        else:
            _,t,e,a,b,fi,fo=p
            for f in range(a,b):
                u=t+f-a; k=min(ss(-1,fi,f-a) if fi else 1,1-ss(-1,fo,fo-1-(b-1-f)) if fo and b-1-f<fo else 1)
                if u in link: J[u]=('mix',u,link.pop(u),src(e,f),ss(-1,XF,f-a))
                elif k<.999: J[u]=('fade',u,src(e,f),k)
                else: link[u]=src(e,f)
    for u in range(N):
        if u not in J and u not in link: J[u]=('black',u)
    if not only:
        for u,s in link.items(): os.symlink(s,f'{O}/f/{u:05d}.jpg')
    with Pool(4) as q: q.map(job,[J[u] for u in sorted(J) if not only or (J[u][0]=='card' and J[u][2] in only)],chunksize=12)
    print('кадрів',N,'=',round(N/FPS,1),'с; намальовано',len(J))
def loud(x):
    e=subprocess.run(['ffmpeg','-hide_banner','-nostats','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','ebur128','-f','null','-'],input=x.astype(np.float32).tobytes(),capture_output=True).stderr.decode(); return float(e.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])
def ff(x,af): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af',af,'-ar',str(SR),'-f','f32le','-'],input=x.astype(np.float32).tobytes(),capture_output=True,check=True).stdout,np.float32).reshape(-1,2)
def prep(e):
    x=ff(np.load(f'{O}/raw{e}.npy'),'acompressor=threshold=-14dB:ratio=2.2:attack=8:release=160'); g=10**((-16-loud(x))/20); return e,x*g,g
def audio():
    P,N=plan(); M=np.zeros((int(N/FPS*SR)+SR,2),np.float32)
    with Pool(4) as q: R={e:(x,g) for e,x,g in q.map(prep,range(1,11))}
    db=lambda v:10**(v/20); dec=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2)
    def nrm(x):
        n=SR//20; k=len(x)//n; r=np.sqrt((x[:k*n]**2).mean(1).reshape(k,n).mean(1)); return x*min(.25/np.percentile(r,97),.9/np.abs(x).max())
    S={k:nrm(dec(f'out/sfx/{k}.mp3')) for k in ('music_dread','music_tender','music_dawn','wind','hit')}
    def put(x,t,g,dur=None,fi=.05,fo=.3,off=0):
        x=x[int(off*SR):]; x=x[:int(dur*SR)] if dur else x; x=x.copy(); a=max(1,int(fi*SR)); z=max(1,min(len(x),int(fo*SR))); x[:a]*=np.linspace(0,1,a)[:len(x),None]; x[-z:]*=np.linspace(1,0,z)[:,None]; i=int(t*SR)
        if i<0: x=x[-i:]; i=0
        x=x[:len(M)-i]; M[i:i+len(x)]+=x*g
    for k,p in enumerate(P):
        if p[0]=='ep':
            _,t,e,a,b,fi,fo=p; x,_g=R[e]; s=x[int(a/FPS*SR):int(b/FPS*SR)]; put(s,t/FPS,1,None,.35 if a else .02,.3 if fo!=30 else .02)
    J=[]     # вітер тримає кожен стик, щоб не було глухої тиші
    for p,q in zip(P,P[1:]):
        if p[0]=='ep' and q[0]=='ep' and q[1]>p[1]+p[4]-p[3]: J.append(((p[1]+p[4]-p[3])/FPS,q[1]/FPS))
    for a,b in J: put(S['wind'],a-1.0,db(-15),b-a+2.4,.9,1.2); put(S['music_dread'],a-.9,db(-12),b-a+2.2,.8,1.1,30)
    c={p[2]:p for p in P if p[0]=='card'}; g1=R[1][1]
    t=c['title'][1]/FPS; d=CARD/FPS; put(S['music_dread'],t-.02,g1*db(-6),d+.6,.15,.7,CUT/FPS); put(S['wind'],t-.4,db(-15),d+.9,.4,.8); put(S['hit'],t+.6,db(-5))
    t=c['part2'][1]/FPS; d=CARD2/FPS; put(S['music_tender'],t-.9,db(-3),d+1.7,.6,1.3,17); put(S['wind'],t-1,db(-15),d+2,.9,1); put(S['hit'],t+.9,db(-9))
    st=next(q['start'] for q in T[10]['phrases'] if q['id']=='people')-.8; e10=next(p for p in P if p[0]=='ep' and p[2]==10); off=NF[10]/FPS-st; t=(e10[1]+NF[10])/FPS; print('dawn off',round(off,1))
    rest=60.0-off; put(S['music_dawn'],t-.02,R[10][1]*db(-5),min(rest,N/FPS-t),.02,3.0,off-.02)
    M=M[:int(N/FPS*SR)]; g=db(-15.5-loud(M)); y=ff(M*g,'alimiter=limit=0.80:attack=4:release=90:level=disabled'); print('LUFS',loud(y),'peak',20*np.log10(np.abs(y).max()))
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','pcm_s16le',f'{O}/film.wav'],input=y.astype(np.float32).tobytes(),check=True)
def subs():
    P,N=plan(); R=[]
    for p in P:
        if p[0]!='ep': continue
        _,t,e,a,b,_,_=p; o=(t-a)/FPS
        for q in T[e]['phrases']:
            if a/FPS<=q['start']<b/FPS:
                assert q['end']<=b/FPS+.4,(e,q['id'],q['end'],b/FPS)
                q=json.loads(json.dumps(q)); q['id']=f"e{e}_{q['id']}"; q['start']+=o; q['end']+=o
                for w in q.get('words') or []: w['start']+=o; w['end']+=o
                R.append(q)
    json.dump({'fps':FPS,'frames':N,'total':N/FPS,'phrases':R},open(f'{O}/film_timing.json','w'),ensure_ascii=False); print('фраз',len(R),'із',sum(len(T[e]['phrases']) for e in T))
    subprocess.run(['python3','tools/subs.py',f'{O}/film_timing.json','--ass',f'{O}/film.ass','--srt',f'{O}/film.srt','--w',str(W),'--h',str(H)],check=True)
if __name__=='__main__':
    if sys.argv[1]=='plan':
        P,N=plan(); [print(p,round(p[1]/FPS,2)) for p in P]; print(N,N/FPS)
    elif sys.argv[1]=='test': os.makedirs(f'{O}/f',exist_ok=True); im=Image.new('RGB',(9*214,380)); [im.paste(card(k,i,n).resize((212,378)),(j*214,0)) for j,(k,i,n) in enumerate([('title',100,CARD),('part2',80,CARD2),('end',70,ENDF),('end',190,ENDF),('end',310,ENDF),('end',440,ENDF),('end',600,ENDF),('title',20,CARD),('end',132,ENDF)])]; im.save('out/chk/cards.jpg',quality=90)
    else: globals()[sys.argv[1]]()
