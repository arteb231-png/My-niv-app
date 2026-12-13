# «Середній попкорн»: 9:16, 30 fps, ≈61 с. Стиль Б («печиво»).
# OUT=dir RX=720 RY=1280 SPP=10 FRAMES=0-1832 /tmp/bv/bin/python film2.py
import os, sys, math, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa  (скидає сцену)
import chars
from chars import bucket, text_card, rbox_bm, cone_bm, proc_stripes, proc_ztone
import faces2
from PIL import Image, ImageDraw, ImageFont
import numpy as np
from mathutils import Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('OUT', '/tmp/film2')
RX = int(os.environ.get('RX', 720)); RY = int(os.environ.get('RY', 1280))
SPP = int(os.environ.get('SPP', 6))
FPS = 30
FD = os.path.join(OUT, '_faces'); os.makedirs(FD, exist_ok=True)
os.makedirs(OUT, exist_ok=True)

WORDS = json.load(open(os.path.join(HERE, 'audio', 'words.json')))['words']
END_T = WORDS[-1]['end'] + 0.2
NFR = int(math.ceil(END_T * FPS))


def cue(word, n=1):
    """Час початку n-го входження слова (без розділових знаків, без регістру)."""
    k = 0
    for w in WORDS:
        if w['text'].strip('«»,.!?:—').lower() == word.lower():
            k += 1
            if k == n:
                return w['start']
    raise KeyError(word)


# ---------------------------------------------------------------- утиліти часу
def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def ease(u):
    u = clamp(u)
    return u * u * (3 - 2 * u)


def seg(t, t0, t1):
    return ease((t - t0) / max(1e-6, (t1 - t0)))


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
    """Поява з відскоком: 0 → 1.12 → 1."""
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


SFX = []


def sfx(name, t, gain=0.0):
    SFX.append((name, round(t, 3), gain))


# ---------------------------------------------------------------- спільне
C_HIDE = C_ENV


def colmat(name, hexcol, **kw):
    return mat(name, hexcol, **kw)


def box(name, sx, sy, sz, hexcol, loc, c=None, r=0.0, parent=None, **kw):
    bm = rbox_bm(sx, sy, sz, r) if r else rbox_bm(sx, sy, sz, 0.001)
    return mesh_obj(name, bm, c or C_ENV, colmat(name + '_m', hexcol, **kw), parent=parent, loc=loc)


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


def flat_bucket(name, scale, loc=(0, 0, 0), parent=None):
    g = bucket(name, scale, parent, loc)
    if parent is None:
        g.scale = (scale, scale * FLAT * 1.6, scale)
    return g


def eaten(g, level):
    """Ховає верхні кульки попкорну (level 0..1 — скільки з'їдено)."""
    ks = [c for c in g.children if '_k' in c.name]
    ks.sort(key=lambda o: -o.location.z)
    n = int(round(level * len(ks)))
    for i, k in enumerate(ks):
        k.hide_render = i < n


def bubble_face(name, kind):
    """Очі середнього відерця (приманка): neutral / sad / wink / up."""
    path = os.path.join(FD, f'bucketface_{kind}.png')
    W, H = 512, 256
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    ink = (0x2a, 0x1d, 0x17, 255)
    for i, cx in enumerate((160, 352)):
        if kind == 'wink' and i == 1:
            d.arc([cx - 55, 90, cx + 55, 190], 200, 340, fill=ink, width=18)
            continue
        d.ellipse([cx - 62, 66, cx + 62, 190], fill=(0xfa, 0xf6, 0xee, 255), outline=ink, width=14)
        dy = {'sad': 22, 'up': -28}.get(kind, 0)
        d.ellipse([cx - 26, 104 + dy, cx + 26, 156 + dy], fill=ink)
        d.ellipse([cx + 2, 108 + dy, cx + 18, 124 + dy], fill=(255, 255, 255, 255))
        if kind == 'sad':
            d.line([cx - 60, 40 + (20 if i == 0 else -0), cx + 60, 40 + (0 if i == 0 else 20)], fill=ink, width=16)
    im.save(path)
    return path


def decal_plane(name, w, h, img_path, parent, loc, c=None):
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
    o = mesh_obj(name, bm, c or C_NO, m, smooth=False, parent=parent, loc=loc)
    return o, img


def sign(name, text, w, h, bg, fg, loc, parent=None, c=None, stripe=None, size=0.62):
    return text_card(name, text, w, h, bg, fg, parent, loc, c=c or C_LINE, stripe=stripe, size=size)


# ================================================================= ЛОКАЦІЯ 1: ФОЙЄ
FX = 0.0
wall = colmat('f_wall', '#2e2a5e', rough=0.9, edge=None, proc=proc_stripes(2, 1.6, 0.04, '#3a3570'))
box('f_back', 16, 0.2, 9, '#2e2a5e', (FX, 5.1, 4.5)).data.materials[0] = wall
box('f_floor', 16, 14, 0.1, '#9c2f4a', (FX, 0, -0.05), rough=0.95, proc=chars.proc_check(1.2, 0.03, k=0.86))
box('f_rail', 16, 0.15, 0.12, '#d8b04a', (FX, 5.0, 1.4), rough=0.35, spec=0.6)
box('f_rail2', 16, 0.15, 0.12, '#d8b04a', (FX, 5.0, 5.4), rough=0.35, spec=0.6)
box('f_ceil', 16, 14, 0.2, '#1f1c40', (FX, 0, 7.0))
# двері в зал з оксамитовими завісами
box('f_door', 1.8, 0.1, 3.0, '#120c18', (FX - 3.3, 5.0, 1.5), rough=1.0)
for s in (-1, 1):
    box(f'f_curtain{s}', 0.45, 0.25, 3.2, '#9c2f4a', (FX - 3.3 + s * 1.0, 4.9, 1.6), r=0.12, edge=0.22, proc=proc_stripes(0, 9, 0.5, '#7e2440'))
sign('f_exit', 'ЗАЛ 1', 1.2, 0.38, (0x1a, 0x14, 0x22, 255), (0xf2, 0xc2, 0x30, 255), (FX - 3.3, 4.85, 3.35), c=C_ENV)
# постер
sign('f_poster', 'КІНО', 1.2, 1.7, (0xe0, 0x7a, 0x2e, 255), (0x1f, 0x2a, 0x55, 255), (FX - 1.4, 4.95, 3.1), c=C_ENV, size=0.3)
# стійка каси
box('f_counter', 2.6, 0.9, 1.25, '#6e3820', (FX + 1.8, 1.75, 0.625), r=0.04, edge=1.3, rough=0.6)
box('f_counterfront', 2.5, 0.05, 0.95, '#d8403a', (FX + 1.8, 1.28, 0.6), proc=proc_stripes(0, 3, 0.5, '#faf6ee'))
box('f_countertop', 2.8, 1.0, 0.08, '#d8b04a', (FX + 1.8, 1.75, 1.27), rough=0.35, spec=0.6)
box('f_register', 0.55, 0.45, 0.4, '#4a4f5a', (FX + 2.75, 1.9, 1.5), r=0.04, edge=0.28)
box('f_regscreen', 0.36, 0.05, 0.18, '#23946a', (FX + 2.75, 1.66, 1.6), emit=1.2)
# меню-табло
box('f_menu', 3.6, 0.15, 1.9, '#1f2a55', (FX + 1.8, 4.95, 4.35), r=0.05, edge=1.8)
bulb_m = emis('f_bulb', '#ffd98a', 4.0)
for i in range(20):
    x = FX + 1.8 - 1.7 + i * 3.4 / 19
    for z in (5.32, 3.38):
        mesh_obj(f'f_bulb{i}_{z}', sphere_bm(0.045, sy=1, u=10, v=6), C_ENV, bulb_m, loc=(x, 4.85, z))
sign('f_menutitle', 'ПОПКОРН', 1.6, 0.36, (0x1f, 0x2a, 0x55, 255), (0xf2, 0xc2, 0x30, 255), (FX + 1.8, 4.85, 5.0), c=C_ENV)
box('f_shelf', 3.4, 0.5, 0.07, '#d8b04a', (FX + 1.8, 4.65, 3.62), rough=0.35, spec=0.6)
MENU_X = {'s': FX + 0.75, 'm': FX + 1.8, 'l': FX + 2.85}
MENU_SC = {'s': 0.62, 'm': 0.92, 'l': 1.22}
MB = {k: flat_bucket(f'menu_{k}', MENU_SC[k], (MENU_X[k], 4.55, 3.66)) for k in 'sml'}
PRICE = {}
for k, txt in (('s', '60 грн'), ('m', '130 грн'), ('l', '140 грн')):
    PRICE[k] = sign(f'price_{k}', txt, 0.86, 0.3, (0xfa, 0xf6, 0xee, 255), (0x2a, 0x1d, 0x17, 255), (MENU_X[k], 4.52, 3.4), c=C_LINE)
