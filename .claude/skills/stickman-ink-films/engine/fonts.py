# engine/fonts.py — portable font lookup for contact sheets / character sheets (no hard-coded system paths).
# Order: $STICKMAN_FONT / $STICKMAN_FONT_BOLD, fonts shipped in ./fonts, common Linux/macOS/Windows locations, then Pillow's default.
import os, glob
from PIL import ImageFont
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_C={}
def _find(bold):
    env=os.environ.get('STICKMAN_FONT_BOLD' if bold else 'STICKMAN_FONT')
    if env and os.path.exists(env): return env
    names=(['DejaVuSans-Bold.ttf','Arial Bold.ttf','arialbd.ttf','LiberationSans-Bold.ttf','NotoSans-Bold.ttf'] if bold else
           ['DejaVuSans.ttf','Arial.ttf','arial.ttf','LiberationSans-Regular.ttf','NotoSans-Regular.ttf'])
    dirs=[os.path.join(ROOT,'fonts'),'/usr/share/fonts','/usr/local/share/fonts',os.path.expanduser('~/.fonts'),os.path.expanduser('~/.local/share/fonts'),
          '/Library/Fonts','/System/Library/Fonts',os.path.expanduser('~/Library/Fonts'),'C:/Windows/Fonts']
    for n in names:
        for d in dirs:
            if os.path.isdir(d):
                hit=glob.glob(os.path.join(d,'**',n),recursive=True)
                if hit: return hit[0]
    for d in dirs:
        if os.path.isdir(d):
            hit=glob.glob(os.path.join(d,'**','*.ttf'),recursive=True)
            if hit: return hit[0]
    return None
def font(size,bold=False):
    k=(size,bold)
    if k in _C: return _C[k]
    p=_find(bold)
    try: f=ImageFont.truetype(p,size) if p else ImageFont.load_default(size)
    except TypeError: f=ImageFont.load_default()   # Pillow < 10.1
    _C[k]=f; return f
