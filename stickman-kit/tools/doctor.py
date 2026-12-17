#!/usr/bin/env python3
# tools/doctor.py — environment check + one small test render (scene/svyat frame 56 at 270x480). Prints what is missing.
import os, sys, shutil, subprocess, tempfile, time
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bad=0
def chk(cond,msg,fix=''):
    global bad
    print(('  ok  ' if cond else '  XX  ')+msg+('' if cond else f'   -> {fix}')); bad+=0 if cond else 1
chk(sys.version_info>=(3,8),f'python {sys.version.split()[0]}','python 3.8+')
try: import playwright; chk(True,'playwright')
except ImportError: chk(False,'playwright','pip install -r requirements.txt')
try: import PIL; chk(True,f'Pillow {PIL.__version__}')
except ImportError: chk(False,'Pillow','pip install -r requirements.txt')
chk(os.path.exists(os.path.join(ROOT,'node_modules','three','build','three.module.js')),'three.js (node_modules)','npm install')
chk(bool(shutil.which('ffmpeg')),'ffmpeg (needed only for mp4)','apt install ffmpeg / brew install ffmpeg')
chk(bool(os.environ.get('GEMINI_API_KEY')),'GEMINI_API_KEY set (optional, for voice-over)','optional: export GEMINI_API_KEY=... or make silent films')
if bad>1 or not os.path.exists(os.path.join(ROOT,'node_modules','three')): sys.exit(1)
out=tempfile.mkdtemp(prefix='stickman_doctor_'); t=time.time()
r=subprocess.run([sys.executable,os.path.join(ROOT,'engine','render.py'),'--scene','svyat','--frames','56','--w','270','--h','480','--out',out],capture_output=True,text=True)
png=os.path.join(out,'f0056.png'); good=r.returncode==0 and os.path.exists(png) and os.path.getsize(png)>20000
chk(good,f'test render ({time.time()-t:.0f} s) -> {png}','see error below')
if not good: print(r.stdout[-1500:],r.stderr[-2500:]); sys.exit(1)
print('doctor: all good')