PRICE_GLOW = {k: sign(f'priceg_{k}', t, 0.92, 0.33, (0xf2, 0xc2, 0x30, 255), (0x2a, 0x1d, 0x17, 255), (MENU_X[k], 4.5, 3.4), c=C_LINE)
              for k, t in (('s', '60 грн'), ('m', '130 грн'), ('l', '140 грн'))}
# обличчя середнього відерця (приманка)
BF_IMG = {k: bubble_face('bf', k) for k in ('neutral', 'sad', 'wink', 'up')}
BF, BF_NODE = decal_plane('bucketface', 0.42, 0.21, BF_IMG['neutral'], None, (MENU_X['m'], 4.46, 3.98))
BF_CACHE = {}
# павутинка
web = curve_obj('web', 4, 0.006, colmat('webm', '#d8d0c0', emit=0.3), C_NO, None)
set_curve(web, [(MENU_X['m'] + 0.15, 4.3, 4.4), (MENU_X['m'] + 0.28, 4.3, 4.25), (MENU_X['m'] + 0.45, 4.3, 4.32), (MENU_X['m'] + 0.55, 4.3, 4.6)])
# апарат попкорну — практичне джерело
box('f_pm_base', 1.0, 0.8, 0.9, '#d8403a', (FX + 4.2, 2.9, 0.45), r=0.04, edge=0.5)
box('f_pm_glass', 1.0, 0.8, 1.1, '#ffe7a8', (FX + 4.2, 2.9, 1.45), emit=1.6, rough=0.2)
box('f_pm_top', 1.1, 0.9, 0.25, '#d8403a', (FX + 4.2, 2.9, 2.12), r=0.04)
pl = bpy.data.lights.new('pm_light', 'POINT'); pl.energy = 120; pl.color = (1.0, 0.8, 0.5); pl.shadow_soft_size = 0.6
plo = bpy.data.objects.new('pm_light', pl); scn.collection.objects.link(plo); plo.location = (FX + 4.2, 2.3, 1.6)
# кола і начос
COLA = empty('cola')
mesh_obj('cola_cup', revolve_bm(catmull([(0, 0), (0.17, 0), (0.22, 0.7), (0.0, 0.7)], 4), seg=32), C_LINE,
         colmat('colam', '#d8403a', edge=0.2, proc=proc_ztone(0.25, 0.45, '#faf6ee', 1.0)), parent=COLA)
mesh_obj('cola_lid', revolve_bm(catmull([(0, 0.68), (0.235, 0.68), (0.235, 0.74), (0, 0.76)], 3), seg=32), C_LINE, colmat('colal', '#faf6ee', edge=0.2), parent=COLA)
st = curve_obj('cola_straw', 2, 0.02, colmat('straw', '#f2c230'), C_LINE, COLA); set_curve(st, [(0.05, 0, 0.7), (0.12, 0, 1.05)])
NACHO = empty('nacho')
mesh_obj('nacho_tray', revolve_bm(catmull([(0, 0), (0.34, 0), (0.4, 0.1), (0, 0.1)], 3), seg=32), C_LINE, colmat('trayc', '#faf6ee', edge=0.35), parent=NACHO)
for i in range(7):
    o = mesh_obj(f'nacho{i}', cone_bm(0.12, 0.08, 3), C_LINE, colmat(f'nachom{i}', '#f2c230', edge=0.1), parent=NACHO,
                 loc=(-0.22 + i * 0.075, -0.02, 0.15 + 0.04 * (i % 2)))
    o.rotation_euler = (math.pi / 2, 0, i * 0.7)
for o in (COLA, NACHO):
    o.scale = (1, FLAT * 1.6, 1)
# бульбашка думки
THINK = sign('think', '140 − 130 = 10', 1.5, 0.42, (0xfa, 0xf6, 0xee, 255), (0x2a, 0x1d, 0x17, 255), (0, 0, 0))
# «НЕ ДЛЯ ПРОДАЖУ», «ЕФЕКТ ПРИМАНКИ», гачок
NOTSALE = sign('notsale', 'НЕ ДЛЯ ПРОДАЖУ', 1.3, 0.3, (0xd8, 0x40, 0x3a, 255), (0xfa, 0xf6, 0xee, 255), (0, 0, 0))
LURE = sign('lure', 'ЕФЕКТ ПРИМАНКИ', 2.6, 0.55, (0xf2, 0xc2, 0x30, 255), (0x2a, 0x1d, 0x17, 255), (0, 0, 0))
HOOKLINE = curve_obj('hookline', 2, 0.008, MAT_INK, C_LINE, None)
HOOK = curve_obj('hook', 4, 0.022, MAT_BRASS, C_LINE, None)
# гроші й ноти
CASH = empty('cash')
for i in range(5):
    box(f'bill{i}', 0.42, 0.02, 0.22, '#7fb47c', (0, -0.01 * i, 0.012 * i), c=C_LINE, parent=CASH, r=0.005, proc=chars.proc_check(10, 0.08, k=0.8))
def glyph_png(kind):
    path = os.path.join(FD, f'glyph_{kind}.png')
    im = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    ink = (0x2a, 0x1d, 0x17, 255)
    if kind == 'note':
        d.ellipse([50, 160, 130, 220], fill=ink)
        d.rectangle([112, 40, 130, 190], fill=ink)
        d.polygon([(112, 40), (200, 70), (200, 100), (130, 80)], fill=ink)
    else:
        pts = []
        for k in range(8):
            r = 120 if k % 2 == 0 else 34
            a = k * math.pi / 4
            pts.append((128 + r * math.sin(a), 128 - r * math.cos(a)))
        d.polygon(pts, fill=(0xf2, 0xc2, 0x30, 255), outline=ink, width=8)
    im.save(path)
    return path


NOTES = [decal_plane(f'note{i}', 0.3, 0.3, glyph_png('note'), None, (0, 0, 0))[0] for i in range(3)]
STARS = [decal_plane(f'star{i}', 0.34, 0.34, glyph_png('star'), None, (0, 0, 0))[0] for i in range(3)]

