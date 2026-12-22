# тимчасовий таймінг до появи голосу: слова рівномірно за довжиною
import json,sys
for n in sys.argv[1:]:
    p=f'out/nv_e{n}_vo_timing.json'; t=json.load(open(p)); S={q['id']:q for q in json.load(open(f'scripts/nv_e{n}.json'))['phrases']}
    if not t.get('silent'): continue
    for q in t['phrases']:
        ws=S[q['id']]['text'].split(); L=sum(len(w)+1 for w in ws); d=q['end']-q['start']; a=q['start']; W=[]
        for w in ws: b=a+d*(len(w)+1)/L; W.append(dict(w=w,start=round(a,3),end=round(b,3))); a=b
        q['words']=W
    t['frames']=round(t['total']*30); json.dump(t,open(p,'w'),ensure_ascii=False); print(n,t['total'],t['frames'])
