# Персонажі й техніка «Селища без знаків» (стиль Б). Імпортувати після lib.
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'film-popcorn'))
import bpy, bmesh
from mathutils import Vector, Matrix
from lib import *  # noqa
import chars
from chars import rbox_bm, cone_bm, text_card, hair_mat, proc_stripes, proc_check, proc_ztone


def hdisc_bm(r, thick, seg=48):
    """Горизонтальний диск (вісь Z)."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=thick)
    return bm


def xdisc_bm(r, thick, seg=40):
    """Диск-колесо з віссю X."""
    bm = hdisc_bm(r, thick, seg)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    return bm


def torus_bm(R, r, seg=32):
    prof = [(R + r * math.cos(a), r * math.sin(a)) for a in [2 * math.pi * k / 12 for k in range(13)]]
    return revolve_bm(prof, seg=seg, depth=1.0)


def front_y(prof, z, extra=0.0):
    return -(r_at(prof, z) * DEPTH) - extra


# ================================================================= ТРАКТОРИСТ
def build_T():
    ch = Char(); ch.name = 'T'; ch.who = 'T'
    ch.root = empty('T_root'); ch.root.scale = (1, FLAT, 1)
    prof = body_prof(1.12, 1.1, 0.82)
    ch.prof = prof
    shirt = mat('T_shirt', '#4a7ab8', edge=0.55, dark=0.75, proc=proc_check(5, 0.16, hex2='#faf6ee'))
    mesh_obj('T_body', revolve_bm(catmull(prof)), C_LINE, shirt, parent=ch.root)
    # комбінезон: нижня частина + нагрудник + шлейки
    den = mat('T_overall', '#7a5230', edge=0.5, dark=0.72, proc=chars.proc_lines(2, 7, 0.05, k=0.85))
    lo = [(r_at(prof, z) + 0.018, z) for z in (0.82, 0.9, 1.0, 1.1, 1.2, 1.26)]
    mesh_obj('T_overlo', revolve_bm(catmull([(0, 0.82)] + lo + [(0, 1.26)], 4)), C_LINE, den, parent=ch.root)
    yb = front_y(prof, 1.45, 0.02)
    mesh_obj('T_bib', rbox_bm(0.5, 0.05, 0.42, 0.04), C_LINE, den, parent=ch.root, loc=(0, yb, 1.45))
    mesh_obj('T_pocket', rbox_bm(0.22, 0.03, 0.14, 0.02), C_LINE, mat('T_pk', '#6a4626', edge=0.2), parent=ch.root, loc=(0.08, yb - 0.035, 1.45))
    for s in (-1, 1):
        st = curve_obj(f'T_strap{s}', 3, 0.03, den, C_LINE, ch.root)
        set_curve(st, [(s * 0.2, yb, 1.64), (s * 0.26, front_y(prof, 1.8, 0.02), 1.82), (s * 0.3, 0.0, 1.9)])
        mesh_obj(f'T_btn{s}', sphere_bm(0.035, sy=0.45, u=16, v=8), C_LINE, MAT_BRASS, parent=ch.root, loc=(s * 0.2, yb - 0.04, 1.62))
        hilite(f'T_btnHL{s}', ch.root, (s * 0.2 + 0.012, yb - 0.06, 1.635), 0.009)
    # голова
    ch.neck = empty('T_neck', ch.root, (0, 0, 1.88))
    ch.head_z = 0.43
    hz = ch.head_z
    ch.face_m, ch.face_img = face_mat('T_face', '#f2dfc2')
    mesh_obj('T_head', sphere_bm(0.5, u=48, v=24), C_LINE, ch.face_m, parent=ch.neck, loc=(0, 0, hz))
    hair = hair_mat('T_hair', '#5a3a22', '#3a2416', 0.1, -0.2)
    mesh_obj('T_hair', sphere_bm(0.515, u=48, v=24, keep=lambda p: (p.z > -0.12 and abs(p.x) > 0.36) or (p.y > 0 and p.z > -0.25)),
             C_LINE, hair, parent=ch.neck, loc=(0, 0, hz))
    # солом'яний бриль: широкі криси + тулія зі стрічкою
    straw = mat('T_straw', '#e8c870', edge=0.45, dark=0.8, proc=chars.proc_lines(0, 22, 0.25, k=0.86))
    mesh_obj('T_brim', hdisc_bm(0.72, 0.05, 64), C_LINE, straw, parent=ch.neck, loc=(0, 0, hz + 0.3))
    mesh_obj('T_crown', revolve_bm(catmull([(0, 0.27), (0.44, 0.27), (0.42, 0.5), (0.36, 0.58), (0, 0.6)], 4), seg=48), C_LINE, straw,
             parent=ch.neck, loc=(0, 0, hz))
    mesh_obj('T_band', revolve_bm(catmull([(0, 0.29), (0.445, 0.29), (0.44, 0.37), (0, 0.37)], 3), seg=48), C_LINE,
             mat('T_bandm', '#d8403a', edge=0.4), parent=ch.neck, loc=(0, 0, hz))
    hl = curve_obj('T_hatHL', 3, 0.012, MAT_HL, C_NO, ch.neck)
    set_curve(hl, [(-0.32, -0.3, hz + 0.45), (-0.2, -0.34, hz + 0.53), (-0.05, -0.35, hz + 0.57)])
    # руки: підкочені рукави
    sl = mat('T_sleeve', '#4a7ab8', edge=0.06, proc=proc_check(5, 0.16, hex2='#faf6ee'))
    roll = mat('T_roll', '#3a6298', edge=0.07)
    ch.arms = {s: build_arm(ch, s, sl, roll, 0.08) for s in 'lr'}
    ch.S = {'l': (-0.52, 1.68), 'r': (0.52, 1.68)}
    ch.legs = {s: build_leg(ch, s, den, 0.095) for s in 'lr'}
    for s in 'lr':
        assign(ch.legs[s]['shoe'], mat(f'T_boot{s}', '#3a2416', edge=0.14, dark=0.75, rough=0.5))
    ch.pcuff = None
    ch.hip = {'l': (-0.2, 0.86), 'r': (0.2, 0.86)}
    ch.leglen = 0.74
    ch.rest = {'l': ((-0.7, 1.38), (-0.76, 1.04)), 'r': ((0.7, 1.38), (0.76, 1.04))}
    return ch


# ================================================================= ЖІНКА З КОРОВОЮ
def build_Z():
    ch = Char(); ch.name = 'Z'; ch.who = 'Z'
    ch.root = empty('Z_root'); ch.root.scale = (1, FLAT, 1)
    # сукня з розширеним подолом
    prof = [(0, 0.5), (0.5, 0.5), (0.53, 0.54), (0.47, 0.85), (0.41, 1.15), (0.42, 1.45), (0.41, 1.7), (0.35, 1.86), (0.2, 1.93), (0, 1.95)]
    ch.prof = prof
    dress = mat('Z_dress', '#5a8a4a', edge=0.55, dark=0.74, proc=chars.proc_dots(9, 0.12, '#7aa868'))
    mesh_obj('Z_body', revolve_bm(catmull(prof)), C_LINE, dress, parent=ch.root)
    # фартух із вишитою смугою
    ya = front_y(prof, 0.95, 0.02)
    apron = mat('Z_apron', '#faf6ee', edge=0.45, dark=0.85, proc=proc_ztone(-0.22, -0.25, '#d8403a', 1.0))
    mesh_obj('Z_apron', rbox_bm(0.62, 0.04, 0.72, 0.05), C_LINE, apron, parent=ch.root, loc=(0, ya, 0.98))
    mesh_obj('Z_belt', revolve_bm(catmull([(0, 1.3), (0.425, 1.3), (0.43, 1.34), (0.425, 1.38), (0, 1.38)], 3)), C_LINE,
             mat('Z_beltm', '#d8403a', edge=0.4), parent=ch.root)
    # голова
    ch.neck = empty('Z_neck', ch.root, (0, 0, 1.86))
    ch.head_z = 0.43
    hz = ch.head_z
    ch.face_m, ch.face_img = face_mat('Z_face', '#f3e4c5')
    mesh_obj('Z_head', sphere_bm(0.5, u=48, v=24), C_LINE, ch.face_m, parent=ch.neck, loc=(0, 0, hz))
    hair = hair_mat('Z_hair', '#8a4a2a', '#5a2c18', 0.3, 0.1)
    # хустка: накриває маківку й потилицю, обрамлює обличчя, вузол під підборіддям
    scarf = mat('Z_scarf', '#b8324a', edge=0.5, dark=0.75, proc=chars.proc_dots(11, 0.16, '#faf6ee'))
    mesh_obj('Z_scarf', sphere_bm(0.555, u=48, v=24, keep=lambda p: (p.z > 0.3 or p.y > -0.1 or abs(p.x) > 0.42) and p.z > -0.42),
             C_LINE, scarf, parent=ch.neck, loc=(0, 0, hz))
    for k_, (dx, dz, a) in enumerate(((0.06, -0.12, 0.6), (0.2, -0.1, -0.5))):
        k = mesh_obj(f'Z_knot{k_}', sphere_bm(0.06, sx=1.0, sz=1.6, u=16, v=10), C_LINE, scarf, parent=ch.neck, loc=(0.34 + dx, -0.18, hz - 0.42 + dz))
        k.rotation_euler = (0, a, 0)
    mesh_obj('Z_knotc', sphere_bm(0.05, u=14, v=8), C_LINE, scarf, parent=ch.neck, loc=(0.36, -0.2, hz - 0.44))
    hl = curve_obj('Z_scarfHL', 3, 0.012, mat('Z_hl', '#f3a0b0', emit=0.3), C_NO, ch.neck)
    set_curve(hl, [(-0.38, -0.25, hz + 0.32), (-0.24, -0.31, hz + 0.43), (-0.08, -0.34, hz + 0.48)])
    # руки: рукави сукні, білі манжети
    sl = mat('Z_sleeve', '#5a8a4a', edge=0.06, proc=chars.proc_dots(9, 0.12, '#7aa868'))
    ch.arms = {s: build_arm(ch, s, sl, mat(f'Z_cuff{s}', '#faf6ee', edge=0.06), 0.075) for s in 'lr'}
    ch.S = {'l': (-0.4, 1.72), 'r': (0.4, 1.72)}
    ch.legs = {s: build_leg(ch, s, MAT_INK, 0.02, taper=0.8) for s in 'lr'}
    for s in 'lr':
        assign(ch.legs[s]['shoe'], mat(f'Z_shoe{s}', '#9c2f4a', edge=0.14, dark=0.75, rough=0.45))
    ch.pcuff = None
    ch.hip = {'l': (-0.15, 0.62), 'r': (0.15, 0.62)}
    ch.leglen = 0.52
    ch.rest = {'l': ((-0.56, 1.4), (-0.6, 1.06)), 'r': ((0.56, 1.4), (0.6, 1.06))}
    # мотузка до корови
    ch.rope = curve_obj('Z_rope', 3, 0.014, mat('Z_ropem', '#c8a878', edge=0.02), C_LINE, None)
    return ch


# ================================================================= КОРОВА
class Cow:
    pass


def build_C():
    c = Cow(); c.name = 'C'; c.who = 'C'
    c.root = empty('C_root'); c.root.scale = (1, FLAT, 1)
    white = mat('C_white', '#f6f1e6', edge=0.55, dark=0.8)
    patch = mat('C_patch', '#3a2a22', edge=0.3, dark=0.8)
    # тулуб-капсула вздовж X
    body = mesh_obj('C_body', capsule_bm(2.1, 1.05, depth=DEPTH), C_LINE, white, parent=c.root, loc=(0, 0, 1.25))
    yfr = -0.525 * DEPTH
    for i, (x, z, r, sx) in enumerate(((-0.55, 1.4, 0.24, 1.3), (0.15, 1.15, 0.2, 1.1), (0.55, 1.5, 0.14, 1.0), (-0.15, 1.6, 0.12, 1.2))):
        mesh_obj(f'C_patch{i}', sphere_bm(r, sx=sx, sy=0.15, u=24, v=12), C_LINE, patch, parent=c.root, loc=(x, yfr + 0.02, z))
    # вим'я
    mesh_obj('C_udder', sphere_bm(0.17, sz=0.7, u=20, v=10), C_LINE, mat('C_udm', '#f0a8a0', edge=0.2), parent=c.root, loc=(-0.45, -0.05, 0.75))
    # ноги: півоти на стегнах, копита
    c.legs = []
    for i, x in enumerate((-0.75, -0.42, 0.42, 0.75)):
        piv = empty(f'C_hip{i}', c.root, (x, 0.0 if i % 2 else -0.06, 1.0))
        mesh_obj(f'C_leg{i}', capsule_bm(0.8, 0.2), C_LINE, white, parent=piv, loc=(0, 0, -0.38)).rotation_euler = (0, math.pi / 2, 0)
        mesh_obj(f'C_hoof{i}', rbox_bm(0.22, 0.2, 0.12, 0.03), C_LINE, mat(f'C_hoofm{i}', '#3a2a22', rough=0.5), parent=piv, loc=(0, -0.01, -0.8))
        c.legs.append(piv)
    # хвіст із китицею
    c.tail = curve_obj('C_tail', 3, 0.025, white, C_LINE, c.root)
    c.tuft = mesh_obj('C_tuft', sphere_bm(0.08, sz=1.4, u=12, v=8), C_LINE, patch, parent=c.root)
    # шия-півот і голова (обличчям до камери)
    c.neck = empty('C_neck', c.root, (0.95, -0.05, 1.55))
    c.head = empty('C_headpiv', c.neck, (0.25, -0.1, 0.25))
    c.face_m, c.face_img = face_mat('C_face', '#f6f1e6')
    mesh_obj('C_head', sphere_bm(0.5, u=48, v=24), C_LINE, c.face_m, parent=c.head)
    mesh_obj('C_muzzle', sphere_bm(0.36, sx=1.05, sz=0.62, u=32, v=16), C_LINE, mat('C_muz', '#f0a8a0', edge=0.4, dark=0.82), parent=c.head, loc=(0, -0.1, -0.33))
    for s in (-1, 1):
        mesh_obj(f'C_nos{s}', sphere_bm(0.045, sy=0.4, sz=1.3, u=12, v=8), C_NO, MAT_INK, parent=c.head, loc=(s * 0.12, -0.33, -0.3))
        ear = mesh_obj(f'C_ear{s}', sphere_bm(0.17, sx=1.5, sz=0.6, u=20, v=10), C_LINE, white, parent=c.head, loc=(s * 0.55, 0.0, 0.12))
        ear.rotation_euler = (0, s * -0.35, 0)
        horn = mesh_obj(f'C_horn{s}', cone_bm(0.07, 0.3, 12), C_LINE, mat(f'C_hornm{s}', '#efe3c8', edge=0.2), parent=c.head, loc=(s * 0.3, 0.0, 0.5))
        horn.rotation_euler = (0, s * 0.5, 0)
    mesh_obj('C_forelock', sphere_bm(0.16, sx=1.4, sz=0.7, u=20, v=10), C_LINE, patch, parent=c.head, loc=(0.05, -0.05, 0.45))
    c.mouthline = curve_obj('C_mouth', 3, 0.012, MAT_INK, C_NO, c.head)
    set_curve(c.mouthline, [(-0.12, -0.34, -0.45), (0, -0.36, -0.48), (0.12, -0.34, -0.45)])
    # дзвоник на червоному ремінці
    mesh_obj('C_collar', torus_bm(0.33, 0.04), C_LINE, mat('C_col', '#d8403a', edge=0.3), parent=c.neck, loc=(0.2, -0.1, -0.15)).rotation_euler = (0.25, 0.4, 0)
    c.bell = empty('C_bellpiv', c.neck, (0.25, -0.3, -0.32))
    mesh_obj('C_bell', revolve_bm(catmull([(0, 0.0), (0.12, 0.0), (0.1, 0.06), (0.07, 0.16), (0, 0.18)], 4), seg=24, depth=1.0), C_LINE, MAT_BRASS,
             parent=c.bell, loc=(0, 0, -0.2))
    hilite('C_bellHL', c.bell, (-0.04, -0.1, -0.12), 0.012)
    c.shadow = None
    return c


def pose_C(c, face_dir, x=0.0, y=0.0, z=0.0, rot=0.0, walk=0.0, amp=1.0, bow=0.0, head_turn=0.0, tail=0.0,
           expr='neutral', look=None, blink=0, chew=0.0, shadow=None, sq=0.0, breath=0.0):
    c.root.location = (x, y, z)
    c.root.rotation_euler = (0, 0, math.radians(rot))
    c.root.scale = (1 + sq * 0.5, FLAT, 1 - sq + breath)
    ph = walk * math.pi * 2
    for i, piv in enumerate(c.legs):
        sgn = 1 if i in (0, 3) else -1
        piv.rotation_euler = (0, math.radians(20 * amp * sgn * math.sin(ph)), 0)
    c.neck.rotation_euler = (0, math.radians(35 * bow), 0)
    c.neck.location.z = 1.55 - 0.35 * bow
    c.head.rotation_euler = (0, math.radians(-12 * bow), math.radians(head_turn))
    c.bell.rotation_euler = (0, math.radians(18 * math.sin(ph * 2) * amp + 10 * bow), 0)
    tw = math.sin(tail * math.pi * 2)
    set_curve(c.tail, [(-1.05, 0, 1.55), (-1.25, 0, 1.2 + 0.05 * tw), (-1.2 + 0.12 * tw, 0, 0.85)])
    c.tuft.location = (-1.2 + 0.12 * tw, 0, 0.78)
    set_curve(c.mouthline, [(-0.12, -0.34, -0.45), (0.02 * math.sin(chew * 12), -0.36, -0.48 - 0.02 * abs(math.sin(chew * 12))), (0.12, -0.34, -0.45)])
    p = faces2.face_png(face_dir, 'C', expr, look, blink, None)
    if p not in chars.IMG_CACHE:
        chars.IMG_CACHE[p] = bpy.data.images.load(p)
    c.face_img.image = chars.IMG_CACHE[p]
    if shadow is not None:
        shadow.location = (x, y - 0.02, 0.004)
        shadow.scale = (1.25, 0.35, 1)


import faces2  # noqa: E402


# ================================================================= КУРКА
def build_H():
    h = Cow(); h.name = 'H'; h.who = 'H'
    h.root = empty('H_root'); h.root.scale = (1, FLAT * 1.4, 1)
    cream = mat('H_body', '#f6ecd8', edge=0.5, dark=0.8)
    h.body = empty('H_bodypiv', h.root, (0, 0, 0.0))
    mesh_obj('H_bodym', sphere_bm(0.42, sx=1.2, sz=0.95, u=40, v=20), C_LINE, cream, parent=h.body, loc=(0, 0, 0.42))
    wing = mat('H_wing', '#efdfc0', edge=0.4, dark=0.8)
    h.wing = mesh_obj('H_wingm', sphere_bm(0.2, sx=1.25, sy=0.25, sz=0.75, u=24, v=12), C_LINE, wing, parent=h.body, loc=(-0.12, -0.25, 0.4))
    for i, a in enumerate((-30, -5, 20)):
        t = mesh_obj(f'H_tail{i}', cone_bm(0.12, 0.42, 12), C_LINE, cream, parent=h.body, loc=(-0.45, 0.02, 0.62))
        t.rotation_euler = (0, math.radians(-50 + a), 0)
    h.neck = empty('H_neck', h.body, (0.32, 0, 0.72))
    h.headpiv = empty('H_headpiv', h.neck, (0, 0, 0.18))
    hd = empty('H_headsc', h.headpiv); hd.scale = (0.46, 0.46, 0.46)
    h.face_m, h.face_img = face_mat('H_face', '#f6ecd8')
    mesh_obj('H_head', sphere_bm(0.5, u=40, v=20), C_LINE, h.face_m, parent=hd)
    comb = mat('H_comb', '#e03a2e', edge=0.4, dark=0.78)
    for i, (x, z, r) in enumerate(((-0.18, 0.5, 0.15), (0.02, 0.58, 0.18), (0.2, 0.5, 0.14))):
        mesh_obj(f'H_comb{i}', sphere_bm(r, u=16, v=8), C_LINE, comb, parent=hd, loc=(x, 0.05, z))
    beak = mesh_obj('H_beak', cone_bm(0.13, 0.28, 12), C_LINE, mat('H_beakm', '#f0a030', edge=0.3, dark=0.8, spec=0.4), parent=hd, loc=(0, -0.42, -0.14))
    beak.rotation_euler = (math.radians(100), 0, 0)
    mesh_obj('H_wattle', sphere_bm(0.1, sz=1.5, u=14, v=8), C_LINE, comb, parent=hd, loc=(0, -0.3, -0.38))
    # ноги (видно, коли стоїть)
    h.legs = []
    lm = mat('H_leg', '#f0a030', edge=0.05)
    for s in (-1, 1):
        lg = curve_obj(f'H_leg{s}', 2, 0.03, lm, C_LINE, h.root)
        toes = [curve_obj(f'H_toe{s}{k}', 2, 0.022, lm, C_LINE, h.root) for k in range(3)]
        h.legs.append((s, lg, toes))
    return h


def pose_H(h, face_dir, x=0.0, y=0.0, z=0.0, rot=0.0, sit=1.0, head_turn=0.0, head_tilt=0.0, peck=0.0, flap=0.0,
           expr='neutral', look=None, blink=0, shadow=None, sq=0.0, step=0.0):
    h.root.location = (x, y, z)
    h.root.rotation_euler = (0, 0, math.radians(rot))
    h.root.scale = (1 + sq * 0.5, FLAT * 1.4, 1 - sq)
    lift = 0.38 * (1 - sit)
    h.body.location.z = lift
    h.neck.rotation_euler = (0, math.radians(40 * peck), 0)
    h.headpiv.rotation_euler = (0, math.radians(head_tilt), math.radians(head_turn))
    h.wing.rotation_euler = (0, math.radians(-35 * flap), 0)
    for s, lg, toes in h.legs:
        vis = sit < 0.95
        lg.hide_render = not vis
        for t in toes:
            t.hide_render = not vis
        if vis:
            fx = s * 0.1 + 0.08 * math.sin(step * math.pi * 2) * s
            set_curve(lg, [(s * 0.1, 0, lift + 0.15), (fx, 0, 0.03)])
            for k, a in enumerate((-35, 0, 35)):
                ar = math.radians(a)
                set_curve(toes[k], [(fx, 0, 0.03), (fx + 0.12 * math.sin(ar + 1.2 * (k - 1) * 0), -0.06, 0.02)])
    p = faces2.face_png(face_dir, 'H', expr, look, blink, None)
    if p not in chars.IMG_CACHE:
        chars.IMG_CACHE[p] = bpy.data.images.load(p)
    h.face_img.image = chars.IMG_CACHE[p]
    if shadow is not None:
        shadow.location = (x, y - 0.02, 0.004)
        shadow.scale = (0.45, 0.2, 1)


# ================================================================= МАШИНКА «ВИ»
def build_car():
    o = Cow(); o.name = 'car'
    g = o.root = empty('car')
    yel = mat('car_body', '#f2c230', edge=0.6, dark=0.75, rough=0.35, spec=0.5)
    # кузов-«мильниця»: низ + капот, відкритий верх
    mesh_obj('car_lower', rbox_bm(1.9, 2.8, 0.62, 0.26), C_LINE, yel, parent=g, loc=(0, 0, 0.62))
    mesh_obj('car_hood', rbox_bm(1.7, 1.0, 0.3, 0.14), C_LINE, yel, parent=g, loc=(0, -0.85, 0.98))
    mesh_obj('car_trunk', rbox_bm(1.7, 0.7, 0.3, 0.14), C_LINE, yel, parent=g, loc=(0, 1.0, 0.98))
    for s in (-1, 1):
        mesh_obj(f'car_side{s}', rbox_bm(0.14, 1.0, 0.36, 0.06), C_LINE, yel, parent=g, loc=(s * 0.88, 0.2, 1.08))
    # смуга
    mesh_obj('car_stripe', rbox_bm(1.92, 2.82, 0.08, 0.04), C_NO, mat('car_strm', '#faf6ee', edge=0.1), parent=g, loc=(0, 0, 0.7))
    # лобове скло в рамці
    frame = mat('car_frame', '#d8d4cc', rough=0.25, spec=0.7, edge=0.2)
    glass = mat('car_glass', '#bfe4f2', rough=0.05, spec=0.9, emit=0.15)
    mesh_obj('car_wsframe', rbox_bm(1.6, 0.07, 0.5, 0.04), C_LINE, frame, parent=g, loc=(0, -0.35, 1.38))
    mesh_obj('car_glass', rbox_bm(1.46, 0.04, 0.38, 0.02), C_NO, glass, parent=g, loc=(0, -0.38, 1.39))
    hilite('car_glassHL', g, (-0.5, -0.41, 1.5), 0.03)
    # фари, решітка-усмішка, бампер, номер
    for s in (-1, 1):
        mesh_obj(f'car_lamp{s}', disc_bm(0.17, 0.08, 32), C_LINE, frame, parent=g, loc=(s * 0.6, -1.42, 0.82))
        mesh_obj(f'car_lampg{s}', disc_bm(0.13, 0.04, 32), C_NO, mat(f'car_lampgm{s}', '#fff4c8', emit=1.0), parent=g, loc=(s * 0.6, -1.46, 0.82))
        hilite(f'car_lampHL{s}', g, (s * 0.6 - 0.05, -1.5, 0.88), 0.03)
    gr = curve_obj('car_grill', 3, 0.025, MAT_INK, C_NO, g)
    set_curve(gr, [(-0.32, -1.42, 0.62), (0, -1.45, 0.52), (0.32, -1.42, 0.62)])
    mesh_obj('car_bumper', rbox_bm(1.95, 0.16, 0.14, 0.06), C_LINE, frame, parent=g, loc=(0, -1.42, 0.4))
    text_card('car_plate', 'ВИ 001', 0.56, 0.16, (0xfa, 0xf6, 0xee, 255), (0x1f, 0x2a, 0x55, 255), g, (0, -1.51, 0.42), c=C_LINE,
              stripe=(0x4a, 0x7a, 0xb8, 255))
    # колеса
    tire = mat('car_tire', '#2e2a32', rough=0.9, edge=0.3)
    hub = mat('car_hub', '#faf6ee', edge=0.2)
    o.wheels = []
    for i, (x, y) in enumerate(((-0.86, -0.9), (0.86, -0.9), (-0.86, 0.95), (0.86, 0.95))):
        w = empty(f'car_wheel{i}', g, (x, y, 0.36))
        mesh_obj(f'car_tire{i}', xdisc_bm(0.36, 0.26, 32), C_LINE, tire, parent=w)
        mesh_obj(f'car_hub{i}', xdisc_bm(0.17, 0.28, 24), C_LINE, hub, parent=w)
        o.wheels.append(w)
    # кермо перед водієм
    o.wheel = empty('car_steer', g, (0, -0.2, 1.56))
    mesh_obj('car_steerm', torus_bm(0.22, 0.03), C_LINE, MAT_INK, parent=o.wheel).rotation_euler = (math.radians(-60), 0, 0)
    return o


def pose_car(g, x, y, z=0.0, rot=0.0, dist=0.0, bounce=0.0, steer=0.0, roll=0.0):
    g.root.location = (x, y, z + bounce)
    g.root.rotation_euler = (0, math.radians(roll), math.radians(rot))
    for w in g.wheels:
        w.location.z = 0.36 - bounce
        w.rotation_euler = (dist / 0.36, 0, 0)
    g.wheel.rotation_euler = (0, math.radians(steer), 0)


# ================================================================= ТРАКТОР
def build_tractor():
    o = Cow(); o.name = 'tractor'
    g = o.root = empty('tractor')
    red = mat('tr_red', '#d8403a', edge=0.6, dark=0.74, rough=0.4, spec=0.4)
    dark = mat('tr_dark', '#3a3a44', edge=0.3, rough=0.6)
    # капот уздовж -Y (носом уперед) і корпус під сидінням
    mesh_obj('tr_hood', rbox_bm(0.9, 1.6, 0.8, 0.18), C_LINE, red, parent=g, loc=(0, -0.9, 1.25))
    mesh_obj('tr_grille', rbox_bm(0.7, 0.06, 0.6, 0.05), C_LINE, mat('tr_gr', '#4a4f5a', edge=0.3, proc=chars.proc_lines(2, 14, 0.4, k=0.6)),
             parent=g, loc=(0, -1.72, 1.22))
    mesh_obj('tr_seatbox', rbox_bm(1.1, 1.0, 0.6, 0.12), C_LINE, red, parent=g, loc=(0, 0.45, 1.1))
    mesh_obj('tr_seat', rbox_bm(0.7, 0.5, 0.14, 0.06), C_LINE, dark, parent=g, loc=(0, 0.6, 1.47))
    mesh_obj('tr_seatback', rbox_bm(0.7, 0.12, 0.45, 0.06), C_LINE, dark, parent=g, loc=(0, 0.85, 1.7))
    for s in (-1, 1):
        mesh_obj(f'tr_fender{s}', rbox_bm(0.42, 1.3, 0.12, 0.05), C_LINE, red, parent=g, loc=(s * 0.82, 0.55, 1.55))
        mesh_obj(f'tr_lamp{s}', disc_bm(0.11, 0.08, 24), C_LINE, mat(f'tr_lampm{s}', '#fff4c8', emit=0.8), parent=g, loc=(s * 0.3, -1.76, 1.55))
    # вихлопна труба з ковпачком
    mesh_obj('tr_pipe', revolve_bm(catmull([(0, 0), (0.06, 0), (0.06, 0.9), (0, 0.9)], 2), seg=16, depth=1.0), C_LINE, dark, parent=g, loc=(0.32, -1.2, 1.6))
    o.cap = mesh_obj('tr_cap', hdisc_bm(0.09, 0.03, 16), C_LINE, dark, parent=g, loc=(0.32, -1.2, 2.52))
    # кермо
    o.steer = empty('tr_steer', g, (0, 0.05, 1.85))
    mesh_obj('tr_steerm', torus_bm(0.2, 0.028), C_LINE, MAT_INK, parent=o.steer).rotation_euler = (math.radians(-45), 0, 0)
    col = curve_obj('tr_column', 2, 0.03, MAT_INK, C_LINE, g)
    set_curve(col, [(0, -0.35, 1.5), (0, 0.05, 1.85)])
    # колеса: великі задні, малі передні
    tire = mat('tr_tire', '#2e2a32', rough=0.95, edge=0.3, proc=chars.proc_lines(1, 7, 0.3, k=0.6))
    rim = mat('tr_rim', '#f2c230', edge=0.3)
    o.wheels = []
    for i, (x, y, r, w) in enumerate(((-0.82, 0.55, 0.78, 0.36), (0.82, 0.55, 0.78, 0.36), (-0.55, -1.2, 0.42, 0.24), (0.55, -1.2, 0.42, 0.24))):
        e = empty(f'tr_wheel{i}', g, (x, y, r))
        mesh_obj(f'tr_tire{i}', xdisc_bm(r, w, 40), C_LINE, tire, parent=e)
        mesh_obj(f'tr_rim{i}', xdisc_bm(r * 0.55, w + 0.02, 24), C_LINE, rim, parent=e)
        o.wheels.append((e, r))
    # дим (кульки з'являються в анімації)
    smoke = mat('tr_smoke', '#d8d4cc', edge=0.4, dark=0.85)
    o.puffs = [mesh_obj(f'tr_puff{i}', sphere_bm(0.16, sy=1.0, u=16, v=8), C_LINE, smoke, parent=g) for i in range(4)]
    return o


def pose_tractor(g, x, y, z=0.0, rot=0.0, dist=0.0, t=0.0, smoke=1.0, bounce=0.0):
    g.root.location = (x, y, z + bounce)
    g.root.rotation_euler = (0, 0, math.radians(rot))
    for e, r in g.wheels:
        e.rotation_euler = (dist / r, 0, 0)
    g.cap.rotation_euler = (math.radians(20 * max(0, math.sin(t * 18))), 0, 0)
    for i, p in enumerate(g.puffs):
        ph = (t * 0.9 + i * 0.25) % 1.0
        p.hide_render = smoke <= 0.01
        s = smoke * (0.5 + 1.2 * ph) * (1 - ph) * 1.8
        p.location = (0.32 + 0.15 * ph, -1.2 + 0.5 * ph, 2.55 + 1.1 * ph)
        p.scale = (s, s, s)