# ================================================================= ЛОКАЦІЯ 2: ЗАЛ
HX = 60.0
box('h_floor', 16, 16, 0.1, '#3a2030', (HX, 3, -0.05), rough=1)
box('h_back', 16, 0.2, 10, '#241a2e', (HX, 7.5, 5), rough=1, proc=proc_stripes(0, 1.2, 0.5, '#2c2038'))
sign('h_exit', 'ВИХІД', 1.0, 0.34, (0x14, 0x40, 0x2a, 255), (0x9f, 0xff, 0xb0, 255), (HX + 4.6, 7.35, 4.2), c=C_ENV)
bpy.data.materials['h_exit_m'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 3.0
_exit_img = bpy.data.materials['h_exit_m'].node_tree.nodes['Image Texture']
bpy.data.materials['h_exit_m'].node_tree.links.new(_exit_img.outputs['Color'], bpy.data.materials['h_exit_m'].node_tree.nodes['Principled BSDF'].inputs['Emission Color'])
ROWS = [(0.0, 0.0), (1.8, 0.5), (3.6, 1.0)]
seatm = colmat('seatm', '#9c2f4a', edge=0.55, dark=0.7, rough=0.8)
for ri, (yy, zz) in enumerate(ROWS):
    box(f'h_step{ri}', 16, 1.8, zz + 0.001, '#2a1824', (HX, yy + 0.6, zz / 2), rough=1)
    for si in range(7):
        x = HX - 3.75 + si * 1.25
        mesh_obj(f'h_seatc{ri}_{si}', rbox_bm(1.1, 0.6, 0.18, 0.06), C_ENV, seatm, loc=(x, yy, zz + 0.5))
        mesh_obj(f'h_seatb{ri}_{si}', rbox_bm(1.1, 0.14, 0.95, 0.07), C_ENV, seatm, loc=(x, yy + 0.38, zz + 0.98))
for s in (-1, 1):
    for k in range(6):
        mesh_obj(f'h_step_light{s}{k}', sphere_bm(0.04, sy=1, u=8, v=6), C_ENV, emis('stepl', '#ffcf7a', 3), loc=(HX + s * 4.6, -1 + k * 1.4, 0.05 + 0.18 * k))
BIN = empty('bin', None, (HX + 4.9, -0.5, 0))
mesh_obj('bin_body', revolve_bm(catmull([(0, 0), (0.5, 0), (0.6, 1.2), (0.64, 1.26), (0, 1.26)], 4), seg=40), C_LINE,
         colmat('binm', '#4a4f5a', edge=0.6, proc=chars.proc_lines(2, 6, 0.06, k=0.75)), parent=BIN).scale = (1, 0.6, 1)
PILE = [flat_bucket(f'pile{i}', 0.9) for i in range(26)]
random.seed(7)
PILE_POS = []
for i in range(26):
    if i == 0:
        PILE_POS.append((0.0, 0.0, 0.85, 0))
    else:
        layer = (i - 1) // 5
        k = (i - 1) % 5
        PILE_POS.append(((k - 2) * 0.32 + random.uniform(-0.06, 0.06), -0.05 * (k % 2), 1.0 + layer * 0.42 + random.uniform(0, 0.08), random.uniform(-25, 25)))
PILE_FROM = [(HX + random.uniform(-3.5, 2.5), ROWS[random.randrange(3)][0], 2.0) for _ in range(26)]

# ================================================================= ЛОКАЦІЯ 3: АУДИТОРІЯ
AX = 120.0
box('a_floor', 16, 14, 0.1, '#b98a5a', (AX, 2, -0.05), rough=0.8, proc=chars.proc_lines(0, 2.2, 0.04, k=0.85))
box('a_back', 16, 0.2, 10, '#e9dfc4', (AX, 4.6, 5), rough=0.95)
box('a_wainscot', 16, 0.25, 1.1, '#7a8a3a', (AX, 4.45, 0.55), edge=None)
box('a_window', 1.6, 0.1, 2.2, '#cfe8f6', (AX - 4.2, 4.45, 3.0), emit=1.5)
box('a_winframe', 1.8, 0.12, 2.4, '#faf6ee', (AX - 4.2, 4.5, 3.0))
box('a_board_frame', 4.9, 0.14, 2.9, '#8a5a3a', (AX, 4.4, 3.25), r=0.04, edge=2.4)
box('a_board', 4.7, 0.12, 2.7, '#2f4a3a', (AX, 4.33, 3.25), rough=0.95)
HEAD = sign('a_head', 'РЕКЛАМА ЖУРНАЛУ', 2.2, 0.3, (0xfa, 0xf6, 0xee, 255), (0x2a, 0x1d, 0x17, 255), (AX, 4.2, 4.42), c=C_LINE)
CARD_X = [AX - 1.4, AX, AX + 1.4]
CARDS = [sign(f'a_card{i}', t, 1.25, 0.55, (0xfa, 0xf6, 0xee, 255), (0x1f, 0x2a, 0x55, 255), (CARD_X[i], 4.18, 3.95), c=C_LINE, stripe=s, size=0.36)
         for i, (t, s) in enumerate((('ІНТЕРНЕТ $59', (0x4a, 0x7a, 0xb8, 255)), ('ПАПІР $125', (0xd8, 0x96, 0x2a, 255)), ('КОМПЛЕКТ $125', (0x23, 0x94, 0x6a, 255))))]
STAMP = sign('a_stamp', 'ПРИМАНКА', 1.1, 0.26, (0xd8, 0x40, 0x3a, 255), (0xfa, 0xf6, 0xee, 255), (0, 0, 0))
COUNT = {}
for i, vals in enumerate((('16', '68'), ('0',), ('84', '32'))):
    for v in vals:
        COUNT[(i, v)] = sign(f'a_cnt{i}_{v}', v, 0.7, 0.46, (0x2f, 0x4a, 0x3a, 255), (0xf2, 0xc2, 0x30, 255), (CARD_X[i], 4.15, 2.5), c=C_NO, size=0.85)
RIBBON = empty('ribbon', None, (CARD_X[2], 4.12, 3.95))
rbm = colmat('ribm', '#d8403a', edge=0.2, rough=0.4)
box('rib_v', 0.12, 0.05, 0.6, '#d8403a', (0, 0, 0), c=C_LINE, parent=RIBBON)
box('rib_h', 1.34, 0.05, 0.12, '#d8403a', (0, -0.01, 0), c=C_LINE, parent=RIBBON)
for s in (-1, 1):
    mesh_obj(f'rib_bow{s}', sphere_bm(0.12, sx=1, sz=0.6, u=16, v=8), C_LINE, rbm, parent=RIBBON, loc=(s * 0.12, -0.06, 0.3)).rotation_euler = (0, s * 0.4, 0)
# 100 студентів-магнітів
magm = [colmat(f'mag{k}', h, edge=0.06, dark=0.8) for k, h in enumerate(('#9fc3e0', '#f3c6a0', '#c9b6e0', '#b8d8a8', '#f0d48a'))]
MAGS = []
for i in range(100):
    g = empty(f'mag{i}')
    mesh_obj(f'magf{i}', sphere_bm(0.045, sy=0.4, u=14, v=8), C_LINE, colmat('magskin', '#f3e4c5', edge=0.05, dark=0.85), parent=g)
    mesh_obj(f'magh{i}', sphere_bm(0.049, sy=0.4, u=14, v=8, keep=lambda p: p.z > 0.012), C_LINE, magm[i % 5], parent=g, loc=(0, 0.002, 0.003))
    MAGS.append(g)


def mag_grid(i):
    r, c = divmod(i, 10)
    return (AX - 0.58 + c * 0.13, 4.12, 3.65 - r * 0.15)


def mag_group(i, groups):
    """groups: [(card_index, count)] → позиція i-го магніта під картками, 8 у ряд."""
    k = i
    for ci, n in groups:
        if k < n:
            r, c = divmod(k, 12)
            return (CARD_X[ci] - 0.55 + c * 0.1, 4.12, 3.52 - r * 0.11)
        k -= n
    return mag_grid(i)


# ================================================================= ПЕРСОНАЖІ
V = chars.build_V()
K = chars.build_K()
U = chars.build_U()
M1 = chars.build_M('M1', '#b7a3c9', '#e6bf6a', '#a9782f', 0)   # перехожий у фойє
MN = chars.build_M('MN', '#a9c7a0', '#8a4a2a', '#5a2c18', 2)   # наступний покупець
HALL_M = [chars.build_M(f'HM{i}', c, hl, hd, i % 3) for i, (c, hl, hd) in enumerate((
    ('#c9a3a3', '#2a1d17', '#4a3a30'), ('#a3b9c9', '#e6bf6a', '#a9782f'), ('#c9c3a3', '#c89a5a', '#8a6430'),
    ('#b0a3c9', '#8a4a2a', '#5a2c18'), ('#a3c9b6', '#2a1d17', '#4a3a30'), ('#c9b3a3', '#d0642a', '#9a3e1a')))]
HALL_SEATS = [(-2.5, 0), (2.5, 0), (-1.25, 1), (1.25, 1), (3.75, 1), (0.0, 2)]
ALL_CH = [V, K, U, M1, MN] + HALL_M
for ch in ALL_CH:
    ch.shadow = mesh_obj(ch.name + '_sh', disc_bm(1.0, 0.002, 40), C_NO, MAT_SHADOW)
    ch.shadow.rotation_euler = (math.pi / 2, 0, 0)
V_BUCKET = bucket('v_bucket', 1.8, V.root)
K_BUCKET = bucket('k_bucket', 1.8, K.root)
HM_BUCKETS = [bucket(f'hm_b{i}', 1.0, ch.root) for i, ch in enumerate(HALL_M)]
V_COLA = COLA; V_NACHO = NACHO
U_PTR = U.pointer
MN_BUCKET = bucket('mn_bucket', 1.8, MN.root)
PROPS = [V_BUCKET, K_BUCKET, MN_BUCKET, U_PTR] + HM_BUCKETS

# ================================================================= СВІТЛО Й КАМЕРА
w = scn.world = bpy.data.worlds.new('w')
BG = w.node_tree.nodes['Background']
sun = bpy.data.lights.new('sun', 'SUN'); SO = bpy.data.objects.new('sun', sun); scn.collection.objects.link(SO)
sun.angle = math.radians(6)
cam_d = bpy.data.cameras.new('cam')
cam_d.sensor_fit = 'VERTICAL'
cam_d.angle_y = math.radians(52)
cam_d.clip_start = 0.05; cam_d.clip_end = 200
CAM = bpy.data.objects.new('cam', cam_d); scn.collection.objects.link(CAM); scn.camera = CAM
fill = bpy.data.lights.new('fill', 'AREA'); fill.size = 5
FO = bpy.data.objects.new('fill', fill); scn.collection.objects.link(FO)
FO.parent = CAM; FO.location = (0, 0.6, 1.2)  # тепле підсвічування з боку камери
if hasattr(fill, 'use_shadow'):
    fill.use_shadow = False
cam_d.dof.use_dof = True
cam_d.dof.aperture_fstop = 1.4


def light(preset, t=0.0):
    if preset == 'foyer':
        sun.energy, sun.color = 1.6, (1.0, 0.85, 0.66)
        SO.rotation_euler = Vector((0.5, 1.0, -0.6)).to_track_quat('-Z', 'Y').to_euler()
        fill.energy, fill.color = 70, (1.0, 0.87, 0.72)
        BG.inputs[0].default_value = lin('#8a5a60'); BG.inputs[1].default_value = 0.45
    elif preset == 'hall':
        flick = 1 + 0.06 * math.sin(t * 7.3) + 0.04 * math.sin(t * 13.1)
        sun.energy, sun.color = 0.9 * flick, (0.75, 0.85, 1.0)
        SO.rotation_euler = Vector((0.1, 1.0, -0.25)).to_track_quat('-Z', 'Y').to_euler()
        fill.energy, fill.color = 30, (1.0, 0.78, 0.55)
        BG.inputs[0].default_value = lin('#2a2850'); BG.inputs[1].default_value = 0.35
    elif preset == 'day':
        sun.energy, sun.color = 1.7, (0.95, 0.98, 1.0)
        SO.rotation_euler = Vector((0.6, 1.0, -0.8)).to_track_quat('-Z', 'Y').to_euler()
        fill.energy, fill.color = 50, (1.0, 0.97, 0.92)
        BG.inputs[0].default_value = lin('#cfe0ea'); BG.inputs[1].default_value = 0.6


def catmull_pt(P, u):
    """Catmull–Rom по списку точок, u ∈ [0, n-1]."""
    n = len(P)
    i = int(clamp(math.floor(u), 0, n - 2))
    t = u - i
    p0 = P[max(0, i - 1)]; p1 = P[i]; p2 = P[i + 1]; p3 = P[min(n - 1, i + 2)]
    return tuple(0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3)
                 for a, b, c, d in zip(p0, p1, p2, p3))


