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
Engines (never mixed in one film): elevenlabs (DEFAULT when $ELEVENLABS_API_KEY is set: voice Леонід Поліщук
hIe25X4hL68hNwSL41Ll, model eleven_v4, with per-character timings -> real word onsets + lip shapes; tools/eleven.py) | gemini (Gemini TTS, voice Charon, key only from $GEMINI_API_KEY) | edge (edge-tts,
uk-UA-OstapNeural). --engine auto uses ElevenLabs when its key is set, else Gemini; if any line fails it redoes ALL lines with the next engine.
Script "eleven": {"voice_id","model","stability","similarity_boost","style","speed","language"} overrides the voice; a phrase may add
"tags":"[excited]" (v3/v4 audio tags, sent but not shown in subtitles) and "speed".
Without an ElevenLabs key, --engine auto tries Gemini for ALL lines and, if any line fails (quota/429/network), redoes ALL with edge.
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
def eleven_cfg(S):
    E=dict(S.get('eleven') or {}); import eleven as EL
    return dict(voice=E.get('voice_id') or EL.VOICE, model=E.get('model') or EL.MODEL, language=E.get('language','uk'),
                settings={k:E[k] for k in ('stability','similarity_boost','style','speed','use_speaker_boost') if k in E})
def synth(engine,p,spoken,a,S,dst_raw,ctx=None):
    if engine=='elevenlabs':
        import eleven as EL; C=eleven_cfg(S); st=dict(C['settings'])
        if 'speed' in p: st['speed']=p['speed']
        txt=((p.get('tags') or '')+' '+spoken).strip()
        vid=p.get('voice_id') or (S.get('voices') or {}).get(p.get('speaker') or '') or C['voice']   # per-speaker voices (docs/SCRIPT.md): "voices":{"narrator":id,"halia":id}
        al=EL.tts(txt,dst_raw,vid,C['model'],st,C['language'],(ctx or {}).get('prev'),(ctx or {}).get('next'),seed=int(hashlib.sha1(p['id'].encode()).hexdigest()[:8],16))
        json.dump({'text':txt,'tags':p.get('tags') or '','alignment':al},open(dst_raw+'.align.json','w',encoding='utf-8'),ensure_ascii=False); return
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
CUTS={}
def map_time(t,cuts):
    o=t
    for a_,b_ in cuts:
        if t>=b_: o-=b_-a_
        elif t>a_: o-=t-a_
    return o
def words_from_alignment(J,lead):
    """character alignment -> [{w,s,e}] in line time (trimmed audio); audio tags like [excited] are dropped"""
    al=(J or {}).get('alignment') or {}; ch=al.get('characters') or []; S0=al.get('character_start_times_seconds') or []; E0=al.get('character_end_times_seconds') or []
    out=[]; cur=''; cs=ce=None; depth=0
    for c,s,e in zip(ch,S0,E0):
        if c=='[': depth+=1; continue
        if c==']': depth=max(0,depth-1); continue
        if depth: continue
        if c.isspace():
            if cur.strip(): out.append([cur,cs,ce])
            cur=''; cs=None; continue
        if cs is None: cs=s
        cur+=c; ce=e
    if cur.strip(): out.append([cur,cs,ce])
    res=[]
    for w,s,e in out:
        core=re.sub(r'^[^\w\u0301]+|[^\w\u0301]+$','',w)
        if core: res.append({'w':core.replace('\u0301',''),'s':round(max(0,s-lead),3),'e':round(max(0,e-lead),3)})
    return res,[(c,max(0,s-lead),max(0,e-lead)) for c,s,e in zip(ch,S0,E0)]
def onset(w,th_db=-50):
    import numpy as np, wave as _w
    f=_w.open(w); n=f.getnframes(); sr=f.getframerate(); x=np.frombuffer(f.readframes(n),dtype='<i2').astype(float)/32768; f.close()
    idx=np.nonzero(np.abs(x)>10**(th_db/20))[0]; return (idx[0]/sr) if len(idx) else 0.0
