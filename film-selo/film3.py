# «Селище без знаків»: 9:16, 30 fps, ≈56,7 с. Стиль Б («печиво»).
# OUT=dir RX=1080 RY=1920 SPP=6 FRAMES=0-1700 /tmp/bv/bin/python film3.py
import os, sys, math, json, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'film-popcorn'))
sys.path.insert(0, HERE)
from lib import *  # noqa  (скидає сцену)
import chars
from chars import text_card, rbox_bm, cone_bm, proc_stripes, proc_ztone, proc_check
import faces2
import chars_selo as cs
from PIL import Image, ImageDraw, ImageFont
import numpy as np
from mathutils import Quaternion, Matrix

OUT = os.environ.get('OUT', '/tmp/film3')
RX = int(os.environ.get('RX', 1080)); RY = int(os.environ.get('RY', 1920))
SPP = int(os.environ.get('SPP', 6))
FPS = 30
FD = os.path.join(OUT, '_faces'); os.makedirs(FD, exist_ok=True)
os.makedirs(OUT, exist_ok=True)

WORDS = json.load(open(os.path.join(HERE, 'audio', 'words.json')))['words']
END_T = WORDS[-1]['end'] + 0.2
NFR = int(math.ceil(END_T * FPS))


def norm(s):
    return s.strip('«»,.!?:—…').lower()


def cue(word, n=1):
    k = 0
    for w in WORDS:
        if norm(w['text']) == word.lower():
            k += 1
            if k == n:
                return w['start']
    raise KeyError(word)


def cue_end(word, n=1):
    k = 0
    for w in WORDS:
        if norm(w['text']) == word.lower():
            k += 1
            if k == n:
                return w['end']
    raise KeyError(word)


# ---------------------------------------------------------------- утиліти часу
def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def ease(u):
    u = clamp(u)
    return u * u * (3 - 2 * u)


def seg(t, t0, t1):
    return ease((t - t0) / max(1e-6, (t1 - t0)))


def lin_seg(t, t0, t1):
    return clamp((t - t0) / max(1e-6, (t1 - t0)))


def lerp(a, b, u):
    if isinstance(a, (tuple, list)):
        return tuple(lerp(x, y, u) for x, y in zip(a, b))
    return a + (b - a) * u


def hop(t, t0, t1, h):
    if t0 <= t <= t1:
        u = (t - t0) / (t1 - t0)
        return 4 * h * u * (1 - u)
    return 0.0


def pop(t, t0, dur=0.22):
    if t < t0:
        return 0.0
    u = (t - t0) / dur
    if u >= 1:
        return 1.0
    return math.sin(u * math.pi * 0.5) * (1 + 0.12 * math.sin(u * math.pi))


def bounce(t, t0, amt=0.15, dur=0.35):
    if t0 <= t <= t0 + dur:
        u = (t - t0) / dur
        return 1 + amt * math.sin(u * math.pi) * (1 - u)
    return 1.0


def parabola(p0, p1, h, u):
    u = clamp(u)
    return (lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u) + 4 * h * u * (1 - u))


def path_pt(P, ts, t):
    """Кусково-лінійний шлях з ease на кожному відрізку: P — точки, ts — часи."""
    if t <= ts[0]:
        return P[0], 0
    for i in range(len(ts) - 1):
        if t < ts[i + 1]:
            return lerp(P[i], P[i + 1], seg(t, ts[i], ts[i + 1])), i
    return P[-1], len(ts) - 1


SFX = []


def sfx(name, t, gain=0.0):
    SFX.append((name, round(t, 3), gain))


def at(t, t0):
    """Чи цей кадр — перший після моменту t0."""
    return t0 <= t < t0 + 1.0 / FPS


C_HIDE = C_ENV


def box(name, sx, sy, sz, hexcol, loc, c=None, r=0.0, parent=None, **kw):
    bm = rbox_bm(sx, sy, sz, r) if r else rbox_bm(sx, sy, sz, 0.001)
    return mesh_obj(name, bm, c or C_ENV, mat(name + '_m', hexcol, **kw), parent=parent, loc=loc)


def emis(name, hexcol, strength):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(hexcol)
    b.inputs['Emission Color'].default_value = lin(hexcol)
    b.inputs['Emission Strength'].default_value = strength
    return m


def hide(obj, h):
    obj.hide_render = h
    for c in obj.children_recursive:
        c.hide_render = h


