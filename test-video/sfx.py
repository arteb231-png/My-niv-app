# Процедурний звук ролика v3.1: кожна дія звучить (§16.3), без цифрової тиші (§16.5).
# Кадри — ті самі, що в src/scene.js (30 к/с). Музика окремою доріжкою: python3 -I sfx.py out/sfx.wav out/music.wav
import numpy as np, wave, sys
SR=48000; DUR=10.2; N=int(SR*DUR); rng=np.random.default_rng(3)
t=np.arange(N)/SR
L=np.zeros(N); R=np.zeros(N)
def env(n,a,d): x=np.arange(n)/SR; return np.minimum(1,x/max(a,1e-4))*np.exp(-x/d)
def lp(x,k): # проста 1-полюсна ФНЧ, k∈(0,1)
    y=np.empty_like(x); s=0.0
    for i,v in enumerate(x): s+=k*(v-s); y[i]=s
    return y
def place(sig,at,gain=1.0,pan=0.0):
    i=int(at*SR); n=min(len(sig),N-i)
    if n<=0: return
    L[i:i+n]+=sig[:n]*gain*np.sqrt((1-pan)/2); R[i:i+n]+=sig[:n]*gain*np.sqrt((1+pan)/2)
def step(at,g=1.0,pan=-0.3):
    n=int(.18*SR); x=np.arange(n)/SR
    thump=np.sin(2*np.pi*(95-40*x/.18)*x)*env(n,.002,.035)
    scuff=lp(rng.standard_normal(n),.25)*env(n,.001,.02)
    place(thump*.9+scuff*.5,at,.45*g,pan)
def ceramic(at,g=1.0,base=2350,pan=0.2,dec=.12):
    n=int(.5*SR); x=np.arange(n)/SR; s=np.zeros(n)
    for k,(m,a) in enumerate([(1,1),(1.58,.6),(2.31,.45),(3.07,.3)]): s+=a*np.sin(2*np.pi*base*m*x+k)*np.exp(-x/(dec/(1+k*.4)))
    s+=lp(rng.standard_normal(n),.6)*env(n,.0005,.004)*.8
    place(s,at,.16*g,pan)
def clunk(at,pan=0.2):
    n=int(.25*SR); x=np.arange(n)/SR
    s=np.sin(2*np.pi*180*x)*env(n,.001,.03)+lp(rng.standard_normal(n),.3)*env(n,.001,.015)*.6
    place(s,at,.35,pan); ceramic(at+.004,.7,1900,pan,.09)
def slurp(at,dur):
    n=int(dur*SR); x=np.arange(n)/SR; nz=rng.standard_normal(n)
    bp=lp(nz,.35)-lp(nz,.08)
    am=(0.55+0.45*np.sin(2*np.pi*7*x+np.sin(2*np.pi*1.3*x)*2))*np.sin(np.pi*x/dur)**.6
    place(bp*am,at,.5,0.15)
def chalk(at):
    n=int(.22*SR); x=np.arange(n)/SR; nz=rng.standard_normal(n); hp=nz-lp(nz,.3)
    s=hp*(0.6+0.4*np.sin(2*np.pi*38*x))*np.sin(np.pi*x/.22)
    place(s,at,.10,-.1)
    n2=int(.03*SR); place(rng.standard_normal(n2)*env(n2,.0005,.004),at,.25,-.1)
def bell(at):
    n=int(1.6*SR); x=np.arange(n)/SR
    s=sum(a*np.sin(2*np.pi*f*x)*np.exp(-x/d) for f,a,d in [(1318.5,1,.5),(1975.5,.5,.35),(2637,.25,.2)])
    place(s*env(n,.003,10),at,.05,-.15)
def tick(at):
    n=int(.02*SR); x=np.arange(n)/SR; s=np.sin(2*np.pi*3200*x)*env(n,.0003,.003)
    place(s,at,.045,.5)
FLIPS=[24,271]
def pop(at): # корок: капелюх зривається з голови
    n=int(.12*SR); x=np.arange(n)/SR
    s=np.sin(2*np.pi*(420+900*x/.12)*x)*env(n,.0005,.03)+lp(rng.standard_normal(n),.5)*env(n,.0003,.006)
    place(s,at,.3,0.0)
