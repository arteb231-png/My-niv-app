#!/usr/bin/env python3
"""Shot boundaries robust to constant camera motion and dissolves.
H(i) = Bhattacharyya distance between colour histograms of frames i-K and i+K
(histograms barely change under camera motion, but jump across any shot change,
hard or dissolved). Peaks with prominence => boundaries. Then classify each
boundary as hard cut (one-frame jump) or dissolve (spread over several frames)."""
import json, os, sys, cv2, numpy as np
from scipy.signal import find_peaks
K=6
def hist(f):
    hsv=cv2.cvtColor(cv2.resize(f,(90,160)),cv2.COLOR_BGR2HSV)
    h=cv2.calcHist([hsv],[0,1,2],None,[18,6,6],[0,180,0,256,0,256]); return cv2.normalize(h,h)
for path in sys.argv[2:]:
    name=os.path.splitext(os.path.basename(path))[0]; out=sys.argv[1]
    cap=cv2.VideoCapture(path); H=[]; small=[]
    while True:
        ok,f=cap.read()
        if not ok: break
        H.append(hist(f)); small.append(cv2.resize(f,(180,320)))
    n=len(H); fps=30
    d1=np.array([0]+[cv2.compareHist(H[i-1],H[i],cv2.HISTCMP_BHATTACHARYYA) for i in range(1,n)])
    D=np.zeros(n)
    for i in range(K,n-K): D[i]=cv2.compareHist(H[i-K],H[i+K],cv2.HISTCMP_BHATTACHARYYA)
    pk,_=find_peaks(D,height=0.22,prominence=0.12,distance=12)
    bounds=[]
    for p in pk:
        w=d1[p-K:p+K+1]; j=p-K+int(np.argmax(w))
        share=w.max()/(w.sum()+1e-6)
        kind="cut" if share>0.5 else f"dissolve~{int((w>0.25*w.max()).sum())}f"
        bounds.append((int(j if kind=="cut" else p),kind,round(float(D[p]),2)))
    cuts=[(0,"start",0)]+bounds
    shots=[]
    for k,(s,kind,st) in enumerate(cuts):
        e=(cuts[k+1][0]-1) if k+1<len(cuts) else n-1
        shots.append(dict(shot=k+1,start=s,end=e,t0=round(s/fps,2),dur=round((e-s+1)/fps,2),transition_in=kind,strength=st))
    tiles=[]
    for sh in shots:
        m=small[min(n-1,(sh["start"]+sh["end"])//2)].copy()
        cv2.rectangle(m,(0,0),(180,16),(0,0,0),-1)
        cv2.putText(m,f'#{sh["shot"]} {sh["t0"]}s {sh["dur"]}s {sh["transition_in"][:4]}',(2,12),cv2.FONT_HERSHEY_SIMPLEX,0.33,(0,255,255),1)
        tiles.append(m)
    while len(tiles)%10: tiles.append(np.zeros_like(tiles[0]))
    g=np.vstack([np.hstack(tiles[r:r+10]) for r in range(0,len(tiles),10)])
    cv2.imwrite(f"{out}/shots/{name}_shots2.jpg",g,[cv2.IMWRITE_JPEG_QUALITY,80])
    json.dump(dict(video=name,frames=n,shots=shots),open(f"{out}/{name}_shots2.json","w"),indent=1)
    d=[x["dur"] for x in shots]
    print(name,len(shots),"shots median",np.median(d),"min",min(d),"max",max(d),"| cuts",sum(x["transition_in"]=="cut" for x in shots),"dissolves",sum(x["transition_in"].startswith("dis") for x in shots))
