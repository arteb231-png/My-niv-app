#!/usr/bin/env python3
"""tools/vo.py — VOICE-FIRST pipeline: script -> pronunciation fixes -> TTS (one engine for the whole film) ->
measured per-line durations -> target-length fit -> WAV + timing JSON (drives the scene timeline) + .srt + report.

  python3 tools/vo.py scripts/film.json --out out/film_vo --target 30            # auto: Gemini (Charon) if GEMINI_API_KEY, else edge-tts
  python3 tools/vo.py scripts/film.json --out out/film_vo --engine edge --rate -6%
  python3 tools/vo.py scripts/film.json --out out/film_vo --check                # pronunciation report only (no TTS)
  python3 tools/vo.py scripts/film.json --out out/film_vo --silent --target 30   # no audio: estimated timing so you can block the film

Script JSON:
  {"voice":"Charon", "style":"Говори українською як теплий іронічний оповідач: ", "target":30, "stress":{"Тарас":"Тара́с"},
   "phrases":[{"id":"hook","text":"Стій. Це було останнє морозиво.","pause":0.35,"hook":true}, {"id":"meet","text":"...","pause":0.4,"style":"..."}]}
  - The FIRST phrase is the HOOK (cold open, ≤ ~3 s: the strongest line, before any setup). A longer one is warned.
  - pause = silence after the line (seconds). Internal pauses inside a line are measured and kept short (see --max-gap).
Engines (never mixed in one film): gemini (Gemini TTS, voice Charon, key only from $GEMINI_API_KEY) | edge (edge-tts,
uk-UA-OstapNeural). --engine auto tries Gemini for ALL lines and, if any line fails (quota/429/network), redoes ALL with edge.
Outputs: <out>.wav, <out>_timing.json, <out>.srt, <out>_pronunciation.txt, cached parts in <out>_parts/<engine>/.
Target fit (--target or "target"): if the film is longer than target+3 %: long internal gaps -> --max-gap, pauses shrink toward
--min-pause, then (only if --max-speed > 1) a uniform tempo up to that factor; anything left is reported with how many
characters to cut. Shorter than target-10 % is reported too (add a line or longer holds; --fill stretches pauses up to 0.9 s).
"""
import os, sys, json, re, base64, urllib.request, urllib.error, subprocess, wave, time, argparse, shutil, unicodedata, hashlib
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE)
import subs as SUBS
SR=24000
def sh(cmd,**k): return subprocess.run(cmd,check=True,**k)
def dur(path): return wave.open(path).getnframes()/wave.open(path).getframerate()
def silence(path,d): sh(['ffmpeg','-y','-v','error','-f','lavfi','-i',f'anullsrc=r={SR}:cl=mono','-t',f'{max(0.0,d):.3f}',path])
# ---------------- pronunciation ----------------
WORD=r"[A-Za-zА-Яа-яІіЇїЄєҐґ\u0301'’ʼ]+"
def load_stress(paths,script):
    words={}; homo=set()
    for p in paths:
        if p and os.path.exists(p):
            d=json.load(open(p,encoding='utf-8')); words.update({k.lower():v for k,v in d.get('words',{}).items()}); homo|=set(w.lower() for w in d.get('_homographs',[]))
    words.update({k.lower():v for k,v in (script.get('stress') or {}).items()})
    return words,homo
def apply_stress(text,words,engine):
    def rep(m):
        w=m.group(0); v=words.get(w.lower())
        if v is None: return w
        if isinstance(v,dict): v=v.get(engine,v.get('all',w))
        if w[:1].isupper() and v[:1].islower(): v=v[:1].upper()+v[1:]
        return v
    return re.sub(WORD,rep,text)
