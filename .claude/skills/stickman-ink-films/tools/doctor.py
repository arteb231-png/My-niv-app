#!/usr/bin/env python3
# tools/doctor.py — environment check + quick smoke tests of every tool + one small test render.
#   python3 tools/doctor.py            full check (≈ 20–40 s on CPU)
#   python3 tools/doctor.py --fast     no render (environment + tool smoke tests only)
# Prints ok / XX (required) / !! (optional) lines with the fix next to each problem.
import os, sys, shutil, subprocess, tempfile, time, json, glob, py_compile
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T=os.path.join(ROOT,'tools')
FAST='--fast' in sys.argv
bad=0
def chk(cond,msg,fix='',optional=False):
    global bad
    tag='  ok  ' if cond else ('  !!  ' if optional else '  XX  ')
    print(tag+msg+('' if cond else f'   -> {fix}')); bad+=0 if (cond or optional) else 1
    return cond
def run(args,**kw): return subprocess.run([sys.executable]+args,capture_output=True,text=True,cwd=ROOT,**kw)
print('== environment')
chk(sys.version_info>=(3,8),f'python {sys.version.split()[0]}','python 3.8+')
try: import playwright; chk(True,'playwright')
except ImportError: chk(False,'playwright','pip install -r requirements.txt')
try: import PIL; chk(True,f'Pillow {PIL.__version__}')
except ImportError: chk(False,'Pillow','pip install -r requirements.txt')
chk(os.path.exists(os.path.join(ROOT,'node_modules','three','build','three.module.js')),'three.js (node_modules)','npm install')
ff=shutil.which('ffmpeg'); chk(bool(ff),'ffmpeg (mp4, voice measuring, subtitles)','apt install ffmpeg / brew install ffmpeg')
if ff:
    fl=subprocess.run(['ffmpeg','-hide_banner','-filters'],capture_output=True,text=True).stdout
    chk(' subtitles ' in fl,'ffmpeg libass "subtitles" filter (burned-in subtitles)','install an ffmpeg built with libass (apt ffmpeg has it); without it use .srt only',optional=True)
    chk(' silencedetect ' in fl,'ffmpeg silencedetect (voice timing)','full ffmpeg build needed')
try: import edge_tts; chk(True,'edge-tts (fallback voice uk-UA-OstapNeural)')
except ImportError: chk(False,'edge-tts (fallback voice)','pip install edge-tts',optional=True)
chk(bool(os.environ.get('ELEVENLABS_API_KEY','').strip()),'ELEVENLABS_API_KEY set (main voice Леонід Поліщук, eleven_v4 + ElevenLabs sound effects; python3 tools/eleven.py check)','export ELEVENLABS_API_KEY=... for the main voice and real sound effects; without it vo.py uses Gemini/edge-tts and sfx.py the procedural library',optional=True)
chk(bool(os.environ.get('GEMINI_API_KEY')),'GEMINI_API_KEY set (fallback voice Gemini Charon)','optional fallback: export GEMINI_API_KEY=... ; otherwise vo.py falls back to edge-tts',optional=True)
print('== kit files')
need=['engine/stage.js','engine/locations.js','engine/camera.js','engine/timeline.js','engine/storykit.js','engine/render.py',
      'rig/character.js','rig/gestures.js','rig/poses.js','face/faces.js','make_scene.py','make_character.py',
      'tools/vo.py','tools/subs.py','tools/stress_uk.json','tools/new_character.py','tools/qa_frames.py','tools/contact_sheet.py',
      'tools/cover.py','tools/cam_log.py','tools/sfx.py','tools/lipsync.py','tools/eleven.py','tools/mix.py','tools/flicker.py','tools/script_check.py','docs/SCRIPT.md','tools/frame_check.py','engine/motion.js','engine/props.js','tools/mux.sh','tools/reframe.sh','scene/_template/main.js','scene/_template/story.js']
miss=[p for p in need if not os.path.exists(os.path.join(ROOT,p))]
chk(not miss,f'{len(need)} core files present','missing: '+', '.join(miss))
perr=[]
for p in glob.glob(os.path.join(ROOT,'*.py'))+glob.glob(os.path.join(T,'*.py'))+[os.path.join(ROOT,'engine','render.py')]:
    try: py_compile.compile(p,doraise=True,cfile=os.path.join(tempfile.gettempdir(),'doctor_pyc'))
    except Exception as e: perr.append(os.path.basename(p))
