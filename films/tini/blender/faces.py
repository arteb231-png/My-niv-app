# faces.py — 2D face decals for style В (PIL). The image covers head-local x,z in [-0.5H, 0.5H].
# Eyes: white Ø0.17H with a 60 % outline, coloured iris 0.65, pupil 0.35, white glint top-right. No nose.
from PIL import Image, ImageDraw
import math

INK = (42, 29, 23, 255)          # #2a1d17
S = 512                           # decal size (px) = 1 H
LW = 11                           # inner lines (≈ 60 % of the head contour)

def P(x, z):                      # head units (H) -> pixel
    return ((x + 0.5) * S, (0.5 - z) * S)

def ell(d, cx, cz, rx, rz, fill=None, outline=None, width=LW):
    x0, y0 = P(cx - rx, cz + rz); x1, y1 = P(cx + rx, cz - rz)
    d.ellipse([x0, y0, x1, y1], fill=fill, outline=outline, width=width)

def poly_line(d, pts, width=LW, fill=INK):
    q = [P(x, z) for x, z in pts]
    d.line(q, fill=fill, width=width, joint='curve')
    r = width / 2
    for (px, py) in (q[0], q[-1]):
        d.ellipse([px - r, py - r, px + r, py + r], fill=fill)

def arc_pts(cx, cz, w, h, n=16, a0=0, a1=math.pi):
    # points of a parabola-like arc from left to right; h>0 = smile (lowest in the middle)
    out = []
    for i in range(n + 1):
        t = i / n; x = cx - w / 2 + w * t
        z = cz - h * (1 - (2 * t - 1) ** 2)
        out.append((x, z))
    return out

# expression presets: brow (raise, inner tilt: + sad / − angry), eye (scale, lid 0..1 upper-lid close), mouth, blush
EXPR = {
    'neutral':  dict(br=0.00, bt=0.0, es=1.0, lid=0.10, mouth='flat',  blush=0.25),
    'grin':     dict(br=0.07, bt=0.25, es=1.12, lid=0.0, mouth='grin', blush=0.2, sweat=True),   # forced smile
    'warm':     dict(br=0.02, bt=0.1, es=1.0, lid=0.25, mouth='smile', blush=0.5),
    'shy':      dict(br=0.03, bt=0.45, es=0.95, lid=0.2, mouth='shy', blush=0.85),
    'surprised':dict(br=0.08, bt=0.1, es=1.18, lid=0.0, mouth='o', blush=0.3),
    'stern':    dict(br=-0.02, bt=-0.55, es=0.95, lid=0.38, mouth='frown', blush=0.0),
    'soft':     dict(br=0.03, bt=0.5, es=0.9, lid=0.3, mouth='flat', blush=0.2),
    'grumpy':   dict(br=-0.01, bt=-0.35, es=0.92, lid=0.35, mouth='wavy', blush=0.95),
    'happy':    dict(br=0.05, bt=0.15, es=1.0, lid=0.0, mouth='open_smile', blush=0.6, happy_eyes=True),
}

def lerp(a, b, t): return a + (b - a) * t