def cam_path(t, keys):
    """keys: [(час, позиція, ціль)]. Гладкий проліт через ключі; час → параметр із неперервною швидкістю."""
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


def set_cam(pos, tgt, t, roll=0.0):
    # «дихання з рук»
    br = Vector((0.012 * math.sin(t * 1.3), 0.008 * math.sin(t * 0.9 + 1), 0.01 * math.sin(t * 1.7 + 2)))
    pos = pos + br
    d = (tgt - pos)
    q = d.to_track_quat('-Z', 'Y')
    if roll:
        q = q @ Quaternion((0, 0, 1), math.radians(roll))
    CAM.location = pos
    CAM.rotation_euler = q.to_euler()
    cam_d.dof.focus_distance = d.length
    return d.length


# ================================================================= ОБЛИЧЧЯ: доріжка, кліпання, синхрон
class Track:
    def __init__(self, keys, blinks_phase=0.0):
        self.keys = sorted(keys, key=lambda k: k[0])
        self.ph = blinks_phase

    def at(self, t, fr):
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
        # життя між змінами: кліпання ≈ кожні 3,4 с
        pp = (t + self.ph) % 3.4
        if pp < 1 / FPS * 1.5:
            blink = max(blink, 2)
        elif pp < 3 / FPS:
            blink = max(blink, 1)
        return expr, look, blink


def talk_shape(t, t0, t1):
    if t0 <= t <= t1:
        i = int((t - t0) * FPS / 3)
        return 'AOEAMEOA'[i % 8]
    return None


TR_V = Track([(0, 'joy'), (3.6, 'smile', (0.2, 0.7)), (5.9, 'smile', (0.5, 0.8)), (cue('хмикаєте') - 0.1, 'sly', (0.3, 0.2)),
              (cue('десять') - 0.08, 'suspect', (0.3, 0.6)), (cue('вдвічі') - 0.1, 'saucer'), (cue('касир') - 0.1, 'joy'),
              (cue('несете', 2) - 0.1, 'sly', (-0.4, 0.2)), (cue('трофей') - 0.1, 'joy'),
              (cue('залі') - 0.1, 'smile', (0, -0.3)), (cue('здаєтеся') - 0.1, 'tired'), (cue('решта') - 0.08, 'anger'), (cue('одне') + 0.2, 'smile', (0.7, 0))], 0.7)
TR_K = Track([(0, 'smile', (-0.5, 0)), (cue('касир') - 0.08, 'joy'), (cue('кола') + 0.1, 'smile', (-0.6, 0)),
              (cue('касир', 2) - 0.08, 'sly', (0.5, -0.4)), (cue('хто', 2) - 0.1, 'smile', (0.3, 0.8)), (cue('ну') - 0.08, 'sly', (0.2, 0.6)),
              (cue('називається') - 0.1, 'joy', (0.2, 0.6)), (54.5, 'smile', (-0.6, 0)), (cue('чудовий', 2) - 0.1, 'joy', (-0.5, 0))], 1.9)
TR_U = Track([(0, 'smile'), (cue('показують') - 0.1, 'neutral', (0.6, 0.6)), (cue('окремо') - 0.1, 'surprise', (0.7, 0.3)),
              (cue('прибирають') - 0.1, 'suspect', (0.8, 0.5)), (cue('приманка') - 0.1, 'sly', (0.6, 0.4))], 0.3)
TR_MN = Track([(0, 'smile', (0.6, 0.3)), (cue('подає') + 0.2, 'joy'), (cue('чудовий', 2) + 0.4, 'shock')], 1.1)
TR_M = Track([(0, 'smile', (0, 0.6))], 0.0)
TR_HM = [Track([(0, 'tired' if i % 2 else 'smile', (0.3 * ((-1) ** i), 0.7))], i * 0.57) for i in range(6)]


def apply_ch(ch, tr, t, fr, talk=None, **kw):
    expr, look, blink = tr.at(t, fr)
    if 'look' in kw and kw['look'] is not None:
        look = kw.pop('look')
    else:
        kw.pop('look', None)
    br = 0.007 * math.sin(t * 2 * math.pi / 3.2 + sum(map(ord, ch.name)) % 7)
    return chars.pose(ch, FD, expr=expr, look=look, blink=blink, talk=talk, shadow=ch.shadow, breath=br, **kw)


def arms_rest(ch, sw=0.0):
    return {k: ((v[0][0] + (sw if k == 'l' else -sw) * 0.5, v[0][1]), (v[1][0] + (sw if k == 'l' else -sw), v[1][1] + abs(sw) * 0.3))
            for k, v in ch.rest.items()}


def walk_cycle(t, rate=2.2, amp=1.0):
    ph = t * rate * math.pi
    return dict(legs=(16 * math.sin(ph) * amp, -16 * math.sin(ph) * amp), z=0.05 * abs(math.sin(ph)) * amp,
                roll=4 * math.sin(ph) * amp), 0.12 * math.sin(ph) * amp


HOLD_V = {'l': ((-0.62, 1.5), (-0.32, 1.6)), 'r': ((0.62, 1.5), (0.32, 1.6))}


# ================================================================= ДУБЛІ
T_FOYER2 = cue('касир', 2) - 0.07       # «А касир…» — гола склейка (стрибок місця)
T_HALL = cue('залі') - 0.12             # склейка в темряві дверей
T_AUD = cue('сто', 3) - 0.27            # наплив за формою: табло → дошка
T_AUD_END = cue('касир', 3) - 0.3       # наплив назад у фойє
DISS = 8 / FPS


