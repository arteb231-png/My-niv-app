# Обличчя-декалі стилю Б: 17 виразів (13 базових + провина, закоханість, серця, блюдця).
# Координати голови x,z ∈ [-0.5, 0.5]; декаль 1024², малюється з 2× суперсемплінгом.
import math, os
from PIL import Image, ImageDraw

INK = (0x2a, 0x1d, 0x17, 255)
WHITE = (0xfa, 0xf6, 0xee, 255)
MOUTH_IN = (0x5a, 0x20, 0x28, 255)
TONGUE = (0xf0, 0x8a, 0x90, 255)
SS, OUTS, LW = 2048, 1024, 0.022
EYE_Z, EYE_X, EYE_R = -0.02, 0.17, 0.085

PEOPLE = {
    # «Ви»: Ір4 сірі, Бр2 товсті рівні, Рт2 широкий, О5 веснянки
    'V': dict(iris=(0x7a, 0x82, 0x88), brows='Бр2', mouth='Рт2', freckles=True, skin=(0xf3, 0xe4, 0xc5)),
    # Касир: Ір1 карі, Бр4 кущисті, Рт7 з ямочками, О3 вуса
    'K': dict(iris=(0x78, 0x4e, 0x28), brows='Бр4', mouth='Рт7', moustache=(0x2a, 0x1d, 0x17), skin=(0xf3, 0xe4, 0xc5)),
    # Учений: Ір5 горіхові, Бр6 навскіс, Рт1 малий, О2 квадратні окуляри (борода — геометрією)
    # Масовка: Ір6, Бр1 тонкі, Рт1 малий
    'M': dict(iris=(0x3a, 0x2a, 0x22), brows='Бр1', mouth='Рт1', skin=(0xf3, 0xe4, 0xc5)),
    'U': dict(iris=(0x9a, 0x7a, 0x3a), brows='Бр6', mouth='Рт1', glasses='square', brow_col=(0x8e, 0x8a, 0x86), skin=(0xf3, 0xe4, 0xc5)),
    # «Селище без знаків»: тракторист (Ір1, Бр4, Рт2, вуса), жінка з коровою (Ір3 зелені, Бр1, Рт2, вії),
    # корова (великі темні очі, без рота — рот на морді геометрією), курка (дрібні очі, без рота — дзьоб геометрією)
    'T': dict(iris=(0x6a, 0x48, 0x2a), brows='Бр4', mouth='Рт2', moustache=(0x5a, 0x3a, 0x22), skin=(0xf2, 0xdf, 0xc2)),
    'Z': dict(iris=(0x5a, 0x7a, 0x4a), brows='Бр1', mouth='Рт2', lashes=True, skin=(0xf3, 0xe4, 0xc5)),
    'C': dict(iris=(0x3a, 0x2a, 0x22), brows='Бр1', mouth='Рт1', nomouth=True, lashes=True, skin=(0xf6, 0xf1, 0xe6), noblush=True),
    'H': dict(iris=(0xc0, 0x7a, 0x20), brows='Бр1', mouth='Рт1', nomouth=True, skin=(0xf6, 0xec, 0xd8), noblush=True),
}

