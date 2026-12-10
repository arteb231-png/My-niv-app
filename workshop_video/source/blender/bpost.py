# Пост для кадрів Blender: туман, блум, ACES (як у three), небо, грейд, розчинення → PNG 720×1280.
#   python bpost.py <bx_dir> <exr_dir> <out_dir> [f_list|all]
import sys, os, json, math
import numpy as np, OpenEXR
from scipy.ndimage import gaussian_filter, zoom
from PIL import Image

BX, EXR, OUT = sys.argv[1:4]; SEL = sys.argv[4] if len(sys.argv) > 4 else 'all'
os.makedirs(OUT, exist_ok=True)
FR = [json.loads(l) for l in open(f'{BX}/frames.jsonl')]
W, H = 720, 1280

def read(fn):
    with OpenEXR.File(fn, separate_channels=True) as f:
        ch = {}
        for p in f.parts: ch.update(p.channels)
        g = lambda s: ch['ViewLayer.' + s].pixels.astype(np.float32)
        rgb = np.stack([g('Combined.R'), g('Combined.G'), g('Combined.B')], -1); a = g('Combined.A'); z = g('Depth.Z')
    return rgb, a, z

AIN = np.array([[0.59719, 0.35458, 0.04823], [0.07600, 0.90834, 0.01566], [0.02840, 0.13383, 0.83777]], np.float32)
AOUT = np.array([[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]], np.float32)
def aces(c, exp):
    c = c * (exp / 0.6); c = c @ AIN.T
    a = c * (c + 0.0245786) - 0.000090537; b = c * (0.983729 * c + 0.4329510) + 0.238081
    return np.clip((a / b) @ AOUT.T, 0, 1)
def srgb(c): return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-9), 1 / 2.4) - 0.055)
def sstep(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)

ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
NX, NY = (xs + 0.5) / W * 2 - 1, 1 - (ys + 0.5) / H * 2
def qrot(q, v):
    w, x, y, z = q; u = np.array([x, y, z], np.float32)
    t = 2 * np.cross(u, v); return v + w * t + np.cross(u, t)
def sky(cam, day):
    tn = math.tan(math.radians(cam['fov']) / 2); d = np.stack([NX * tn * W / H, NY * tn, -np.ones_like(NX)], -1)
    d /= np.linalg.norm(d, axis=-1, keepdims=True); d = qrot(cam['q'], d.reshape(-1, 3)).reshape(H, W, 3)
    h = np.clip(d[..., 1:2], -0.1, 1); hp = np.maximum(h, 0)
    n = np.array([0.16, 0.2, 0.42]) * (1 - hp ** 0.6) + np.array([0.03, 0.05, 0.16]) * hp ** 0.6
    dd = np.array([0.95, 0.85, 0.7]) * (1 - hp ** 0.5) + np.array([0.45, 0.66, 0.92]) * hp ** 0.5
    return (n * (1 - day) + dd * day).astype(np.float32)

def bloom(c):
    lum = c @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    br = c * sstep(1.05, 1.06, lum)[..., None]
    if br.max() <= 0: return c
    small = br[::2, ::2]; acc = np.zeros_like(small)
    for f, s in zip([1.0, 0.8, 0.6, 0.4, 0.2], [2, 4, 8, 16, 32]):
        fac = f * (1 - 0.45) + (1.2 - f) * 0.45
        acc += fac * gaussian_filter(small, (s * 0.67, s * 0.67, 0))
    return c + 0.55 * zoom(acc, (2, 2, 1), order=1)[:H, :W]

def grade(c, warm, flash):
    s = c * c * (3 - 2 * c); c = c + (s - c) * 0.3
    l = c @ np.array([0.299, 0.587, 0.114], np.float32); c = l[..., None] + (c - l[..., None]) * 1.14
    c = c + (l[..., None] - 0.45) * np.array([0.035, 0.005, -0.03], np.float32) + warm * np.array([0.02, 0.008, -0.015], np.float32)
    u, v = (xs + 0.5) / W - 0.5, 0.5 - (ys + 0.5) / H; vg = 1 + (0.85 - 1) * sstep(0.12, 0.5, np.hypot(u * 0.62, v))
    hk = sstep(0.96, 1.0, c.max(-1)); c = c * (vg + (1 - vg) * hk)[..., None]
    c = c + (np.array([1.0, 0.97, 0.9], np.float32) - c) * flash
    return np.clip(c, 0, 1)

def one(r):
    rgb, a, z = read(f'{EXR}/v{r["vf"]:05d}.exr'); e = r['env']
    if e['fog']:
        fc, dens = np.array(e['fog'][0], np.float32), e['fog'][1]
        f = (1 - np.exp(-(dens * z) ** 2)) * (z < 1500)
        rgb = rgb * (1 - f[..., None]) + fc * (a * f)[..., None]
    rgb = bloom(rgb)
    lin = aces(rgb, e['exp'])
    lin = lin + (1 - np.clip(a, 0, 1))[..., None] * sky(r['cam'], e['day'])
    out = srgb(np.clip(lin, 0, 1))
    return grade(out, e['warm'], e['flash'])

byf = {}
for r in FR:
    if not r['pad']: byf.setdefault(r['f'], []).append(r)
fs = sorted(byf) if SEL == 'all' else [int(x) for x in SEL.split(',')]
for f in fs:
    fn = f'{OUT}/f{f:04d}.png'
    if os.path.exists(fn): continue
    rs = byf[f]
    if not all(os.path.exists(f'{EXR}/v{r["vf"]:05d}.exr') for r in rs): continue
    img = sum(one(r) * r['w'] for r in rs) / sum(r['w'] for r in rs)
    Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)).save(fn)
    print('post', f, flush=True)