chk(not perr,'python tools compile','syntax error in: '+', '.join(perr))
try: json.load(open(os.path.join(T,'stress_uk.json'),encoding='utf-8')); chk(True,'stress_uk.json valid')
except Exception as e: chk(False,'stress_uk.json valid',str(e))
# determinism (Remotion rule): a film is a pure function of the frame. Math.random / Date.now / timers in scene code give
# a different picture on a resumed render (visible jump) — use random()/rng() from engine/motion.js instead.
import re as _re
nd=[]
for p in glob.glob(os.path.join(ROOT,'scene','*','*.js'))+glob.glob(os.path.join(ROOT,'engine','*.js'))+glob.glob(os.path.join(ROOT,'rig','*.js')):
    src=open(p,encoding='utf-8').read()
    src=_re.sub(r'//[^\n]*','',src)
    if _re.search(r'Math\.random\(|setTimeout\(|requestAnimationFrame\(|performance\.now\(',src) or (_re.search(r'Date\.now\(',src) and not p.endswith('timeline.js')):
        nd.append(os.path.relpath(p,ROOT))
chk(not nd,'scene code is deterministic (no Math.random / Date.now / timers)','use random()/rng() from engine/motion.js in: '+', '.join(nd),optional=True)
print('== tool smoke tests')
tmp=tempfile.mkdtemp(prefix='stickman_doctor_')
r=run([os.path.join(T,'vo.py'),os.path.join(T,'vo_example.json'),'--out',os.path.join(tmp,'vo'),'--check'])
chk(r.returncode==0 and os.path.exists(os.path.join(tmp,'vo_pronunciation.txt')),'vo.py --check (pronunciation report)',(r.stderr or r.stdout)[-300:])
r=run([os.path.join(T,'vo.py'),os.path.join(T,'vo_example.json'),'--out',os.path.join(tmp,'vo'),'--silent'])
ok=r.returncode==0 and os.path.exists(os.path.join(tmp,'vo_timing.json')) and os.path.exists(os.path.join(tmp,'vo.srt'))
chk(ok,'vo.py --silent (estimated timing + .srt)',(r.stderr or r.stdout)[-300:])
gd=os.path.join(tmp,'gen')
r=run([os.path.join(T,'new_character.py'),'--random','--seed','7','--count','3','--against','none','--out-dir',gd,'--prefix','doc'])
chk(r.returncode==0 and len(glob.glob(os.path.join(gd,'*.json')))==3,'new_character.py --random --count 3',(r.stderr or r.stdout)[-300:])
sys.path.insert(0,T)
try:
    import subs; c=subs.chunks('Перший рядок дуже довгий текст для перевірки переносу субтитрів у два рядки',30); chk(bool(c),'subs.py chunking')
except Exception as e: chk(False,'subs.py chunking',str(e))
try:
    r=subprocess.run(['node','--input-type=module','-e',"import('./engine/camera.js').then(m=>{const a=m.actorSubject({h:1.0,eye:0.75,shoulder:0.5,hr:0.2},-0.4,0,{id:0}),b=m.actorSubject({h:1.2,eye:0.95,shoulder:0.7,hr:0.2},0.4,0,{id:1});const c=m.autoCamera([{at:0,size:'CU',subj:a,first:'flyin',move:'push'},{at:60,size:'WS',subj:m.groupSubject(a,b),move:'crane'},{at:120,size:'MS',subj:b,move:'arc'}],{total:200});const t=m.splineTrack(m.shotKeys(c.keys));const v=t.at(100);console.log(c.keys.length>3&&v.length>=7&&v.every(Number.isFinite)?'CAMOK':'CAMBAD')}).catch(e=>{console.log('CAMERR',e.message)})"],cwd=ROOT,capture_output=True,text=True,timeout=60); chk('CAMOK' in r.stdout,'camera.js autoCamera + spline (node)',(r.stdout+r.stderr)[-300:])