def risky(script,words,homo):
    out=[]
    for p in script['phrases']:
        t=p['text']; sent_start=True
        for m in re.finditer(WORD+r"|[0-9]+|[.!?…]",t):
            w=m.group(0)
            if w in '.!?…': sent_start=True; continue
            lw=w.lower().replace('\u0301',''); why=[]
            if '\u0301' in w: sent_start=False; continue
            if lw in words: why.append('in stress map -> '+(words[lw] if isinstance(words[lw],str) else json.dumps(words[lw],ensure_ascii=False)))
            elif lw in homo: why.append('HOMOGRAPH: stress changes meaning — add a stress mark')
            if re.search(r'[A-Za-z]',w): why.append('Latin letters (read in English?)')
            if re.fullmatch(r'[0-9]+',w): why.append('digits: write the number in words')
            if len(w)>=2 and w.isupper(): why.append('ALL CAPS / abbreviation')
            if w[:1].isupper() and not sent_start and lw not in words: why.append('name? check stress')
            if len(lw)>=12 and lw not in words: why.append('long / rare word')
            if why: out.append((p['id'],w,'; '.join(why)))
            sent_start=False
    return out
# ---------------- engines ----------------
def gemini(text,voice,model,key):
    url=f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'
    body={'contents':[{'parts':[{'text':text}]}],'generationConfig':{'responseModalities':['AUDIO'],'speechConfig':{'voiceConfig':{'prebuiltVoiceConfig':{'voiceName':voice}}}}}
    req=urllib.request.Request(url,data=json.dumps(body).encode(),headers={'Content-Type':'application/json','x-goog-api-key':key})
    for att in range(6):
        try:
            r=json.load(urllib.request.urlopen(req,timeout=120)); return base64.b64decode(r['candidates'][0]['content']['parts'][0]['inlineData']['data'])
        except urllib.error.HTTPError as e:
            b=e.read().decode(errors='ignore'); q=re.findall(r'"quotaId":\s*"([^"]+)',b); m=re.search(r'"retryDelay":\s*"(\d+)',b)
            if 'PerDay' in ''.join(q): raise RuntimeError('Gemini daily TTS quota exhausted')
            if e.code in (429,500,503) and att<5: time.sleep(min(60,(int(m.group(1))+2) if m else 10*(att+1))); continue
            raise RuntimeError(f'Gemini HTTP {e.code}: {b[:160]}')
        except (urllib.error.URLError,TimeoutError,KeyError) as e:
            if att<5: time.sleep(5); continue
            raise RuntimeError(f'Gemini error: {e}')
def synth(engine,p,spoken,a,S,dst_raw):
    if engine=='gemini':
        pcm=gemini((p.get('style') or S.get('style',''))+spoken,S.get('voice','Charon'),a.model,os.environ.get('GEMINI_API_KEY',''))
        if len(pcm)<2000: raise RuntimeError('empty audio')
        open(dst_raw,'wb').write(pcm)
    else:
        exe=shutil.which('edge-tts') or 'edge-tts'
        for att in range(4):
            r=subprocess.run([exe,'--voice',a.edge_voice,f'--rate={p.get("rate",a.rate)}',f'--pitch={a.pitch}','--text',spoken,'--write-media',dst_raw],capture_output=True,text=True)
            if r.returncode==0 and os.path.exists(dst_raw) and os.path.getsize(dst_raw)>1000: return
            time.sleep(3)
        raise RuntimeError('edge-tts failed: '+(r.stderr or '')[-200:])
def to_wav(engine,raw,w):
    src=['-f','s16le','-ar',str(SR),'-ac','1','-i',raw] if engine=='gemini' else ['-i',raw]
    sh(['ffmpeg','-y','-v','error',*src,'-af','silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.06,areverse,afade=t=in:d=0.01','-ar',str(SR),'-ac','1',w])
def gaps(w,th=-40,mind=0.3):
    r=subprocess.run(['ffmpeg','-v','info','-i',w,'-af',f'silencedetect=n={th}dB:d={mind}','-f','null','-'],capture_output=True,text=True).stderr
    st=[float(x) for x in re.findall(r'silence_start: ([0-9.]+)',r)]; en=[float(x) for x in re.findall(r'silence_end: ([0-9.]+)',r)]
    return [(s,e) for s,e in zip(st,en) if e-s>=mind]