def draw_face(expr='neutral', talk=0.0, look=(0.0, 0.0), blink=0.0, kind='hero', iris=(74, 122, 184), mix=None):
    """talk 0..1 opens the mouth; look = iris offset (-1..1); blink 0..1; mix=(expr2, t) blends brows/eyes."""
    e = dict(EXPR[expr])
    if mix:
        e2 = EXPR[mix[0]]; t = mix[1]
        for k in ('br', 'bt', 'es', 'lid', 'blush'): e[k] = lerp(e[k], e2[k], t)
        if t > 0.5: e['mouth'] = e2['mouth']; e['sweat'] = e2.get('sweat'); e['happy_eyes'] = e2.get('happy_eyes')
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    # blush
    if e['blush'] > 0.02:
        a = int(150 * e['blush'])
        for sx in (-1, 1): ell(d, sx * 0.29, -0.12, 0.09, 0.05, fill=(240, 150, 140, a), outline=None)
    # eyes
    er = 0.085 * e['es']; ez = -0.01
    lid = max(e['lid'], blink)
    for sx in (-1, 1):
        cx = sx * 0.17
        if e.get('happy_eyes') or lid > 0.92:
            # closed / happy eyes: an arc
            h = 0.045 if e.get('happy_eyes') else -0.01
            poly_line(d, arc_pts(cx, ez - 0.01, er * 1.9, -h if e.get('happy_eyes') else 0.012, n=12), width=LW + 2)
            continue
        ell(d, cx, ez, er, er, fill=(250, 246, 238, 255), outline=INK, width=LW - 3)
        ir = er * 0.65 * 0.62 / 0.65 * 1.0
        ix = cx + look[0] * er * 0.32; iz = ez + look[1] * er * 0.3
        ell(d, ix, iz, er * 0.62, er * 0.62, fill=iris + (255,), outline=None)
        ell(d, ix, iz, er * 0.33, er * 0.33, fill=(30, 22, 18, 255), outline=None)
        ell(d, ix + er * 0.25, iz + er * 0.28, er * 0.15, er * 0.15, fill=(255, 255, 255, 255), outline=None)
        if lid > 0.02:   # upper lid: skin-coloured cap + lid line
            top = ez + er; cut = ez + er - 2 * er * lid
            x0, y0 = P(cx - er - 0.01, top + 0.02); x1, y1 = P(cx + er + 0.01, cut)
            d.rectangle([x0, y0, x1, y1], fill=(243, 228, 197, 255))
            poly_line(d, [(cx - er * 1.02, cut), (cx + er * 1.02, cut)], width=LW - 2)
            ell(d, cx, ez, er, er, fill=None, outline=INK, width=LW - 3)
    # brows
    bz = 0.12 + e['br']
    for sx in (-1, 1):
        cx = sx * 0.17; inner = cx - sx * 0.07; outer = cx + sx * 0.07
        tilt = e['bt'] * 0.06
        if kind == 'boss':   # bushy grey brows (Бр4)
            pts = [(inner, bz + tilt), (cx, bz + 0.012 + tilt * 0.4), (outer + sx * 0.01, bz - 0.005)]
            poly_line(d, pts, width=LW + 9, fill=(120, 116, 112, 255))
            poly_line(d, pts, width=4, fill=INK)
        else:                # thick level brows (Бр2)
            poly_line(d, [(inner, bz + tilt), (outer, bz - tilt * 0.2)], width=LW + 3)
    # mouth
    mz = -0.21; m = e['mouth']
    if talk > 0.08:
        w = 0.15 + 0.05 * talk if m not in ('grin',) else 0.24
        h = 0.03 + 0.09 * talk
        ell(d, 0, mz - h * 0.3, w / 2, h, fill=(70, 30, 30, 255), outline=INK, width=LW - 2)
        ell(d, 0, mz - h * 0.85, w / 3.2, h * 0.38, fill=(232, 120, 125, 255), outline=None)
        if m == 'grin':
            x0, y0 = P(-w / 2 + 0.02, mz - h * 0.3 + h * 0.95); x1, y1 = P(w / 2 - 0.02, mz - h * 0.3 + h * 0.45)
            d.rectangle([x0, y0, x1, y1], fill=(255, 255, 255, 255))
    elif m == 'grin':     # huge forced smile with teeth
        pts = arc_pts(0, mz + 0.03, 0.30, 0.10, n=20)
        q = [P(x, z) for x, z in pts]
        d.polygon(q, fill=(70, 30, 30, 255))
        x0, y0 = P(-0.13, mz + 0.03); x1, y1 = P(0.13, mz - 0.02)
        d.rectangle([x0, y0, x1, y1], fill=(255, 255, 255, 255))
        d.line(q + [q[0]], fill=INK, width=LW - 2, joint='curve')
        for tx in (-0.065, 0.0, 0.065): poly_line(d, [(tx, mz + 0.03), (tx, mz - 0.02)], width=3)
    elif m == 'smile': poly_line(d, arc_pts(0, mz + 0.02, 0.16, 0.04))
    elif m == 'open_smile':
        pts = arc_pts(0, mz + 0.03, 0.2, 0.08, n=20); q = [P(x, z) for x, z in pts]
        d.polygon(q, fill=(70, 30, 30, 255)); d.line(q + [q[0]], fill=INK, width=LW - 2, joint='curve')
    elif m == 'shy': poly_line(d, [(-0.05, mz), (-0.02, mz - 0.012), (0.01, mz - 0.004), (0.045, mz - 0.014)], width=LW - 2)
    elif m == 'frown': poly_line(d, arc_pts(0, mz - 0.03, 0.14, -0.03))
    elif m == 'wavy': poly_line(d, [(-0.07, mz - 0.01), (-0.035, mz + 0.008), (0.0, mz - 0.01), (0.035, mz + 0.008), (0.07, mz - 0.01)], width=LW - 2)
    elif m == 'o': ell(d, 0, mz - 0.01, 0.035, 0.045, fill=(70, 30, 30, 255), outline=INK, width=LW - 2)
    else: poly_line(d, [(-0.06, mz), (0.06, mz)])
    # boss moustache (О3) over the mouth
    if kind == 'boss':
        pts = [(-0.17, -0.19), (-0.12, -0.13), (-0.04, -0.12), (0.0, -0.14), (0.04, -0.12), (0.12, -0.13), (0.17, -0.19), (0.08, -0.165), (0.0, -0.175), (-0.08, -0.165)]
        q = [P(x, z) for x, z in pts]
        d.polygon(q, fill=(110, 106, 102, 255)); d.line(q + [q[0]], fill=INK, width=6, joint='curve')
    if e.get('sweat'):
        x, z = 0.34, 0.24
        q = [P(x, z + 0.07), P(x + 0.035, z - 0.005), P(x, z - 0.04), P(x - 0.035, z - 0.005)]
        d.polygon(q, fill=(140, 200, 240, 255)); d.line(q + [q[0]], fill=INK, width=5, joint='curve')
    return im

if __name__ == '__main__':
    import sys
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/faces.png'
    names = list(EXPR)
    sheet = Image.new('RGBA', (S * 5, S * 4), (243, 228, 197, 255))
    for i, n in enumerate(names):
        sheet.alpha_composite(draw_face(n, kind='hero'), ((i % 5) * S, (i // 5) * S))
    for j, n in enumerate(['stern', 'soft', 'grumpy', 'surprised', 'neutral']):
        k = len(names) + j
        sheet.alpha_composite(draw_face(n, kind='boss', iris=(120, 78, 40)), ((k % 5) * S, (k // 5) * S))
    sheet.alpha_composite(draw_face('grin', talk=0.8), (4 * S, 3 * S))
    sheet.convert('RGB').resize((S * 5 // 2, S * 4 // 2)).save(out)