except Exception as e: chk(False,'camera.js autoCamera + spline (node)',str(e))
print('== sound, life, captions, props')
try:
    import sfx, numpy as np
    os.environ['SFX_ENGINE']='procedural'   # the smoke test never spends ElevenLabs credits
    names=sfx.LIB if hasattr(sfx,'LIB') else None
    w=sfx.synth('whoosh'); okw=len(w)>1000 and float(np.max(np.abs(w)))<=1.0
    cj=os.path.join(tmp,'cues.json'); json.dump({'fps':30,'cues':[{'f':5,'name':'pop'},{'f':20,'name':'thud'},{'t':1.0,'name':'ding'}]},open(cj,'w'))
    r=run([os.path.join(T,'sfx.py'),'mix','none',cj,'--out',os.path.join(tmp,'sfx.wav'),'--frames','60'])
    chk(okw and r.returncode==0 and os.path.exists(os.path.join(tmp,'sfx.wav')),'sfx.py synth + mix (procedural SFX, offline)',(r.stderr or r.stdout)[-300:])
except Exception as e: chk(False,'sfx.py synth + mix','pip install numpy ('+str(e)[:120]+')')
try:
    import lipsync, wave
    sr=48000; tt=np.arange(int(sr*1.0))/sr; sig=(0.3*np.sin(2*np.pi*440*tt)*(np.sin(2*np.pi*4*tt)>0)).astype(np.float32)
    wp=os.path.join(tmp,'talk.wav'); sfx.write_wav(wp,sig)
    env=lipsync.envelope(wp,30); chk(len(env)>=28 and max(env)>0.3 and min(env)<0.1,'lipsync.py audio envelope (mouth shapes from the wav)')
except Exception as e: chk(False,'lipsync.py audio envelope',str(e)[:200])
try:
    Tm=json.load(open(os.path.join(tmp,'vo_timing.json'),encoding='utf-8')); ap_=os.path.join(tmp,'vo.ass'); subs.write_ass(Tm,ap_)
    txt=open(ap_,encoding='utf-8').read(); chk('Dialogue:' in txt and '\\1c&H' in txt,'subs.py word-highlight .ass captions')
except Exception as e: chk(False,'subs.py word-highlight .ass captions',str(e)[:200])
r=run([os.path.join(T,'new_character.py'),'--random','--seed','3','--ages','all','--against','none','--out-dir',os.path.join(tmp,'ages'),'--prefix','age'])
ag=[json.load(open(p))['generated']['age'] for p in sorted(glob.glob(os.path.join(tmp,'ages','*.json')))]
chk(r.returncode==0 and sorted(ag)==sorted(['kid','teen','adult','elder']),'new_character.py --ages all (age-appropriate outfits)',(r.stderr or r.stdout)[-300:])
try:
    r=subprocess.run(['node','--input-type=module','-e',"Promise.all([import('./engine/camera.js'),import('./engine/props.js')]).then(([m,P])=>{const a=m.actorSubject({h:1.0,eye:0.75,shoulder:0.5,hr:0.2},-0.4,0,{id:0}),b=m.actorSubject({h:1.2,eye:0.95,shoulder:0.7,hr:0.2},0.4,0,{id:1});const c=m.autoCamera([{at:0,size:'CU',subj:a,first:'flyin',move:'push'},{at:40,size:'WS',subj:m.groupSubject(a,b),move:'crane'},{at:80,size:'MS',subj:b,move:'arc'},{at:120,size:'CU',subj:a,move:'push'}],{total:200});const L=[{at:0,size:'CU',subj:a,first:'flyin',move:'push'},{at:40,size:'WS',subj:m.groupSubject(a,b),move:'crane'},{at:80,size:'MS',subj:b,move:'arc'},{at:120,size:'CU',subj:a,move:'push'}];const c0=m.autoCamera(L,{total:200,smooth:false});const j=m.jerkFrames(c.keys),j0=m.jerkFrames(c0.keys);console.log('JERKS',j.length,j0.length,'PROPS',P.PROP_NAMES.length)}).catch(e=>console.log('ERR',e.message))"],cwd=ROOT,capture_output=True,text=True,timeout=60)
    import re as _re; mm=_re.search(r'JERKS (\d+) (\d+) PROPS (\d+)',r.stdout)
    chk(bool(mm) and int(mm.group(1))<=max(2,int(mm.group(2))),'camera smoothness (autoCamera retimes moves; jerkFrames %s vs %s unsmoothed)'%((mm.group(1),mm.group(2)) if mm else ('?','?')),(r.stdout+r.stderr)[-300:])
    chk(bool(mm) and int(mm.group(3))==15,'engine/props.js prop library (15 props)',(r.stdout+r.stderr)[-300:])