def shrink_gaps(w,G,maxgap,out):
    long=[(s,e) for s,e in G if e-s>maxgap]
    if not long: shutil.copy(w,out); return 0.0
    segs=[]; t=0.0; saved=0.0
    for s,e in long: keep=maxgap/2; segs.append((t,s+keep)); t=e-keep; saved+=(e-s)-maxgap
    segs.append((t,None)); parts=[]
    for i,(x,y) in enumerate(segs):
        o=out+f'.s{i}.wav'; sh(['ffmpeg','-y','-v','error','-i',w,'-ss',f'{x:.3f}']+(['-to',f'{y:.3f}'] if y else [])+['-ar',str(SR),'-ac','1',o]); parts.append(o)
    lst=out+'.lst'; open(lst,'w').write(''.join(f"file '{os.path.abspath(p)}'\n" for p in parts))
    sh(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',lst,'-ar',str(SR),'-ac','1',out])
    for p in parts: os.remove(p)
    os.remove(lst); return saved
def main():
    ap=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('script'); ap.add_argument('--out',required=True); ap.add_argument('--engine',default='auto',choices=['auto','gemini','edge'])
    ap.add_argument('--target',type=float,default=None); ap.add_argument('--tail',type=float,default=1.2); ap.add_argument('--fps',type=int,default=30)
    ap.add_argument('--model',default=os.environ.get('TTS_MODEL','gemini-2.5-flash-preview-tts')); ap.add_argument('--edge-voice',default='uk-UA-OstapNeural')
    ap.add_argument('--rate',default='-6%'); ap.add_argument('--pitch',default='-2Hz')
    ap.add_argument('--stress',default='',help='extra stress/respelling JSON (merged over tools/stress_uk.json)')
    ap.add_argument('--max-gap',type=float,default=0.6,help='longest silence kept INSIDE a line (s)'); ap.add_argument('--min-pause',type=float,default=0.15)
    ap.add_argument('--max-speed',type=float,default=1.0,help='allow a uniform tempo-up to fit the target (e.g. 1.06); 1.0 = never')
    ap.add_argument('--fill',action='store_true',help='if shorter than target: stretch pauses (up to 0.9 s) toward the target')
    ap.add_argument('--redo',default='',help='comma ids to re-synthesise'); ap.add_argument('--silent',action='store_true'); ap.add_argument('--check',action='store_true')
    ap.add_argument('--cps',type=float,default=13.0,help='chars/second for --silent estimates'); ap.add_argument('--max-chars',type=int,default=30)
    a=ap.parse_args()
    S=json.load(open(a.script,encoding='utf-8')); P=S['phrases']; target=a.target or S.get('target')
    words,homo=load_stress([os.path.join(HERE,'stress_uk.json'),a.stress],S)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)) or '.',exist_ok=True)
    # ---- pronunciation report ----
    R=risky(S,words,homo); rep=[f'Pronunciation check for {a.script}  (stress map: tools/stress_uk.json{" + "+a.stress if a.stress else ""} + script "stress")','']
    for pid,w,why in R: rep.append(f'  [{pid}] {w}: {why}')
    if not R: rep.append('  nothing risky found')
    rep+=['','Spoken text sent to TTS (after the map):']+[f'  [{p["id"]}] {apply_stress(p["text"],words,"gemini")}' for p in P]
    open(a.out+'_pronunciation.txt','w',encoding='utf-8').write('\n'.join(rep)+'\n')
    flagged=[r for r in R if not r[2].startswith('in stress map')]
    print(f'pronunciation: {len(flagged)} word(s) to review, {len(R)-len(flagged)} fixed by the map -> {a.out}_pronunciation.txt')
    for pid,w,why in flagged[:12]: print(f'   [{pid}] {w}: {why}')
    if a.check: return
    # ---- hook check ----
    if not P[0].get('hook') and P[0].get('id')!='hook': print('HOOK: mark the first phrase as the hook ("hook":true) — cold open: strongest line + image first, ≤ ~3 s')
    if len(P[0]['text'])>45: print(f'HOOK: first line is {len(P[0]["text"])} chars — aim for ≤ ~40 (≈3 s)')
    # ---- synthesis (one engine for all lines) ----
    have_key=bool(os.environ.get('GEMINI_API_KEY'))
    if a.silent: engine='silent'
    elif a.engine=='auto': engine='gemini' if have_key else 'edge'
    else: engine=a.engine
    if engine=='gemini' and not have_key: sys.exit('GEMINI_API_KEY is not set (use --engine edge or --silent)')
    if engine=='edge' and not (shutil.which('edge-tts') or subprocess.run([sys.executable,'-c','import edge_tts'],capture_output=True).returncode==0): sys.exit('edge-tts missing: pip install edge-tts')
    redo=set(x for x in a.redo.split(',') if x)
    def run_engine(eng):
        D=os.path.join(a.out+'_parts',eng); os.makedirs(D,exist_ok=True); W=[]
        for p in P:
            spoken=apply_stress(p['text'],words,eng); key=hashlib.sha1((spoken+'|'+(p.get('style') or S.get('style',''))+'|'+str(p.get('rate',a.rate))+'|'+(S.get('voice','Charon') if eng=='gemini' else a.edge_voice)).encode()).hexdigest()[:12]
            raw=os.path.join(D,p['id']+('.pcm' if eng=='gemini' else '.mp3')); tag=raw+'.key'
            if not(os.path.exists(raw) and os.path.getsize(raw)>1000 and os.path.exists(tag) and open(tag).read()==key and p['id'] not in redo):
                synth(eng,p,spoken,a,S,raw+'.tmp'); os.replace(raw+'.tmp',raw); open(tag,'w').write(key); print(f'  tts[{eng}] {p["id"]}',flush=True)
            w=os.path.join(D,p['id']+'.wav'); to_wav(eng,raw,w); W.append(w)
        return W
    if engine=='silent':
        t=0.0; tm=[]
        for p in P:
            d=max(0.6,len(p['text'])/a.cps); tm.append(dict(id=p['id'],text=p['text'],start=round(t,3),end=round(t+d,3),pause_after=p.get('pause',0.3))); t+=d+p.get('pause',0.3)
        T={'engine':'silent','silent':True,'total':round(t+a.tail,3),'fps':a.fps,'phrases':tm}
        json.dump(T,open(a.out+'_timing.json','w',encoding='utf-8'),ensure_ascii=False,indent=1); SUBS.write_srt(T,a.out+'.srt',a.max_chars); SUBS.write_ass(T,a.out+'.ass')
        print(f'timing (estimated, no audio): {T["total"]:.2f} s' + (f'  target {target:g} s' if target else '')); return
    try: W=run_engine(engine)
    except Exception as e:
        if a.engine!='auto' or engine!='gemini': sys.exit(f'TTS failed: {e}')
        print(f'Gemini failed ({e}) -> switching the WHOLE film to edge-tts ({a.edge_voice}); no mixing'); engine='edge'; W=run_engine('edge')
    # ---- measure ----
    D=os.path.join(a.out+'_parts',engine); lines=[]
    for p,w in zip(P,W): G=gaps(w); lines.append(dict(p=p,w=w,d=dur(w),gaps=G,pause=float(p.get('pause',0.3))))
    total=lambda: sum(l['d'] for l in lines)+sum(l['pause'] for l in lines[:-1])+a.tail
    raw_total=total(); notes=[]
    # ---- target fit ----
    if target:
        tol=target*0.03
        if total()>target+tol:
            for l in lines:
                o=l['w'][:-4]+'_tight.wav'; saved=shrink_gaps(l['w'],l['gaps'],a.max_gap,o)
                if saved>0.01: l['w']=o; l['d']=dur(o); notes.append(f'{l["p"]["id"]}: internal gaps -{saved:.2f}s')
        if total()>target+tol:
            over=total()-target; room=sum(max(0,l['pause']-a.min_pause) for l in lines[:-1])
            k=min(1.0,over/room) if room>0 else 0
            for l in lines[:-1]: l['pause']=round(l['pause']-(l['pause']-a.min_pause)*k,3)
            if k>0: notes.append(f'pauses shortened by {k*100:.0f}% of their slack')
        if total()>target+tol and a.max_speed>1.0:
            speech=sum(l['d'] for l in lines); need=speech/(speech-(total()-target)); f=min(a.max_speed,need)
            for l in lines:
                o=l['w'][:-4]+'_fast.wav'; sh(['ffmpeg','-y','-v','error','-i',l['w'],'-filter:a',f'atempo={f:.4f}','-ar',str(SR),'-ac','1',o]); l['w']=o; l['d']=dur(o)
            notes.append(f'tempo x{f:.3f}')
        if total()<target*0.9 and a.fill:
            short=target-total(); n=len(lines)-1
            for l in lines[:-1]: l['pause']=round(min(0.9,l['pause']+short/n),3)
            notes.append('pauses stretched (--fill)')
    # ---- assemble ----
    t=0.0; lst=[]; tm=[]
    for i,l in enumerate(lines):
        p=l['p']; tm.append(dict(id=p['id'],text=p['text'],spoken=apply_stress(p['text'],words,engine),start=round(t,3),end=round(t+l['d'],3),pause_after=l['pause'] if i<len(lines)-1 else 0,
                               gaps=[[round(s,2),round(e,2)] for s,e in gaps(l['w'])],**({'hook':True} if i==0 else {})))
        lst.append(l['w']); t+=l['d']
        if i<len(lines)-1 and l['pause']>0: g=os.path.join(D,f'gap_{i}.wav'); silence(g,l['pause']); lst.append(g); t+=l['pause']
    tail=os.path.join(D,'tail.wav'); silence(tail,a.tail); lst.append(tail); t+=a.tail
    L=os.path.join(D,'list.txt'); open(L,'w').write(''.join(f"file '{os.path.abspath(x)}'\n" for x in lst))
    sh(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',L,'-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar','48000','-ac','1',a.out+'.wav'])
    T={'engine':engine,'voice':S.get('voice','Charon') if engine=='gemini' else a.edge_voice,'model':a.model if engine=='gemini' else 'edge-tts','silent':False,
       'total':round(t,3),'raw_total':round(raw_total,3),'target':target,'fps':a.fps,'frames':int(round(t*a.fps)),'fit':notes,'phrases':tm}
    try:   # per-frame mouth envelope for lip-sync (tools/lipsync.py) -> T['lipsync']
        import lipsync as LS; T['lipsync']={'fps':a.fps,'source':os.path.basename(a.out+'.wav'),'env':LS.envelope(a.out+'.wav',a.fps)}
    except Exception as e: print('lipsync envelope skipped:',e)
    json.dump(T,open(a.out+'_timing.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
    srt,n=SUBS.write_srt(T,a.out+'.srt',a.max_chars)
    try: SUBS.write_ass(T,a.out+'.ass')   # word-highlight captions (mux.sh prefers .ass)
    except Exception as e: print('ass captions skipped:',e)
    print(f'voice [{engine}]: {T["total"]:.2f} s (raw {raw_total:.2f} s)' + (f', target {target:g} s' if target else '') + (' | fit: '+'; '.join(notes) if notes else ''))
    for x in tm: print(f'   {x["id"]:10s} {x["start"]:6.2f}-{x["end"]:6.2f}  {x["end"]-x["start"]:4.2f}s  {x["text"][:60]}')
    if tm[0]['end']-tm[0]['start']>3.2: print(f'HOOK: first line lasts {tm[0]["end"]-tm[0]["start"]:.1f} s — the cold open should be ≤ ~3 s')
    if target:
        dlt=T['total']-target
        if dlt>target*0.03: print(f'TARGET: still {dlt:.1f} s over — cut about {int(dlt*a.cps)} characters of text (or --max-speed 1.06)')
        elif dlt<-target*0.1: print(f'TARGET: {-dlt:.1f} s short — add a line / longer holds, or --fill')
        else: print('TARGET: ok')
    print(f'-> {a.out}.wav  {a.out}_timing.json  {srt} ({n} cues)  {a.out}_pronunciation.txt')
if __name__=='__main__': main()
