import json, wave, subprocess, re, sys
import numpy as np
sys.argv=[""]
src=open("tts.py").read(); g={}
exec(src[src.index('O, M, T'):src.index('VOW')], g); SEG=g["SEG"]
SR=22050
best={int(k):v for k,v in json.load(open("best.json")).items()}; best.update({16:0,24:1,32:0,28:2,15:0})
D="/home/user/My-niv-app/animation-engine/stories/underground/"
p=D+"script.txt"; s=open(p,encoding="utf-8").read().replace("ніч. На цілий","ніч, на цілий"); open(p,"w",encoding="utf-8").write(s)
script=[w.strip("«»") for w in s.replace("»","").replace("«","").split()]; script=[w for w in script if w!="—"]
t=.12; out=[np.zeros(int(SR*t))]; words=[]
def rms(a): 
    f=a[:len(a)//400*400].reshape(-1,400); e=np.sqrt((f**2).mean(1)); return np.sqrt((e[e>.25*e.max()]**2).mean())
for i,(v,x,pace,gap) in enumerate(SEG):
    if not x: continue
    w=wave.open(f"takes/{i:02}_{best[i]}.wav"); a=np.frombuffer(w.readframes(w.getnframes()),"<i2")/32768
    sp=json.load(open(f"takes/{i:02}_{best[i]}.json"))
    a0=max(0,int((sp[0][1]-.05)*SR)); a1=min(len(a),int((sp[-1][2]+.10)*SR)); b=a[a0:a1].copy()
    n=int(.012*SR); b[:n]*=np.linspace(0,1,n); m=int(.06*SR); b[-m:]*=np.linspace(1,0,m)
    b*=(.13 if v!="tetiana" else .125)/rms(b)
    if i==13: b*=1.15
    base=t-a0/SR
    for q,s0,e0 in sp: words.append([q,base+s0,base+e0])
    out.append(b); t+=len(b)/SR
    k=int(SR*max(0,gap-.12)); out.append(np.zeros(k)); t+=k/SR
a=np.concatenate(out); norm=lambda z:re.sub(r"[^а-яіїєґ']","",z.lower())
assert [norm(w[0]) for w in words]==[norm(w) for w in script],[(x[0],y) for x,y in zip(words,script) if norm(x[0])!=norm(y)][:5]
rows=[]
for j,(w,z) in enumerate(zip(script,words)):
    e=min(z[2], words[j+1][1]) if j+1<len(words) else z[2]
    rows.append(dict(w=w,s=round(z[1],3),e=round(max(e,z[1]+.04),3)))
json.dump(rows,open(D+"words.json","w",encoding="utf-8"),ensure_ascii=False,indent=0)
a=a/np.abs(a).max()*.95
w=wave.open("raw.wav","wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a*32767).astype("<i2").tobytes()); w.close()
import glob
ff=glob.glob("/home/user/My-niv-app/animation-engine/.venv/lib/python3*/site-packages/imageio_ffmpeg/binaries/ffmpeg*")[0]
subprocess.run([ff,"-loglevel","error","-y","-i","raw.wav","-af","aresample=48000:resampler=swr:filter_size=64,highpass=f=70,equalizer=f=180:t=q:w=1:g=1.5,equalizer=f=3500:t=q:w=1.2:g=2.5,treble=g=3:f=7500,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=1.6,alimiter=limit=0.95","-b:a","192k",D+"voice.mp3"],check=True)
print(len(rows),"words",round(len(a)/SR,2),"s", rows[-1])
