# Обличчя-декалі (PIL) для стилю Б. Координати голови: x,z у [-0.5, 0.5].
import math, os
from PIL import Image, ImageDraw

INK = (0x2a, 0x1d, 0x17, 255)
SKIN = (0xf3, 0xe4, 0xc5, 255)
WHITE = (0xfa, 0xf6, 0xee, 255)
SS = 2048          # суперсемплінг
OUTS = 1024
LW = 0.022         # внутрішня лінія ~60 % контуру

PEOPLE = {
    'A': dict(iris=(0x4a, 0x7a, 0xb8), brows='Бр2', mouth='Рт4', glasses=True, lashes=False, freckles=False),
    'B': dict(iris=(0x4f, 0x8a, 0x4a), brows='Бр3', mouth='Рт3', glasses=False, lashes=True, freckles=True),
}

EYE_Z = -0.02
EYE_X = 0.17
EYE_R = 0.085


def P(x, z):
    return ((x + 0.5) * SS, (0.5 - z) * SS)


def L(v):
    return v * SS


def circle(d, x, z, r, fill=None, outline=None, w=0):
    cx, cy = P(x, z)
    d.ellipse([cx - L(r), cy - L(r), cx + L(r), cy + L(r)], fill=fill, outline=outline, width=int(L(w)) if w else 0)


def ellipse(d, x, z, rx, rz, fill=None, outline=None, w=0):
    cx, cy = P(x, z)
    d.ellipse([cx - L(rx), cy - L(rz), cx + L(rx), cy + L(rz)], fill=fill, outline=outline, width=int(L(w)) if w else 0)


def line(d, pts, w=LW, col=INK):
    pp = [P(*p) for p in pts]
    d.line(pp, fill=col, width=int(L(w)), joint='curve')
    for p in (pp[0], pp[-1]):
        r = L(w) / 2
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=col)


def arc_pts(cx, cz, rx, rz, a0, a1, n=24):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             cz + rz * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def heart_poly(cx, cz, s, n=60):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append(P(cx + x * s / 32, cz + y * s / 32 + s * 0.05))
    return pts


def draw_eye(d, who, side, eyes, look):
    cfg = PEOPLE[who]
    ex = side * EYE_X
    ez = EYE_Z
    lx, lz = look
    if eyes in ('open', 'half', 'saucer'):
        r = EYE_R * (1.28 if eyes == 'saucer' else 1.0)
        circle(d, ex, ez, r, fill=WHITE)
        ir = r * (0.5 if eyes == 'saucer' else 0.65) / 1.0
        off = r - ir - 0.006
        ix, iz = ex + lx * off, ez + lz * off
        circle(d, ix, iz, ir, fill=cfg['iris'] + (255,))
        circle(d, ix, iz, ir * (0.35 / 0.65) if eyes != 'saucer' else ir * 0.45, fill=INK)
        circle(d, ix + ir * 0.38, iz + ir * 0.42, ir * 0.26, fill=WHITE)
        if eyes == 'saucer':
            circle(d, ix - ir * 0.35, iz - ir * 0.4, ir * 0.13, fill=WHITE)
        if eyes == 'half':
            # верхня повіка опущена
            cz = ez + r * 0.05
            poly = [P(ex - r - 0.01, cz)] + [P(*p) for p in arc_pts(ex, ez, r + 0.01, r + 0.01, 180, 0, 30)] + [P(ex + r + 0.01, cz)]
            d.polygon(poly, fill=SKIN)
            line(d, [(ex - r * 0.98, cz), (ex + r * 0.98, cz)])
        circle(d, ex, ez, r, outline=INK, w=LW)
        if cfg['lashes']:
            for k, a in enumerate((60, 40, 20) if side > 0 else (120, 140, 160)):
                ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
                line(d, [(ex + ca * r, ez + sa * r), (ex + ca * (r + 0.045), ez + sa * (r + 0.045))], w=LW * 0.8)
    elif eyes == 'blink':
        line(d, arc_pts(ex, ez + 0.01, EYE_R * 0.95, EYE_R * 0.45, 200, 340))
    elif eyes == 'happy':
        line(d, arc_pts(ex, ez - 0.03, EYE_R * 0.95, EYE_R * 0.8, 20, 160), w=LW * 1.2)
    elif eyes == 'heart':
        d.polygon(heart_poly(ex, ez, 0.2), fill=(0xd8, 0x40, 0x3a, 255), outline=INK, width=int(L(LW * 0.8)))
        circle(d, ex + 0.03, ez + 0.035, 0.016, fill=WHITE)


def draw_brow(d, who, side, tilt, dz):
    cfg = PEOPLE[who]
    bx = side * EYE_X
    bz = EYE_Z + 0.15 + dz
    hl = 0.065
    a = math.radians(tilt)
    # внутрішній кінець (до центру) опускається при tilt>0
    inner = (bx - side * hl * math.cos(a), bz - hl * math.sin(a))
    outer = (bx + side * hl * math.cos(a), bz + hl * math.sin(a))
    if cfg['brows'] == 'Бр2':
        line(d, [inner, outer], w=0.034)
    else:
        mid = ((inner[0] + outer[0]) / 2, (inner[1] + outer[1]) / 2 + 0.022)
        pts = []
        for i in range(13):
            u = i / 12
            x = (1 - u) ** 2 * inner[0] + 2 * u * (1 - u) * mid[0] + u * u * outer[0]
            z = (1 - u) ** 2 * inner[1] + 2 * u * (1 - u) * mid[1] + u * u * outer[1]
            pts.append((x, z))
        line(d, pts, w=0.02)