def take_at(t):
    """Повертає [(дубль, вага)] для кадру; на напливах — два дублі."""
    if t < T_HALL:
        return [('foyer1', 1.0)]
    if t < T_FOYER2:
        return [('hall', 1.0)]
    if t < T_AUD - DISS:
        return [('foyer2', 1.0)]
    if t < T_AUD:
        u = (t - (T_AUD - DISS)) / DISS
        return [('foyer2', 1 - u), ('aud', u)]
    if t < T_AUD_END - DISS:
        return [('aud', 1.0)]
    if t < T_AUD_END:
        u = (t - (T_AUD_END - DISS)) / DISS
        return [('aud', 1 - u), ('foyer3', u)]
    return [('foyer3', 1.0)]


def reset_all():
    for ch in ALL_CH:
        hide(ch.root, True); ch.shadow.hide_render = True
    for o in (COLA, NACHO, THINK, NOTSALE, LURE, HOOKLINE, HOOK, CASH, RIBBON, STAMP, HEAD, BF, web):
        hide(o, True)
    for o in NOTES + STARS + list(COUNT.values()) + CARDS + list(PRICE_GLOW.values()):
        hide(o, True)
    for g in PILE + MAGS:
        hide(g, True)
    hide(V_BUCKET, True); hide(K_BUCKET, True)
    for b in HM_BUCKETS:
        hide(b, True)
    for k in 'sml':
        MB[k].location = (MENU_X[k], 4.55, 3.66)
        MB[k].rotation_euler = (0, 0, 0)
        MB[k].scale = (MENU_SC[k], MENU_SC[k] * FLAT * 1.6, MENU_SC[k])
        eaten(MB[k], 0.0)
    eaten(V_BUCKET, 0)
    BF.location = (MENU_X['m'], 4.46, 3.98); BF.rotation_euler = (0, 0, 0)


def show_ch(ch):
    hide(ch.root, False); ch.shadow.hide_render = False
    for o in PROPS:
        if o.parent is ch.root:
            hide(o, True)


def set_bf(kind):
    hide(BF, False)
    if kind not in BF_CACHE:
        BF_CACHE[kind] = bpy.data.images.load(BF_IMG[kind])
    BF_NODE.image = BF_CACHE[kind]


def star(i, pos, t, t0, dur=0.6, size=1.0):
    if t0 <= t <= t0 + dur:
        u = (t - t0) / dur
        hide(STARS[i], False)
        s = size * math.sin(u * math.pi)
        STARS[i].location = pos
        STARS[i].scale = (s, s, s)
        STARS[i].rotation_euler = (0, u * 2.5, 0)


def menu_highlight(t):
    for k, word in (('s', ('малий', 2)), ('m', ('середній', 1)), ('l', ('великий', 1))):
        t0 = cue(*word)
        on = t0 - 0.05 <= t <= t0 + 1.4
        hide(PRICE_GLOW[k], not on)
        b = bounce(t, t0 - 0.05, 0.18, 0.4)
        s = MENU_SC[k] * b
        MB[k].scale = (s, s * FLAT * 1.6, s)


# ---------------------------------------------------------------- дубль 1: фойє
def take_foyer1(t, fr):
    light('foyer')
    show_ch(V); show_ch(K)
    set_bf('neutral')
    menu_highlight(t)
    t_wipe = 3.48
    # K за стійкою
    kt = 0.0
    k_arms = K.rest
    k_talk = talk_shape(t, cue('чудовий'), cue('чудовий') + 0.85)
    if cue('вдвічі') - 0.45 <= t < cue('вдвічі') + 0.25:
        u = seg(t, cue('вдвічі') - 0.45, cue('вдвічі') - 0.1)
        k_arms = {'l': K.rest['l'], 'r': ((0.3, lerp(1.4, 1.9, u)), (lerp(0.6, -0.3, u), lerp(1.2, 2.0, u)))}
    if cue('кола') - 0.3 <= t < cue('несете', 2):
        u = seg(t, cue('кола') - 0.3, cue('кола'))
        k_arms = {'l': ((-0.75, 1.5), (lerp(-0.78, -0.95, u), lerp(1.02, 1.45, u))), 'r': ((0.75, 1.5), (lerp(0.78, 0.95, u), lerp(1.02, 1.45, u)))}
    apply_ch(K, TR_K, t, fr, x=FX + 1.8, y=2.25, arms=k_arms, talk=k_talk, tilt=3 * math.sin(t * 1.4))
    # V
    if t < t_wipe:
        # гачок: V тягне велетенське відро до камери, хитається
        u = clamp(t / 3.4)
        wc, sw = walk_cycle(t, 2.4, 0.8)
        x = lerp(FX + 0.2, FX - 0.1, u); y = lerp(1.0, -1.3, u)
        apply_ch(V, TR_V, t, fr, x=x, y=y, z=wc['z'], legs=wc['legs'], roll=wc['roll'] * 1.6 + 3 * math.sin(t * 5), arms=HOLD_V,
                 tilt=-4 + 3 * math.sin(t * 3))
        hide(V_BUCKET, False); V_BUCKET.location = (0, -1.4, 1.02)
        sfx('step', 0.3) if fr == 9 else None
        tgt_x = x
    else:
        vx, vy = FX + 0.15, 0.95
        arms = arms_rest(V)
        if t < cue('вдвічі') - 0.1:
            # палець на маленькому відерці / рахує
            if t < cue('хмикаєте') - 0.2:
                arms = {'l': V.rest['l'], 'r': ((0.62, 1.95), (0.85, 2.35))}
            hide(V_BUCKET, True)
        else:
            hide(V_BUCKET, False)
            u = seg(t, cue('вдвічі') - 0.1, cue('вдвічі') + 0.25)
            V_BUCKET.location = (lerp(1.2, 0, u), -1.4, lerp(2.4, 1.02, u) + hop(t, cue('вдвічі') + 0.25, cue('вдвічі') + 0.45, 0.05))
            arms = HOLD_V
            if abs(t - (cue('вдвічі') + 0.25)) < 0.02:
                sfx('thud', t)
        x, z, roll, legs, rot = vx, 0.0, 0.0, (0, 0), 0.0
        sq = 0.08 * math.sin(clamp((t - cue('вдвічі') - 0.25) / 0.25) * math.pi) if t > cue('вдвічі') + 0.25 else 0.0
        if t >= cue('несете', 2) - 0.2:
            # трофейний хід до дверей зали
            t0 = cue('несете', 2) - 0.2
            u = clamp((t - t0) / (T_HALL - t0))
            wc, sw = walk_cycle(t - t0, 2.3, 1.0)
            x = lerp(vx, FX - 3.3, u); vy2 = lerp(vy, 4.6, u ** 1.6)
            vy = vy2
            z = wc['z']; legs = wc['legs']; roll = wc['roll']; rot = -25 * seg(t, t0, t0 + 0.2)
            hide(COLA, False); COLA.location = (x - 0.62, vy - 0.3, 1.2 + z); COLA.scale = (0.6, 0.6 * FLAT * 1.6, 0.6)
            hide(NACHO, False); NACHO.location = (x + 0.62, vy - 0.3, 1.45 + z); NACHO.scale = (0.6, 0.6 * FLAT * 1.6, 0.6); NACHO.rotation_euler = (0, math.radians(6 * math.sin(t * 5)), 0)
            star(0, (x + 0.5, vy - 0.9, 3.2), t, cue('трофей') - 0.05, 0.6, 1.1)
        apply_ch(V, TR_V, t, fr, x=x, y=vy, z=z, legs=legs, roll=roll, rot=rot, arms=arms, sq=sq,
                 talk=talk_shape(t, cue('середній', 2), cue('бере') + 0.45))
        tgt_x = x
    # кола й начос з'являються на стійці
    if cue('кола') - 0.05 <= t < cue('несете', 2) - 0.2:
        hide(COLA, False); s = 0.7 * pop(t, cue('кола') - 0.05)
        COLA.location = (FX + 1.25, 1.55, 1.31); COLA.scale = (s, s * FLAT * 1.6, s)
        if t >= cue('начос') - 0.05:
            hide(NACHO, False); s2 = 0.8 * pop(t, cue('начос') - 0.05)
            NACHO.location = (FX + 2.2, 1.5, 1.31); NACHO.scale = (s2, s2 * FLAT * 1.6, s2)
    # бульбашка думки
    if cue('десять') - 0.05 <= t < cue('вдвічі') - 0.15:
        hide(THINK, False); s = pop(t, cue('десять') - 0.05)
        THINK.location = (FX + 0.05, 0.6, 3.4); THINK.scale = (s, s, s)
    # зірочка касира
    star(1, (FX + 1.95, 1.9, 2.15), t, cue('сяє') - 0.1, 0.7, 0.9)
    # перехожий-шторка
    if 3.3 <= t <= 3.75:
        show_ch(M1)
        u = (t - 3.3) / 0.45
        wc, sw = walk_cycle(t, 2.6)
        apply_ch(M1, TR_M, t, fr, x=lerp(2.2, -2.2, u), y=-3.65, legs=wc['legs'], z=wc['z'], rot=-30)
    # камера
    if t < t_wipe:
        keys = [(0.0, (0.5, -5.4, 2.6), (0.2, 1.0, 2.2)), (1.6, (0.3, -4.9, 2.65), (0.0, 0.2, 2.3)), (3.48, (0.0, -4.2, 2.7), (-0.1, -1.0, 2.35))]
    else:
        t1 = cue('малий', 2); t2 = cue('середній'); t3 = cue('великий'); t4 = cue('хмикаєте')
        t5 = cue('вдвічі'); t6 = cue('касир'); t7 = cue('кола'); t8 = cue('несете', 2)
        keys = [(t_wipe, (FX + 0.5, -3.6, 2.7), (FX + 0.5, 1.2, 2.4)),
                (t1 - 0.35, (FX + 0.7, -3.0, 3.0), (FX + 0.7, 2.0, 3.1)),
                (t1 + 0.1, (FX + 0.8, -0.9, 3.55), (MENU_X['s'], 4.5, 3.75)),
                (t2 + 0.1, (FX + 1.8, -0.8, 3.6), (MENU_X['m'], 4.5, 3.75)),
                (t3 + 0.1, (FX + 2.8, -0.85, 3.6), (MENU_X['l'], 4.5, 3.75)),
                (t4 - 0.05, (FX + 0.6, -1.4, 3.0), (FX + 0.1, 2.0, 2.7)),
                (t4 + 0.6, (FX - 0.3, -1.6, 2.65), (FX - 0.35, 0.95, 2.45)),
                (t5 - 0.3, (FX - 0.25, -1.9, 2.7), (FX - 0.3, 0.95, 2.55)),
                (t5 + 0.6, (FX + 0.4, -3.0, 2.75), (FX + 0.5, 1.2, 2.3)),
                (t6 + 0.15, (FX + 1.6, -0.9, 2.65), (FX + 1.8, 2.25, 2.35)),
                (t7 + 0.2, (FX + 1.4, -2.6, 2.6), (FX + 1.5, 1.6, 1.9)),
                (t8 + 0.3, (FX - 0.6, -3.2, 2.7), (FX - 0.8, 1.5, 2.3)),
                (T_HALL - 0.35, (FX - 2.8, -0.6, 2.6), (FX - 3.3, 4.0, 2.3)),
                (T_HALL, (FX - 3.25, 3.0, 2.2), (FX - 3.3, 6.0, 2.0))]
    pos, tgt = cam_path(t, keys)
    return set_cam(pos, tgt, t)


