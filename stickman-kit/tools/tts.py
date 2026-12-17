#!/usr/bin/env python3
"""tools/tts.py — OPTIONAL voice-over: one TTS call per phrase, exact pauses, one WAV + a timing JSON for story.js.

  python3 tools/tts.py tools/vo_example.json --out out/myfilm_vo            # -> out/myfilm_vo.wav + out/myfilm_vo_timing.json
  python3 tools/tts.py tools/vo_example.json --out out/myfilm_vo --silent   # no audio, timing estimated from text length
  python3 tools/tts.py script.json --out out/x_vo --redo hook               # regenerate one phrase

Voice: Google Gemini TTS, key ONLY from the environment variable GEMINI_API_KEY (never write it into a file).
If GEMINI_API_KEY is not set (or --silent), nothing is called: the script writes only the timing JSON with estimated
durations ("silent": true) so the film can still be timed and rendered without sound.

Script JSON: {"voice":"Charon","style":"Speak as a warm male narrator: ",
              "phrases":[{"id":"hook","text":"Stop, don't scroll.","pause":0.3,"style":"optional per-phrase style: "}, ...]}
Timing JSON: {"total":s,"frames30":n,"silent":bool,"phrases":[{"id","text","start","end","pause_after"}]}
"""
import os, sys, json, base64, urllib.request, urllib.error, subprocess, wave, time, argparse, shutil
ap=argparse.ArgumentParser(); ap.add_argument('script'); ap.add_argument('--out',required=True,help='output prefix, e.g. out/film_vo')
ap.add_argument('--silent',action='store_true'); ap.add_argument('--redo',default='',help='comma-separated phrase ids to regenerate')
ap.add_argument('--model',default=os.environ.get('TTS_MODEL','gemini-2.5-flash-preview-tts')); ap.add_argument('--tail',type=float,default=0.8)
ap.add_argument('--cps',type=float,default=14.0,help='chars per second for the silent estimate')
a=ap.parse_args()
S=json.load(open(a.script,encoding='utf-8')); P=S['phrases']; VOICE=S.get('voice','Charon'); STYLE=S.get('style','')
out_dir=os.path.dirname(os.path.abspath(a.out)) or '.'; os.makedirs(out_dir,exist_ok=True)
KEY=os.environ.get('GEMINI_API_KEY','')
silent=a.silent or not KEY
if silent and not a.silent: print('GEMINI_API_KEY not set -> silent mode (timing estimate only, no WAV)')
if silent or not shutil.which('ffmpeg'):
    if not silent: print('ffmpeg not found -> silent mode')
    t=0.0; tm=[]
    for p in P:
        d=max(0.6,len(p['text'])/a.cps); tm.append({'id':p['id'],'text':p['text'],'start':round(t,3),'end':round(t+d,3),'pause_after':p.get('pause',0.3)}); t+=d+p.get('pause',0.3)
    t+=a.tail
    json.dump({'silent':True,'total':round(t,3),'frames30':int(round(t*30)),'phrases':tm},open(a.out+'_timing.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
    print('timing',a.out+'_timing.json','total',round(t,2),'s (estimated)'); sys.exit(0)
def tts(text):
    url=f'https://generativelanguage.googleapis.com/v1beta/models/{a.model}:generateContent'
    body={'contents':[{'parts':[{'text':text}]}],'generationConfig':{'responseModalities':['AUDIO'],'speechConfig':{'voiceConfig':{'prebuiltVoiceConfig':{'voiceName':VOICE}}}}}
    req=urllib.request.Request(url,data=json.dumps(body).encode(),headers={'Content-Type':'application/json','x-goog-api-key':KEY})
    for att in range(14):
        try:
            r=json.load(urllib.request.urlopen(req,timeout=120)); part=r['candidates'][0]['content']['parts'][0]['inlineData']
            return base64.b64decode(part['data'])
        except urllib.error.HTTPError as e:
            body=e.read().decode(); import re
            m=re.search(r'"retryDelay":\s*"(\d+)', body); q=re.findall(r'"quotaId":\s*"([^"]+)', body)
            wait=(int(m.group(1))+3) if m else 15*(att+1)
            print('HTTP',e.code,(q[:1] or [body[:120]])[0],f'-> retry in {wait}s',file=sys.stderr)
            if 'PerDay' in ''.join(q): raise RuntimeError('daily TTS quota exhausted: '+', '.join(q))
            if e.code in (429,500,503): time.sleep(min(wait,90)); continue   # quota / overload: back off and retry
            raise
        except Exception as e: print('ERR',e,file=sys.stderr); time.sleep(5)
    raise RuntimeError('TTS failed after retries')
D=a.out+'_parts'; os.makedirs(D,exist_ok=True); redo=set(x for x in a.redo.split(',') if x)
for p in P:
    raw=os.path.join(D,p['id']+'.pcm')
    if os.path.exists(raw) and os.path.getsize(raw)>1000 and p['id'] not in redo: continue
    pcm=tts((p.get('style') or STYLE)+p['text']); open(raw,'wb').write(pcm); print('tts',p['id'],flush=True)   # write only after success
SR=24000; t=0.0; tm=[]; lst=[]   # Gemini returns raw PCM s16le 24 kHz mono
def silence(path,d): subprocess.run(['ffmpeg','-y','-v','error','-f','lavfi','-i',f'anullsrc=r={SR}:cl=mono','-t',str(d),path],check=True)
for p in P:
    w=os.path.join(D,p['id']+'.wav')
    subprocess.run(['ffmpeg','-y','-v','error','-f','s16le','-ar',str(SR),'-ac','1','-i',os.path.join(D,p['id']+'.pcm'),'-af',
      'silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.05,areverse,afade=t=in:d=0.01',
      '-ar',str(SR),'-ac','1',w],check=True)
    d=wave.open(w).getnframes()/SR; gap=p.get('pause',0.3)
    tm.append({'id':p['id'],'text':p['text'],'start':round(t,3),'end':round(t+d,3),'pause_after':gap}); lst.append(w); t+=d
    if gap>0: g=os.path.join(D,'gap_'+p['id']+'.wav'); silence(g,gap); lst.append(g); t+=gap
tail=os.path.join(D,'tail.wav'); silence(tail,a.tail); lst.append(tail); t+=a.tail
open(os.path.join(D,'list.txt'),'w').write(''.join("file '%s'\n"%os.path.abspath(x) for x in lst))
subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',os.path.join(D,'list.txt'),'-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar','48000','-ac','1',a.out+'.wav'],check=True)
json.dump({'silent':False,'model':a.model,'voice':VOICE,'total':round(t,3),'frames30':int(round(t*30)),'phrases':tm},open(a.out+'_timing.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('wav',a.out+'.wav','timing',a.out+'_timing.json','total',round(t,2),'s')
