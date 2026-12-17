#!/usr/bin/env python3
"""Scaffold a new film scene from scene/_template.
  python3 make_scene.py NAME --chars hero,granny --setting street --seconds 30"""
import argparse, json, os, shutil
ROOT = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser(); ap.add_argument('name'); ap.add_argument('--chars', default='hero')
ap.add_argument('--setting', default='street', choices=['yard', 'street', 'room', 'rooftop']); ap.add_argument('--seconds', type=float, default=20)
a = ap.parse_args()
chars = [c.strip() for c in a.chars.split(',') if c.strip()]
assert 1 <= len(chars) <= 3, 'cast must be 1-3 characters'
for c in chars: assert os.path.exists(os.path.join(ROOT, 'specs', c + '.json')), f'missing specs/{c}.json'
dst = os.path.join(ROOT, 'scene', a.name); assert not os.path.exists(dst), dst + ' exists'
shutil.copytree(os.path.join(ROOT, 'scene/_template'), dst)
cast = {('a', 'b', 'c')[i]: f'specs/{c}.json' for i, c in enumerate(chars)}
sub = {'__TOTAL__': str(int(a.seconds * 30)), '__SETTING__': a.setting, '__CAST__': json.dumps(cast), '__DIST__': {1: '4.6', 2: '5.6', 3: '7.2'}[len(chars)], '__NAME__': a.name}
for fn in os.listdir(dst):
    p = os.path.join(dst, fn); s = open(p).read()
    for k, v in sub.items(): s = s.replace(k, v)
    open(p, 'w').write(s)
print('created', dst)