# ---------------------------------------------------------------- дубль 2: зал
def take_hall(t, fr):
    light('hall', t)
    show_ch(V)
    x0 = HX
    t_throw = cue('решта') - 0.05
    lv = seg(t, cue('здаєтеся'), cue('третині') + 0.3) * 0.5
    # V сидить у першому ряду
    arms = HOLD_V
    hide(V_BUCKET, t >= t_throw + 0.12)
    V_BUCKET.location = (0, -1.4, 0.85)
    eaten(V_BUCKET, lv)
    roll = 0
    if t >= t_throw - 0.25:
        u = seg(t, t_throw - 0.25, t_throw + 0.1)
        arms = {'l': V.rest['l'], 'r': ((0.7, lerp(1.5, 1.95, u)), (lerp(0.3, 1.0, u), lerp(1.6, 2.3, u)))}
        roll = -6 * u
        if t >= t_throw + 0.35:
            arms = arms_rest(V); roll = 0
    apply_ch(V, TR_V, t, fr, x=x0, y=ROWS[0][0] - 0.05, z=ROWS[0][1] + 0.58 - 1.0, leglen=0.42, arms=arms, roll=roll,
             floor=ROWS[0][1], tilt=-5 * seg(t, cue('здаєтеся'), cue('здаєтеся') + 0.3))
    # глядачі масовки
    for i, (ch, (sx, ri)) in enumerate(zip(HALL_M, HALL_SEATS)):
        show_ch(ch)
        yy, zz = ROWS[ri]
        thrown = False
        k = 1 + i * 3
        tf = cue('одне') + 0.2 + i * 0.22
        hide(HM_BUCKETS[i], t >= tf)
        HM_BUCKETS[i].location = (0, -1.4, 0.95)
        arms_h = {'l': ((-0.6, 1.5), (-0.3, 1.55)), 'r': ((0.6, 1.5), (0.3, 1.55))}
        if tf - 0.2 <= t < tf + 0.3:
            u = seg(t, tf - 0.2, tf)
            arms_h = {'l': arms_h['l'], 'r': ((0.7, lerp(1.5, 1.95, u)), (lerp(0.3, 1.0, u), lerp(1.55, 2.3, u)))}
        elif t >= tf + 0.3:
            arms_h = arms_rest(ch)
        apply_ch(ch, TR_HM[i], t, fr, x=x0 + sx, y=yy - 0.05, z=zz + 0.58 - 1.0, leglen=0.42, arms=arms_h, floor=zz)
    # смітник і гора відер
    n_in = 0
    for i, g in enumerate(PILE):
        if i == 0:
            ts, src = t_throw + 0.1, (x0 + 0.6, -0.3, 2.0)
        else:
            ts = cue('одне') + 0.2 + (i - 1) * (0.22 if i <= 9 else 0.09)
            src = PILE_FROM[i]
        dur = 0.55
        if t < ts:
            continue
        hide(g, False)
        u = clamp((t - ts) / dur)
        px, py, pz, pr = PILE_POS[i]
        dst = (BIN.location.x + px, BIN.location.y + py, pz)
        p = parabola(src, dst, 1.3, u)
        g.location = p
        g.rotation_euler = (0, math.radians(lerp(0, pr, u) + (1 - u) * 360 * (1 if i % 2 else -1)), 0)
        if u >= 1:
            n_in += 1
            # гег: верхівка завалюється
            if i >= 21 and t > cue('великі') + 0.1:
                v = seg(t, cue('великі') + 0.1, cue('великі') + 0.5)
                g.location = (dst[0] + v * (0.9 + 0.2 * (i % 3)), dst[1], dst[2] - v * (dst[2] - 0.45 - 0.15 * (i % 2)))
                g.rotation_euler = (0, math.radians(pr + v * 80 * (1 if i % 2 else -1)), 0)
        if abs(t - (ts + dur)) < 0.5 / FPS:
            sfx('thud', t, -4 if i else 0)
    # камера: від'їзд від V → бокова панорама за відром → кран над смітником
    keys = [(T_HALL, (x0, -1.9, 2.05), (x0, 0.0, 1.95)),
            (cue('третині'), (x0 + 0.1, -2.9, 2.2), (x0, 0.0, 1.85)),
            (t_throw + 0.25, (x0 + 1.4, -3.4, 2.3), (x0 + 2.8, 0.0, 1.8)),
            (cue('одне') + 0.2, (x0 + 3.9, -3.6, 2.3), (BIN.location.x, -0.5, 1.4)),
            (cue('повний'), (x0 + 3.6, -5.0, 2.8), (BIN.location.x - 0.6, 0.0, 1.9)),
            (T_FOYER2, (x0 + 3.0, -6.4, 3.4), (BIN.location.x - 1.0, 0.5, 2.2))]
    pos, tgt = cam_path(t, keys)
    return set_cam(pos, tgt, t)