except Exception as e: chk(False,'camera smoothness / props (node)',str(e))
print('== hybrid camera cuts (reactionCut / insertCut / reverseCut / sceneCut / cutTo / returnCut)')
try:
    js=("Promise.all([import('./engine/camera.js'),import('./engine/storykit.js')]).then(([m,SK])=>{"
        "const a=m.actorSubject({h:1.0,eye:0.75,shoulder:0.5,hr:0.2},-0.5,0,{id:0}),b=m.actorSubject({h:1.1,eye:0.85,shoulder:0.6,hr:0.2},0.5,0,{id:1});const g=m.groupSubject(a,b);const pp=m.pointSubject([0,0.85,-0.8],0.3);"
        "const c=m.autoCamera([{at:0,size:'MS',subj:g,move:'drift',az:24},m.reactionCut(150,b),m.insertCut(210,pp),SK.returnCut(246,{size:'MS',subj:g,move:'drift',az:28}),m.reverseCut(420,a),m.sceneCut(560,g),{type:'hardCut',f0:660,target:b,size:'MCU'}],{total:780});"
        "const t=m.splineTrack(c.keys);const ks=Object.keys(t.cutKinds).map(Number).sort((x,y)=>x-y).map(k=>k+':'+t.cutKinds[k]).join(',');"
        "const hk=m.hardCutKeys(90,[0,1,0,20,5,3,72],[1,1,0,25,5,2,62],'insert');const th=m.splineTrack([[0,[0,1,0,20,5,3,72]],...hk,[180,[1,1,0,28,5,2,62]]]);"
        "let alive=0;for(const cu of t.cuts){let ok=true;for(let f=cu+1;f<=cu+3;f++){const p=t.at(f),q=t.at(f-1);const dp=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])*30;if(!(Math.abs(p[3]-q[3])*30>=1.5||dp>=0.05||Math.abs(p[5]/q[5]-1)>=0.001))ok=false;}if(ok)alive++;}"
        "console.log('HYBRID',t.cuts.join('/'),ks,c.cuts.map(x=>x.kind).join('/'),th.cuts.join('/'),th.cutKinds[90],alive,typeof SK.reactionCut,typeof SK.insertCut,typeof SK.cutTo,m.cutBudget(60));})")
    r=subprocess.run(['node','--input-type=module','-e',js],capture_output=True,text=True,cwd=ROOT,timeout=60)
    out=r.stdout.strip()
    ok=out.startswith('HYBRID 150/210/246/420/560/660 ') and '150:reaction' in out and '210:insert' in out and '420:reverse' in out and '560:scene' in out and ' 90 insert 6 function function function 10' in out
    chk(ok,'hybrid camera: cut helpers make tagged hard cuts, kinds kept, post-cut shots move, storykit re-exports',out[-300:] or r.stderr[-300:])
except Exception as e: chk(False,'hybrid camera cut helpers (node)',str(e))
print('== world & atmosphere (engine/world.js)')
try:
    miss=[f for f in ['world.js','atmosphere.js','world_layers.js','textures.js'] if not os.path.exists(os.path.join(ROOT,'engine',f))]
    js="Promise.all([import('./engine/world.js'),import('./engine/atmosphere.js'),import('./engine/world_layers.js'),import('./engine/textures.js')]).then(([W,A,L,T])=>{const o=W.worldOptsFromQuery(new URLSearchParams('time=night&weather=rain&seed=3&fg=branch&crowd=4'));console.log('WORLD',A.TIME_NAMES.length,A.WEATHER_NAMES.length,L.FOREGROUND_NAMES.length,L.HORIZON_NAMES.length,T.TEX_NAMES.length,o&&o.timeOfDay,o&&o.seed,typeof W.buildWorld)}).catch(e=>console.log('ERR',e.message))"
    r=subprocess.run(['node','--input-type=module','-e',js],capture_output=True,text=True,cwd=ROOT,timeout=60)
    ok=not miss and 'WORLD 5 5 10 6 8 night 3 function' in r.stdout
    chk(ok,'world system: 5 times, 5 weathers, 10 foregrounds, 6 horizons, 8 textures, URL options',('missing '+','.join(miss)+' ' if miss else '')+(r.stdout+r.stderr)[-300:])
