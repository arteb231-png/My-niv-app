# Процедурний звук тестового дубля: кожна дія звучить (§16.3), без цифрової тиші (§16.5)
import numpy as np, wave, sys
SR=48000; DUR=8.0; N=int(SR*DUR); rng=np.random.default_rng(3)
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
# кроки: ступня стає на підлогу на кадрах 13, 26, 38; дрібний перемін ваги на 48
for f,g in [(13,1),(26,1),(38,1.1),(48,.35)]: step(f/30,g)
ceramic(78/30,1.0)                  # контакт: кисть бере чашку
slurp(102/30,0.6)                   # сьорбання
clunk(150/30)                       # чашку поставлено
chalk(152/30); bell(153/30)         # табло 0 → 1
for k in range(8): tick(k+.35)      # годинник на стіні
# кімнатний фон (без цифрової тиші)
room=lp(rng.standard_normal(N),.02); room/=np.abs(room).max(); L+=room*.012; R+=np.roll(room,1200)*.012
# тиха підкладка: теплий акорд Fmaj7 → Dm9, повільна атака, наприкінці не згасає
def pad(freqs,a,b):
    i0,i1=int(a*SR),int(b*SR); x=np.arange(i1-i0)/SR; s=np.zeros(i1-i0)
    for j,f in enumerate(freqs): s+=np.sin(2*np.pi*f*x+j)+.25*np.sin(2*np.pi*2*f*x+j*2)
    e=np.minimum(1,x/.6)*np.minimum(1,(x[-1]-x+1/SR)/.6 if b<DUR else 1)
    L[i0:i1]+=s*e*.010; R[i0:i1]+=np.roll(s,240)*e*.010
pad([174.6,220,261.6,329.6],0,4.3); pad([146.8,220,261.6,329.6,349.2],3.7,DUR)
st=np.stack([L,R],1); st/=max(1,np.abs(st).max()/.89)
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((st*32767).astype('<i2').tobytes()); w.close()