# 17 виразів: очі (лів, прав), погляд, брови (нахил лів/прав, зсув лів/прав), рот, додатки
EXPR = {
    'neutral':  dict(eyes='half', mouth='line'),
    'smile':    dict(eyes='open', mouth='smile', bdz=0.01),
    'joy':      dict(eyes='happy', mouth='grin', bdz=0.035, tilt=-6, blush=0.8),
    'laugh':    dict(eyes='squeeze', mouth='laugh', bdz=0.04, tilt=-8, blush=0.9),
    'sly':      dict(eyes=('squint', 'open'), look=(0.3, 0), tilt=(10, -14), bdz=(-0.01, 0.05), mouth='smirk'),
    'surprise': dict(eyes='open', look=(0, 0.1), mouth='o', bdz=0.05, tilt=-8),
    'shock':    dict(eyes='dots', mouth='teeth', bdz=0.07, tilt=-10, sweat=True, lines=True),
    'fear':     dict(eyes='small', mouth='wavy', bdz=0.05, tilt=-22, sweat=True),
    'anger':    dict(eyes='squint', mouth='clench', tilt=26, bdz=-0.02, red=True, steam=True),
    'sad':      dict(eyes='sad', mouth='frown', tilt=-20, bdz=0.02, look=(0, -0.5)),
    'suspect':  dict(eyes='squint', look=(-0.6, 0), tilt=(16, -4), bdz=(-0.02, 0.03), mouth='side'),
    'tired':    dict(eyes='tired', mouth='slant', tilt=-6, bdz=-0.03),
    'sleep':    dict(eyes='closed', mouth='small_o', bdz=-0.01, zzz=True),
    'guilt':    dict(eyes='open', look=(-0.6, -0.7), tilt=-16, bdz=0.02, mouth='bite', blush=0.6, sweat=True),
    'love':     dict(eyes='dreamy', look=(0.3, 0.3), tilt=-10, bdz=0.03, mouth='smile', blush=1.0),
    'hearts':   dict(eyes='heart', mouth='grin', bdz=0.04, tilt=-8, blush=1.0),
    'saucer':   dict(eyes='saucer', mouth='o', bdz=0.07, tilt=-10),
}
NAMES_UA = {'neutral': 'нейтральна', 'smile': 'усмішка', 'joy': 'радість', 'laugh': 'регіт', 'sly': 'хитрість',
            'surprise': 'подив', 'shock': 'шок', 'fear': 'страх', 'anger': 'гнів', 'sad': 'смуток',
            'suspect': 'підозра', 'tired': 'втома', 'sleep': 'сон', 'guilt': 'провина', 'love': 'закоханість',
            'hearts': 'очі-серця', 'saucer': 'очі-блюдця'}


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
    d.line(pp, fill=col, width=max(1, int(L(w))), joint='curve')
    r = L(w) / 2
    for p in (pp[0], pp[-1]):
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=col)


def arc(cx, cz, rx, rz, a0, a1, n=24):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             cz + rz * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def poly(d, pts, fill=None, outline=None, w=LW):
    d.polygon([P(*p) for p in pts], fill=fill)
    if outline:
        line(d, list(pts) + [pts[0]], w=w, col=outline)


def heart(cx, cz, s, n=60):
    out = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        out.append((cx + x * s / 32, cz + y * s / 32 + s * 0.05))
    return out


def pair(v):
    return v if isinstance(v, tuple) and len(v) == 2 and not isinstance(v[0], (int, float)) or (isinstance(v, tuple) and len(v) == 2 and isinstance(v[0], str)) else (v, v)