def whoosh(a,b,pan0=-.2,pan1=.4): # політ: смуговий шум із «дугою» висоти
    n=int((b-a)*SR); x=np.arange(n)/n; nz=rng.standard_normal(n)
    k=.04+.18*np.sin(np.pi*x)**2; y=np.empty(n); s1=s2=0.0
    for i in range(n): s1+=k[i]*(nz[i]-s1); s2+=k[i]*.5*(s1-s2); y[i]=s1-s2
    e=np.sin(np.pi*x)**1.5; i0=int(a*SR)
    for j,pn in enumerate(np.linspace(pan0,pan1,8)):
        sl=slice(j*n//8,(j+1)*n//8); seg_=y[sl]*e[sl]*.22; ii=i0+j*n//8
        L[ii:ii+len(seg_)]+=seg_*np.sqrt((1-pn)/2); R[ii:ii+len(seg_)]+=seg_*np.sqrt((1+pn)/2)
def thud(at,pan=.3): # капелюх б'є по стільниці
    n=int(.4*SR); x=np.arange(n)/SR
    s=np.sin(2*np.pi*(70-25*x)*x)*env(n,.002,.09)*1.1+lp(rng.standard_normal(n),.15)*env(n,.001,.04)+np.sin(2*np.pi*240*x)*env(n,.001,.025)*.5
    place(s,at,.55,pan)
ceramic(0.02,.5,2200,.1,.06); slurp(0.05,0.38)       # гачок: ковток
for f in FLIPS: chalk(f/30); bell(f/30+.03)          # табло 2→3, 3→4
clunk(84/30)                                          # чашку поставлено
ceramic(271/30,.8)                                    # кисть бере чашку
for k in range(10): tick(k+.35)                       # годинник: раз на секунду
for k in range(22): tick(152/30+k*26/30/22)           # «на потім»: стрілки біжать
pop(209/30); whoosh(209/30,234/30); thud(234/30)
for d,g in [(2,.5),(5,.35),(9,.25),(14,.15)]: ceramic((234+d)/30,g,2500+d*40,.25,.05)  # речі на столі дзенькають
# кімнатний фон (без цифрової тиші)
room=lp(rng.standard_normal(N),.02); room/=np.abs(room).max(); L+=room*.012; R+=np.roll(room,1200)*.012
# музика окремою доріжкою: Fmaj7 → Dm9 → Bb6/9 → C (на «по четверту» — підйом)
ML=np.zeros(N); MR=np.zeros(N)
def pad(freqs,a,b,g=.010):
    i0,i1=int(a*SR),min(N,int(b*SR)); x=np.arange(i1-i0)/SR; s=np.zeros(i1-i0)
    for j,f in enumerate(freqs): s+=np.sin(2*np.pi*f*x+j)+.25*np.sin(2*np.pi*2*f*x+j*2)
    e=np.minimum(1,x/.5)*np.minimum(1,(x[-1]-x+1/SR)/.5 if b<DUR else 1)
    ML[i0:i1]+=s*e*g; MR[i0:i1]+=np.roll(s,240)*e*g
def pluck(at,f,g=.05):
    n=int(.6*SR); x=np.arange(n)/SR; s=(np.sin(2*np.pi*f*x)+.4*np.sin(4*np.pi*f*x))*env(n,.002,.18); i=int(at*SR); m=min(n,N-i)
    ML[i:i+m]+=s[:m]*g; MR[i:i+m]+=s[:m]*g
pad([174.6,220,261.6,329.6],0,3.0); pad([146.8,220,261.6,329.6,349.2],2.6,5.9)
pad([116.5,233.1,293.7,392,523.3],5.5,7.9,.009); pad([130.8,261.6,329.6,392],7.7,DUR,.011)
for at,f in [(8.53,523.3),(8.93,659.3),(9.04,784)]: pluck(at,f)
def save(path,a,b):
    st=np.stack([a,b],1); st/=max(1,np.abs(st).max()/.89)
    w=wave.open(path,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st*32767).astype('<i2').tobytes()); w.close()
save(sys.argv[1],L,R); save(sys.argv[2],ML,MR)
