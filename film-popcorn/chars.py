# Персонажі фільму «Середній попкорн» (стиль Б). Імпортувати після lib.
import math, os
import bpy, bmesh
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFont
from lib import *  # noqa
import faces2

FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
TEX_DIR = os.environ.get('TEX_DIR', '/tmp/claude-0/s/655811221387/scratchpad/tex')
os.makedirs(TEX_DIR, exist_ok=True)


# ---------------------------------------------------------------- допоміжне
def proc_stripes(axis, freq, width, hex2):
    def f(nt, col):
        xyz = objxyz(nt)
        v = mth(nt, 'FRACT', mth(nt, 'MULTIPLY', xyz[axis], freq))
        t = mth(nt, 'LESS_THAN', v, width)
        return mixc(nt, t, col, lin(hex2))
    return f


def proc_check(freq, width, k=0.78, hex2=None):
    def f(nt, col):
        xyz = objxyz(nt)
        a = mth(nt, 'LESS_THAN', mth(nt, 'FRACT', mth(nt, 'MULTIPLY', xyz[0], freq)), width)
        b = mth(nt, 'LESS_THAN', mth(nt, 'FRACT', mth(nt, 'MULTIPLY', xyz[2], freq)), width)
        t = mth(nt, 'MAXIMUM', a, b)
        return mixc(nt, t, col, lin(hex2) if hex2 else darker(col, k))
    return f


def proc_ztone(z0, z1, hex2, amt=1.0):
    def f(nt, col):
        return mixc(nt, mrange(nt, objxyz(nt)[2], z0, z1, 0, amt), col, lin(hex2))
    return f


def rbox_bm(sx, sy, sz, r=0.02):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= sx; v.co.y *= sy; v.co.z *= sz
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=r, segments=3, affect='EDGES')
    return bm


def cone_bm(r, h, seg=16):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=0.0, depth=h)
    return bm