def eye(d, cfg, side, kind, look):
    ex, ez = side * EYE_X, EYE_Z
    lx, lz = look
    skin = cfg['skin'] + (255,)
    if kind in ('open', 'half', 'dots', 'small', 'saucer', 'tired', 'dreamy', 'squint'):
        r = EYE_R * (1.28 if kind == 'saucer' else 1.0)
        circle(d, ex, ez, r, fill=WHITE)
        ir = r * {'saucer': 0.5, 'dots': 0.0, 'small': 0.38}.get(kind, 0.65)
        off = r - max(ir, 0.02) - 0.008
        ix, iz = ex + lx * off, ez + lz * off
        if kind == 'dots':
            circle(d, ix, iz, 0.016, fill=INK)
        else:
            circle(d, ix, iz, ir, fill=cfg['iris'] + (255,))
            circle(d, ix, iz, ir * 0.54, fill=INK)
            circle(d, ix + ir * 0.38, iz + ir * 0.42, max(0.008, ir * 0.26), fill=WHITE)
            if kind == 'saucer':
                circle(d, ix - ir * 0.35, iz - ir * 0.4, ir * 0.13, fill=WHITE)
        lid = {'half': 0.15, 'tired': 0.3, 'dreamy': 0.35, 'squint': 0.45}.get(kind)
        if lid is not None:
            cz = ez + r - (2 * r) * lid - 0.01
            cz = ez + r * (1 - 2 * lid)
            top = [(ex - r - 0.012, cz)] + arc(ex, ez, r + 0.012, r + 0.012, 180, 0, 30) + [(ex + r + 0.012, cz)]
            poly(d, top, fill=skin)
            if kind == 'squint':
                bot = [(ex - r - 0.012, ez - r * 0.55)] + arc(ex, ez, r + 0.012, r + 0.012, 180, 360, 30) + [(ex + r + 0.012, ez - r * 0.55)]
                poly(d, bot, fill=skin)
                line(d, [(ex - r * 0.8, ez - r * 0.55), (ex + r * 0.8, ez - r * 0.55)], w=LW * 0.8)
            hw = math.sqrt(max(0.0, r * r - (cz - ez) ** 2))
            line(d, [(ex - hw, cz), (ex + hw, cz)], w=LW * 1.1)
        if lid is None or kind in ('half', 'tired', 'dreamy'):
            if lid is None:
                circle(d, ex, ez, r, outline=INK, w=LW)
            else:
                cz = ez + r * (1 - 2 * lid)
                a0 = math.degrees(math.asin(max(-1, min(1, (cz - ez) / r))))
                line(d, arc(ex, ez, r, r, a0, -180 - a0, 40), w=LW)
        else:
            cz_t = ez + r * (1 - 2 * 0.45)
            a0 = math.degrees(math.asin((cz_t - ez) / r))
            a1 = math.degrees(math.asin(-0.55))
            line(d, arc(ex, ez, r, r, a1, -180 - a1, 30)[0:1] + arc(ex, ez, r, r, -180 - a0, -180 - a1, 10), w=LW)
            line(d, arc(ex, ez, r, r, a0, a1, 10), w=LW)
        if kind == 'tired':
            line(d, arc(ex, ez - r - 0.02, r * 0.7, 0.025, 200, 340, 12), w=LW * 0.6)
    elif kind == 'closed':
        line(d, arc(ex, ez + 0.01, EYE_R * 0.9, EYE_R * 0.35, 200, 340))
    elif kind == 'happy':
        line(d, arc(ex, ez - 0.03, EYE_R * 0.95, EYE_R * 0.8, 20, 160), w=LW * 1.2)
    elif kind == 'squeeze':
        s = side
        line(d, [(ex - s * 0.07, ez + 0.05), (ex + s * 0.05, ez), (ex - s * 0.07, ez - 0.05)], w=LW * 1.2)
    elif kind == 'sad':
        line(d, arc(ex, ez + 0.03, EYE_R * 0.9, EYE_R * 0.7, 200, 340), w=LW * 1.2)
    elif kind == 'heart':
        poly(d, heart(ex, ez, 0.2), fill=(0xd8, 0x40, 0x3a, 255), outline=INK, w=LW * 0.8)
        circle(d, ex + 0.03, ez + 0.035, 0.016, fill=WHITE)


def brow(d, cfg, side, tilt, dz):
    bx, bz = side * EYE_X, EYE_Z + 0.15 + dz
    col = cfg.get('brow_col', (0x2a, 0x1d, 0x17)) + (255,)
    st = cfg['brows']
    if st == 'Бр6':
        tilt += 12
    hl = 0.07 if st != 'Бр4' else 0.08
    a = math.radians(tilt)
    inner = (bx - side * hl * math.cos(a), bz - hl * math.sin(a))
    outer = (bx + side * hl * math.cos(a), bz + hl * math.sin(a))
    if st == 'Бр4':
        # кущисті: кілька перекритих штрихів
        for k in range(5):
            u = k / 4
            p = (inner[0] + (outer[0] - inner[0]) * u, inner[1] + (outer[1] - inner[1]) * u)
            line(d, [(p[0] - side * 0.022, p[1] - 0.012), (p[0] + side * 0.01, p[1] + 0.018)], w=0.03, col=col)
    else:
        w = {'Бр2': 0.034, 'Бр6': 0.03, 'Бр1': 0.016}.get(st, 0.022)
        line(d, [inner, outer], w=w, col=col)


