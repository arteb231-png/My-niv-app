#!/usr/bin/env python3
"""Frame renderer + mp4.
  python3 engine/render.py --scene NAME (--keys | --frames 1,2,3 | --all) --out DIR [--mp4 FILE] [--fps 30] [--q 'a=specs/x.json'] [--workers 2] [--force]
Audio: if scene/NAME/captions.json has "audio", it is muxed into the mp4."""
import argparse, json, os, shutil, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('--scene', required=True); ap.add_argument('--out', required=True)
g = ap.add_mutually_exclusive_group(required=True); g.add_argument('--keys', action='store_true'); g.add_argument('--frames'); g.add_argument('--all', action='store_true')
ap.add_argument('--mp4'); ap.add_argument('--fps', type=int, default=30); ap.add_argument('--q', default=''); ap.add_argument('--workers', type=int, default=2); ap.add_argument('--force', action='store_true')
a = ap.parse_args()
out = os.path.join(ROOT, a.out) if not os.path.isabs(a.out) else a.out
if a.force and os.path.isdir(out): shutil.rmtree(out)
lst = 'keys' if a.keys else 'all' if a.all else a.frames
r = subprocess.run(['node', os.path.join(ROOT, 'engine/render_worker.mjs'), a.scene, out, lst, str(min(a.workers, 2)), a.q])
if r.returncode: sys.exit(r.returncode)
if a.mp4:
    mp4 = os.path.join(ROOT, a.mp4) if not os.path.isabs(a.mp4) else a.mp4
    cap = json.load(open(os.path.join(ROOT, 'scene', a.scene, 'captions.json')))
    cmd = ['ffmpeg', '-y', '-v', 'error', '-framerate', str(a.fps), '-i', os.path.join(out, 'f%05d.jpg')]
    if cap.get('audio'): cmd += ['-i', os.path.join(ROOT, cap['audio']), '-c:a', 'aac', '-b:a', '160k', '-af', 'apad']
    cmd += ['-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
    if cap.get('audio'): cmd += ['-t', str(len([f for f in os.listdir(out) if f.endswith('.jpg')]) / a.fps)]
    subprocess.run(cmd + [mp4], check=True); print('wrote', mp4)
