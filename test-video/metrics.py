# Метрики тону §6 / §23.1 на кадрах: python3 -I metrics.py <png...>
import sys, numpy as np
from PIL import Image
def lab_L(rgb):
    c=rgb/255.0; c=np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4)
    Y=c@np.array([0.2126,0.7152,0.0722]); f=np.where(Y>0.008856,np.cbrt(Y),7.787*Y+16/116); return 116*f-16
rows=[]
for p in sys.argv[1:]:
    a=np.asarray(Image.open(p).convert('RGB')).astype(np.float32).reshape(-1,3)
    L=lab_L(a); mx=a.max(1); mn=a.min(1); S=np.where(mx>0,(mx-mn)/np.maximum(mx,1),0)
    r=dict(L=L.mean(),sd=L.std(),p5=np.percentile(L,5),p95=np.percentile(L,95),black=(L<5).mean()*100,hi=(L>97).mean()*100,sat=S.mean())
    rows.append(r); print(p.split('/')[-1], ' '.join(f'{k}={v:.2f}' for k,v in r.items()))
if len(rows)>1:
    print('MEAN', ' '.join(f'{k}={np.mean([r[k] for r in rows]):.2f}' for k in rows[0]))