def mouth(d, cfg, kind):
    mz = -0.22
    base = cfg['mouth']
    wide = 1.25 if base == 'Рт2' else (0.7 if base == 'Рт1' else 1.0)
    if kind == 'line':
        line(d, [(-0.06 * wide, mz), (0.06 * wide, mz)])
    elif kind == 'smile':
        line(d, arc(0, mz + 0.03, 0.075 * wide, 0.045, 200, 340))
    elif kind in ('grin', 'laugh'):
        h = 0.085 if kind == 'grin' else 0.12
        top = mz + 0.03
        shape = [(-0.09 * wide, top)] + arc(0, top, 0.09 * wide, h, 180, 360, 30)
        poly(d, shape, fill=MOUTH_IN)
        # язик
        tg = arc(0, top - h + 0.025, 0.05 * wide, 0.03, 0, 180, 20)
        poly(d, [(p[0], max(p[1], top - h + 0.01)) for p in arc(0, top - h + 0.03, 0.05 * wide, 0.035, 0, 360, 30)], fill=TONGUE)
        if kind == 'grin':
            poly(d, [(-0.085 * wide, top), (0.085 * wide, top), (0.075 * wide, top - 0.03), (-0.075 * wide, top - 0.03)], fill=WHITE)
        poly(d, shape, outline=INK)
    elif kind == 'smirk':
        line(d, [(-0.05, mz), (0.02, mz - 0.005), (0.07, mz + 0.035)])
    elif kind == 'o':
        ellipse(d, 0, mz - 0.01, 0.032, 0.042, fill=MOUTH_IN, outline=INK, w=LW)
    elif kind == 'small_o':
        ellipse(d, 0, mz, 0.018, 0.02, fill=MOUTH_IN, outline=INK, w=LW * 0.8)
    elif kind == 'teeth':
        x0, x1, z0, z1 = -0.08, 0.08, mz - 0.035, mz + 0.035
        poly(d, [(x0, z1), (x1, z1), (x1, z0), (x0, z0)], fill=WHITE)
        line(d, [(x0, mz), (x1, mz)], w=LW * 0.6)
        for i in range(1, 6):
            x = x0 + (x1 - x0) * i / 6
            line(d, [(x, z0), (x, z1)], w=LW * 0.6)
        poly(d, [(x0, z1), (x1, z1), (x1, z0), (x0, z0)], outline=INK)
    elif kind == 'clench':
        x0, x1, z0, z1 = -0.075, 0.075, mz - 0.025, mz + 0.025
        poly(d, [(x0, z1), (x1, z1), (x1, z0), (x0, z0)], fill=WHITE)
        line(d, [(x0, mz), (x1, mz)], w=LW * 0.6)
        for i in range(1, 5):
            x = x0 + (x1 - x0) * i / 5
            line(d, [(x, z0), (x, z1)], w=LW * 0.6)
        poly(d, [(x0, z1), (x1, z1), (x1, z0), (x0, z0)], outline=INK)
    elif kind == 'wavy':
        line(d, [(-0.07 + 0.14 * i / 20, mz + 0.014 * math.sin(i / 20 * 4 * math.pi)) for i in range(21)])
    elif kind == 'frown':
        line(d, arc(0, mz - 0.035, 0.055, 0.03, 20, 160))
    elif kind == 'side':
        line(d, [(-0.02, mz), (0.07, mz + 0.012)])
    elif kind == 'slant':
        line(d, [(-0.055, mz + 0.01), (0.05, mz - 0.012)])
    elif kind == 'bite':
        line(d, [(-0.05, mz), (0.05, mz)])
        for x in (-0.018, 0.012):
            poly(d, [(x, mz), (x + 0.02, mz), (x + 0.01, mz - 0.02)], fill=WHITE, outline=INK, w=LW * 0.5)
    if base == 'Рт7' and kind in ('line', 'smile', 'grin', 'smirk'):
        for s in (-1, 1):
            line(d, arc(s * (0.1 * wide + 0.012), mz + 0.03, 0.012, 0.018, 120 if s < 0 else -60, 240 if s < 0 else 60, 8), w=LW * 0.6)


