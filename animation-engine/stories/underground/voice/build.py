"""ElevenLabs take + its word times -> voice.mp3 and words.json, with breaths added at scene changes."""
import json,re,os,sys,subprocess,numpy as np
V=os.path.dirname(os.path.abspath(__file__))+"/"; D=os.path.dirname(V[:-1])+"/"
sys.path.insert(0,os.path.join(D,"..",".."))
from engine.audio import ffmpeg
FF=ffmpeg()
O=(sys.argv[1]+"/") if len(sys.argv)>1 else D  # optional output folder
SR=48000
a=np.frombuffer(subprocess.check_output([FF,"-v","error","-i",V+"take.mp3","-ac","1","-ar",str(SR),"-f","f32le","-"]),"<f4").copy()
raw=json.load(open(V+"take-words.json",encoding="utf-8")); raw=raw if isinstance(raw,list) else raw["words"]
ws=[]; tag=False
for w in raw:
    x=w["text"].strip()
    if x.startswith("["): tag=True
    if tag:
        if x.endswith("]"): tag=False
        continue
    x=x.strip("«»—").replace("»","").replace("«","")
    if x: ws.append([x,w["start"],w["end"]])
n=lambda s:re.sub(r"[^а-яіїєґ']","",s.lower())
sc=[w for w in open(D+"script.txt",encoding="utf-8").read().replace("«","").replace("»","").split() if w!="—"]
assert [n(w[0]) for w in ws]==[n(w) for w in sc]
# breath before the k-th word
def idx(word,nth=1): return [i for i,w in enumerate(ws) if n(w[0])==word][nth-1]
P={idx("бо"):.10,idx("сусідка"):.28,idx("остапе"):.05,idx("сусідка")+7:.30,idx("бункер"):.08,idx("всі")-1:.10,idx("понеділок")-1:.32,idx("вівторок")-1:.15,idx("середу")-2:.18,
   idx("марта",2)-1:.25,idx("удар"):.80,idx("небо"):.12,idx("вогняна"):.12,idx("тоді")-1:.30,idx("вижили"):.40,idx("навіть"):.22,idx("стривай"):.40,idx("бо",2):.12,idx("нагорі"):.18,
   idx("це")-1:.40,idx("шістдесят"):.12,idx("велетенські"):.18,idx("дрібні")-1:.25,idx("серед")-1:.12,idx("минув"):.45,idx("люк",2):.12,idx("попелу")-2:.22,idx("марта",3):.25,idx("картоплина",2):.08,idx("остап",2):.30,idx("рідня"):.25}
assert n(ws[idx("сусідка")+7][0])=="а"
out=[]; cut=0; shift=0; new=[]
e=np.sqrt(np.convolve(a**2,np.ones(480)/480,"same"))
for i,w in enumerate(ws):
    if i in P:
        c0=int((w[1]-.22)*SR); c1=int((w[1]+.05)*SR); c=c0+int(np.argmin(e[c0:c1])); db=20*np.log10(e[c]+1e-9)
        if db>-38: print("loud cut",w[0],round(w[1],2),round(db))
        k=int(P[i]*SR); seg=a[cut:c].copy(); f=240
        seg[-f:]*=np.linspace(1,0,f)
        if cut: seg[:f]*=np.linspace(0,1,f)
        out+= [seg,np.zeros(k,"f4")]; cut=c; shift+=P[i]
    new.append([sc[i],w[1]+shift,w[2]+shift])
seg=a[cut:].copy(); seg[:240]*=np.linspace(0,1,240); out.append(seg); v=np.concatenate(out)
rows=[dict(w=w,s=round(s,3),e=round(min(e_,new[j+1][1]) if j+1<len(new) else e_,3)) for j,(w,s,e_) in enumerate(new)]
json.dump(rows,open(O+"words.json","w",encoding="utf-8"),ensure_ascii=False,indent=0)
v=np.concatenate((v,np.zeros(SR//5,"f4")))
subprocess.run([FF,"-v","error","-y","-f","f32le","-ar",str(SR),"-ac","1","-i","-","-b:a","192k",O+"voice.mp3"],input=(v/abs(v).max()*.95).astype("<f4").tobytes(),check=True)
print(len(rows),round(len(v)/SR,2),rows[-1])
