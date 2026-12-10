# Метрики тону §6 / §23.1 на кадрах: python3 -I metrics.py [--log render.log ...] <png...>
#  L, sd, p5, p95, black (L*<5 %), hi (L*>97 %), sat — як у v3.0
#  v3.1: edge — частка пікселів з різким краєм (Собель), empty — частка порожніх світлих блоків 24×24,
#        headL/headB — L* і b* обличчя на освітленій нижній половині голови (центр і радіус — з журналу рендера)
import sys, re, numpy as np
from PIL import Image
def lin(rgb):
    c = rgb / 255.0; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def flab(t): return np.where(t > 0.008856, np.cbrt(t), 7.787 * t + 16 / 116)
def lab(rgb):
    c = lin(rgb); X = c @ np.array([.4124, .3576, .1805]) / .95047; Y = c @ np.array([.2126, .7152, .0722]); Z = c @ np.array([.0193, .1192, .9505]) / 1.08883
    fx, fy, fz = flab(X), flab(Y), flab(Z); return 116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)
args = sys.argv[1:]; heads = {}
while args and args[0] == '--log':
    for line in open(args[1], encoding='utf-8'):
        m = re.match(r'frame (\d+) .* hpx=([\d.]+),([\d.]+),([\d.]+)', line)
        if m: heads[int(m[1])] = tuple(map(float, m.groups()[1:]))
    args = args[2:]
rows = []
for p in args:
    img = np.asarray(Image.open(p).convert('RGB')).astype(np.float32); h, w, _ = img.shape
    a = img.reshape(-1, 3); L, A, B = lab(a)
    mx = a.max(1); mn = a.min(1); S = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    r = dict(L=L.mean(), sd=L.std(), p5=np.percentile(L, 5), p95=np.percentile(L, 95), black=(L < 5).mean() * 100, hi=(L > 97).mean() * 100, sat=S.mean())
    # щільність деталей: Собель по L*, поріг 12 L*/px
    Lm = L.reshape(h, w); gx = np.zeros_like(Lm); gy = np.zeros_like(Lm)
    gx[1:-1, 1:-1] = (Lm[:-2, 2:] + 2 * Lm[1:-1, 2:] + Lm[2:, 2:] - Lm[:-2, :-2] - 2 * Lm[1:-1, :-2] - Lm[2:, :-2]) / 8
    gy[1:-1, 1:-1] = (Lm[2:, :-2] + 2 * Lm[2:, 1:-1] + Lm[2:, 2:] - Lm[:-2, :-2] - 2 * Lm[:-2, 1:-1] - Lm[:-2, 2:]) / 8
    E = np.hypot(gx, gy) > 12; r['edge'] = E.mean() * 100
    bh, bw = h // 24, w // 24; Eb = E[:bh * 24, :bw * 24].reshape(bh, 24, bw, 24).mean((1, 3)); Lb = Lm[:bh * 24, :bw * 24].reshape(bh, 24, bw, 24).mean((1, 3))
    r['empty'] = ((Eb < .005) & (Lb > 60)).mean() * 100
    m = re.search(r'f(\d+)\.png$', p)
    if m and int(m[1]) in heads:
        cx, cy, rad = heads[int(m[1])]; vals = []
        for k in range(8):  # 8 точок на нижній половині голови, 0,55 радіуса від центру
            ang = np.pi * (.15 + .7 * k / 7); x, y = int(cx + np.cos(ang) * rad * .55), int(cy + np.sin(ang) * rad * .55)
            if 0 <= x < w and 0 <= y < h: vals.append(img[y, x])
        if vals:
            hl, ha, hb = lab(np.array(vals)); o = np.argsort(hl)[len(hl) // 2:]  # світліша половина — «освітлена»
            r['headL'] = hl[o].mean(); r['headB'] = hb[o].mean()
    rows.append(r); print(p.split('/')[-1], ' '.join(f'{k}={v:.2f}' for k, v in r.items()))
if len(rows) > 1:
    print('MEAN', ' '.join(f'{k}={np.mean([r[k] for r in rows if k in r]):.2f}' for k in rows[0]))