def shrink_gaps(w,G,maxgap,out):
    long=[(s,e) for s,e in G if e-s>maxgap]
    if not long: shutil.copy(w,out); return 0.0
    CUTS.setdefault(out,[]).extend((s+maxgap/2,e-maxgap/2) for s,e in long)   # removed regions (for word-time mapping)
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
    ap.add_argument('script'); ap.add_argument('--out',required=True); ap.add_argument('--engine',default='auto',choices=['auto','elevenlabs','gemini','edge','files'])
    ap.add_argument('--parts',default='',help="--engine files: folder with <id>.mp3|wav per phrase (e.g. made in the ElevenLabs app) and optional <id>.words.json [{text,start,end}]")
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
    have_key=bool(os.environ.get('GEMINI_API_KEY')); have_el=bool(os.environ.get('ELEVENLABS_API_KEY','').strip())
    if a.silent: engine='silent'
    elif a.engine=='auto': engine='elevenlabs' if have_el else ('gemini' if have_key else 'edge')
    else: engine=a.engine
    if engine=='files' and not a.parts: sys.exit('--engine files needs --parts <folder with <id>.mp3|wav>')
    if engine=='elevenlabs' and not have_el: sys.exit('ELEVENLABS_API_KEY is not set (export it, or use --engine gemini|edge, or --silent)')
    if engine=='gemini' and not have_key: sys.exit('GEMINI_API_KEY is not set (use --engine edge or --silent)')
    if engine=='edge' and not (shutil.which('edge-tts') or subprocess.run([sys.executable,'-c','import edge_tts'],capture_output=True).returncode==0): sys.exit('edge-tts missing: pip install edge-tts')
    redo=set(x for x in a.redo.split(',') if x)
    def run_engine(eng):
        D=os.path.join(a.out+'_parts',eng); os.makedirs(D,exist_ok=True); W=[]
        if eng=='files':
            for p in P:
                src=next((os.path.join(a.parts,p['id']+x) for x in ('.wav','.mp3','.m4a','.ogg') if os.path.exists(os.path.join(a.parts,p['id']+x))),None)
                if not src: raise RuntimeError(f'--parts: no audio for phrase "{p["id"]}" in {a.parts}')
                s2=os.path.join(D,p['id']+'.src.wav'); sh(['ffmpeg','-y','-v','error','-i',src,'-ar',str(SR),'-ac','1',s2])
                wj=os.path.join(a.parts,p['id']+'.words.json')
                if os.path.exists(wj):   # word timings -> the same alignment format as the API (chars spread evenly inside each word)
                    ch=[];cs=[];ce=[]
                    for x in json.load(open(wj,encoding='utf-8')):
                        tx=x.get('text',x.get('w','')); s0=float(x.get('start',x.get('s',0))); e0=float(x.get('end',x.get('e',s0)))
                        for k,c in enumerate(tx): ch.append(c); cs.append(s0+(e0-s0)*k/max(1,len(tx))); ce.append(s0+(e0-s0)*(k+1)/max(1,len(tx)))
                        ch.append(' '); cs.append(e0); ce.append(e0)
                    json.dump({'alignment':{'characters':ch,'character_start_times_seconds':cs,'character_end_times_seconds':ce}},open(s2+'.align.json','w',encoding='utf-8'),ensure_ascii=False)
                w=os.path.join(D,p['id']+'.wav'); to_wav(eng,s2,w); W.append(w)
            return W
        for i,p in enumerate(P):
            spoken=apply_stress(p['text'],words,eng)
            vk=(S.get('voice','Charon') if eng=='gemini' else json.dumps(eleven_cfg(S),sort_keys=True)+str(p.get('tags'))+str(p.get('speed')) if eng=='elevenlabs' else a.edge_voice)
            key=hashlib.sha1((spoken+'|'+(p.get('style') or S.get('style',''))+'|'+str(p.get('rate',a.rate))+'|'+vk).encode()).hexdigest()[:12]
            raw=os.path.join(D,p['id']+('.pcm' if eng=='gemini' else '.src.wav' if eng=='elevenlabs' else '.mp3')); tag=raw+'.key'
            if not(os.path.exists(raw) and os.path.getsize(raw)>1000 and os.path.exists(tag) and open(tag).read()==key and p['id'] not in redo):
                ctx={'prev':P[i-1]['text'] if i else None,'next':P[i+1]['text'] if i+1<len(P) else None}
                synth(eng,p,spoken,a,S,raw+'.tmp',ctx); os.replace(raw+'.tmp',raw)
                if os.path.exists(raw+'.tmp.align.json'): os.replace(raw+'.tmp.align.json',raw+'.align.json')
                open(tag,'w').write(key); print(f'  tts[{eng}] {p["id"]}',flush=True)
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
        if a.engine!='auto' or engine=='edge': sys.exit(f'TTS failed: {e}')
        nxt='gemini' if engine=='elevenlabs' and have_key else 'edge'
        print(f'{engine} failed ({e}) -> switching the WHOLE film to {nxt}; no mixing'); engine=nxt
        try: W=run_engine(engine)
        except Exception as e2:
            if engine!='gemini': sys.exit(f'TTS failed: {e2}')
            print(f'gemini failed ({e2}) -> edge-tts'); engine='edge'; W=run_engine('edge')
    # ---- measure ----
    D=os.path.join(a.out+'_parts',engine); lines=[]
    for p,w in zip(P,W):
        G=gaps(w); L=dict(p=p,w=w,d=dur(w),gaps=G,pause=float(p.get('pause',0.3)),words=None,chars=None,tempo=1.0)
        aj=os.path.join(D,p['id']+'.src.wav.align.json')
        if engine in ('elevenlabs','files') and os.path.exists(aj):
            try: lead=max(0.0,onset(os.path.join(D,p['id']+'.src.wav'))-0.02); L['words'],L['chars']=words_from_alignment(json.load(open(aj,encoding='utf-8')),lead)
            except Exception as e: print('alignment skipped for',p['id'],e)
        lines.append(L)
    total=lambda: sum(l['d'] for l in lines)+sum(l['pause'] for l in lines[:-1])+a.tail
    raw_total=total(); notes=[]
    # ---- target fit ----
    if target:
        tol=target*0.03
        if total()>target+tol:
            for l in lines:
                o=l['w'][:-4]+'_tight.wav'; saved=shrink_gaps(l['w'],l['gaps'],a.max_gap,o)
                if saved>0.01: l['w']=o; l['d']=dur(o); l['cuts']=CUTS.get(o,[]); notes.append(f'{l["p"]["id"]}: internal gaps -{saved:.2f}s')
        if total()>target+tol:
            over=total()-target; room=sum(max(0,l['pause']-a.min_pause) for l in lines[:-1])
            k=min(1.0,over/room) if room>0 else 0
            for l in lines[:-1]: l['pause']=round(l['pause']-(l['pause']-a.min_pause)*k,3)
            if k>0: notes.append(f'pauses shortened by {k*100:.0f}% of their slack')
        if total()>target+tol and a.max_speed>1.0:
            speech=sum(l['d'] for l in lines); need=speech/(speech-(total()-target)); f=min(a.max_speed,need)
            for l in lines:
                o=l['w'][:-4]+'_fast.wav'; sh(['ffmpeg','-y','-v','error','-i',l['w'],'-filter:a',f'atempo={f:.4f}','-ar',str(SR),'-ac','1',o]); l['w']=o; l['d']=dur(o); l['tempo']=f
            notes.append(f'tempo x{f:.3f}')
        if total()<target*0.9 and a.fill:
            short=target-total(); n=len(lines)-1
            for l in lines[:-1]: l['pause']=round(min(0.9,l['pause']+short/n),3)
            notes.append('pauses stretched (--fill)')
    # ---- assemble ----
    t=0.0; lst=[]; tm=[]
    for i,l in enumerate(lines):
        p=l['p']; tm.append(dict(id=p['id'],text=p['text'],spoken=apply_stress(p['text'],words,engine),start=round(t,3),end=round(t+l['d'],3),pause_after=l['pause'] if i<len(lines)-1 else 0,
                               gaps=[[round(s,2),round(e,2)] for s,e in gaps(l['w'])],**({'hook':True} if i==0 else {}),**{k:p[k] for k in ('speaker','beat','action','show') if k in p}))   # script fields for story.js (talkTrack({speaker}), beats)
        if l.get('words'):   # real word timings from the ElevenLabs alignment, mapped through gap shrinking and tempo, in FILM time
            mp=lambda x,l=l,t=t: round(t+min(l['d'],map_time(x,l.get('cuts',[]))/l['tempo']),3)
            tm[-1]['words']=[{'w':w['w'],'start':mp(w['s']),'end':mp(w['e'])} for w in l['words']]
            l['chars_film']=[(c,mp(s),mp(e)) for c,s,e in (l['chars'] or [])]
        lst.append(l['w']); t+=l['d']
        if i<len(lines)-1 and l['pause']>0: g=os.path.join(D,f'gap_{i}.wav'); silence(g,l['pause']); lst.append(g); t+=l['pause']
    tail=os.path.join(D,'tail.wav'); silence(tail,a.tail); lst.append(tail); t+=a.tail
    L=os.path.join(D,'list.txt'); open(L,'w').write(''.join(f"file '{os.path.abspath(x)}'\n" for x in lst))
    sh(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',L,'-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar','48000','-ac','1',a.out+'.wav'])
    EC=eleven_cfg(S) if engine=='elevenlabs' else None
    T={'engine':engine,'voice':EC['voice'] if EC else (S.get('voice','Charon') if engine=='gemini' else a.edge_voice),'model':EC['model'] if EC else (a.model if engine=='gemini' else 'edge-tts'),'silent':False,
       'total':round(t,3),'raw_total':round(raw_total,3),'target':target,'fps':a.fps,'frames':int(round(t*a.fps)),'fit':notes,'phrases':tm}
    try:   # per-frame mouth envelope for lip-sync (tools/lipsync.py) -> T['lipsync']
        import lipsync as LS; T['lipsync']={'fps':a.fps,'source':os.path.basename(a.out+'.wav'),'v':2,'env':LS.envelope(a.out+'.wav',a.fps),'shape':LS.shape_track(a.out+'.wav',a.fps)}
        CH=[c for l in lines for c in (l.get('chars_film') or [])]
        if CH: T['lipsync']=LS.from_alignment(T['lipsync'],CH,a.fps); T['lipsync']['src']='audio+alignment'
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