def extras(d, img, cfg, e):
    if e.get('red'):
        ov = Image.new('RGBA', (SS, SS), (0, 0, 0, 0))
        ImageDraw.Draw(ov).ellipse([L(0.02), L(0.02), L(0.98), L(0.98)], fill=(0xd8, 0x40, 0x3a, 70))
        img.alpha_composite(ov)
    if e.get('sweat'):
        x, z = 0.33, 0.2
        poly(d, [(x, z + 0.06)] + arc(x, z, 0.03, 0.035, 20, -200, 16), fill=(0xbf, 0xe3, 0xf0, 255), outline=INK, w=LW * 0.6)
    if e.get('lines'):
        for a in (40, 60, 120, 140):
            ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
            line(d, [(ca * 0.36, sa * 0.36 - 0.02), (ca * 0.44, sa * 0.44 - 0.02)], w=LW * 0.7)
    if e.get('steam'):
        for s in (-1, 1):
            line(d, [(s * 0.3 + 0.02 * math.sin(i), 0.28 + i * 0.012) for i in range(10)], w=LW * 0.7, col=(0x9a, 0x92, 0x8a, 255))
    if e.get('zzz'):
        for k, (x, z, s) in enumerate(((0.26, 0.3, 0.04), (0.34, 0.38, 0.03))):
            line(d, [(x - s, z + s), (x + s, z + s), (x - s, z - s), (x + s, z - s)], w=LW * 0.7)