def decal_plane(name, w, h, img_path, parent, loc, c=None, emit=0.0):
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in ((-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2))]
    f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new()
    for lp, tt in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        lp[uv].uv = tt
    m = bpy.data.materials.new(name + '_m')
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    img = node(nt, 'ShaderNodeTexImage')
    img.image = bpy.data.images.load(img_path)
    nt.links.new(img.outputs['Color'], b.inputs['Base Color'])
    nt.links.new(img.outputs['Alpha'], b.inputs['Alpha'])
    b.inputs['Roughness'].default_value = 0.7
    if emit:
        nt.links.new(img.outputs['Color'], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = emit
    o = mesh_obj(name, bm, c or C_NO, m, smooth=False, parent=parent, loc=loc)
    return o, img


def prism_bm(w, d, h):
    """Двосхилий дах: трикутна призма вздовж Y, основа на z=0."""
    bm = bmesh.new()
    a = [bm.verts.new(p) for p in ((-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (0, -d / 2, h))]
    b = [bm.verts.new(p) for p in ((-w / 2, d / 2, 0), (w / 2, d / 2, 0), (0, d / 2, h))]
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


INK = (0x2a, 0x1d, 0x17, 255)
CREAM = (0xfa, 0xf6, 0xee, 255)
FONT_B = chars.FONT


def png(name, W, H, draw):
    path = os.path.join(FD, f'{name}.png')
    if not os.path.exists(path):
        im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        draw(ImageDraw.Draw(im), im)
        im.save(path)
    return path


def font(sz):
    return ImageFont.truetype(FONT_B, sz)


# ---------------------------------------------------------------- малюнки знаків
def sign_img(kind):
    def dr(d, im):
        W = 512
        if kind == 'stop':
            pts = [(256 + 240 * math.cos(math.pi / 8 + k * math.pi / 4), 256 + 240 * math.sin(math.pi / 8 + k * math.pi / 4)) for k in range(8)]
            d.polygon(pts, fill=(0xd8, 0x40, 0x3a, 255), outline=INK, width=14)
            d.text((256, 262), 'STOP', fill=CREAM, font=font(150), anchor='mm')
        elif kind == 'give':
            d.polygon([(256, 470), (24, 50), (488, 50)], fill=CREAM, outline=(0xd8, 0x40, 0x3a, 255), width=48)
            d.polygon([(256, 470), (24, 50), (488, 50)], outline=INK, width=10)
        elif kind == 'noentry':
            d.ellipse([16, 16, 496, 496], fill=(0xd8, 0x40, 0x3a, 255), outline=INK, width=14)
            d.rectangle([90, 216, 422, 296], fill=CREAM)
        elif kind == 'limit':
            d.ellipse([16, 16, 496, 496], fill=CREAM, outline=(0xd8, 0x40, 0x3a, 255), width=56)
            d.ellipse([16, 16, 496, 496], outline=INK, width=12)
            d.text((256, 262), '30', fill=INK, font=font(210), anchor='mm')
        elif kind == 'arrow':
            d.ellipse([16, 16, 496, 496], fill=(0x3a, 0x6a, 0xb8, 255), outline=INK, width=14)
            d.polygon([(256, 90), (380, 240), (300, 240), (300, 420), (212, 420), (212, 240), (132, 240)], fill=CREAM)
        elif kind == 'zebra':
            d.rounded_rectangle([20, 20, 492, 492], 40, fill=(0x3a, 0x6a, 0xb8, 255), outline=INK, width=14)
            d.polygon([(256, 70), (450, 420), (62, 420)], fill=CREAM)
            d.ellipse([228, 170, 284, 226], fill=INK)
            d.line([(256, 230), (236, 330), (206, 390)], fill=INK, width=22)
            d.line([(240, 320), (290, 390)], fill=INK, width=22)
        elif kind == 'q':
            d.ellipse([40, 40, 472, 472], fill=CREAM, outline=INK, width=16)
            d.text((256, 270), '?', fill=INK, font=font(330), anchor='mm')
        elif kind == 'note':
            ink = INK
            d.ellipse([130, 330, 260, 430], fill=ink)
            d.rectangle([232, 90, 262, 390], fill=ink)
            d.polygon([(232, 90), (400, 140), (400, 200), (262, 150)], fill=ink)
        elif kind == 'star':
            pts = []
            for k in range(8):
                r = 240 if k % 2 == 0 else 70
                a = k * math.pi / 4
                pts.append((256 + r * math.sin(a), 256 - r * math.cos(a)))
            d.polygon(pts, fill=(0xf2, 0xc2, 0x30, 255), outline=INK, width=14)
        elif kind == 'gaze':
            # пунктирна стрілка погляду: зліва направо
            for k in range(7):
                x0 = 20 + k * 62
                d.rounded_rectangle([x0, 104, x0 + 38, 152], 20, fill=(0xf2, 0xc2, 0x30, 255), outline=INK, width=8)
            d.polygon([(470, 128), (400, 60), (400, 196)], fill=(0xf2, 0xc2, 0x30, 255), outline=INK, width=8)
        elif kind == 'cross':
            d.line([(40, 40), (472, 472)], fill=(0xd8, 0x40, 0x3a, 255), width=60)
            d.line([(472, 40), (40, 472)], fill=(0xd8, 0x40, 0x3a, 255), width=60)
        elif kind == 'drop':
            d.polygon([(256, 40), (380, 300), (132, 300)], fill=(0x9f, 0xd8, 0xf0, 255))
            d.ellipse([132, 200, 380, 448], fill=(0x9f, 0xd8, 0xf0, 255), outline=INK, width=12)
            d.line([(256, 40), (132, 300)], fill=INK, width=12)
            d.line([(256, 40), (380, 300)], fill=INK, width=12)
    H = 256 if kind == 'gaze' else 512
    return png('sign_' + kind, 512, H, dr)


# ================================================================= ПЛОЩА
SKY = '#bcd8ec'
cob = mat('cobble', '#cdbb9c', rough=0.95, edge=None, proc=proc_check(2.4, 0.07, k=0.86))
FLOOR = mesh_obj('floor', rbox_bm(70, 70, 0.1, 0.0), C_ENV, cob, loc=(0, 8, -0.05))
# сліди зафарбованої розмітки: блідіші плями «зебри» та лінії
ghost = mat('ghost', '#d9cbb0', rough=0.95, edge=None)
for i in range(6):
    mesh_obj(f'ghost_z{i}', rbox_bm(0.45, 2.2, 0.012, 0.0), C_ENV, ghost, loc=(-1.6 + i * 0.64, -2.6, 0.006))
for i in range(5):
    mesh_obj(f'ghost_l{i}', rbox_bm(0.14, 1.3, 0.012, 0.0), C_ENV, ghost, loc=(0.0, 5.5 + i * 2.2, 0.006))
paint = mat('paintover', '#bfae90', rough=0.95, edge=None)
for i in range(6):
    mesh_obj(f'paint_z{i}', rbox_bm(0.5, 0.5 + 0.3 * (i % 3), 0.014, 0.0), C_ENV, paint, loc=(-1.6 + i * 0.64, -2.6 + 0.2 * ((i * 7) % 3 - 1), 0.007))

HOUSE_COLS = ['#f2d8a8', '#e8b8a0', '#c8d8b8', '#f6f1e6', '#b8c8e0', '#f0c8c8']
win_m = mat('win', '#8fb8d8', rough=0.15, spec=0.7, emit=0.15)
frame_m = mat('winframe', '#faf6ee', edge=0.2)
roof_m = mat('roof', '#a8483a', edge=0.5, dark=0.7, proc=chars.proc_lines(2, 6, 0.08, k=0.8))
door_m = mat('door', '#7a5230', edge=0.3, proc=chars.proc_lines(0, 8, 0.06, k=0.85))


def house(name, x, y, w, h, col, rot=0.0, nwin=2, door=True, d=3.0):
    g = empty(name, None, (x, y, 0))
    g.rotation_euler = (0, 0, math.radians(rot))
    mesh_obj(name + '_wall', rbox_bm(w, d, h, 0.04), C_ENV, mat(name + '_wm', col, edge=None, rough=0.9), parent=g, loc=(0, 0, h / 2))
    rf = mesh_obj(name + '_roof', prism_bm(w + 0.5, d + 0.4, 1.6), C_ENV, roof_m, parent=g, loc=(0, 0, h))
    rf.rotation_euler = (0, 0, 0)
    yf = -d / 2 - 0.02
    xs = [(-w / 2 + w * (k + 0.5) / nwin) for k in range(nwin)]
    for k, xx in enumerate(xs):
        if door and k == nwin // 2 and nwin % 2 == 1:
            mesh_obj(f'{name}_door', rbox_bm(0.9, 0.08, 1.8, 0.03), C_ENV, door_m, parent=g, loc=(xx, yf, 0.9))
            continue
        mesh_obj(f'{name}_wf{k}', rbox_bm(0.86, 0.06, 1.0, 0.03), C_ENV, frame_m, parent=g, loc=(xx, yf, h * 0.55))
        mesh_obj(f'{name}_w{k}', rbox_bm(0.7, 0.06, 0.84, 0.02), C_ENV, win_m, parent=g, loc=(xx, yf - 0.02, h * 0.55))
    return g


# задній ряд
for i, (x, w, h) in enumerate(((-11.0, 4.2, 3.6), (-6.6, 4.0, 4.3), (-2.4, 3.8, 3.4), (3.2, 5.0, 3.8), (8.2, 4.2, 4.4), (12.4, 3.8, 3.5))):
    house(f'hb{i}', x, 13.0, w, h, HOUSE_COLS[i % 6], nwin=3 if w > 4.1 else 2, door=(i != 3))
# бічні ряди
for i, y in enumerate((-2.0, 3.0, 8.0)):
    house(f'hl{i}', -11.5, y, 4.0, 3.6 + 0.4 * (i % 2), HOUSE_COLS[(i + 2) % 6], rot=-90, nwin=2)
    house(f'hr{i}', 11.5, y, 4.0, 3.4 + 0.5 * (i % 2), HOUSE_COLS[(i + 4) % 6], rot=90, nwin=2)
# кафе (центр заднього ряду, x=3.2): маркіза і вивіска
CAFE_X, CAFE_Y = 3.2, 13.0 - 1.52
for k in range(8):
    box(f'awn{k}', 0.62, 1.1, 0.08, '#d8403a' if k % 2 == 0 else '#faf6ee', (CAFE_X - 2.17 + k * 0.62, CAFE_Y - 0.5, 2.55), edge=0.3)
mesh_obj('cafe_door', rbox_bm(1.0, 0.08, 2.0, 0.03), C_ENV, door_m, loc=(CAFE_X, CAFE_Y - 0.02, 1.0))
for s in (-1, 1):
    box(f'cafe_tab{s}', 0.8, 0.8, 0.06, '#faf6ee', (CAFE_X + s * 1.7, CAFE_Y - 1.4, 0.75), c=C_LINE, edge=0.3)
    mesh_obj(f'cafe_tabl{s}', rbox_bm(0.08, 0.08, 0.75, 0.02), C_LINE, MAT_INK, loc=(CAFE_X + s * 1.7, CAFE_Y - 1.4, 0.37))
CAFE_SIGN = empty('cafe_sign', None, (CAFE_X, CAFE_Y - 0.08, 3.25))
box('cafe_board', 3.6, 0.12, 0.75, '#3a6a4a', (0, 0.06, 0), c=C_LINE, parent=CAFE_SIGN, r=0.04, edge=0.4)
CAFE_A = text_card('cafe_a', 'КАФЕ', 3.4, 0.62, (0x3a, 0x6a, 0x4a, 255), (0xf2, 0xc2, 0x30, 255), CAFE_SIGN, (0, -0.01, 0), c=C_NO, size=0.7)
CAFE_B = text_card('cafe_b', 'СПІЛЬНИЙ ПРОСТІР', 3.4, 0.62, (0x3a, 0x6a, 0x4a, 255), (0xfa, 0xf6, 0xee, 255), CAFE_SIGN, (0, 0.13, 0), c=C_NO, size=0.5)
CAFE_B.rotation_euler = (0, 0, math.pi)

# дерева
leaf = mat('leaf', '#6aa84f', edge=0.5, dark=0.72, rough=0.9)
bark = mat('bark', '#7a5230', edge=0.3)
for i, (x, y, s) in enumerate(((-8.8, 10.5, 1.2), (6.2, 10.6, 1.0), (-9.2, 5.5, 1.1), (9.0, 6.0, 1.3), (-0.2, 11.4, 0.9))):
    mesh_obj(f'trunk{i}', rbox_bm(0.3 * s, 0.3 * s, 2.0 * s, 0.1), C_ENV, bark, loc=(x, y, s))
    for k, (dx, dz, r) in enumerate(((0, 2.4, 1.1), (-0.6, 2.0, 0.8), (0.6, 2.1, 0.85))):
        mesh_obj(f'leaf{i}_{k}', sphere_bm(r * s, sy=0.9, u=20, v=10), C_ENV, leaf, loc=(x + dx * s, y, dz * s))

# стовпи без знаків (порожня рамка зі слідами болтів)
pole_m = mat('pole', '#8a8f9a', rough=0.35, spec=0.6, edge=0.3)
POLES = {}


def sign_pole(name, x, y, h=2.9, fw=1.3, fh=1.3):
    g = empty(name, None, (x, y, 0))
    mesh_obj(name + '_post', revolve_bm(catmull([(0, 0), (0.06, 0), (0.06, h + fh), (0, h + fh)], 2), seg=16, depth=1.0), C_LINE, pole_m, parent=g)
    zc = h + fh / 2 - 0.2
    for k, (sx, sz, px, pz) in enumerate(((fw, 0.06, 0, zc - fh / 2), (fw, 0.06, 0, zc + fh / 2), (0.06, fh, -fw / 2, zc), (0.06, fh, fw / 2, zc))):
        mesh_obj(f'{name}_fr{k}', rbox_bm(sx, 0.06, sz, 0.02), C_LINE, pole_m, parent=g, loc=(px, -0.08, pz))
    for s in (-1, 1):
        mesh_obj(f'{name}_bolt{s}', sphere_bm(0.035, sy=0.5, u=10, v=6), C_LINE, MAT_INK, parent=g, loc=(0, -0.12, zc + s * 0.35))
    g['zc'] = zc
    POLES[name] = (g, zc, fh)
    return g


P_HERO = sign_pole('p_hero', 1.35, -1.05, h=2.2)
P_L = sign_pole('p_l', -5.2, 6.2)
P_R = sign_pole('p_r', 6.8, 6.4)
P_S = sign_pole('p_s', -6.6, 7.6, h=1.9, fw=1.1, fh=1.1)      # біля воза, з нього староста знімає знак

# віз зі знятими знаками
CART = empty('cart', None, (-8.6, 8.4, 0))
box('cart_box', 2.6, 1.3, 0.8, '#a8743a', (0, 0, 0.95), c=C_LINE, parent=CART, r=0.05, edge=0.6, proc=chars.proc_lines(2, 5, 0.06, k=0.8))
for s in (-1, 1):
    mesh_obj(f'cart_wh{s}', cs.xdisc_bm(0.5, 0.12, 28), C_LINE, mat(f'cart_whm{s}', '#7a5230', edge=0.3), parent=CART, loc=(s * 0.9, -0.7, 0.5)).rotation_euler = (0, 0, math.pi / 2)
handle = curve_obj('cart_handle', 2, 0.04, mat('cart_hm', '#7a5230'), C_LINE, CART)
set_curve(handle, [(1.3, 0, 1.0), (2.4, 0, 0.55)])
CART_SIGNS = []
for i, (kind, x, z, a) in enumerate((('noentry', -0.85, 1.75, -12), ('give', -0.25, 1.9, 8), ('limit', 0.35, 1.8, -5), ('arrow', 0.85, 1.7, 14),
                                     ('stop', -0.5, 2.25, 4), ('zebra', 0.4, 2.3, -10))):
    o, _ = decal_plane(f'cart_s{i}', 0.95, 0.95, sign_img(kind), CART, (x, -0.2 - 0.03 * i, z))
    o.rotation_euler = (0, math.radians(a), 0)
    CART_SIGNS.append(o)
FLY_SIGN, _ = decal_plane('fly_sign', 0.95, 0.95, sign_img('stop'), None, (0, 0, 0))   # знак, що його знімає староста
WRENCH = empty('wrench')
mesh_obj('wrench_h', rbox_bm(0.06, 0.04, 0.5, 0.02), C_LINE, pole_m, parent=WRENCH, loc=(0, 0, 0.25))
mesh_obj('wrench_j', cs.torus_bm(0.07, 0.025), C_LINE, pole_m, parent=WRENCH, loc=(0, 0, 0.55)).rotation_euler = (math.pi / 2, 0, 0)

# табло аварій
BOARD = empty('board', None, (-3.8, 9.2, 0))
box('board_back', 2.3, 0.12, 1.9, '#a8743a', (0, 0, 2.05), c=C_LINE, parent=BOARD, r=0.04, edge=0.6)
for s in (-1, 1):
    box(f'board_leg{s}', 0.14, 0.14, 2.0, '#7a5230', (s * 0.95, 0.04, 1.0), c=C_LINE, parent=BOARD)
text_card('board_t', 'АВАРІЙ ЗА РІК', 2.1, 0.42, (0xfa, 0xf6, 0xee, 255), (0x2a, 0x1d, 0x17, 255), BOARD, (0, -0.08, 2.72), c=C_NO, size=0.55,
          stripe=(0xd8, 0x40, 0x3a, 255))
BNUM = {}
for v in ('47', '12', '3'):
    BNUM[v] = text_card(f'board_{v}', v, 1.3, 1.0, (0x2f, 0x4a, 0x3a, 255), (0xf2, 0xc2, 0x30, 255), BOARD, (0, -0.09, 1.8), c=C_LINE, size=0.85)
CROSS, _ = decal_plane('board_x', 1.3, 1.1, sign_img('cross'), BOARD, (0, -0.16, 1.8))

# ================================================================= МІСТО (спогад)
CX = 80.0
asph = mat('asphalt', '#5a5a62', rough=0.95, edge=None, proc=proc_check(1.0, 0.01, k=0.95))
mesh_obj('c_floor', rbox_bm(30, 30, 0.1, 0.0), C_ENV, asph, loc=(CX, 5, -0.04))
zeb = mat('zebra', '#f2f2ee', rough=0.9, edge=None)
for i in range(7):
    mesh_obj(f'c_zeb{i}', rbox_bm(0.45, 1.6, 0.01, 0.0), C_ENV, zeb, loc=(CX - 2.1 + i * 0.7, -0.6, 0.012))
for i, (x, w, h, col) in enumerate(((-6.0, 4.0, 9.0, '#9aa4b0'), (-1.8, 4.0, 11.0, '#b8b0a4'), (2.4, 4.2, 8.0, '#a4acb8'), (6.6, 4.0, 10.0, '#b0a8b8'))):
    g = empty(f'cb{i}', None, (CX + x, 12.0, 0))
    mesh_obj(f'cb{i}_w', rbox_bm(w, 3, h, 0.04), C_ENV, mat(f'cb{i}_m', col, edge=None, rough=0.9), parent=g, loc=(0, 0, h / 2))
    for r in range(int(h // 1.6)):
        for k in range(3):
            mesh_obj(f'cb{i}_win{r}_{k}', rbox_bm(0.7, 0.06, 0.8, 0.02), C_ENV, win_m, parent=g, loc=(-w / 3 + k * w / 3, -1.53, 1.2 + r * 1.6))
TL = empty('tlight', None, (CX + 1.25, 1.7, 0))
mesh_obj('tl_post', revolve_bm(catmull([(0, 0), (0.07, 0), (0.07, 3.0), (0, 3.0)], 2), seg=16, depth=1.0), C_LINE, pole_m, parent=TL)
box('tl_box', 0.5, 0.4, 1.35, '#2e2a32', (0, 0, 3.55), c=C_LINE, parent=TL, r=0.08)
TL_LAMP = {}
for k, (nm, col) in enumerate((('r', '#d8403a'), ('y', '#f2c230'), ('g', '#4ad86a'))):
    TL_LAMP[nm] = (mesh_obj(f'tl_{nm}', cs.xdisc_bm(0.15, 0.06, 24), C_NO, emis(f'tl_{nm}m', col, 0.0), parent=TL, loc=(0, -0.21, 4.0 - k * 0.42)), col)
    TL_LAMP[nm][0].rotation_euler = (0, 0, math.pi / 2)
MOZHNA = text_card('mozhna', '«МОЖНА»', 1.5, 0.48, (0x4a, 0xd8, 0x6a, 255), (0x1f, 0x2a, 0x1f, 255), None, (0, 0, 0), c=C_LINE, size=0.6)

# ================================================================= ПЕРСОНАЖІ
V = chars.build_V()
T = cs.build_T()
Z = cs.build_Z()
C = cs.build_C()
H = cs.build_H()
CAR = cs.build_car()
TRAC = cs.build_tractor()
ST = chars.build_M('ST', '#8a9ab8', '#d8d4cc', '#9a9690', 1)     # староста
PED = chars.build_M('PED', '#c9a3a3', '#2a1d17', '#4a3a30', 2)  # пішохід у спогаді
PEOPLE = [V, T, Z, ST, PED]
for ch in PEOPLE + [C, H]:
    ch.shadow = mesh_obj(ch.name + '_sh', disc_bm(1.0, 0.002, 40), C_NO, MAT_SHADOW)
    ch.shadow.rotation_euler = (math.pi / 2, 0, 0)
for g, sx, sy in ((CAR, 1.3, 1.6), (TRAC, 1.3, 2.0)):
    g.shadow = mesh_obj(g.name + '_sh', disc_bm(1.0, 0.002, 40), C_NO, MAT_SHADOW)
    g.shadow.rotation_euler = (math.pi / 2, 0, 0)
    g.shadow_sc = (sx, sy)

# значки над головами та стрілки поглядів
QS = [decal_plane(f'q{i}', 0.55, 0.55, sign_img('q'), None, (0, 0, 0), c=C_NO)[0] for i in range(5)]
GAZE = [decal_plane(f'gaze{i}', 1.0, 0.25, sign_img('gaze'), None, (0, 0, 0), c=C_NO)[0] for i in range(6)]
NOTES = [decal_plane(f'note{i}', 0.4, 0.4, sign_img('note'), None, (0, 0, 0))[0] for i in range(4)]
STARS = [decal_plane(f'star{i}', 0.45, 0.45, sign_img('star'), None, (0, 0, 0))[0] for i in range(3)]
DROPS = [decal_plane(f'drop{i}', 0.16, 0.16, sign_img('drop'), None, (0, 0, 0))[0] for i in range(2)]
FLOATERS = QS + GAZE + NOTES + STARS + DROPS + [FLY_SIGN, WRENCH, MOZHNA]

# ================================================================= СВІТЛО Й КАМЕРА
w = scn.world = bpy.data.worlds.new('w')
BG = w.node_tree.nodes['Background']
sun = bpy.data.lights.new('sun', 'SUN'); SO = bpy.data.objects.new('sun', sun); scn.collection.objects.link(SO)
sun.angle = math.radians(5)
cam_d = bpy.data.cameras.new('cam')
cam_d.sensor_fit = 'VERTICAL'
cam_d.angle_y = math.radians(50)
cam_d.clip_start = 0.05; cam_d.clip_end = 300
CAM = bpy.data.objects.new('cam', cam_d); scn.collection.objects.link(CAM); scn.camera = CAM
fill = bpy.data.lights.new('fill', 'AREA'); fill.size = 8
FO = bpy.data.objects.new('fill', fill); scn.collection.objects.link(FO)
FO.parent = CAM; FO.location = (0, 1.0, 2.0)
if hasattr(fill, 'use_shadow'):
    fill.use_shadow = False
cam_d.dof.use_dof = True
cam_d.dof.aperture_fstop = 2.0
FILL_K = float(os.environ.get('FILL_K', 1.0))
SUN_K = float(os.environ.get('SUN_K', 1.0))


def light(preset, dist=6.0):
    if preset == 'village':
        sun.energy, sun.color = 1.6 * SUN_K, (1.0, 0.94, 0.82)
        SO.rotation_euler = Vector((0.55, 1.0, -0.85)).to_track_quat('-Z', 'Y').to_euler()
        fill.color = (1.0, 0.95, 0.88)
        BG.inputs[0].default_value = lin(SKY); BG.inputs[1].default_value = 0.55
        fill.energy = FILL_K * 40 * (dist / 5.0) ** 2 / (1 + (dist / 14.0) ** 2)
    elif preset == 'city':
        sun.energy, sun.color = 1.35 * SUN_K, (0.88, 0.92, 1.0)
        SO.rotation_euler = Vector((-0.5, 1.0, -0.8)).to_track_quat('-Z', 'Y').to_euler()
        fill.color = (0.92, 0.95, 1.0)
        BG.inputs[0].default_value = lin('#a8b4c4'); BG.inputs[1].default_value = 0.55
        fill.energy = FILL_K * 38 * (dist / 5.0) ** 2 / (1 + (dist / 14.0) ** 2)


def catmull_pt(P, u):
    n = len(P)
    i = int(clamp(math.floor(u), 0, n - 2))
    t = u - i
    p0 = P[max(0, i - 1)]; p1 = P[i]; p2 = P[i + 1]; p3 = P[min(n - 1, i + 2)]
    return tuple(0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3)
                 for a, b, c, d in zip(p0, p1, p2, p3))


def cam_path(t, keys):
    ts = [k[0] for k in keys]
    if t <= ts[0]:
        u = 0.0
    elif t >= ts[-1]:
        u = len(keys) - 1.0
    else:
        i = max(j for j in range(len(ts)) if ts[j] <= t)
        f = (t - ts[i]) / (ts[i + 1] - ts[i])
        u = i + f
    pos = catmull_pt([k[1] for k in keys], u)
    tgt = catmull_pt([k[2] for k in keys], u)
    return Vector(pos), Vector(tgt)


def set_cam(pos, tgt, t, roll=0.0, shake=0.0):
    br = Vector((0.012 * math.sin(t * 1.3), 0.008 * math.sin(t * 0.9 + 1), 0.01 * math.sin(t * 1.7 + 2)))
    if shake:
        br += Vector((math.sin(t * 41), 0, math.sin(t * 37 + 1))) * 0.02 * shake
    pos = Vector(pos) + br
    d = (Vector(tgt) - pos)
    q = d.to_track_quat('-Z', 'Y')
    if roll:
        q = q @ Quaternion((0, 0, 1), math.radians(roll))
    CAM.location = pos
    CAM.rotation_euler = q.to_euler()
    cam_d.dof.focus_distance = d.length
    return d.length


def cam(t, keys, roll=0.0, shake=0.0, fov=50):
    cam_d.angle_y = math.radians(fov)
    pos, tgt = cam_path(t, keys)
    return set_cam(pos, tgt, t, roll, shake)


# ================================================================= ОБЛИЧЧЯ
class Track:
    def __init__(self, keys, phase=0.0, period=3.4):
        self.keys = sorted(keys, key=lambda k: k[0])
        self.ph = phase
        self.per = period

    def at(self, t):
        cur = self.keys[0]
        for k in self.keys:
            if k[0] <= t:
                cur = k
        expr, look = cur[1], (cur[2] if len(cur) > 2 else None)
        blink = 0
        for k in self.keys[1:]:
            df = round((t - k[0]) * FPS)
            if -2 <= df <= 1:
                blink = 2 if df in (-1, 0) else 1
        pp = (t + self.ph) % self.per
        if pp < 1.5 / FPS:
            blink = max(blink, 2)
        elif pp < 3 / FPS:
            blink = max(blink, 1)
        return expr, look, blink


TR_V = Track([(0, 'suspect', (-0.5, 0.2)), (1.4, 'suspect', (0.6, 0.2)), (2.5, 'surprise', (0.2, 0.6)),
              (cue('тепер') - 0.1, 'fear'), (cue('зліва') - 0.1, 'shock', (-0.7, 0)), (cue('справа') - 0.1, 'shock', (0.7, 0)),
              (cue('посеред') - 0.1, 'fear', (0, -0.6)), (cue('удару') - 0.15, 'fear'),
              (cue('трактор', 2) + 0.15, 'surprise', (-0.6, 0)), (cue('корова') + 0.2, 'smile', (0.7, 0)),
              (cue('повільно') - 0.1, 'smile', (0, -0.4)), (cue('зачепив') - 0.1, 'joy'),
              (cue('безпеці') - 0.2, 'suspect', (0.7, 0.6)), (cue('ну') - 0.1, 'surprise', (0.8, 0.5)), (cue('покластися'), 'sad', (0.7, 0.6)),
              (cue('головний') - 0.4, 'suspect', (-0.6, 0)), (cue('тому') - 0.1, 'neutral', (-0.7, 0.1)), (cue('погляд') - 0.3, 'smile', (0.7, 0)),
              (cue('коли') - 0.1, 'neutral', (0.4, 0.9)), (cue('знак', 2) - 0.1, 'love', (0.4, 0.9)),
              (cue('людині') - 0.3, 'smile', (0.8, 0)), (cue('очі') - 0.05, 'joy', (0.8, 0)),
              (cue('називається') - 0.1, 'smile', (0.3, 0.3))], 0.7)
TR_T = Track([(0, 'neutral', (0.6, 0)), (cue('трактор') + 0.3, 'smile', (0.6, 0)), (cue('удару') - 0.2, 'surprise', (0.7, 0)),
              (cue('трактор', 2), 'smile', (0.7, 0)), (cue('киває') + 0.4, 'joy', (0.6, 0)),
              (cue('безпеці') - 0.2, 'suspect', (0.5, 0.6)), (cue('тому') - 0.1, 'neutral', (0.7, 0)),
              (cue('погляд') - 0.3, 'smile', (0.7, 0.1)), (cue('називається'), 'smile', (0.4, 0))], 1.6)
TR_Z = Track([(0, 'smile', (-0.6, 0)), (cue('удару') - 0.2, 'surprise', (-0.6, 0)), (cue('корова'), 'joy', (-0.6, 0)),
              (cue('безпеці') - 0.2, 'suspect', (-0.4, 0.6)), (cue('тому') - 0.1, 'neutral', (-0.7, 0)),
              (cue('погляд') - 0.3, 'smile', (-0.7, 0)), (cue('людині') - 0.3, 'smile', (-0.8, 0)), (cue('очі') - 0.05, 'joy', (-0.8, 0)),
              (cue('називається'), 'smile', (-0.3, 0.2))], 2.3)
TR_C = Track([(0, 'neutral', (-0.5, 0)), (cue('удару') - 0.2, 'surprise', (-0.4, 0)), (cue('корова') - 0.1, 'smile', (-0.5, -0.3)),
              (cue('безпеці') - 0.2, 'suspect', (-0.6, 0.3)), (cue('тому') - 0.1, 'neutral', (-0.6, 0))], 0.4, 3.9)
TR_H = Track([(0, 'neutral', (0, -0.2)), (cue('курка') + 0.2, 'sly', (0, 0)), (cue('удару') - 0.2, 'neutral', (0, 0)),
              (cue('безпеці') - 0.2, 'suspect', (0.3, 0.5)), (cue('тому') - 0.1, 'neutral', (-0.5, 0)),
              (cue('курка', 2) + 0.4, 'suspect', (0, 0)), (cue('знак', 3) + 0.3, 'smile', (0, 0)), (cue('питає') - 0.1, 'sly', (0, 0))], 1.2, 4.2)
TR_ST = Track([(0, 'smile', (0.5, 0.6)), (cue('селище') + 0.5, 'joy', (0.5, 0))], 0.9)
TR_PED = Track([(0, 'smile', (0.6, 0)), (cue('знак', 2) + 0.1, 'shock', (-0.7, 0))], 0.5)


def breath(t, ch):
    return 0.007 * math.sin(t * 2 * math.pi / 3.2 + sum(map(ord, ch.name)) % 7)


def apply_ch(ch, tr, t, **kw):
    expr, look, blink = tr.at(t)
    if kw.get('expr'):
        expr = kw.pop('expr')
    else:
        kw.pop('expr', None)
    if kw.get('look') is not None:
        look = kw.pop('look')
    else:
        kw.pop('look', None)
    if 'blink' in kw:
        blink = max(blink, kw.pop('blink'))
    hide(ch.root, False); ch.shadow.hide_render = kw.pop('noshadow', False)
    nod = kw.pop('nod', 0.0)
    r = chars.pose(ch, FD, expr=expr, look=look, blink=blink, shadow=ch.shadow, breath=breath(t, ch), **kw)
    if nod:
        ch.neck.rotation_euler[0] = math.radians(-24 * nod)
        ch.neck.location.z = ch.neck_z0 - 0.06 * nod
    else:
        ch.neck.location.z = ch.neck_z0
    return r


for ch in PEOPLE:
    ch.neck_z0 = ch.neck.location.z


def walk_cycle(t, rate=2.2, amp=1.0):
    ph = t * rate * math.pi
    return dict(legs=(16 * math.sin(ph) * amp, -16 * math.sin(ph) * amp), z=0.05 * abs(math.sin(ph)) * amp,
                roll=4 * math.sin(ph) * amp)


# ---------------------------------------------------------------- вершники
def rotz(v, deg):
    return Matrix.Rotation(math.radians(deg), 3, 'Z') @ Vector(v)


V_ARMS = {'l': ((-0.5, 1.45), (-0.2, 1.62)), 'r': ((0.5, 1.45), (0.2, 1.62))}
T_ARMS = {'l': ((-0.55, 1.45), (-0.2, 1.7)), 'r': ((0.55, 1.45), (0.2, 1.7))}


def car_at(t, x, y, rot=0.0, dist=0.0, bounce=0.0, steer=0.0, roll=0.0, v_kw=None, shake=0.0):
    hide(CAR.root, False); CAR.shadow.hide_render = False
    cs.pose_car(CAR, x, y, 0.0, rot, dist, bounce, steer, roll)
    CAR.shadow.location = (x, y, 0.004); CAR.shadow.scale = CAR.shadow_sc + (1,)
    CAR.shadow.rotation_euler = (math.pi / 2, 0, math.radians(rot))
    p = Vector((x, y, 0)) + rotz((0, 0.15, 0), rot)
    kw = dict(arms=V_ARMS, rot=clamp(rot * 0.5, -25, 25), tilt=0)
    kw.update(v_kw or {})
    V.leglen = 0.3
    d = apply_ch(V, TR_V, t, x=p.x + shake * 0.02 * math.sin(t * 40), y=p.y, z=bounce, noshadow=True, **kw)
    V.shadow.hide_render = True
    return d


def tractor_at(t, x, y, rot=0.0, dist=0.0, smoke=1.0, bounce=0.0, t_kw=None):
    hide(TRAC.root, False); TRAC.shadow.hide_render = False
    cs.pose_tractor(TRAC, x, y, 0.0, rot, dist, t, smoke, bounce)
    TRAC.shadow.location = (x, y - 0.2, 0.004); TRAC.shadow.scale = TRAC.shadow_sc + (1,)
    TRAC.shadow.rotation_euler = (math.pi / 2, 0, math.radians(rot))
    p = Vector((x, y, 0)) + rotz((0, 0.62, 0), rot)
    kw = dict(arms=T_ARMS, rot=clamp(rot * 0.3, -25, 25), tilt=3 * math.sin(t * 6) * smoke)
    kw.update(t_kw or {})
    d = apply_ch(T, TR_T, t, x=p.x, y=p.y, z=1.54 - T.hip['l'][1] + bounce, leglen=0.42, noshadow=True, **kw)
    T.shadow.hide_render = True
    return d


def cow_at(t, x, y, left=True, walk=0.0, amp=1.0, bow=0.0, head_turn=0.0, **kw):
    hide(C.root, False); C.shadow.hide_render = False
    expr, look, blink = TR_C.at(t)
    if kw.get('expr'):
        expr = kw.pop('expr')
    if kw.get('look') is not None:
        look = kw.pop('look')
    cs.pose_C(C, FD, x=x, y=y, z=kw.pop('z', 0.0), rot=0, walk=walk, amp=amp, bow=bow, head_turn=head_turn, tail=t * 0.7,
              expr=expr, look=look, blink=blink, chew=t, shadow=C.shadow, breath=breath(t, C) * 1.5, **kw)
    if left:
        C.root.scale.x *= -1
    return x + (-1.2 if left else 1.2)   # x голови


def cow_collar(x, y, left=True, bow=0.0):
    s = -1 if left else 1
    return (x + s * 1.15, y - 0.1, 1.42 - 0.3 * bow)


def hen_at(t, x, y, z=0.0, left=False, **kw):
    hide(H.root, False); H.shadow.hide_render = z > 0.3
    expr, look, blink = TR_H.at(t)
    if kw.get('expr'):
        expr = kw.pop('expr')
    if kw.get('look') is not None:
        look = kw.pop('look')
    blink = max(blink, kw.pop('blink', 0))
    cs.pose_H(H, FD, x=x, y=y, z=z, expr=expr, look=look, blink=blink, shadow=H.shadow, **kw)
    if left:
        H.root.scale.x *= -1


def woman_at(t, x, y, cowx=None, cowy=None, left=True, walk=False, bow=0.0, arms=None, **kw):
    wc = walk_cycle(t, 2.4, 0.9) if walk else dict(legs=(0, 0), z=0, roll=0)
    if arms is None:
        sgn = 1 if left else -1
        arms = {'l': ((-0.56, 1.4), (-0.6 if left else -0.95, 1.06 if left else 1.15)), 'r': ((0.56, 1.4), (0.95 if left else 0.6, 1.15 if left else 1.06))}
    rot = kw.pop('rot', (-12 if left else 12) if walk else 0)
    apply_ch(Z, TR_Z, t, x=x, y=y, z=wc['z'], legs=wc['legs'], roll=wc['roll'] + kw.pop('roll', 0), rot=rot, arms=arms, **kw)
    if cowx is not None:
        side = 'r' if left else 'l'
        W = arms[side][1]
        hp = Vector((x, y, 0)) + rotz((W[0], -0.32 * FLAT, W[1] + wc['z']), rot)
        cc = cow_collar(cowx, cowy, left, bow)
        mid = ((hp.x + cc[0]) / 2, (hp.y + cc[1]) / 2, min(hp.z, cc[2]) - 0.25)
        hide(Z.rope, False)
        set_curve(Z.rope, [tuple(hp), mid, cc])


# ================================================================= СТАН СВІТУ НА ПЛОЩІ (спільний для дублів)
HEN0 = (0.0, 1.5)
T_UD = cue('удару')
T_WALTZ = cue('повільно') - 0.1
T_KIV = cue('киває')
T_BOW = cue('кланяється')


def car_state(t):
    """Машина: в'їзд (повзе) → стоїть → «вальс» навколо курки → біля порожнього стовпа."""
    if t < T_UD:
        u = seg(t, -1.0, T_UD) * 0.6 + lin_seg(t, -1.0, T_UD) * 0.4
        y = lerp(11.0, 4.4, u)
        return dict(x=0.0, y=y, rot=0.0, dist=11.0 - y, moving=True)
    if t < T_WALTZ:
        return dict(x=0.0, y=4.4, rot=0.0, dist=6.6, moving=False)
    P = [(0.0, 4.4), (-0.9, 3.4), (-1.5, 1.6), (-0.9, 0.0), (0.0, -0.75)]
    u = seg(t, T_WALTZ, cue('аварій', 2) - 0.1) * 0.7 + lin_seg(t, T_WALTZ, cue('аварій', 2) - 0.1) * 0.3
    pos = catmull_pt(P, u * (len(P) - 1))
    pos2 = catmull_pt(P, min(len(P) - 1, u * (len(P) - 1) + 0.05))
    dx, dy = pos2[0] - pos[0], pos2[1] - pos[1]
    rot = math.degrees(math.atan2(dx, -dy)) if (dx * dx + dy * dy) > 1e-6 else 0.0
    rot = clamp(rot, -40, 40) * (1 - seg(u, 0.85, 1.0))
    return dict(x=pos[0], y=pos[1], rot=rot, dist=6.6 + u * 6.0, moving=u < 1)


def tractor_state(t):
    t0 = cue('зліва') - 0.1
    if t < T_KIV - 0.6:
        u = seg(t, t0, T_KIV - 0.6) * 0.5 + lin_seg(t, t0, T_KIV - 0.6) * 0.5
        x = lerp(-10.5, -2.6, u)
        return dict(x=x, y=3.4, rot=90, dist=x + 10.5, moving=t < T_KIV - 0.6, smoke=1.0)
    tg = cue('нікого') - 0.2
    if t < tg:
        return dict(x=-2.6, y=3.4, rot=90, dist=7.9, moving=False, smoke=0.5)
    u = seg(t, tg, tg + 3.2)
    x = lerp(-2.6, 3.4, u)
    return dict(x=x, y=lerp(3.4, 4.6, u), rot=lerp(90, 70, u), dist=7.9 + (x + 2.6), moving=True, smoke=1.0)


def cow_state(t):
    t0 = cue('справа') - 0.15
    tstop = T_UD - 0.2
    if t < tstop:
        u = lin_seg(t, t0, tstop)
        cx = lerp(9.0, 3.6, u)
        return dict(cx=cx, cy=2.2, walk=(t - t0) * 0.9, moving=t > t0, left=True)
    tg = cue('зачепив') - 0.3
    if t < tg:
        return dict(cx=3.6, cy=2.2, walk=0.0, moving=False, left=True)
    u = lin_seg(t, tg, tg + 3.5)
    return dict(cx=lerp(3.6, 0.9, u), cy=lerp(2.2, 1.0, u), walk=(t - tg) * 0.9, moving=u < 1, left=True)


def bow_amt(t):
    return seg(t, T_BOW - 0.25, T_BOW + 0.2) * (1 - seg(t, T_BOW + 0.9, T_BOW + 1.4))


def square_world(t, show_car=True, show_tr=True, show_cow=True, show_hen=True, v_kw=None, t_kw=None, hen_kw=None, z_kw=None):
    """Усі учасники площі в стані на час t; повертає словник позицій."""
    info = {}
    if show_car:
        c = car_state(t)
        crawl = c['moving'] and t < T_UD
        b = 0.02 * abs(math.sin(t * 9)) if c['moving'] else 0.0
        kw = dict(v_kw or {})
        if crawl and t > cue('тепер') - 0.1:
            kw.setdefault('tilt', -6 + 2 * math.sin(t * 13))
        car_at(t, c['x'], c['y'], c['rot'], c['dist'], b, steer=-c['rot'] * 0.6, v_kw=kw, shake=1.0 if crawl and t > cue('тепер') else 0.0)
        info['car'] = c
        if c['moving'] and int(t * FPS) % 12 == 0:
            sfx('putt', t, -12)
    if show_tr:
        s = tractor_state(t)
        b = 0.03 * abs(math.sin(t * 11)) if s['moving'] else 0.01 * abs(math.sin(t * 20))
        kw = dict(t_kw or {})
        nod = hop(t, T_KIV - 0.1, T_KIV + 0.55, 1.0)
        if nod:
            kw['nod'] = nod
        tractor_at(t, s['x'], s['y'], s['rot'], s['dist'], s['smoke'], b, t_kw=kw)
        info['tr'] = s
    if show_cow:
        s = cow_state(t)
        bw = bow_amt(t)
        hx = cow_at(t, s['cx'], s['cy'], s['left'], walk=s['walk'], amp=1.0 if s['moving'] else 0.0, bow=bw)
        zx = s['cx'] - 2.3
        zkw = dict(z_kw or {})
        if T_BOW + 0.2 <= t < T_BOW + 1.5:
            u = hop(t, T_BOW + 0.2, T_BOW + 1.5, 1.0)
            zkw.setdefault('arms', {'l': ((-0.56, 1.5), (-0.7 - 0.2 * math.sin(t * 14), 1.5 + 0.6 * u)), 'r': ((0.56, 1.4), (0.95, 1.15))})
        woman_at(t, zx, s['cy'] - 0.45, s['cx'], s['cy'], s['left'], walk=s['moving'], bow=bw, **zkw)
        info['cow'] = s; info['z'] = (zx, s['cy'] - 0.45)
    if show_hen:
        kw = dict(hen_kw or {})
        hx, hy = kw.pop('x', HEN0[0]), kw.pop('y', HEN0[1])
        hen_at(t, hx, hy, **kw)
        info['hen'] = (hx, hy)
    return info


# ================================================================= ДУБЛІ
CUTS = [
    ('open', 0.0),
    ('context', cue('бачите') - 0.12),
    ('mine', cue('тепер') - 0.12),
    ('tractor', cue('зліва') - 0.12),
    ('cow', cue('справа') - 0.12),
    ('hen', cue('посеред') - 0.1),
    ('converge', cue('чекаєте') - 0.3),
    ('nod', cue('трактор', 2) - 0.12),
    ('bow', cue('корова') - 0.12),
    ('waltz', cue('повільно') - 0.35),
    ('board', cue('аварій', 2) - 0.12),
    ('pole', cue('то') - 0.12),
    ('quest', cue('без', 2) - 0.1),
    ('gazes', cue('тому') - 0.12),
    ('flash', cue('коли') - 0.15),
    ('eyes', cue('коли', 2) - 0.1),
    ('cafe', cue('це') - 0.1),
    ('henend', cue('навіть') - 0.1),
]
CUT_T = dict(CUTS)
DISS = 8 / FPS
DISSOLVE_INTO = {'flash', 'eyes'}


def take_at(t):
    cur = CUTS[0][0]
    for nm, t0 in CUTS:
        if t >= t0:
            cur = nm
    i = [c[0] for c in CUTS].index(cur)
    if i + 1 < len(CUTS):
        nxt, tn = CUTS[i + 1]
        if nxt in DISSOLVE_INTO and tn - DISS <= t < tn:
            u = (t - (tn - DISS)) / DISS
            return [(cur, 1 - u), (nxt, u)]
    return [(cur, 1.0)]


def t_end(name):
    ks = [c[0] for c in CUTS]
    i = ks.index(name)
    return CUTS[i + 1][1] if i + 1 < len(CUTS) else END_T


def reset_all():
    for ch in PEOPLE + [C, H]:
        hide(ch.root, True); ch.shadow.hide_render = True
    for g in (CAR, TRAC):
        hide(g.root, True); g.shadow.hide_render = True
    hide(Z.rope, True)
    for o in FLOATERS:
        hide(o, True)
    for o in CART_SIGNS:
        o.hide_render = False
    for v, o in BNUM.items():
        o.hide_render = v != '47'
        o.rotation_euler = (0, 0, 0)
    CROSS.hide_render = True
    CAFE_SIGN.rotation_euler = (0, 0, 0)
    for nm, (o, col) in TL_LAMP.items():
        o.active_material.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.0


def floater(o, pos, s=1.0, rot=0.0):
    hide(o, False)
    o.location = pos
    o.scale = (s, s, s)
    o.rotation_euler = (0, rot, 0)


def gaze(i, a, b, t, t0, dur=0.35, z_off=0.0):
    """Стрілка погляду з точки a до b (світові координати), росте з t0."""
    if t < t0:
        return
    u = ease((t - t0) / dur)
    a = Vector(a); b = Vector(b)
    d = b - a
    L = math.hypot(d.x, d.z) * 0.8
    ang = -math.atan2(d.z, d.x)
    o = GAZE[i]
    hide(o, False)
    st = a + d * 0.1
    o.location = st + d * 0.8 * u * 0.5 + Vector((0, -0.4, z_off))
    o.scale = (max(0.01, L * u), 1, 1)
    o.rotation_euler = (0, ang, 0)
    if at(t, t0):
        sfx('whoosh', t, -10)


def star(i, pos, t, t0, dur=0.6, size=1.0):
    if t0 <= t <= t0 + dur:
        u = (t - t0) / dur
        s = size * math.sin(u * math.pi)
        floater(STARS[i], pos, s, u * 2.5)
        if at(t, t0):
            sfx('sparkle', t, -6)


def head_w(ch):
    """Світова позиція центру голови персонажа (без повороту, достатньо для стрілок)."""
    r = ch.root.location
    return (r.x, r.y - 0.2, r.z + ch.neck.location.z + ch.head_z)


# ---------------------------------------------------------------- 1. в'їзд
def take_open(t):
    light('village')
    info = square_world(t, show_tr=False, show_cow=False)
    c = info['car']
    # гачок: камера низько попереду, машина повзе на неї; порожня рамка пропливає на передньому плані
    keys = [(0.0, (0.9, 2.2, 1.0), (0.1, 11.0, 2.0)),
            (2.4, (1.4, 1.4, 1.6), (0.6, 8.5, 2.6)),
            (cue('бачите') - 0.12, (1.1, 1.3, 2.2), (0.0, c['y'], 1.9))]
    if at(t, 0.0):
        sfx('putt', 0.0, -6)
    return cam(t, keys, fov=48)


# ---------------------------------------------------------------- 2. контекст: віз зі знаками, табло 47
def take_context(t):
    light('village')
    t0 = CUT_T['context']
    t_off = cue('селище')
    t_x = cue('забагато')
    # староста біля низького стовпа знімає останній знак
    sx, sy = P_S.location.x + 0.75, P_S.location.y - 0.3
    zc = POLES['p_s'][1]
    u = seg(t, t_off - 0.5, t_off)
    arm_up = {'l': ((-0.6, 1.6), (lerp(-0.6, -0.65, u), lerp(1.3, 2.05, u))),
              'r': ((0.6, 1.62), (lerp(0.6, -0.4, u), lerp(1.2, 2.3, u)))}
    if t > t_off + 0.3:
        arm_up = {'l': ((-0.6, 1.5), (-0.62, 1.15)), 'r': ((0.6, 1.62), (0.95, 2.1 + 0.08 * math.sin(t * 9)))}
    d = apply_ch(ST, TR_ST, t, x=sx, y=sy, arms=arm_up, rot=-10, tilt=8 * u - 6 * seg(t, t_off + 0.3, t_off + 0.6))
    # ключ у правій руці
    hp = chars.hand_pos(ST, 'r', arm_up, d)
    hide(WRENCH, False)
    WRENCH.location = (sx + hp[0], sy - 0.35, hp[1] - 0.1)
    WRENCH.rotation_euler = (0, math.radians(20 * math.sin(t * 16)) if t < t_off else math.radians(30), 0)
    # знак злітає з рамки на віз
    if t < t_off:
        floater(FLY_SIGN, (P_S.location.x, P_S.location.y - 0.14, zc), 1.0, math.radians(3 * math.sin(t * 20)))
        if int(t * FPS) % 5 == 0:
            sfx('tick', t, -10)
    else:
        u = clamp((t - t_off) / 0.7)
        p = parabola((P_S.location.x, P_S.location.y - 0.14, zc), (CART.location.x + 0.1, CART.location.y - 0.35, 2.55), 0.9, u)
        floater(FLY_SIGN, p, 1.0, u * 2 * math.pi + (0.15 if u >= 1 else 0))
        if at(t, t_off):
            sfx('pop', t, -2)
        if at(t, t_off + 0.7):
            sfx('crash', t, -6)
    # табло: хрест
    if t >= t_x:
        CROSS.hide_render = False
        s = 1 + 0.25 * (1 - clamp((t - t_x) / 0.15))
        CROSS.scale = (s, s, s)
        if at(t, t_x):
            sfx('stamp', t, 0)
    keys = [(t0, (-6.4, 0.6, 2.6), (-7.0, 7.8, 2.0)),
            (cue('прибрало') + 0.2, (-6.8, 0.8, 2.6), (-7.5, 7.8, 2.0)),
            (cue('аварій') - 0.1, (-4.4, 2.4, 2.7), (-3.8, 9.2, 2.2)),
            (t_end('context'), (-3.9, 4.6, 2.35), (-3.8, 9.2, 2.1))]
    return cam(t, keys, fov=50)


# ---------------------------------------------------------------- 3. «мінне поле»: крупно Ви
def take_mine(t):
    light('village')
    t0 = CUT_T['mine']
    arms = {'l': ((-0.5, 1.5), (-0.24, 1.66 + 0.02 * math.sin(t * 30))), 'r': ((0.5, 1.5), (0.24, 1.66 + 0.02 * math.sin(t * 31)))}
    info = square_world(t, show_tr=False, show_cow=False, v_kw=dict(arms=arms))
    c = info['car']
    # краплі поту
    for i in range(2):
        ph = ((t - t0) * 1.1 + i * 0.5) % 1.0
        floater(DROPS[i], (c['x'] + (0.36 if i == 0 else -0.3), c['y'] - 0.6, 2.75 - 0.5 * ph), 1.0 - 0.5 * ph)
    if at(t, cue('мінному')):
        sfx('tick', t, -4)
    keys = [(t0, (0.4, c['y'] - 3.6, 2.4), (0.0, c['y'], 2.25)),
            (t_end('mine'), (0.1, car_state(t_end('mine'))['y'] - 2.4, 2.4), (0.0, car_state(t_end('mine'))['y'], 2.3))]
    return cam(t, keys, fov=42, shake=0.4)


# ---------------------------------------------------------------- 4. трактор зліва
def take_tractor(t):
    light('village')
    t0 = CUT_T['tractor']
    info = square_world(t, show_cow=False, hen_kw=dict(head_turn=-20))
    s = info['tr']
    if at(t, t0 + 0.05):
        sfx('engine', t, -4)
    keys = [(t0, (-4.8, -4.8, 2.0), (-7.2, 3.4, 1.9)),
            (t_end('tractor'), (-4.0, -4.6, 2.1), (s['x'] if False else -5.0, 3.4, 1.9))]
    k2 = tractor_state(t_end('tractor'))['x']
    keys[1] = (t_end('tractor'), (-3.9, -4.5, 2.1), (k2 + 0.4, 3.4, 1.9))
    return cam(t, keys, fov=50)


# ---------------------------------------------------------------- 5. жінка з коровою справа
def take_cow(t):
    light('village')
    t0 = CUT_T['cow']
    info = square_world(t, show_tr=False, show_car=False)
    s = info['cow']
    if int((t - t0) * 2.2) != int((t - t0 - 1 / FPS) * 2.2):
        sfx('bell', t, -8)
    if at(t, cue('коровою') + 0.1):
        sfx('moo', t, -2)
    cx1 = cow_state(t_end('cow'))['cx']
    keys = [(t0, (5.2, -4.4, 2.1), (6.6, 2.2, 1.6)),
            (t_end('cow'), (3.8, -4.6, 2.2), (cx1 - 1.0, 2.2, 1.6))]
    return cam(t, keys, fov=50)


# ---------------------------------------------------------------- 6. курка, як пам'ятник
def take_hen(t):
    light('village')
    t0 = CUT_T['hen']
    info = square_world(t, show_tr=False, show_cow=False, show_car=False,
                        hen_kw=dict(head_turn=8 * math.sin(t * 0.8), head_tilt=6 * math.sin(t * 1.1), sit=1.0))
    # вона «приміряє» позу пам'ятника: підборіддя вгору
    tm = cue('нікуди')
    if t >= tm - 0.2:
        H.headpiv.rotation_euler[1] = math.radians(-14 * seg(t, tm - 0.2, tm + 0.3))
    star(0, (HEN0[0] + 0.45, HEN0[1] - 0.6, 1.4), t, cue('сидить') + 0.1, 0.7, 0.8)
    if at(t, cue('курка') + 0.05):
        sfx('cluck', t, -3)
    hx, hy = HEN0
    keys = [(t0, (hx + 1.6, hy - 2.6, 0.45), (hx, hy, 0.75)),
            (cue('нікуди'), (hx + 0.3, hy - 2.3, 0.5), (hx, hy, 0.85)),
            (t_end('hen'), (hx - 1.3, hy - 2.4, 0.55), (hx, hy, 0.8))]
    return cam(t, keys, fov=40)


# ---------------------------------------------------------------- 7. усі сходяться, Ви заплющуєте очі
def take_converge(t):
    light('village')
    t0 = CUT_T['converge']
    close = T_UD - 0.15
    vkw = {}
    if t >= close:
        vkw = dict(expr='fear', blink=2, tilt=-10)
    info = square_world(t, v_kw=vkw, hen_kw=dict(head_turn=-10 * seg(t, t0, t0 + 1)))
    if at(t, close):
        sfx('whoosh', t, -6)
    # стоп-кадр напруги: широкий план згори → різкий наїзд на обличчя
    keys = [(t0, (0.4, -7.0, 6.8), (0.0, 3.0, 0.8)),
            (close - 0.05, (0.2, -4.6, 5.2), (0.0, 3.2, 1.2)),
            (close + 0.25, (0.0, 1.9, 2.55), (0.0, 4.6, 2.35)),
            (t_end('converge'), (0.0, 2.2, 2.5), (0.0, 4.6, 2.35))]
    return cam(t, keys, fov=46, shake=1.0 if t > close + 0.2 else 0.0)


# ---------------------------------------------------------------- 8. трактор зупиняється й киває
def take_nod(t):
    light('village')
    t0 = CUT_T['nod']
    info = square_world(t, show_cow=False)
    if at(t, cue('зупиняється')):
        sfx('squeak', t, -4)
    if at(t, T_KIV):
        sfx('boing', t, -8)
    keys = [(t0, (-2.0, -1.4, 2.6), (-3.2, 4.0, 2.3)),
            (T_KIV + 0.2, (-2.6, 0.2, 2.7), (-3.2, 4.0, 2.55)),
            (t_end('nod'), (-2.4, 0.0, 2.7), (-3.1, 4.0, 2.55))]
    return cam(t, keys, fov=44)


# ---------------------------------------------------------------- 9. корова кланяється
def take_bow(t):
    light('village')
    t0 = CUT_T['bow']
    info = square_world(t, show_tr=False)
    if at(t, T_BOW - 0.2):
        sfx('bell', t, -2)
    if at(t, T_BOW + 0.2):
        sfx('moo', t, -6)
    cx = info['cow']['cx']
    keys = [(t0, (2.6, -2.6, 1.9), (2.2, 2.2, 1.6)),
            (T_BOW + 0.3, (2.2, -2.0, 1.6), (2.4, 2.2, 1.3)),
            (t_end('bow'), (1.6, -2.6, 2.1), (1.4, 2.6, 1.8))]
    return cam(t, keys, fov=46)


# ---------------------------------------------------------------- 10. «вальс»
def take_waltz(t):
    light('village')
    t0 = CUT_T['waltz']
    te = t_end('waltz')
    c = car_state(t)
    hx, hy = HEN0
    # курка крутить головою за машиною
    ang = math.degrees(math.atan2(c['x'] - hx, -(c['y'] - hy)))
    info = square_world(t, hen_kw=dict(head_turn=clamp(ang * 0.5, -40, 40), flap=hop(t, cue('проїжджаєте') + 0.3, cue('проїжджаєте') + 0.8, 1.0)))
    # ноти вальсу
    for i in range(4):
        ph = ((t - t0) * 0.5 + i * 0.25) % 1.0
        floater(NOTES[i], (-2.5 + i * 1.6 + 0.3 * math.sin(t * 2 + i), 0.0 + i * 0.6, 3.2 + 1.2 * ph), math.sin(ph * math.pi) * 1.4, 0.3 * math.sin(t * 3 + i))
    star(1, (c['x'] + 0.4, c['y'] - 0.8, 3.0), t, cue('зачепив') + 0.2, 0.7, 1.2)
    if at(t, t0 + 0.2):
        sfx('waltz', t, 0)
    # камера: високий план, повільно обертається навколо курки
    keys = []
    n = 5
    for k in range(n):
        tt = lerp(t0, te, k / (n - 1))
        a = math.radians(lerp(-28, 22, k / (n - 1)))
        R = lerp(8.5, 7.4, k / (n - 1))
        keys.append((tt, (hx + R * math.sin(a), hy - R * math.cos(a), lerp(7.5, 6.2, k / (n - 1))), (hx - 0.2, hy + 0.6, 0.6)))
    return cam(t, keys, fov=50)


# ---------------------------------------------------------------- 11. табло 47 → 12 → 3
def take_board(t):
    light('village')
    t0 = CUT_T['board']
    flips = [(cue('стало') - 0.05, '47', '12'), (cue('менше') - 0.05, '12', '3')]
    shown = '47'
    for tf, a, b in flips:
        if t >= tf:
            shown = b
    for v, o in BNUM.items():
        o.hide_render = v != shown
        o.rotation_euler = (0, 0, 0)
    for tf, a, b in flips:
        if tf - 0.12 <= t < tf + 0.12:
            u = (t - (tf - 0.12)) / 0.24
            o = BNUM[a if u < 0.5 else b]
            for v, oo in BNUM.items():
                oo.hide_render = oo is not o
            o.rotation_euler = (math.pi * (u - (0 if u < 0.5 else 1)), 0, 0)
        if at(t, tf - 0.12):
            sfx('flip', t, -2)
    star(2, (BOARD.location.x + 0.8, BOARD.location.y - 0.3, 2.4), t, cue('менше') + 0.15, 0.6, 1.0)
    # староста поруч задоволено киває
    apply_ch(ST, TR_ST, t, x=BOARD.location.x + 1.7, y=BOARD.location.y - 0.6, rot=-12, expr='joy' if t > cue('менше') else 'smile',
             nod=hop(t, cue('менше') + 0.1, cue('менше') + 0.6, 1.0), look=(-0.7, 0.4))
    if t > cue('менше') + 0.1:
        CROSS.hide_render = True
    keys = [(t0, (-3.2, 3.6, 2.5), (-3.6, 9.2, 2.15)),
            (t_end('board'), (-3.5, 4.3, 2.35), (-3.4, 9.2, 2.1))]
    return cam(t, keys, fov=46)


# ---------------------------------------------------------------- 12. порожній стовп; рука хапає повітря
def take_pole(t):
    light('village')
    t0 = CUT_T['pole']
    tn = cue('ну')
    tg = cue('покластися')
    c = car_state(t)
    # права рука тягнеться до порожньої рамки й стискає повітря
    u = seg(t, tn - 0.1, tn + 0.5)
    grab = seg(t, tg - 0.15, tg + 0.05)
    back = seg(t, t_end('pole') - 0.5, t_end('pole'))
    wx = lerp(0.24, 1.15, u * (1 - back)); wz = lerp(1.66, 2.55, u * (1 - back))
    arms = {'l': ((-0.5, 1.45), (-0.2, 1.62)), 'r': ((0.55, 1.6 + 0.3 * u), (wx, wz - 0.05 * grab))}
    info = square_world(t, show_tr=False, show_cow=False, show_hen=False, v_kw=dict(arms=arms, rot=0, tilt=-8 * u))
    if at(t, tn + 0.3):
        sfx('whoosh', t, -8)
    if at(t, tg):
        sfx('slap', t, -6)
    pz = POLES['p_hero'][1]
    keys = [(t0, (P_HERO.location.x + 0.2, P_HERO.location.y - 3.8, pz - 0.3), (P_HERO.location.x, P_HERO.location.y, pz)),
            (tn - 0.2, (P_HERO.location.x - 0.3, P_HERO.location.y - 4.2, pz - 0.4), (P_HERO.location.x - 0.3, P_HERO.location.y, pz - 0.2)),
            (tn + 0.6, (0.7, -4.4, 2.6), (0.6, -0.8, 2.35)),
            (t_end('pole'), (0.5, -4.0, 2.5), (0.55, -0.8, 2.3))]
    return cam(t, keys, fov=44)


QUEST_POS = dict(car=(0.0, 3.6), tr=(-3.2, 4.2), cow=(3.3, 3.2), hen=(-0.2, 1.4))


def frozen_square(t, v_kw=None, t_kw=None, z_kw=None, hen_kw=None, inch=0.0):
    """Нова зустріч: усі завмерли на перехресті, ніхто не їде першим (inch — посмикування вперед)."""
    cx, cy = QUEST_POS['car']
    car_at(t, cx, cy - 0.15 * inch, 0, 6.6, 0.0, v_kw=v_kw)
    tx, ty = QUEST_POS['tr']
    tractor_at(t, tx + 0.15 * inch, ty, 90, 7.9, 0.4, 0.01 * abs(math.sin(t * 20)), t_kw=t_kw)
    kx, ky = QUEST_POS['cow']
    cow_at(t, kx - 0.1 * inch, ky, True, walk=0, amp=0, head_turn=0)
    woman_at(t, kx - 2.3 - 0.1 * inch, ky - 0.45, kx - 0.1 * inch, ky, True, **(z_kw or {}))
    hx, hy = QUEST_POS['hen']
    hen_at(t, hx, hy, **(hen_kw or {}))


# ---------------------------------------------------------------- 13. знаки питання: хто головний?
def take_quest(t):
    light('village')
    t0 = CUT_T['quest']
    inch = 0.0
    for k, tk in enumerate((cue('ніхто', 2), cue('хто', 1) if False else cue('знає'), cue('головний'))):
        inch += hop(t, tk, tk + 0.45, 1.0) * (1 if k % 2 == 0 else -1)
    frozen_square(t, v_kw=dict(look=(-0.6, 0.2) if t < cue('знає') else (0.7, 0.2)), inch=inch,
                  hen_kw=dict(head_turn=25 * math.sin(t * 2.2), sit=1.0))
    heads = [head_w(V), head_w(T), head_w(Z), (QUEST_POS['cow'][0] - 1.2, QUEST_POS['cow'][1] - 0.2, 2.6), (QUEST_POS['hen'][0] + 0.32, 1.2, 1.6)]
    for i, hp in enumerate(heads):
        tq = cue('ніхто', 2) + 0.12 * i
        if t >= tq:
            s = pop(t, tq, 0.25) * 0.9
            floater(QS[i], (hp[0], hp[1] - 0.4, hp[2] + 0.9 + 0.05 * math.sin(t * 4 + i)), s, 0.15 * math.sin(t * 3 + i))
            if at(t, tq):
                sfx('pop', t, -8 - i)
    keys = [(t0, (0.0, -6.0, 4.6), (0.0, 3.4, 1.9)),
            (t_end('quest'), (0.5, -7.0, 5.4), (0.0, 3.4, 1.8))]
    return cam(t, keys, fov=50)


# ---------------------------------------------------------------- 14. пригальмовує й шукає погляд
def take_gazes(t):
    light('village')
    t0 = CUT_T['gazes']
    tp = cue('пригальмовує')
    tl = cue('шукає')
    frozen_square(t, v_kw=dict(look=(-0.7, 0.1) if t < tl + 0.6 else (0.7, 0.1)),
                  t_kw=dict(look=(0.7, -0.1)), z_kw=dict(look=(-0.7, 0.1)),
                  hen_kw=dict(head_turn=-20 if t < tl + 0.6 else 20, sit=1.0))
    if at(t, tp):
        sfx('squeak', t, -6)
    pairs = [(head_w(V), head_w(T), tl), (head_w(T), head_w(V), tl + 0.25), (head_w(V), head_w(Z), tl + 0.8),
             (head_w(Z), head_w(V), tl + 1.05), (head_w(Z), (QUEST_POS['cow'][0] - 1.2, QUEST_POS['cow'][1] - 0.2, 2.6), tl + 1.35)]
    for i, (a, b, tt) in enumerate(pairs):
        gaze(i, a, b, t, tt, 0.35, z_off=0.15 * (i % 2))
    keys = [(t0, (0.4, -6.6, 4.9), (0.0, 3.5, 1.9)),
            (t_end('gazes'), (-0.4, -5.6, 4.3), (0.0, 3.5, 2.0))]
    return cam(t, keys, fov=50)


# ---------------------------------------------------------------- 15. спогад: місто, світлофор
def take_flash(t):
    light('city')
    t0 = CUT_T['flash']
    tm = cue('можна')
    tz = cue('знак', 2)
    for nm in 'rg':
        o, col = TL_LAMP[nm]
        on = (t < tm - 0.1) if nm == 'r' else (t >= tm - 0.1)
        o.active_material.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 6.0 if on else 0.0
    if t >= tm - 0.1:
        s = pop(t, tm - 0.1, 0.25)
        floater(MOZHNA, (CX + 0.9, 1.4, 4.75 + 0.03 * math.sin(t * 5)), s)
        if at(t, tm - 0.1):
            sfx('ding', t, -2)
    # Ви утупились у світлофор; машина рушає
    go = seg(t, tm + 0.2, tm + 1.8)
    look = (0.6, 0.9)
    car_at(t, CX, 3.4 - 1.6 * go, 0, 3.0 * go, 0.015 * abs(math.sin(t * 9)) * (go > 0), v_kw=dict(look=look, expr='love' if t > tm else 'neutral'))
    # пішохід переходить зебру, не помічений; відскакує
    u = lin_seg(t, t0 + 0.2, t_end('flash') + 0.2)
    wc = walk_cycle(t, 2.4)
    jump = hop(t, tz - 0.1, tz + 0.45, 0.5)
    px = lerp(CX - 3.0, CX + 1.0, u) + (0 if t < tz else -0.5 * seg(t, tz - 0.1, tz + 0.3))
    apply_ch(PED, TR_PED, t, x=px, y=0.9, z=wc['z'] + jump, legs=wc['legs'] if not jump else (25, -25), roll=wc['roll'],
             rot=-15, arms={'l': ((-0.6, 1.6), (-0.9, 2.1 if jump else 1.2)), 'r': ((0.6, 1.6), (0.9, 2.1 if jump else 1.2))}, floor=0.0)
    if at(t, tz - 0.1):
        sfx('crash', t, -14)
        sfx('boing', t, -4)
    keys = [(t0, (CX - 0.3, -5.4, 2.6), (CX + 0.2, 2.4, 2.5)),
            (tm + 0.3, (CX + 0.1, -5.8, 3.1), (CX + 0.5, 2.0, 3.2)),
            (t_end('flash'), (CX + 0.2, -5.6, 2.5), (CX + 0.1, 1.6, 2.1))]
    return cam(t, keys, fov=50)


# ---------------------------------------------------------------- 16. погляд в очі
def take_eyes(t):
    light('village')
    t0 = CUT_T['eyes']
    te = cue('очі')
    car_at(t, 0.0, -0.75, 0, 12.6, 0.0, v_kw=dict(look=(0.8, 0.0), rot=8))
    zx, zy = 1.5, -2.0
    cow_at(t, zx + 2.3, zy + 0.45, True, walk=0, amp=0)
    woman_at(t, zx, zy, zx + 2.3, zy + 0.45, True, rot=-10, look=(-0.8, 0.0),
             nod=hop(t, te + 0.1, te + 0.6, 1.0))
    gaze(0, head_w(V), head_w(Z), t, cue('людині') - 0.1, 0.35, z_off=0.1)
    gaze(1, head_w(Z), head_w(V), t, cue('людині') + 0.15, 0.35, z_off=-0.05)
    star(0, ((head_w(V)[0] + head_w(Z)[0]) / 2, -2.2, 2.85), t, te, 0.6, 0.9)
    keys = [(t0, (0.9, -7.0, 2.6), (0.75, -1.2, 2.35)),
            (te, (0.8, -6.2, 2.55), (0.75, -1.2, 2.35)),
            (t_end('eyes'), (0.75, -5.9, 2.5), (0.75, -1.2, 2.35))]
    return cam(t, keys, fov=46)


# ---------------------------------------------------------------- 17. вивіска «СПІЛЬНИЙ ПРОСТІР»
def take_cafe(t):
    light('village')
    t0 = CUT_T['cafe']
    tf = cue('спільний') - 0.25
    u = seg(t, tf, tf + 0.35)
    CAFE_SIGN.rotation_euler = (0, 0, math.pi * u)
    if at(t, tf):
        sfx('flip', t, 0)
    if at(t, tf + 0.35):
        sfx('ding', t, -2)
    star(0, (CAFE_X + 1.8, CAFE_Y - 0.5, 3.6), t, tf + 0.35, 0.6, 1.0)
    # на площі всі ввічливо роз'їжджаються
    tt = t - t0
    car_at(t, lerp(-1.2, -2.6, lin_seg(t, t0, t_end('cafe'))), lerp(3.6, 2.0, lin_seg(t, t0, t_end('cafe'))), 25, tt * 2.0, 0.02 * abs(math.sin(t * 9)),
           v_kw=dict(look=(0.6, 0.2), expr='smile'))
    tractor_at(t, lerp(5.6, 2.6, lin_seg(t, t0, t_end('cafe'))), 3.0, -90, tt * 2.0, 0.8, 0.02 * abs(math.sin(t * 11)), t_kw=dict(look=(-0.6, 0), expr='smile'))
    hen_at(t, 0.8, 3.0, head_turn=20 * math.sin(t * 1.5), sit=1.0)
    gaze(0, head_w(V), head_w(T), t, cue('погляд', 2) - 0.1, 0.35, z_off=0.1)
    gaze(1, head_w(T), head_w(V), t, cue('погляд', 2) + 0.1, 0.35, z_off=-0.1)
    keys = [(t0, (CAFE_X - 0.3, CAFE_Y - 6.2, 3.9), (CAFE_X, CAFE_Y, 3.3)),
            (tf + 0.6, (CAFE_X - 0.2, CAFE_Y - 6.8, 3.7), (CAFE_X, CAFE_Y, 3.2)),
            (t_end('cafe'), (1.6, CAFE_Y - 11.5, 5.2), (1.2, 7.0, 2.2))]
    return cam(t, keys, fov=50)


# ---------------------------------------------------------------- 18. курка дивиться в камеру → сідає в рамку
def take_henend(t):
    light('village')
    t0 = CUT_T['henend']
    tk = cue('знак', 3)
    tp = cue('погляд', 3)
    tq = cue('питає')
    px, py = P_HERO.location.x, P_HERO.location.y
    zc = POLES['p_hero'][1]; fh = POLES['p_hero'][2]
    hx0, hy0 = px - 0.9, py + 0.1
    seat = (px, py - 0.02, zc - fh / 2 + 0.03)
    turn = seg(t, t0 + 0.15, t0 + 0.5)
    if t < tk + 0.1:
        hen_at(t, hx0, hy0, head_turn=lerp(35, 0, turn), head_tilt=-8 * turn, sit=1.0, look=(0, 0))
        if at(t, t0 + 0.3):
            sfx('whoosh', t, -10)
        if at(t, cue('очі', 2)):
            sfx('cluck', t, -6)
    else:
        u = clamp((t - (tk + 0.1)) / 0.75)
        p = parabola((hx0, hy0, 0.0), seat, 0.6, u)
        settle = seg(t, tp - 0.1, tp + 0.3)
        tilt = 22 * seg(t, tq - 0.1, tq + 0.2)
        hen_at(t, p[0], p[1], p[2], sit=1.0 if u >= 1 else 0.0, flap=(1.0 if u < 1 else 0.0) * abs(math.sin(t * 22)),
               head_tilt=tilt, sq=-0.12 * bounce(t, tk + 0.85, 1.0, 0.3) + 0.12 if u >= 1 and t < tk + 1.15 else 0.0,
               blink=0)
        if at(t, tk + 0.1):
            sfx('flap', t, 0)
        if at(t, tk + 0.85):
            sfx('thud', t, -6)
        if at(t, tq):
            sfx('cluck', t, -4)
    keys = [(t0, (hx0 + 1.4, hy0 - 3.2, 0.7), (hx0, hy0, 0.75)),
            (cue('очі', 2) - 0.1, (hx0 + 0.05, hy0 - 1.6, 0.85), (hx0, hy0, 0.9)),
            (tk + 0.1, (hx0 + 0.1, hy0 - 1.9, 0.95), (hx0 + 0.2, hy0, 1.0)),
            (tp, (px - 0.1, py - 4.4, zc - 0.2), (px, py, zc - 0.1)),
            (END_T, (px - 0.15, py - 3.7, zc - 0.25), (px, py, zc - 0.1))]
    return cam(t, keys, fov=46)


TAKES = dict(open=take_open, context=take_context, mine=take_mine, tractor=take_tractor, cow=take_cow, hen=take_hen,
             converge=take_converge, nod=take_nod, bow=take_bow, waltz=take_waltz, board=take_board, pole=take_pole,
             quest=take_quest, gazes=take_gazes, flash=take_flash, eyes=take_eyes, cafe=take_cafe, henend=take_henend)

# ================================================================= РЕНДЕР
R = scn.render
R.engine = 'CYCLES'
R.resolution_x, R.resolution_y = RX, RY
R.resolution_percentage = 100
R.fps = FPS
scn.cycles.samples = SPP
scn.cycles.use_denoising = True
scn.cycles.denoising_quality = 'FAST'
scn.cycles.denoising_prefilter = 'FAST'
scn.cycles.max_bounces = 3
scn.cycles.diffuse_bounces = 2
scn.cycles.glossy_bounces = 1
scn.cycles.transmission_bounces = 1
scn.cycles.use_adaptive_sampling = True
scn.view_settings.view_transform = 'Standard'
R.image_settings.file_format = 'PNG'
R.use_freestyle = True
R.line_thickness_mode = 'ABSOLUTE'
fs = bpy.context.view_layer.freestyle_settings
for l in list(fs.linesets):
    fs.linesets.remove(l)
LS = []
for nm, sil in (('outer', True), ('inner', False)):
    l = fs.linesets.new(nm)
    l.select_by_visibility = True; l.select_by_edge_types = True; l.select_by_collection = True
    l.collection = C_LINE; l.collection_negation = 'INCLUSIVE'
    l.select_silhouette = l.select_border = l.select_external_contour = sil
    l.select_crease = False; l.select_material_boundary = not sil
    stl = bpy.data.linestyles.new(nm + '_st'); stl.color = lin('#2a1d17')[:3]; stl.caps = 'ROUND'
    l.linestyle = stl
    LS.append((stl, 1.0 if sil else 0.6))


def set_lines(dist):
    vis_h = 2 * dist * math.tan(cam_d.angle_y / 2)
    px_per_H = RY / vis_h
    k = RY / 1280
    th = max(2.0 * k, min(9.0 * k, 0.042 * px_per_H))
    for stl, kk in LS:
        stl.thickness = max(1.4 * k, th * kk)


def render_take(name, t, path):
    reset_all()
    dist = TAKES[name](t)
    if name in ('flash',):
        light('city', dist)
    else:
        light('village', dist)
    set_lines(dist)
    R.filepath = path
    bpy.ops.render.render(write_still=True)
    if name == 'flash':
        flash_grade(path)


def flash_grade(path):
    """Спогад: приглушені кольори, віньєтка, тонка біла рамка-фото."""
    im = np.asarray(Image.open(path).convert('RGB'), dtype=np.float32)
    g = im.mean(axis=2, keepdims=True)
    im = im * 0.45 + g * 0.55
    im = im * np.array([1.0, 0.98, 0.93])
    H_, W_ = im.shape[:2]
    yy, xx = np.mgrid[0:H_, 0:W_]
    r = np.sqrt(((xx - W_ / 2) / (W_ / 2)) ** 2 + ((yy - H_ / 2) / (H_ / 2)) ** 2)
    im = im * (1 - 0.28 * np.clip(r - 0.55, 0, 1)[..., None])
    b = int(W_ * 0.025)
    im[:b] = im[-b:] = 246; im[:, :b] = im[:, -b:] = 246
    Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(path)


def frame(fr):
    t = fr / FPS
    out = os.path.join(OUT, f'f_{fr:04d}.png')
    tk = take_at(t)
    if len(tk) == 1:
        render_take(tk[0][0], t, out)
    else:
        parts = []
        for nm, wgt in tk:
            p = os.path.join(OUT, f'_tmp_{fr}_{nm}.png')
            render_take(nm, t, p)
            parts.append((np.asarray(Image.open(p).convert('RGB'), dtype=np.float32), wgt))
            os.remove(p)
        img = sum(a * wgt for a, wgt in parts)
        Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(out)


if __name__ == '__main__':
    LIST = os.environ.get('LIST')
    if LIST:
        frames = [int(x) for x in LIST.split(',')]
    else:
        a, b = (int(x) for x in os.environ.get('FRAMES', f'0-{NFR - 1}').split('-'))
        frames = list(range(a, b + 1, int(os.environ.get('STEP', 1))))
    if os.environ.get('SFX_ONLY'):
        frames = []
    for fr in frames:
        if os.environ.get('SKIP') and os.path.exists(os.path.join(OUT, f'f_{fr:04d}.png')):
            continue
        frame(fr)
        print('done', fr, flush=True)
    if os.environ.get('SFX_ONLY'):
        for fr in range(NFR):
            t = fr / FPS
            for nm, _ in take_at(t):
                reset_all()
                TAKES[nm](t)
        seen = set(); uniq = []
        for s in SFX:
            k = (s[0], round(s[1], 2))
            if k not in seen:
                seen.add(k); uniq.append(s)
        json.dump(dict(nfr=NFR, end=END_T, sfx=uniq, cuts=CUTS), open(os.path.join(HERE, 'audio', 'cues.json'), 'w'), ensure_ascii=False, indent=1)
        print('SFX', len(uniq), 'NFR', NFR)