# ---------------------------------------------------------------- дубль 3: фойє, приманка
def take_foyer2(t, fr):
    light('foyer')
    show_ch(K)
    t_q = cue('хто', 2)
    t_flip = cue('ну')
    t_lure = cue('називається')
    kind = 'neutral'
    if t >= t_q:
        kind = 'sad'
    if t >= t_lure:
        kind = 'up'
    set_bf(kind)
    hide(web, not (t_q <= t < t_flip))
    # касир рахує виручку
    k_arms = {'l': ((-0.62, 1.5), (-0.25, 1.62)), 'r': ((0.62, 1.5), (0.25, 1.62))}
    if t < t_q:
        hide(CASH, False)
        CASH.location = (FX + 1.8, 2.25 * 1.0 - 0.45, 1.72 + 0.03 * math.sin(t * 18))
        for i, n in enumerate(NOTES):
            ph = (t - T_FOYER2 + i * 0.5) % 1.5
            hide(n, False)
            n.location = (FX + 2.2 + 0.25 * i + 0.1 * math.sin(ph * 4), 1.9, 2.8 + ph * 0.5)
            s = math.sin(ph / 1.5 * math.pi); n.scale = (s, s, s)
        if fr % 6 == 0:
            sfx('flip', t, -8)
    talk = None
    tilt = 4 * math.sin(t * 3)
    # касир тягнеться до середнього відерця і перевертає його
    b = MB['m']
    if t >= t_flip - 0.4:
        u = seg(t, t_flip - 0.4, t_flip)
        k_arms = {'l': K.rest['l'], 'r': ((0.9, lerp(1.6, 2.3, u)), (lerp(0.8, 0.2, u), lerp(1.4, 3.3, u)))}
        tilt = 6 * u
    if t >= t_flip:
        u = seg(t, t_flip, t_flip + 0.35)
        b.rotation_euler = (0, math.radians(180 * u), 0)
        b.location = (MENU_X['m'], 4.55, 3.66 + 0.5 * math.sin(u * math.pi) + 0.55 * u)
        BF.location = (MENU_X['m'], 4.46, 3.98 + 0.5 * math.sin(u * math.pi) + 0.55 * u - 0.0 * u)
        BF.rotation_euler = (0, math.radians(180 * u), 0)
        if t >= cue('продажу') - 0.05:
            hide(NOTSALE, False); s = pop(t, cue('продажу') - 0.05)
            NOTSALE.location = (MENU_X['m'], 4.25, 3.55); NOTSALE.scale = (s, s, s)
            NOTSALE.rotation_euler = (0, math.radians(6 * math.sin(t * 3)), 0)
        if abs(t - t_flip) < 0.5 / FPS:
            sfx('whoosh', t)
    else:
        BF.location = (MENU_X['m'], 4.46, 3.98); BF.rotation_euler = (0, 0, 0)
    if t >= t_lure - 0.1:
        # гачок спускається й підвішує відерце
        u = seg(t, t_lure - 0.1, t_lure + 0.4)
        hz = lerp(6.9, 4.75, u)
        sway = 8 * math.sin((t - t_lure) * 3.2) * seg(t, t_lure + 0.3, t_lure + 0.6)
        hide(HOOKLINE, False); hide(HOOK, False)
        set_curve(HOOKLINE, [(MENU_X['m'], 4.3, 7.0), (MENU_X['m'], 4.3, hz)])
        set_curve(HOOK, [(MENU_X['m'], 4.3, hz), (MENU_X['m'], 4.3, hz - 0.25), (MENU_X['m'] + 0.14, 4.3, hz - 0.3), (MENU_X['m'] + 0.16, 4.3, hz - 0.18)])
        if t >= t_lure + 0.4:
            b.rotation_euler = (0, math.radians(sway), 0)
            b.location = (MENU_X['m'], 4.55, 3.66 + 0.55 + 0.15 * seg(t, t_lure + 0.4, t_lure + 0.6))
            BF.rotation_euler = (0, math.radians(sway), 0)
            BF.location = (MENU_X['m'], 4.46, 3.98 + 0.7)
            NOTSALE.location = (MENU_X['m'], 4.25, 3.55 + 0.7)
        if t >= cue('ефект') - 0.05:
            hide(LURE, False); s = pop(t, cue('ефект') - 0.05)
            LURE.location = (FX + 1.8, 4.0, 5.85); LURE.scale = (s, s, s)
        if abs(t - (t_lure + 0.4)) < 0.5 / FPS:
            sfx('ding', t)
    apply_ch(K, TR_K, t, fr, x=FX + 1.8, y=2.25, arms=k_arms, tilt=tilt, talk=talk)
    # камера: K → кран до відерця → наїзд на табло (форма для напливу)
    keys = [(T_FOYER2, (FX + 1.5, -1.6, 2.55), (FX + 1.8, 2.25, 2.25)),
            (t_q - 0.2, (FX + 1.9, -1.2, 2.6), (FX + 1.8, 2.25, 2.35)),
            (t_q + 0.45, (FX + 1.8, -0.4, 3.7), (MENU_X['m'], 4.5, 3.95)),
            (t_flip + 0.3, (FX + 1.75, -0.9, 3.9), (MENU_X['m'], 4.5, 4.2)),
            (t_lure + 0.3, (FX + 1.8, -2.0, 4.4), (FX + 1.8, 4.5, 4.7)),
            (T_AUD, (FX + 1.8, -1.0, 4.35), (FX + 1.8, 4.5, 4.4))]
    pos, tgt = cam_path(t, keys)
    return set_cam(pos, tgt, t)