def text_card(name, text, w, h, bg, fg, parent, loc, c=None, size=0.62, stripe=None):
    """Плоска табличка з текстом (бейдж, нашивка, напис): площина XZ, лицем до -Y."""
    path = os.path.join(TEX_DIR, f'{name}.png')
    W = 512; H = max(64, int(W * h / w))
    im = Image.new('RGBA', (W, H), bg)
    d = ImageDraw.Draw(im)
    if stripe:
        d.rectangle([0, 0, W, int(H * 0.22)], fill=stripe)
    fs = int(H * size)
    font = ImageFont.truetype(FONT, fs)
    while d.textlength(text, font=font) > W * 0.88 and fs > 8:
        fs -= 2; font = ImageFont.truetype(FONT, fs)
    d.text((W / 2, H * (0.58 if stripe else 0.52)), text, fill=fg, font=font, anchor='mm')
    im.save(path)
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in ((-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2))]
    f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new()
    for lp, t in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        lp[uv].uv = t
    # нормаль до -Y
    bmesh.ops.recalc_face_normals(bm, faces=[f])
    if f.normal.y > 0:
        f.normal_flip()
    m = bpy.data.materials.new(name + '_m')
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    img = node(nt, 'ShaderNodeTexImage')
    img.image = bpy.data.images.load(path)
    nt.links.new(img.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.6
    b.inputs['Specular IOR Level'].default_value = 0.3
    o = mesh_obj(name, bm, c or C_NO, m, smooth=False, parent=parent, loc=loc)
    return o


def hair_mat(name, light, dark, z0=0.25, z1=-0.1):
    return mat(name, light, edge=0.5, proc=proc_ztone(z0, z1, dark))


# ---------------------------------------------------------------- реквізит
def bucket(name, scale=1.0, parent=None, loc=(0, 0, 0), c=None):
    """Відро попкорну: червоно-білі смуги, шапка попкорну. Висота при scale=1 — 0.5 H."""
    g = empty(name, parent, loc)
    g.scale = (scale, scale, scale)
    m = mat(name + '_m', '#d8403a', edge=0.24, dark=0.8, rough=0.55, proc=proc_stripes(0, 9, 0.5, '#faf6ee'))
    prof = catmull([(0, 0), (0.17, 0), (0.18, 0.02), (0.25, 0.46), (0.265, 0.5), (0.0, 0.5)], 4)
    mesh_obj(name + '_cup', revolve_bm(prof, seg=40), c or C_LINE, m, parent=g)
    pc = mat(name + '_pop', '#f6e7b8', edge=0.3, dark=0.82, proc=proc_ztone(0.5, 0.72, '#fff6dc', 0.6))
    pts = [(-0.18, 0.55, 0.07), (-0.06, 0.6, 0.08), (0.07, 0.6, 0.08), (0.19, 0.55, 0.07), (-0.12, 0.66, 0.07),
           (0.02, 0.7, 0.08), (0.13, 0.66, 0.065), (-0.03, 0.77, 0.06), (0.08, 0.75, 0.05)]
    for i, (x, z, r) in enumerate(pts):
        mesh_obj(f'{name}_k{i}', sphere_bm(r, u=14, v=8), c or C_LINE, pc, parent=g, loc=(x, -0.02 * (i % 3), z))
    return g


def pointer(name, parent):
    g = empty(name, parent)
    st = curve_obj(name + '_stick', 2, 0.014, mat(name + '_m', '#8a5a3a', rough=0.5), C_LINE, g)
    set_curve(st, [(0, -0.36, 0.0), (0, -0.36, 0.75)])
    mesh_obj(name + '_tip', sphere_bm(0.025, sy=1.0, u=12, v=8), C_LINE, MAT_BRASS, parent=g, loc=(0, -0.36, 0.76))
    hilite(name + '_hl', g, (0.008, -0.39, 0.77), 0.007)
    return g


# ---------------------------------------------------------------- «Ви»
def build_V():
    ch = Char(); ch.name = 'V'; ch.who = 'V'
    ch.root = empty('V_root'); ch.root.scale = (1, FLAT, 1)
    teal = '#2a9d9b'
    prof = body_prof(0.99, 1.15, 0.93)
    ch.prof = prof
    hood = mat('V_hood', teal, edge=0.5, proc=proc_lines(2, 9, 0.04, k=0.88))
    mesh_obj('V_body', revolve_bm(catmull(prof)), C_LINE, hood, parent=ch.root)
    rib = mat('V_rib', '#1f7d7b', edge=0.5, proc=proc_lines(0, 26, 0.35, k=0.8))
    mesh_obj('V_hem', revolve_bm(catmull([(0, 0.9), (0.46, 0.9), (0.505, 0.94), (0.505, 1.03), (0.49, 1.05), (0, 1.05)], 4)), C_LINE, rib, parent=ch.root)
    # кишеня-кенгуру
    pk = mat('V_pocket', '#238a88', edge=0.3)
    yp = -(r_at(prof, 1.25) * DEPTH) - 0.02
    mesh_obj('V_pocket', rbox_bm(0.58, 0.04, 0.27, 0.05), C_LINE, pk, parent=ch.root, loc=(0, yp, 1.24))
    # каптур (Г3): валик навколо шиї + спинка за головою
    hm = mat('V_hoodroll', '#238a88', edge=0.42)
    mesh_obj('V_hoodroll', revolve_bm(catmull([(0, 1.93), (0.3, 1.93), (0.42, 1.99), (0.44, 2.07), (0.36, 2.15), (0.0, 2.15)], 4), seg=48),
             C_LINE, hm, parent=ch.root)
    # блискавка (З2)
    zp = [(0.0, -(r_at(prof, 1.05 + i * 0.13) * DEPTH) - 0.03, 1.05 + i * 0.13) for i in range(8)]
    zc = curve_obj('V_zip', 8, 0.008, MAT_INK, C_NO, ch.root)
    set_curve(zc, zp)
    zpull = mesh_obj('V_zippull', capsule_bm(0.06, 0.035), C_LINE, MAT_BRASS, parent=ch.root, loc=(0.0, -0.34, 1.86))
    zpull.rotation_euler = (0, math.pi / 2, 0)
    hilite('V_zipHL', ch.root, (0.006, -0.37, 1.875), 0.009)
    # шнурки каптура з латунними наконечниками
    cord = mat('V_cord', '#f1e6cf', edge=0.02)
    for s in (-1, 1):
        cc = curve_obj(f'V_cord{s}', 3, 0.011, cord, C_LINE, ch.root)
        set_curve(cc, [(s * 0.1, -0.33, 2.02), (s * 0.12, -0.36, 1.86), (s * 0.11, -0.37, 1.7)])
        mesh_obj(f'V_aglet{s}', capsule_bm(0.06, 0.03), C_LINE, MAT_BRASS, parent=ch.root, loc=(s * 0.11, -0.37, 1.67)).rotation_euler = (0, math.pi / 2, 0)
        hilite(f'V_agletHL{s}', ch.root, (s * 0.11 + 0.005, -0.39, 1.68), 0.007)
    # нашивка-квиток (Ф8)
    text_card('V_patch', 'РЯД 7', 0.24, 0.12, (0xf1, 0xe6, 0xcf, 255), (0xd8, 0x40, 0x3a, 255), ch.root, (-0.24, -0.32, 1.66), c=C_LINE)
    # голова
    ch.neck = empty('V_neck', ch.root, (0, 0, 2.08))
    ch.head_z = 0.41
    ch.face_m, ch.face_img = face_mat('V_face', '#f3e4c5')
    mesh_obj('V_head', sphere_bm(0.5, u=48, v=24), C_LINE, ch.face_m, parent=ch.neck, loc=(0, 0, ch.head_z))
    hz = ch.head_z
    hair = hair_mat('V_hair', '#d0642a', '#9a3e1a', 0.45, 0.05)
    def keep(p):
        if p.y < 0:
            return p.z > 0.2 + 0.04 * math.cos(p.x * 16)
        return p.z > -0.2
    mesh_obj('V_haircap', sphere_bm(0.525, u=48, v=24, keep=keep), C_LINE, hair, parent=ch.neck, loc=(0, 0, hz))
    for i, a in enumerate(range(-75, 80, 25)):
        ar = math.radians(a)
        o = mesh_obj(f'V_spike{i}', cone_bm(0.14, 0.32, 12), C_LINE, hair, parent=ch.neck,
                     loc=(0.47 * math.sin(ar), 0.02, hz + 0.47 * math.cos(ar) + 0.02))
        o.scale = (1, DEPTH, 1)
        o.rotation_euler = (0, ar, 0)
    hl = curve_obj('V_hairHL', 3, 0.013, mat('V_hl', '#f3a06a', emit=0.3), C_NO, ch.neck)
    set_curve(hl, [(-0.36, -0.22, hz + 0.3), (-0.24, -0.3, hz + 0.4), (-0.08, -0.33, hz + 0.45)])
    # 3D-окуляри на лобі
    ch.glasses = empty('V_3d', ch.neck, (0, 0, hz))
    mesh_obj('V_3dframe', rbox_bm(0.64, 0.05, 0.15, 0.03), C_LINE, mat('V_3df', '#faf6ee', edge=0.32, dark=0.85), parent=ch.glasses, loc=(0, -0.34, 0.3))
    mesh_obj('V_3dL', disc_bm(0.075, 0.06, 24), C_LINE, mat('V_3dl', '#d8403a', rough=0.15, spec=0.8), parent=ch.glasses, loc=(-0.15, -0.35, 0.3)).scale = (1.25, 1, 0.75)
    mesh_obj('V_3dR', disc_bm(0.075, 0.06, 24), C_LINE, mat('V_3dr', '#4a7ab8', rough=0.15, spec=0.8), parent=ch.glasses, loc=(0.15, -0.35, 0.3)).scale = (1.25, 1, 0.75)
    hilite('V_3dHL', ch.glasses, (-0.12, -0.39, 0.33), 0.012)
    # руки (Р1 — рукав з рубчиком)
    sleeve = mat('V_sleeve', teal, edge=0.06)
    ch.arms = {s: build_arm(ch, s, sleeve, rib, 0.075) for s in 'lr'}
    ch.S = {'l': (-0.45, 1.85), 'r': (0.45, 1.85)}
    # штани (НЖ7) з відворотом, кеди
    pants = mat('V_pants', '#1f2a55', edge=0.09)
    ch.legs = {s: build_leg(ch, s, pants, 0.085) for s in 'lr'}
    ch.pcuff = {s: curve_obj(f'V_pcuff{s}', 2, 0.095, mat(f'V_pc{s}', '#33427a', edge=0.1), C_LINE, ch.root) for s in 'lr'}
    for s in 'lr':
        assign(ch.legs[s]['shoe'], mat(f'V_shoe{s}', '#f1e6cf', edge=0.14, dark=0.8, rough=0.5))
    ch.hip = {'l': (-0.17, 1.0), 'r': (0.17, 1.0)}
    ch.leglen = 0.88
    ch.rest = {'l': ((-0.6, 1.52), (-0.64, 1.17)), 'r': ((0.6, 1.52), (0.64, 1.17))}
    return ch


# ---------------------------------------------------------------- Касир
def build_K():
    ch = Char(); ch.name = 'K'; ch.who = 'K'
    ch.root = empty('K_root'); ch.root.scale = (1, FLAT, 1)
    prof = body_prof(1.15, 1.1, 0.80)
    ch.prof = prof
    vest = mat('K_vest', '#e07a2e', edge=0.57, dark=0.75, proc=proc_stripes(0, 6, 0.38, '#faf6ee'))
    mesh_obj('K_body', revolve_bm(catmull(prof)), C_LINE, vest, parent=ch.root)
    # комір сорочки й метелик
    shirt = mat('K_shirt', '#faf6ee', edge=0.3, dark=0.85)
    mesh_obj('K_collarring', revolve_bm(catmull([(0, 1.8), (0.27, 1.8), (0.3, 1.84), (0.3, 1.95), (0, 1.95)], 4)), C_LINE, shirt, parent=ch.root)
    for s in (-1, 1):
        c = mesh_obj(f'K_collar{s}', cone_bm(0.09, 0.2, 3), C_LINE, shirt, parent=ch.root, loc=(s * 0.1, -0.36, 1.84))
        c.rotation_euler = (0, math.radians(180 + s * 30), 0)
        c.scale = (1, 0.3, 1)
    bt = mat('K_bow', '#1f2a55', edge=0.08)
    for s in (-1, 1):
        mesh_obj(f'K_bow{s}', sphere_bm(0.07, sx=1.0, sz=0.6, u=16, v=8), C_LINE, bt, parent=ch.root, loc=(s * 0.07, -0.4, 1.76))
    mesh_obj('K_bowknot', sphere_bm(0.035, u=12, v=8), C_LINE, bt, parent=ch.root, loc=(0, -0.42, 1.76))
    # ґудзики (З1)
    for i, z in enumerate((1.55, 1.35, 1.15)):
        y = -(r_at(prof, z) * DEPTH) - 0.012
        mesh_obj(f'K_btn{i}', sphere_bm(0.035, sy=0.45, u=16, v=8), C_LINE, MAT_BRASS, parent=ch.root, loc=(0, y, z))
        hilite(f'K_btnHL{i}', ch.root, (0.012, y - 0.02, z + 0.012), 0.009)
    # бейдж ролі (А4)
    text_card('K_badge', 'КАСИР', 0.3, 0.12, (0xfa, 0xf6, 0xee, 255), (0x2a, 0x1d, 0x17, 255), ch.root, (0.3, -0.4, 1.55), c=C_LINE, stripe=(0xd8, 0x40, 0x3a, 255))
    hilite('K_badgeHL', ch.root, (0.42, -0.42, 1.6), 0.009)
    # голова
    ch.neck = empty('K_neck', ch.root, (0, 0, 1.86))
    ch.head_z = 0.43
    hz = ch.head_z
    ch.face_m, ch.face_img = face_mat('K_face', '#f3e4c5')
    mesh_obj('K_head', sphere_bm(0.5, u=48, v=24), C_LINE, ch.face_m, parent=ch.neck, loc=(0, 0, hz))
    hair = hair_mat('K_hair', '#4a3a30', '#2a1d17', 0.1, -0.15)
    mesh_obj('K_hair', sphere_bm(0.515, u=48, v=24, keep=lambda p: (p.z > -0.1 and abs(p.x) > 0.33) or (p.y > 0 and p.z > -0.25)),
             C_LINE, hair, parent=ch.neck, loc=(0, 0, hz))
    # кашкет (У2): тулія 2 тони + козирок із темним внутрішнім краєм
    cap = mat('K_cap', '#e07a2e', edge=0.5, dark=0.75, proc=proc_ztone(0.55, 0.2, '#b05214', 0.7))
    mesh_obj('K_cap', sphere_bm(0.54, u=48, v=24, keep=lambda p: p.z > 0.16), C_LINE, cap, parent=ch.neck, loc=(0, 0, hz + 0.02))
    band = mat('K_capband', '#faf6ee', edge=0.55, dark=0.85)
    mesh_obj('K_capband', revolve_bm(catmull([(0, 0.16), (0.53, 0.16), (0.548, 0.18), (0.548, 0.23), (0.53, 0.245), (0, 0.245)], 4), seg=64),
             C_LINE, band, parent=ch.neck, loc=(0, 0, hz))
    visor = mat('K_visor', '#e07a2e', edge=0.4, proc=proc_ztone(0.0, -0.04, '#7a3a10', 1.0))
    v = mesh_obj('K_visor', sphere_bm(1.0, sx=0.42, sy=0.5, sz=0.07, u=40, v=16, keep=lambda p: p.y < 0.2), C_LINE, visor,
                 parent=ch.neck, loc=(0, -0.16, hz + 0.17))
    mesh_obj('K_capbutton', sphere_bm(0.05, u=12, v=8), C_LINE, cap, parent=ch.neck, loc=(0, 0, hz + 0.57))
    hl = curve_obj('K_capHL', 3, 0.013, MAT_HL, C_NO, ch.neck)
    set_curve(hl, [(-0.34, -0.25, hz + 0.4), (-0.22, -0.3, hz + 0.49), (-0.06, -0.33, hz + 0.53)])
    # руки (Р3 — підкочений рукав сорочки)
    sl = mat('K_sleeve', '#faf6ee', edge=0.06, dark=0.85)
    roll = mat('K_roll', '#e8e0d0', edge=0.07, dark=0.85)
    ch.arms = {s: build_arm(ch, s, sl, roll, 0.08) for s in 'lr'}
    ch.S = {'l': (-0.53, 1.66), 'r': (0.53, 1.66)}
    pants = mat('K_pants', '#4a4f5a', edge=0.09)
    ch.legs = {s: build_leg(ch, s, pants, 0.09) for s in 'lr'}
    ch.pcuff = None
    ch.hip = {'l': (-0.2, 0.85), 'r': (0.2, 0.85)}
    ch.leglen = 0.73
    ch.rest = {'l': ((-0.72, 1.36), (-0.78, 1.02)), 'r': ((0.72, 1.36), (0.78, 1.02))}
    return ch


# ---------------------------------------------------------------- Учений
def build_U():
    ch = Char(); ch.name = 'U'; ch.who = 'U'
    ch.root = empty('U_root'); ch.root.scale = (1, FLAT, 1)
    prof = body_prof(0.95, 1.2, 0.80)
    ch.prof = prof
    jacket = mat('U_jacket', '#7a8a3a', edge=0.48, dark=0.75, proc=proc_check(6, 0.08, k=0.74))
    mesh_obj('U_body', revolve_bm(catmull(prof)), C_LINE, jacket, parent=ch.root)
    # сорочка + краватка у вирізі, лацкани (Г4)
    shirt = mat('U_shirt', '#f1e6cf', edge=0.2, dark=0.85)
    yf = -(r_at(prof, 1.75) * DEPTH)
    mesh_obj('U_shirtV', cone_bm(0.16, 0.42, 3), C_LINE, shirt, parent=ch.root, loc=(0, yf - 0.01, 1.78)).rotation_euler = (0, math.pi, 0)
    tie = mat('U_tie', '#9c2f4a', edge=0.05)
    mesh_obj('U_tie', cone_bm(0.05, 0.32, 4), C_LINE, tie, parent=ch.root, loc=(0, yf - 0.03, 1.74)).rotation_euler = (0, math.pi, 0)
    lap = mat('U_lapel', '#5e6c2a', edge=0.4)
    for s in (-1, 1):
        o = mesh_obj(f'U_lapel{s}', cone_bm(0.13, 0.5, 3), C_LINE, lap, parent=ch.root, loc=(s * 0.13, yf - 0.02, 1.72))
        o.rotation_euler = (0, math.radians(180 - s * 12), 0)
        o.scale = (1, 0.25, 1)
    for i, z in enumerate((1.3, 1.1)):
        y = -(r_at(prof, z) * DEPTH) - 0.012
        mesh_obj(f'U_btn{i}', sphere_bm(0.035, sy=0.45, u=16, v=8), C_LINE, MAT_BRASS, parent=ch.root, loc=(0.06, y, z))
        hilite(f'U_btnHL{i}', ch.root, (0.072, y - 0.02, z + 0.012), 0.009)
    # голова
    ch.neck = empty('U_neck', ch.root, (0, 0, 2.0))
    ch.head_z = 0.43
    hz = ch.head_z
    ch.face_m, ch.face_img = face_mat('U_face', '#f3e4c5')
    mesh_obj('U_head', sphere_bm(0.5, u=48, v=24), C_LINE, ch.face_m, parent=ch.neck, loc=(0, 0, hz))
    grey = hair_mat('U_hair', '#c8c4c0', '#8e8a86', 0.15, -0.2)
    # Ч8: лисина з боками
    mesh_obj('U_hairside', sphere_bm(0.52, u=48, v=24, keep=lambda p: (abs(p.x) > 0.27 + 0.6 * max(0.0, p.z) ** 1.2 and -0.22 < p.z < 0.3) or (p.y > 0.08 and -0.25 < p.z < 0.2)),
             C_LINE, grey, parent=ch.neck, loc=(0, 0, hz))
    # О4: борода — об'єм під ротом
    beard = hair_mat('U_beard', '#c8c4c0', '#8e8a86', -0.3, -0.6)
    mesh_obj('U_beard', sphere_bm(0.3, sx=1.15, sz=0.85, u=32, v=16, keep=lambda p: p.z < 0.06), C_LINE, beard, parent=ch.neck, loc=(0, -0.12, hz - 0.33))
    hilite('U_baldHL', ch.neck, (-0.2, -0.3, hz + 0.33), 0.03)
    # руки (Р2 — рукав із відворотом)
    sl = mat('U_sleeve', '#7a8a3a', edge=0.06, proc=proc_check(6, 0.08, k=0.74))
    turn = mat('U_turn', '#5e6c2a', edge=0.07)
    ch.arms = {s: build_arm(ch, s, sl, turn, 0.078) for s in 'lr'}
    ch.S = {'l': (-0.43, 1.8), 'r': (0.43, 1.8)}
    pants = mat('U_pants', '#6e3820', edge=0.09)
    ch.legs = {s: build_leg(ch, s, pants, 0.08) for s in 'lr'}
    ch.pcuff = None
    ch.hip = {'l': (-0.16, 0.95), 'r': (0.16, 0.95)}
    ch.leglen = 0.83
    ch.rest = {'l': ((-0.55, 1.47), (-0.6, 1.12)), 'r': ((0.55, 1.47), (0.6, 1.12))}
    ch.pointer = pointer('U_pointer', ch.root)
    return ch


# ---------------------------------------------------------------- поза
IMG_CACHE = {}


def pose(ch, face_dir, x=0.0, z=0.0, rot=0.0, roll=0.0, sq=0.0, tilt=0.0, arms=None, legs=(0, 0),
         expr='neutral', look=None, blink=0, talk=None, shadow=None, y=0.0, leglen=None, floor=0.0, breath=0.0):
    r = ch.root
    r.location = (x, y, z)
    r.rotation_euler = (0, math.radians(roll), math.radians(rot))
    r.scale = (1 + sq * 0.6, FLAT, 1 - sq + breath)
    ch.neck.rotation_euler = (0, math.radians(tilt), 0)
    arms = arms or ch.rest
    dirs = {}
    for k in 'lr':
        E, W = arms[k]
        dirs[k] = pose_arm(ch, ch.arms[k], ch.S[k], E, W)
    sg = {'l': -1, 'r': 1}
    for i, k in enumerate('lr'):
        f = pose_leg(ch, ch.legs[k], ch.hip[k], leglen or ch.leglen, legs[i], sg[k])
        if ch.pcuff:
            set_curve(ch.pcuff[k], [(f[0], -0.005, f[1] + 0.05), (f[0], -0.005, f[1] + 0.13)])
    p = faces2.face_png(face_dir, ch.who, expr, look, blink, talk)
    if p not in IMG_CACHE:
        IMG_CACHE[p] = bpy.data.images.load(p)
    ch.face_img.image = IMG_CACHE[p]
    if shadow is not None:
        shadow.location = (x, y - 0.02, floor + 0.004)
        k = 1.0 / (1 + 2.5 * max(0.0, z - floor + (0 if leglen is None else 0)))
        shadow.scale = (0.55 * k, 0.28 * k, 1)
    return dirs


def hand_pos(ch, side, arms, dirs, off=0.08):
    E, W = arms[side]
    d = dirs[side]
    return (W[0] + d.x * off, W[1] + d.z * off)


# ---------------------------------------------------------------- масовка
def build_M(name, body_hex, hair_l, hair_d, style=0):
    """Масовка: Б + простий В, приглушені кольори, без аксесуарів, прикмет і бликів."""
    ch = Char(); ch.name = name; ch.who = 'M'
    ch.root = empty(name + '_root'); ch.root.scale = (1, FLAT, 1)
    prof = body_prof(0.86, 1.15, 0.93)
    ch.prof = prof
    mesh_obj(name + '_body', revolve_bm(catmull(prof)), C_LINE, mat(name + '_b', body_hex, edge=0.43, dark=0.8), parent=ch.root)
    ch.neck = empty(name + '_neck', ch.root, (0, 0, 2.08))
    ch.head_z = 0.41
    ch.face_m, ch.face_img = face_mat(name + '_face', '#f3e4c5')
    mesh_obj(name + '_head', sphere_bm(0.5, u=40, v=20), C_LINE, ch.face_m, parent=ch.neck, loc=(0, 0, ch.head_z))
    hair = hair_mat(name + '_hair', hair_l, hair_d, 0.3, -0.1)
    if style == 0:
        keep = lambda p: (p.z > 0.15 + 0.03 * math.cos(p.x * 14)) if p.y < 0 else p.z > -0.25
    elif style == 1:
        keep = lambda p: (p.z > 0.22) if p.y < 0 else p.z > -0.45
    else:
        keep = lambda p: (p.z > 0.1 - 0.25 * abs(p.x)) if p.y < 0 else p.z > -0.35
    mesh_obj(name + '_hair', sphere_bm(0.52, u=40, v=20, keep=keep), C_LINE, hair, parent=ch.neck, loc=(0, 0, ch.head_z))
    sl = mat(name + '_sl', body_hex, edge=0.06, dark=0.8)
    ch.arms = {s: build_arm(ch, s, sl, sl, 0.07) for s in 'lr'}
    ch.S = {'l': (-0.4, 1.86), 'r': (0.4, 1.86)}
    ch.legs = {s: build_leg(ch, s, MAT_INK, 0.017, taper=0.76) for s in 'lr'}
    ch.pcuff = None
    ch.hip = {'l': (-0.17, 1.0), 'r': (0.17, 1.0)}
    ch.leglen = 0.88
    ch.rest = {'l': ((-0.56, 1.52), (-0.6, 1.17)), 'r': ((0.56, 1.52), (0.6, 1.17))}
    return ch