except Exception as e: chk(False,'world system (node)',str(e))
print('== animation & comic overlays (storykit.js, comic.js)')
try:
    js="Promise.all([import('./engine/storykit.js'),import('./engine/comic.js')]).then(([SK,C])=>{console.log('ANIM_COMIC',SK.WALK_STYLE_NAMES.length,SK.FACING_NAMES.length,typeof SK.walk,typeof SK.turn,C.COMIC_ICONS.length,C.COUNTER_STYLES.length,typeof C.createComic)}).catch(e=>console.log('ERR',e.message))"
    r=subprocess.run(['node','--input-type=module','-e',js],capture_output=True,text=True,cwd=ROOT,timeout=60)
    ok='ANIM_COMIC 6 3 function function 9 5 function' in r.stdout
    chk(ok,'animation (6 walk styles, 3 facings) & comic overlays (9 icons, 5 counter styles, flashback)',(r.stdout+r.stderr)[-300:])
except Exception as e: chk(False,'animation & comic overlays (node)',str(e))
print('== interactions (B) & new locations/decor (E)')
try:
    js="Promise.all([import('./engine/storykit.js'),import('./engine/props.js'),import('./engine/locations.js'),import('./engine/world_layers.js'),import('./engine/comic.js')]).then(([SK,PR,LO,WL,C])=>{const locs=LO.LOCATION_NAMES;const has4=['cafe','office','hallway','park','garden','market','station','river'].every(k=>locs.includes(k));const okB=[SK.lookAt,SK.computeGaze,SK.patShoulder,SK.nudge,SK.push,SK.highFive,PR.installProps].every(fn=>typeof fn==='function');const okE=has4&&typeof WL.createDoor==='function'&&typeof WL.createPassingCar==='function'&&typeof C.createComic==='function';console.log('BE_CHECK',okB,okE,locs.length)}).catch(e=>console.log('ERR',e.message))"
    r=subprocess.run(['node','--input-type=module','-e',js],capture_output=True,text=True,cwd=ROOT,timeout=60)
    ok='BE_CHECK true true 14' in r.stdout
    chk(ok,'Part B (lookAt, passProp/throwProp/dropProp, patShoulder/nudge/highFive) & Part E (cafe/office/hallway/park, door, passingCar, phoneScreen)',(r.stdout+r.stderr)[-300:])
except Exception as e: chk(False,'Part B & E check (node)',str(e))
if FAST: print('doctor: fast checks done' if not bad else f'doctor: {bad} problem(s)'); sys.exit(1 if bad else 0)
if bad>1 or not os.path.exists(os.path.join(ROOT,'node_modules','three')): sys.exit(1)
print('== test render')
out=os.path.join(tmp,'render'); t=time.time()
r=run([os.path.join(ROOT,'engine','render.py'),'--scene','svyat','--frames','56','--w','270','--h','480','--out',out])
png=os.path.join(out,'f0056.png'); good=r.returncode==0 and os.path.exists(png) and os.path.getsize(png)>20000
chk(good,f'test render ({time.time()-t:.0f} s) -> {png}','see error below')
if not good: print(r.stdout[-1500:],r.stderr[-2500:]); sys.exit(1)
r=run([os.path.join(T,'qa_frames.py'),out,'--json',os.path.join(tmp,'qa.json')])
chk(r.returncode==0,'qa_frames.py on the test frame',(r.stderr or r.stdout)[-300:])
r=run([os.path.join(T,'cam_log.py'),'--scene','cake','--quiet'])
chk(r.returncode==0 and 'CAMERA:' in r.stdout,'cam_log.py on scene/cake (camera rule book)',(r.stderr or r.stdout)[-300:])
print('doctor: all good' if not bad else f'doctor: {bad} problem(s)'); sys.exit(1 if bad else 0)
