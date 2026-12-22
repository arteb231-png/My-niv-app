import sys,os,json,re,concurrent.futures as cf
sys.path.insert(0,'series'); from tts_api import speak,post
J=[]
for n in range(6,11):
    d=json.load(open(f'scripts/nv_e{n}.json')); G={}
    for p in d['phrases']: G.setdefault((d['voices'][p['speaker']], p['speaker']=='tymko_live'),[]).append(p)
    for i,((v,_),L) in enumerate(G.items()): J.append(('v',f's2_e{n}_{i}',v,' [long pause]\n\n'.join((p.get('tags') or '')+' '+p['text'] for p in L)))
os.makedirs('out/sfx',exist_ok=True)
for n,t,s in [('baby','A newborn baby crying indoors, realistic, continuous, close, no music',8),('gate','Heavy old wooden village gate: iron bolt sliding open, then a long deep creak as it swings',4.5),('release','Huge airy release: hundreds of soft whispering voices exhale at once and dissolve into silence, cinematic, relief',5),('morning','Quiet village morning, gentle birdsong, light breeze in the wheat, distant, peaceful ambience',10)]: J.append(('s',n,s,t))
for n,t,s in [('silent','Sparse suspense underscore for a village where nobody dares to speak: muted plucked strings, soft ticking pulse, a lonely music box, low drone, very quiet, instrumental, no drums',70),('dawn','Emotional reunion at dawn, instrumental: solo piano opens softly, warm strings swell to a heartfelt peak around the middle, then settles to a tender, open, unresolved final chord',60)]: J.append(('m','music_'+n,s,t))
def run(j):
    k,n,a,t=j
    if k=='v': return speak(n,a,t)
    f=f'out/sfx/{n}.mp3'
    if os.path.exists(f): return n,'є'
    c,o,er=post('/sound-generation',{'text':t,'duration_seconds':a,'prompt_influence':0.45}) if k=='s' else post('/music',{'prompt':t,'music_length_ms':a*1000,'force_instrumental':True})
    if c!=200: return n,f'ПОМИЛКА {c} {o[:300]!r} {er[:100]!r}'
    open(f,'wb').write(o); return n,f'{len(o)//1024} КБ'
with cf.ThreadPoolExecutor(4) as x:
    for r in x.map(run,J): print(*r,flush=True)