# ---------------------------------------------------------------- дубль 4: аудиторія
def take_aud(t, fr):
    light('day')
    show_ch(U)
    t_100 = cue('сто', 3)
    t_ad = cue('рекламу')
    tc = [cue('інтернет'), cue('папір'), cue('обидва')]
    t_sort = cue('окремо') - 0.1
    t_rm = cue('прибирають')
    t_resort = cue('комплект', 2) - 0.1
    t_bait = cue('приманка')
    t_gift = cue('подарунком')
    # магніти-студенти
    for i, g in enumerate(MAGS):
        ts = t_100 + (i % 10) * 0.035 + (i // 10) * 0.035
        if t < ts:
            continue
        hide(g, False)
        s = pop(t, ts, 0.18)
        p = mag_grid(i)
        if t >= t_sort:
            u = seg(t, t_sort + (i % 13) * 0.02, t_sort + 0.45 + (i % 13) * 0.02)
            # 16 / 0 / 84
            order = (i * 37) % 100
            p2 = mag_group(order, [(0, 16), (1, 0), (2, 84)])
            p = parabola(p, p2, 0.15, u)
        if t >= t_resort:
            u = seg(t, t_resort + (i % 11) * 0.02, t_resort + 0.45 + (i % 11) * 0.02)
            order = (i * 37) % 100
            p1 = mag_group(order, [(0, 16), (1, 0), (2, 84)])
            p3 = mag_group(order, [(0, 68), (2, 32)])
            p = parabola(p1, p3, 0.15, u)
        g.location = p
        g.scale = (s, s * FLAT, s)
    if t_100 <= t < t_100 + 0.4 and fr % 2 == 0:
        sfx('tick', t, -10)
    # заголовок і картки
    if t >= t_ad - 0.05:
        hide(HEAD, False); s = pop(t, t_ad - 0.05); HEAD.scale = (s, s, s)
    for i, c in enumerate(CARDS):
        if t >= tc[i] - 0.05:
            hide(c, False)
            s = pop(t, tc[i] - 0.05, 0.18)
            c.scale = (s, s, s)
            c.location = (CARD_X[i], 4.18, 3.95)
            if abs(t - (tc[i] - 0.05)) < 0.5 / FPS:
                sfx('slap', t)
    # прибрати «папір», потім повернути як приманку
    if t >= t_rm:
        u = seg(t, t_rm + 0.1, t_rm + 0.5)
        CARDS[1].location = (CARD_X[1] + 2.5 * u, 4.18 - 1.2 * u, 3.95 + 1.5 * math.sin(u * math.pi))
        CARDS[1].rotation_euler = (0, math.radians(200 * u), 0)
        if abs(t - (t_rm + 0.1)) < 0.5 / FPS:
            sfx('whoosh', t)
    if t >= t_bait - 0.1:
        u = seg(t, t_bait - 0.1, t_bait + 0.25)
        CARDS[1].location = lerp((CARD_X[1] + 2.5, 2.98, 3.95), (CARD_X[1], 4.18, 3.95), u)
        CARDS[1].rotation_euler = (0, math.radians(lerp(200, 360, u)), 0)
        hide(STAMP, False); s = pop(t, t_bait + 0.2, 0.2)
        STAMP.location = (CARD_X[1], 4.05, 3.88); STAMP.scale = (s, s, s); STAMP.rotation_euler = (0, math.radians(-10), 0)
    if t >= t_gift - 0.05:
        hide(RIBBON, False); s = pop(t, t_gift - 0.05, 0.25)
        RIBBON.scale = (s, s, s)
        star(2, (CARD_X[2] + 0.5, 3.95, 4.3), t, t_gift, 0.7, 1.0)
        if abs(t - (t_gift - 0.05)) < 0.5 / FPS:
            sfx('ding', t)
    # лічильники
    vis = []
    if t >= cue('нуль') - 0.05:
        vis.append((1, '0'))
    if t >= cue('вісімдесят') - 0.05:
        vis += [(0, '16'), (2, '84')]
    if t >= t_rm:
        vis = [v for v in vis if v[0] != 1]
    if t >= cue('тридцять', 2) - 0.05:
        vis = [(0, '68'), (2, '32')]
    for key, o in COUNT.items():
        on = key in vis
        hide(o, not on)
        if on:
            t0 = {'0': cue('нуль'), '84': cue('вісімдесят'), '16': cue('вісімдесят'), '68': cue('тридцять', 2), '32': cue('тридцять', 2)}[key[1]] - 0.05
            s = pop(t, t0, 0.2); o.scale = (s, s, s)
    # учений з указкою
    arms = {'l': U.rest['l'], 'r': ((0.7, 1.75), (0.82, 2.05))}
    point_x = CARD_X[0]
    for i in range(3):
        if t >= tc[i] - 0.1:
            point_x = CARD_X[i]
    if t >= t_sort:
        point_x = CARD_X[2]
    if t >= t_rm - 0.2:
        point_x = CARD_X[1]
    if t >= t_resort:
        point_x = CARD_X[2]
    ux = AX - 2.7 + 0.1 * seg(t, tc[1] - 0.5, tc[2])
    reach = clamp((point_x - ux) / 4.0)
    arms = {'l': U.rest['l'], 'r': ((0.75, 1.9), (0.95 + 0.25 * reach, 2.15 + 0.15 * reach))}
    dirs = apply_ch(U, TR_U, t, fr, x=ux, y=3.45, arms=arms, rot=-25, tilt=3 * math.sin(t * 1.7))
    hide(U_PTR, False)
    hx, hz = chars.hand_pos(U, 'r', arms, dirs, 0.0)
    U_PTR.location = (hx, 0, hz - 0.1)
    U_PTR.rotation_euler = (0, math.radians(lerp(10, 55, reach)), 0)
    # камера: загальний → проліт уздовж карток → наїзд на подарунок
    keys = [(T_AUD - DISS, (AX, -4.2, 4.60), (AX, 4.2, 4.20)),
            (t_100 + 0.3, (AX - 0.5, -5.6, 4.00), (AX - 0.6, 4.2, 3.40)),
            (tc[0] + 0.2, (CARD_X[0] - 0.3, -3.2, 3.90), (CARD_X[0] - 0.2, 4.2, 3.60)),
            (tc[1] + 0.2, (CARD_X[1], -3.0, 3.95), (CARD_X[1], 4.2, 3.65)),
            (tc[2] + 0.2, (CARD_X[2] + 0.2, -3.1, 3.90), (CARD_X[2], 4.2, 3.60)),
            (t_sort + 0.4, (AX - 0.3, -5.6, 3.70), (AX - 0.3, 4.2, 3.10)),
            (t_rm + 0.2, (AX - 0.6, -5.0, 3.60), (AX - 0.6, 4.2, 3.10)),
            (t_resort + 0.5, (AX - 0.3, -5.6, 3.70), (AX - 0.3, 4.2, 3.10)),
            (t_gift, (CARD_X[2] - 0.2, -2.4, 3.90), (CARD_X[2] - 0.1, 4.2, 3.70)),
            (T_AUD_END, (CARD_X[2] - 0.3, -1.8, 3.95), (CARD_X[2] - 0.2, 4.2, 3.80))]
    pos, tgt = cam_path(t, keys)
    return set_cam(pos, tgt, t)


# ---------------------------------------------------------------- дубль 5: фойє, удар
def take_foyer3(t, fr):
    light('foyer')
    show_ch(K); show_ch(MN)
    t_give = cue('подає')
    t_wink = cue('працює')
    set_bf('wink' if t_wink - 0.05 <= t < t_wink + 0.6 else ('up' if t >= cue('середній', 4) else 'neutral'))
    menu_highlight(-10)
    # касир подає велетенське відро через стійку
    u = seg(t, t_give - 0.3, t_give + 0.5)
    k_arms = {'l': ((-0.8, 1.6), (lerp(-0.6, -1.1, u), lerp(1.5, 1.75, u))), 'r': ((0.8, 1.6), (lerp(0.6, 0.1, u), lerp(1.5, 1.75, u)))}
    hand_over = t >= t_give + 0.5
    hide(K_BUCKET, hand_over)
    K_BUCKET.location = (lerp(0, -1.4, u) * 2.2, -1.6, 1.25)
    apply_ch(K, TR_K, t, fr, x=FX + 1.8, y=2.25, arms=k_arms, talk=talk_shape(t, cue('чудовий', 2), cue('чудовий', 2) + 0.85), rot=-12 * u)
    # наступний покупець (масовка з обличчям): присідає під вагою
    sq = 0.0
    arms = arms_rest(MN)
    if hand_over:
        hide(V_BUCKET, True)
        arms = HOLD_V
        sq = 0.1 * (1 - clamp((t - t_give - 0.5) / 0.6)) * abs(math.sin((t - t_give - 0.5) * 9))
    mn_bucket = MN_BUCKET
    hide(mn_bucket, not hand_over)
    mn_bucket.location = (0, -1.4, 1.02)
    apply_ch(MN, TR_MN, t, fr, x=FX - 0.4, y=0.95, arms=arms, sq=sq, roll=3 * math.sin(t * 6) * (1 if hand_over else 0), rot=10)
    star(0, (MENU_X['m'] + 0.35, 4.1, 4.35), t, t_wink, 0.6, 0.9)
    if abs(t - t_wink) < 0.5 / FPS:
        sfx('ding', t, -2)
    keys = [(T_AUD_END - DISS, (FX + 0.9, -3.2, 2.8), (FX + 0.9, 1.6, 2.3)),
            (t_give + 0.4, (FX + 0.6, -2.9, 2.75), (FX + 0.6, 1.4, 2.25)),
            (cue('чудовий', 2) + 0.2, (FX + 1.5, -1.5, 2.6), (FX + 1.7, 2.25, 2.3)),
            (cue('середній', 4) + 0.3, (FX + 1.8, -0.9, 3.6), (MENU_X['m'], 4.5, 3.9)),
            (END_T, (MENU_X['m'], 2.3, 4.0), (MENU_X['m'], 4.5, 3.98))]
    pos, tgt = cam_path(t, keys)
    return set_cam(pos, tgt, t)


TAKES = dict(foyer1=take_foyer1, hall=take_hall, foyer2=take_foyer2, aud=take_aud, foyer3=take_foyer3)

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
    th = max(2.0, min(9.0, 0.042 * px_per_H))
    for stl, k in LS:
        stl.thickness = max(1.4, th * k)


def render_take(name, t, fr, path):
    reset_all()
    dist = TAKES[name](t, fr)
    set_lines(dist)
    R.filepath = path
    bpy.ops.render.render(write_still=True)


def frame(fr):
    t = fr / FPS
    out = os.path.join(OUT, f'f_{fr:04d}.png')
    tk = take_at(t)
    if len(tk) == 1:
        render_take(tk[0][0], t, fr, out)
    else:
        parts = []
        for nm, wgt in tk:
            p = os.path.join(OUT, f'_tmp_{fr}_{nm}.png')
            render_take(nm, t, fr, p)
            parts.append((np.asarray(Image.open(p).convert('RGB'), dtype=np.float32), wgt))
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
            reset_all()
            for nm, _ in take_at(t):
                TAKES[nm](t, fr)
        seen = set(); uniq = []
        for s in SFX:
            k = (s[0], round(s[1], 2))
            if k not in seen:
                seen.add(k); uniq.append(s)
        json.dump(dict(nfr=NFR, end=END_T, sfx=uniq, cuts=dict(hall=T_HALL, foyer2=T_FOYER2, aud=T_AUD, aud_end=T_AUD_END)),
                  open(os.path.join(HERE, 'audio', 'cues.json'), 'w'), ensure_ascii=False, indent=1)
        print('SFX', len(uniq), 'NFR', NFR)