def face_png(cache_dir, who, expr='neutral', look=None, blink=0, talk=None):
    """blink: 0 відкриті, 1 напівприкриті, 2 закриті. talk: форма рота для синхрону (A/O/E/M) або None."""
    key = f"{who}_{expr}_{look}_{blink}_{talk}".replace(' ', '')
    path = os.path.join(cache_dir, key + '.png')
    if os.path.exists(path):
        return path
    cfg = PEOPLE[who]
    e = dict(EXPR[expr])
    img = Image.new('RGBA', (SS, SS), (0, 0, 0, 0))
    blush = e.get('blush', 0.35)
    bl = Image.new('RGBA', (SS, SS), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bl)
    for s in (-1, 1):
        ellipse(bd, s * 0.27, -0.13, 0.075, 0.042, fill=(0xf0, 0xaa, 0xa0, int(255 * min(1, 0.55 * blush + 0.1))))
    if not cfg.get('noblush') or blush > 0.5:
        img.alpha_composite(bl)
    d = ImageDraw.Draw(img)
    if cfg.get('freckles'):
        for s in (-1, 1):
            for fx, fz in ((0.24, -0.09), (0.29, -0.1), (0.265, -0.065), (0.31, -0.07)):
                circle(d, s * fx, fz, 0.009, fill=(0xc8, 0x86, 0x5a, 255))
    eyes = e['eyes'] if isinstance(e['eyes'], tuple) else (e['eyes'], e['eyes'])
    lk = look if look is not None else e.get('look', (0, 0))
    tilt = e.get('tilt', 0); tilt = tilt if isinstance(tilt, tuple) else (tilt, tilt)
    bdz = e.get('bdz', 0); bdz = bdz if isinstance(bdz, tuple) else (bdz, bdz)
    for i, s in enumerate((-1, 1)):
        k = eyes[i]
        if blink == 2 and k not in ('closed', 'happy', 'squeeze', 'sad', 'heart'):
            k = 'closed'
        elif blink == 1 and k in ('open', 'dots', 'small', 'saucer'):
            k = 'tired' if k != 'saucer' else 'half'
        eye(d, cfg, s, k, lk)
        if cfg.get('lashes') and k not in ('closed', 'happy', 'squeeze', 'heart'):
            ex = s * EYE_X
            for j, (ax, az, bx, bz) in enumerate(((0.06, 0.07, 0.1, 0.105), (0.08, 0.045, 0.125, 0.07))):
                line(d, [(ex + s * ax, EYE_Z + az), (ex + s * bx, EYE_Z + bz)], w=LW * 0.75)
        brow(d, cfg, s, tilt[i], bdz[i])
    m = e['mouth'] if talk is None else {'A': 'grin', 'O': 'o', 'E': 'teeth', 'M': 'line'}[talk]
    if cfg.get('nomouth'):
        pass
    elif cfg.get('moustache'):
        mouth(d, cfg, m)
        col = cfg['moustache'] + (255,)
        for s in (-1, 1):
            poly(d, [(0, -0.125), (s * 0.06, -0.11), (s * 0.13, -0.145), (s * 0.12, -0.175), (s * 0.05, -0.155), (0, -0.16)], fill=col)
        line(d, [(0, -0.13), (0, -0.155)], w=LW * 0.5, col=(0x4a, 0x3a, 0x30, 255))
    else:
        mouth(d, cfg, m)
    extras(d, img, cfg, e)
    g = cfg.get('glasses')
    if g == 'square':
        for s in (-1, 1):
            x0, x1 = s * EYE_X - 0.12, s * EYE_X + 0.12
            pts = [(x0, EYE_Z + 0.1), (x1, EYE_Z + 0.1), (x1, EYE_Z - 0.1), (x0, EYE_Z - 0.1)]
            poly(d, pts, outline=INK, w=0.017)
        line(d, [(-0.05, EYE_Z + 0.04), (0.05, EYE_Z + 0.04)], w=0.017)
    img = img.resize((OUTS, OUTS), Image.LANCZOS)
    img.save(path)
    return path


def expression_sheet(out_png, who, cache_dir, label_font=None):
    from PIL import ImageFont
    cfg = PEOPLE[who]
    cell = 220
    cols = 6
    keys = list(EXPR)
    rows = (len(keys) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * cell, rows * (cell + 34)), (0xee, 0xe8, 0xdc))
    font = ImageFont.truetype(label_font, 22) if label_font else ImageFont.load_default()
    for i, k in enumerate(keys):
        p = face_png(cache_dir, who, k)
        head = Image.new('RGBA', (OUTS, OUTS), (0, 0, 0, 0))
        hd = ImageDraw.Draw(head)
        hd.ellipse([8, 8, OUTS - 8, OUTS - 8], fill=cfg['skin'] + (255,), outline=INK, width=26)
        dec = Image.open(p)
        mask = Image.new('L', (OUTS, OUTS), 0)
        ImageDraw.Draw(mask).ellipse([20, 20, OUTS - 20, OUTS - 20], fill=255)
        head.paste(dec, (0, 0), Image.composite(dec.split()[3], Image.new('L', (OUTS, OUTS), 0), mask))
        hd.ellipse([8, 8, OUTS - 8, OUTS - 8], outline=INK, width=26)
        t = head.resize((cell - 20, cell - 20), Image.LANCZOS)
        x, y = (i % cols) * cell, (i // cols) * (cell + 34)
        sheet.paste(t, (x + 10, y + 6), t)
        ImageDraw.Draw(sheet).text((x + cell // 2, y + cell + 12), f"{i + 1}. {NAMES_UA[k]}", fill=(0x2a, 0x1d, 0x17), font=font, anchor='mm')
    sheet.save(out_png)


if __name__ == '__main__':
    import sys
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for w in PEOPLE:
        expression_sheet(os.path.join(out, f'vyrazy_{w}.png'), w, out, '/usr/share/fonts/opentype/inter/Inter-Bold.otf')