def draw_mouth(d, who, mouth):
    cfg = PEOPLE[who]
    mz = -0.22
    if mouth == 'neutral':
        if cfg['mouth'] == 'Рт4':
            line(d, [(-0.075, mz + 0.012), (-0.055, mz), (0.055, mz), (0.075, mz + 0.012)])
        else:
            ellipse(d, 0, mz, 0.055, 0.022, fill=(0xd8, 0x70, 0x6a, 255), outline=INK, w=LW * 0.7)
            line(d, [(-0.05, mz), (0.05, mz)], w=LW * 0.6)
    elif mouth == 'smile':
        line(d, arc_pts(0, mz + 0.03, 0.08, 0.045, 200, 340))
        if cfg['mouth'] == 'Рт3':
            ellipse(d, 0, mz - 0.006, 0.03, 0.012, fill=(0xd8, 0x70, 0x6a, 255))
    elif mouth == 'frown':
        line(d, arc_pts(0, mz - 0.03, 0.06, 0.03, 20, 160))
    elif mouth == 'o':
        ellipse(d, 0, mz - 0.01, 0.032, 0.042, fill=(0x5a, 0x20, 0x28, 255), outline=INK, w=LW)
    elif mouth == 'open':
        top = mz + 0.025
        poly = [P(-0.085, top)] + [P(*p) for p in arc_pts(0, top, 0.085, 0.085, 180, 360, 30)]
        d.polygon(poly, fill=(0x5a, 0x20, 0x28, 255))
        # язик
        tong = [P(*p) for p in arc_pts(0, top - 0.075, 0.05, 0.03, 0, 360, 30)]
        mask = Image.new('L', d.im.size if hasattr(d, 'im') else (SS, SS), 0)
        md = ImageDraw.Draw(mask)
        md.polygon(poly, fill=255)
        tl = Image.new('RGBA', (SS, SS), (0, 0, 0, 0))
        ImageDraw.Draw(tl).polygon(tong, fill=(0xf0, 0x8a, 0x90, 255))
        d._img_ref.paste(tl, (0, 0), Image.composite(tl, Image.new('RGBA', (SS, SS)), mask).split()[3])
        d.polygon(poly, outline=INK, width=int(L(LW)))
    elif mouth == 'wavy':
        pts = [(-0.07 + 0.14 * i / 20, mz + 0.012 * math.sin(i / 20 * 3 * math.pi)) for i in range(21)]
        line(d, pts)


def face_png(cache_dir, who, eyes='open', look=(0, 0), tilt=0, dz=0, mouth='neutral', blush=0.35):
    key = f"{who}_{eyes}_{look[0]:.2f}_{look[1]:.2f}_{tilt:.0f}_{dz:.3f}_{mouth}_{blush:.2f}"
    path = os.path.join(cache_dir, key + '.png')
    if os.path.exists(path):
        return path
    cfg = PEOPLE[who]
    img = Image.new('RGBA', (SS, SS), (0, 0, 0, 0))
    # рум'янець окремим шаром із прозорістю
    if blush > 0:
        bl = Image.new('RGBA', (SS, SS), (0, 0, 0, 0))
        bd = ImageDraw.Draw(bl)
        for s in (-1, 1):
            ellipse(bd, s * 0.27, -0.13, 0.075, 0.042, fill=(0xf0, 0xaa, 0xa0, int(255 * min(1, 0.55 * blush + 0.1))))
        img = Image.alpha_composite(img, bl)
    d = ImageDraw.Draw(img)
    d._img_ref = img
    if cfg['freckles']:
        for s in (-1, 1):
            for fx, fz in ((0.24, -0.09), (0.29, -0.1), (0.265, -0.065)):
                circle(d, s * fx, fz, 0.009, fill=(0xc8, 0x86, 0x5a, 255))
    for s in (-1, 1):
        draw_eye(d, who, s, eyes, look)
        draw_brow(d, who, s, tilt, dz)
    draw_mouth(d, who, mouth)
    if cfg['glasses']:
        for s in (-1, 1):
            circle(d, s * EYE_X, EYE_Z, 0.135, outline=INK, w=0.016)
        line(d, arc_pts(0, EYE_Z + 0.0, 0.04, 0.03, 30, 150), w=0.016)
    img = img.resize((OUTS, OUTS), Image.LANCZOS)
    img.save(path)
    return path


if __name__ == '__main__':
    import sys
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    demo = [('A', 'open', (0, 0), 0, 0, 'neutral', .35), ('A', 'open', (-.6, -.7), 14, 0, 'frown', .35),
            ('A', 'saucer', (.5, 0), -10, .04, 'o', .35), ('A', 'heart', (0, 0), -8, .02, 'open', 1),
            ('A', 'happy', (0, 0), 0, 0, 'open', .6), ('B', 'open', (-.6, 0), 0, 0, 'smile', .35),
            ('B', 'half', (-.5, -.3), -6, 0, 'wavy', 1), ('B', 'happy', (0, 0), 0, 0, 'open', .6)]
    tiles = []
    for a in demo:
        p = face_png(out, *a)
        bg = Image.new('RGBA', (OUTS, OUTS), SKIN)
        tiles.append(Image.alpha_composite(bg, Image.open(p)).resize((256, 256)))
    sheet = Image.new('RGBA', (256 * 4, 512))
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % 4) * 256, (i // 4) * 256))
    sheet.save(os.path.join(out, '_sheet.png'))
