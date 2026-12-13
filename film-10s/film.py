# «Зустріч на зупинці»: 10 с, стиль Б («печиво»). Запуск:
#   OUT=dir RX=1280 RY=720 SPP=40 FRAMES=0-239 /tmp/bv/bin/python film.py
import bpy, bmesh, math, os, sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import faces

OUT = os.environ.get('OUT', '/tmp/frames')
RX = int(os.environ.get('RX', 1280)); RY = int(os.environ.get('RY', 720))
SPP = int(os.environ.get('SPP', 40))
FR = os.environ.get('FRAMES', '0-239')
STEP = int(os.environ.get('STEP', 2))
LIST = os.environ.get('LIST')  # кома-розділені кадри
FPS = 24
FLAT = 0.25
DEPTH = 0.62
FACE_DIR = os.path.join(OUT, '_faces')
os.makedirs(FACE_DIR, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene


def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1.0,)


def coll(name):
    c = bpy.data.collections.new(name)
    scn.collection.children.link(c)
    return c


C_LINE, C_NO, C_ENV = coll('Lined'), coll('NoLine'), coll('Env')

# ---------------------------------------------------------------- матеріали
def node(nt, t, **kw):
    n = nt.nodes.new(t)
    for k, v in kw.items():
        setattr(n, k, v)
    return n


def sock(nt, dst, src):
    if isinstance(src, (tuple, list)):
        dst.default_value = src
    elif isinstance(src, (int, float)):
        dst.default_value = src
    else:
        nt.links.new(src, dst)


def mixc(nt, fac, a, b):
    n = node(nt, 'ShaderNodeMix', data_type='RGBA')
    sock(nt, n.inputs[0], fac); sock(nt, n.inputs[6], a); sock(nt, n.inputs[7], b)
    return n.outputs[2]


def objxyz(nt):
    tc = node(nt, 'ShaderNodeTexCoord')
    sep = node(nt, 'ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    return sep.outputs


def mrange(nt, v, f0, f1, t0=0.0, t1=1.0):
    n = node(nt, 'ShaderNodeMapRange', clamp=True)
    sock(nt, n.inputs[0], v)
    n.inputs[1].default_value = f0; n.inputs[2].default_value = f1
    n.inputs[3].default_value = t0; n.inputs[4].default_value = t1
    return n.outputs[0]


def mth(nt, op, a, b=0.0):
    n = node(nt, 'ShaderNodeMath', operation=op)
    sock(nt, n.inputs[0], a); sock(nt, n.inputs[1], b)
    return n.outputs[0]


def darker(c, k):
    return tuple(v * k for v in c[:3]) + (1.0,)


def mat(name, hexcol, rough=0.8, edge=None, dark=0.72, spec=0.2, emit=0.0, proc=None):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    col = lin(hexcol)
    c = col
    if proc:
        c = proc(nt, col)
    if edge:
        xyz = objxyz(nt)
        f = mrange(nt, xyz[0], edge * 0.45, edge * 1.0, 0, 0.75)
        c = mixc(nt, f, c, darker(col, dark))
    sock(nt, b.inputs['Base Color'], c)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Specular IOR Level'].default_value = spec
    if emit:
        sock(nt, b.inputs['Emission Color'], c)
        b.inputs['Emission Strength'].default_value = emit
    return m


def proc_lines(axis, freq, width, k=0.72, offset=0.0):
    """Смуги по осі об'єкта (стьобка, рубчик)."""
    def f(nt, col):
        xyz = objxyz(nt)
        v = mth(nt, 'FRACT', mth(nt, 'ADD', mth(nt, 'MULTIPLY', xyz[axis], freq), offset))
        t = mth(nt, 'LESS_THAN', v, width)
        return mixc(nt, t, col, darker(col, k))
    return f


def proc_dots(freq, rad, dot_hex):
    def f(nt, col):
        xyz = objxyz(nt)
        cmb = node(nt, 'ShaderNodeCombineXYZ')
        nt.links.new(xyz[0], cmb.inputs[0]); nt.links.new(xyz[2], cmb.inputs[1])
        vm = node(nt, 'ShaderNodeVectorMath', operation='MULTIPLY')
        nt.links.new(cmb.outputs[0], vm.inputs[0]); vm.inputs[1].default_value = (freq, freq, 0)
        fr = node(nt, 'ShaderNodeVectorMath', operation='FRACTION')
        nt.links.new(vm.outputs[0], fr.inputs[0])
        sb = node(nt, 'ShaderNodeVectorMath', operation='SUBTRACT')
        nt.links.new(fr.outputs[0], sb.inputs[0]); sb.inputs[1].default_value = (0.5, 0.5, 0)
        ln = node(nt, 'ShaderNodeVectorMath', operation='LENGTH')
        nt.links.new(sb.outputs[0], ln.inputs[0])
        t = mth(nt, 'LESS_THAN', ln.outputs['Value'], rad)
        return mixc(nt, t, col, lin(dot_hex))
    return f


def shadow_mat():
    m = bpy.data.materials.new('contact_shadow')
    nt = m.node_tree
    N = nt.nodes
    for n in list(N):
        N.remove(n)
    out = node(nt, 'ShaderNodeOutputMaterial')
    tc = node(nt, 'ShaderNodeTexCoord')
    g = node(nt, 'ShaderNodeTexGradient', gradient_type='SPHERICAL')
    nt.links.new(tc.outputs['Object'], g.inputs[0])
    f = mrange(nt, g.outputs[1], 0.0, 0.6, 0.0, 0.42)
    tr = node(nt, 'ShaderNodeBsdfTransparent')
    df = node(nt, 'ShaderNodeBsdfDiffuse')
    df.inputs[0].default_value = lin('#3a2a22')
    mx = node(nt, 'ShaderNodeMixShader')
    sock(nt, mx.inputs[0], f)
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(df.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    return m


def face_mat(name, skin_hex):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    xyz = objxyz(nt)
    skin = lin(skin_hex)
    # слабкий «півмісяць» праворуч, намальований у текстурі
    f = mrange(nt, xyz[0], 0.24, 0.5, 0, 0.7)
    c = mixc(nt, f, skin, lin('#dcc29c'))
    u = mth(nt, 'ADD', xyz[0], 0.5)
    v = mth(nt, 'ADD', xyz[2], 0.5)
    cmb = node(nt, 'ShaderNodeCombineXYZ')
    sock(nt, cmb.inputs[0], u); sock(nt, cmb.inputs[1], v)
    img = node(nt, 'ShaderNodeTexImage', extension='CLIP', interpolation='Cubic')
    nt.links.new(cmb.outputs[0], img.inputs[0])
    front = mrange(nt, xyz[1], -0.12, -0.24, 0, 1)
    a = mth(nt, 'MULTIPLY', img.outputs['Alpha'], front)
    c = mixc(nt, a, c, img.outputs['Color'])
    sock(nt, b.inputs['Base Color'], c)
    b.inputs['Roughness'].default_value = 0.85
    b.inputs['Specular IOR Level'].default_value = 0.15
    return m, img


def assign(o, m):
    o.data.materials.clear()
    o.data.materials.append(m)


# ---------------------------------------------------------------- геометрія
def mesh_obj(name, bm, c, m=None, smooth=True, parent=None, loc=(0, 0, 0)):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    c.objects.link(o)
    if m:
        assign(o, m)
    o.parent = parent
    o.location = loc
    return o


def catmull(pts, sub=8):
    P = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = (Vector(P[i - 1]), Vector(P[i]), Vector(P[i + 1]), Vector(P[i + 2]))
        for s in range(sub):
            t = s / sub
            out.append(tuple(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                                    + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)))
    out.append(tuple(pts[-1]))
    return out


def revolve_bm(prof, seg=48, depth=DEPTH, wobble=None):
    bm = bmesh.new()
    rings = []
    for (r, z) in prof:
        ring = []
        for j in range(seg):
            a = 2 * math.pi * j / seg
            rr = r * (1 + wobble(a) if wobble else 1)
            ring.append(bm.verts.new((rr * math.sin(a), -rr * math.cos(a) * depth, z)))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for j in range(seg):
            a, b = rings[i][j], rings[i][(j + 1) % seg]
            c, d = rings[i + 1][(j + 1) % seg], rings[i + 1][j]
            try:
                bm.faces.new((a, b, c, d))
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def sphere_bm(r, sx=1.0, sy=DEPTH, sz=1.0, u=32, v=16, keep=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    if keep:
        bmesh.ops.delete(bm, geom=[vt for vt in bm.verts if not keep(vt.co)], context='VERTS')
    for vt in bm.verts:
        vt.co.x *= sx; vt.co.y *= sy; vt.co.z *= sz
    return bm


def capsule_bm(length, dia, depth=DEPTH):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=dia / 2)
    for vt in bm.verts:
        # вісь капсули — X
        if vt.co.x > 1e-6:
            vt.co.x += (length - dia) / 2
        elif vt.co.x < -1e-6:
            vt.co.x -= (length - dia) / 2
        vt.co.y *= depth
    return bm


def disc_bm(r, thick, seg=32):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=thick)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=__import__('mathutils').Matrix.Rotation(math.pi / 2, 3, 'X'))
    return bm


def curve_obj(name, n, bev, m, c, parent=None):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = bev
    cu.bevel_resolution = 4
    cu.resolution_u = 10
    cu.use_fill_caps = True
    sp = cu.splines.new('NURBS')
    sp.points.add(n - 1)
    sp.order_u = min(3, n)
    sp.use_endpoint_u = True
    o = bpy.data.objects.new(name, cu)
    c.objects.link(o)
    o.data.materials.append(m)
    o.parent = parent
    return o


def set_curve(o, pts, radii=None):
    sp = o.data.splines[0]
    for i, p in enumerate(pts):
        sp.points[i].co = (p[0], p[1], p[2], 1.0)
        sp.points[i].radius = radii[i] if radii else 1.0


def empty(name, parent=None, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    scn.collection.objects.link(e)
    e.parent = parent
    e.location = loc
    return e


def hilite(name, parent, loc, r=0.016):
    m = MAT_HL
    o = mesh_obj(name, sphere_bm(r, sy=0.5, u=12, v=8), C_NO, m, parent=parent, loc=loc)
    return o


# спільні матеріали
MAT_INK = mat('ink', '#2a1d17', rough=0.9)
MAT_GLOVE = mat('glove', '#faf6ee', edge=0.09, dark=0.85)
MAT_BRASS = mat('brass', '#d8b04a', rough=0.3, spec=0.6)
MAT_HL = mat('hilite', '#ffffff', emit=1.2)
MAT_SHOE = mat('shoe', '#5a2a1c', edge=0.14, dark=0.7, rough=0.5, spec=0.4)
MAT_SHADOW = shadow_mat()

BASE_PROF = [(0, 0.93), (0.26, 0.93), (0.38, 0.97), (0.42, 1.08), (0.43, 1.30), (0.43, 1.58),
             (0.42, 1.82), (0.37, 1.97), (0.22, 2.06), (0, 2.09)]


def body_prof(w, h, zb):
    k = w / 0.86
    return [(r * k, zb + (z - 0.93) * (h / 1.16)) for r, z in BASE_PROF]


def r_at(prof, z):
    sm = catmull(prof)
    best = None
    for (r, zz) in sm:
        if best is None or abs(zz - z) < abs(best[1] - z):
            if r > 0.05:
                best = (r, zz)
    return best[0]


# ---------------------------------------------------------------- персонажі
class Char:
    pass


def build_arm(ch, side, sleeve_m, cuff_m, cuff_bev):
    arm = curve_obj(f'{ch.name}_arm{side}', 3, 0.062, sleeve_m, C_LINE, ch.root)
    cuff = curve_obj(f'{ch.name}_cuff{side}', 2, cuff_bev, cuff_m, C_LINE, ch.root)
    hand = empty(f'{ch.name}_hand{side}', ch.root)
    g = mesh_obj(f'{ch.name}_glove{side}', sphere_bm(0.085, sz=1.12, u=24, v=12), C_LINE, MAT_GLOVE, parent=hand, loc=(0, 0, -0.075))
    th = mesh_obj(f'{ch.name}_thumb{side}', sphere_bm(0.036, u=16, v=8), C_LINE, MAT_GLOVE, parent=hand,
                  loc=(-0.07 * (1 if side == 'r' else -1), -0.01, -0.045))
    return dict(arm=arm, cuff=cuff, hand=hand)


def pose_arm(ch, A, S, E, W):
    y = -0.30
    set_curve(A['arm'], [(S[0], y, S[1]), (E[0], y, E[1]), (W[0], y, W[1])])
    d = Vector((W[0] - E[0], 0, W[1] - E[1])).normalized()
    c0 = Vector((W[0], y - 0.005, W[1])) - d * 0.05
    c1 = Vector((W[0], y - 0.005, W[1])) + d * 0.015
    set_curve(A['cuff'], [tuple(c0), tuple(c1)])
    A['hand'].location = (W[0] + d.x * 0.02, y - 0.01, W[1] + d.z * 0.02)
    A['hand'].rotation_euler = (0, math.atan2(-d.x, -d.z), 0)
    return d


def build_leg(ch, side, m, bev, taper=1.0):
    leg = curve_obj(f'{ch.name}_leg{side}', 2, bev, m, C_LINE, ch.root)
    shoe = mesh_obj(f'{ch.name}_shoe{side}', capsule_bm(0.29, 0.12), C_LINE, MAT_SHOE, parent=ch.root)
    return dict(leg=leg, shoe=shoe, taper=taper)


def pose_leg(ch, Lg, hip, length, ang, sgn, toe=0.0, lift=0.0):
    a = math.radians(ang)
    foot = (hip[0] + math.sin(a) * length, hip[1] - math.cos(a) * length + lift)
    set_curve(Lg['leg'], [(hip[0], 0, hip[1]), (foot[0], 0, foot[1])], [1.0, Lg['taper']])
    Lg['shoe'].location = (foot[0] + sgn * 0.06, -0.02, foot[1] - 0.0)
    Lg['shoe'].rotation_euler = (0, math.radians(-sgn * toe), 0)
    return foot


def build_A():
    ch = Char(); ch.name = 'A'
    ch.root = empty('A_root'); ch.root.scale = (1, FLAT, 1)
    blue = '#2f5fa8'
    prof = body_prof(0.86, 1.15, 0.93)
    jacket = mat('A_jacket', blue, edge=0.43, proc=proc_lines(2, 6.5, 0.06, k=0.8))
    sm = catmull(prof)
    mesh_obj('A_body', revolve_bm(sm), C_LINE, jacket, parent=ch.root)
    # рубчик-поділ (Н1) і комір-стійка (Г6)
    hem = mat('A_hem', '#24508f', edge=0.45, proc=proc_lines(0, 22, 0.3, k=0.75))
    mesh_obj('A_hemband', revolve_bm(catmull([(0.0, 0.90), (0.40, 0.90), (0.445, 0.95), (0.445, 1.04), (0.43, 1.07), (0.0, 1.07)], 4)), C_LINE, hem, parent=ch.root)
    collar = mat('A_collar', '#24508f', edge=0.26)
    mesh_obj('A_collar', revolve_bm(catmull([(0.0, 1.98), (0.25, 1.98), (0.27, 2.02), (0.27, 2.13), (0.0, 2.13)], 4)), C_LINE, collar, parent=ch.root)
    # блискавка (З2)
    zp = []
    for i in range(8):
        z = 1.05 + i * (0.93 / 7)
        zp.append((0.0, -(r_at(prof, z) * DEPTH) - 0.008, z))
    zc = curve_obj('A_zip', 8, 0.008, MAT_INK, C_NO, ch.root)
    zc.data.splines[0].order_u = 3
    set_curve(zc, zp)
    zpull = mesh_obj('A_zippull', capsule_bm(0.06, 0.035), C_LINE, MAT_BRASS, parent=ch.root, loc=(0.0, -0.3, 1.80))
    zpull.rotation_euler = (0, math.pi / 2, 0)
    hilite('A_zipHL', ch.root, (0.005, -0.33, 1.815), 0.009)
    # значок (А6)
    badge = mat('A_badge', '#d8403a', edge=0.05, rough=0.4, spec=0.5)
    mesh_obj('A_badge', disc_bm(0.055, 0.03), C_LINE, badge, parent=ch.root, loc=(-0.2, -0.27, 1.68))
    mesh_obj('A_badgeStar', disc_bm(0.022, 0.035, 5), C_NO, mat('A_star', '#f2c230', emit=0.2), parent=ch.root, loc=(-0.2, -0.29, 1.68))
    hilite('A_badgeHL', ch.root, (-0.18, -0.3, 1.71), 0.011)
    # голова
    ch.neck = empty('A_neck', ch.root, (0, 0, 2.08))
    ch.head_z = 0.41
    ch.face_m, ch.face_img = face_mat('A_face', '#f3e4c5')
    mesh_obj('A_head', sphere_bm(0.5, u=48, v=24), C_LINE, ch.face_m, parent=ch.neck, loc=(0, 0, ch.head_z))
    # волосся (русяве, видно на скронях) + біні (У1, жовта) з помпоном
    hair = mat('A_hair', '#c89a5a', edge=0.5, proc=lambda nt, c: mixc(nt, mrange(nt, objxyz(nt)[2], 0.15, -0.2, 0, 1), c, lin('#8a6430')))
    mesh_obj('A_hairside', sphere_bm(0.515, u=48, v=24, keep=lambda p: p.z > -0.12 and abs(p.x) > 0.3 or (p.y > 0 and p.z > -0.25)),
             C_LINE, hair, parent=ch.neck, loc=(0, 0, ch.head_z))
    hat = mat('A_hat', '#f2c230', edge=0.5, dark=0.78,
              proc=lambda nt, c: mixc(nt, mrange(nt, objxyz(nt)[2], 0.45, 0.2, 0, 0.55), c, lin('#c4901a')))
    mesh_obj('A_hat', sphere_bm(0.535, u=48, v=24, keep=lambda p: p.z > 0.1), C_LINE, hat, parent=ch.neck, loc=(0, 0, ch.head_z + 0.02))
    brim = mat('A_brim', '#e3b225', edge=0.55, proc=proc_lines(0, 26, 0.35, k=0.8))
    mesh_obj('A_brim', revolve_bm(catmull([(0.0, 0.07), (0.53, 0.07), (0.555, 0.11), (0.555, 0.25), (0.535, 0.28), (0.0, 0.28)], 4), seg=64),
             C_LINE, brim, parent=ch.neck, loc=(0, 0, ch.head_z))
    mesh_obj('A_pompom', sphere_bm(0.12, u=24, v=12), C_LINE, mat('A_pom', '#faf6ee', edge=0.12), parent=ch.neck, loc=(0.04, 0, ch.head_z + 0.6))
    # дуга-блик на шапці
    hl = curve_obj('A_hatHL', 3, 0.014, MAT_HL, C_NO, ch.neck)
    set_curve(hl, [(-0.33, -0.25, ch.head_z + 0.36), (-0.22, -0.31, ch.head_z + 0.47), (-0.06, -0.33, ch.head_z + 0.52)])
    # руки (Р2 — рукав із відворотом)
    sleeve = mat('A_sleeve', blue, edge=0.06, proc=proc_lines(2, 6.5, 0.06, k=0.8))
    turn = mat('A_turn', '#5d86c8', edge=0.07)
    ch.arms = {s: build_arm(ch, s, sleeve, turn, 0.078) for s in 'lr'}
    ch.S = {'l': (-0.40, 1.86), 'r': (0.40, 1.86)}
    # годинник (А5) на лівій (екранній) руці
    ch.watch = empty('A_watch', ch.root)
    mesh_obj('A_watchRim', disc_bm(0.055, 0.03), C_LINE, MAT_BRASS, parent=ch.watch)
    mesh_obj('A_watchFace', disc_bm(0.04, 0.034), C_NO, mat('A_wface', '#faf6ee', emit=0.1), parent=ch.watch, loc=(0, -0.002, 0))
    hand_c = curve_obj('A_watchHands', 3, 0.006, MAT_INK, C_NO, ch.watch)
    set_curve(hand_c, [(0, -0.02, 0.028), (0, -0.02, 0), (0.022, -0.02, 0)])
    hilite('A_watchHL', ch.watch, (0.03, -0.025, 0.03), 0.01)
    # ноги: штани (НЖ7) з відворотом
    pants = mat('A_pants', '#6e3820', edge=0.09)
    cuffm = mat('A_pcuff', '#8a4f30', edge=0.1)
    ch.legs = {s: build_leg(ch, s, pants, 0.085) for s in 'lr'}
    ch.pcuff = {s: curve_obj(f'A_pcuff{s}', 2, 0.095, cuffm, C_LINE, ch.root) for s in 'lr'}
    ch.hip = {'l': (-0.17, 1.0), 'r': (0.17, 1.0)}
    ch.leglen = 0.88
    return ch


def build_B():
    ch = Char(); ch.name = 'B'
    ch.root = empty('B_root'); ch.root.scale = (1, FLAT, 1)
    mus = '#d8962a'
    prof = body_prof(1.15, 1.1, 0.80)
    sweater = mat('B_sweater', mus, edge=0.57, proc=proc_lines(0, 14, 0.18, k=0.86))
    mesh_obj('B_body', revolve_bm(catmull(prof)), C_LINE, sweater, parent=ch.root)
    # горло (Г2)
    neck = mat('B_turtle', '#c4821c', edge=0.3, proc=proc_lines(0, 30, 0.3, k=0.82))
    mesh_obj('B_turtle', revolve_bm(catmull([(0, 1.78), (0.29, 1.78), (0.31, 1.82), (0.31, 1.97), (0.29, 2.0), (0, 2.0)], 4)), C_LINE, neck, parent=ch.root)
    # ґудзики (З1)
    for i, z in enumerate((1.68, 1.5, 1.32)):
        y = -(r_at(prof, z) * DEPTH) - 0.01
        mesh_obj(f'B_btn{i}', sphere_bm(0.035, sy=0.45, u=16, v=8), C_LINE, MAT_BRASS, parent=ch.root, loc=(0, y, z))
        hilite(f'B_btnHL{i}', ch.root, (0.012, y - 0.02, z + 0.012), 0.009)
    # спідниця-кльош (НЖ5, ДС2) у горошок (Ф7) + пояс
    skirt = mat('B_skirt', '#1f2a55', edge=0.9, dark=0.75, proc=proc_dots(7.0, 0.16, '#faf6ee'))
    sp = catmull([(0.0, 1.10), (0.60, 1.10), (0.63, 1.04), (0.74, 0.80), (0.90, 0.52), (0.93, 0.47), (0.0, 0.47)], 6)
    mesh_obj('B_skirt', revolve_bm(sp, seg=64), C_LINE, skirt, parent=ch.root)
    belt = mat('B_belt', '#9c2f4a', edge=0.6)
    mesh_obj('B_belt', revolve_bm(catmull([(0, 1.06), (0.615, 1.06), (0.625, 1.09), (0.625, 1.15), (0.61, 1.17), (0, 1.17)], 4), seg=64),
             C_LINE, belt, parent=ch.root)
    mesh_obj('B_buckle', disc_bm(0.045, 0.03, 4), C_LINE, MAT_BRASS, parent=ch.root, loc=(0, -0.4, 1.115))
    hilite('B_buckleHL', ch.root, (0.015, -0.42, 1.13), 0.009)
    # голова
    ch.neck = empty('B_neck', ch.root, (0, 0, 1.86))
    ch.head_z = 0.43
    ch.face_m, ch.face_img = face_mat('B_face', '#f3e4c5')
    mesh_obj('B_head', sphere_bm(0.5, u=48, v=24), C_LINE, ch.face_m, parent=ch.neck, loc=(0, 0, ch.head_z))
    hz = ch.head_z
    hair = mat('B_hair', '#4a3a30', edge=0.5,
               proc=lambda nt, c: mixc(nt, mrange(nt, objxyz(nt)[2], 0.25, -0.1, 0, 1), c, lin('#2a1d17')))
    def keep(p):
        if p.y < 0:
            return p.z > 0.2 + 0.05 * math.cos(p.x * 18)
        return p.z > -0.3
    mesh_obj('B_hair', sphere_bm(0.522, u=64, v=32, keep=keep), C_LINE, hair, parent=ch.neck, loc=(0, 0, hz))
    # два хвостики (Ч5)
    for s in (-1, 1):
        t = mesh_obj(f'B_tail{s}', sphere_bm(0.17, sx=0.9, sz=1.25, u=24, v=12), C_LINE, hair, parent=ch.neck, loc=(s * 0.6, 0.02, hz + 0.02))
        t.rotation_euler = (0, math.radians(-s * 25), 0)
        mesh_obj(f'B_tie{s}', sphere_bm(0.05, u=16, v=8), C_LINE, mat(f'B_tie{s}', '#f0aaa0', edge=0.05), parent=ch.neck, loc=(s * 0.5, -0.03, hz + 0.12))
    hl = curve_obj('B_hairHL', 3, 0.013, mat('B_hl', '#8a7468', emit=0.3), C_NO, ch.neck)
    set_curve(hl, [(-0.36, -0.22, hz + 0.32), (-0.22, -0.3, hz + 0.42), (-0.05, -0.32, hz + 0.47)])
    # бант (У7)
    bow = mat('B_bow', '#9c2f4a', edge=0.1, dark=0.75)
    for s in (-1, 1):
        o = mesh_obj(f'B_bow{s}', sphere_bm(0.11, sx=1.0, sz=0.6, u=20, v=10), C_LINE, bow, parent=ch.neck, loc=(0.22 + s * 0.11, -0.12, hz + 0.47))
        o.rotation_euler = (0, math.radians(s * 20), 0)
    mesh_obj('B_bowKnot', sphere_bm(0.045, u=16, v=8), C_LINE, bow, parent=ch.neck, loc=(0.22, -0.16, hz + 0.47))
    hilite('B_bowHL', ch.neck, (0.1, -0.18, hz + 0.52), 0.012)
    # руки (Р1 — рукав з рубчиком)
    sleeve = mat('B_sleeve', mus, edge=0.06)
    rib = mat('B_rib', '#c4821c', edge=0.07, proc=proc_lines(2, 60, 0.4, k=0.8))
    ch.arms = {s: build_arm(ch, s, sleeve, rib, 0.072) for s in 'lr'}
    ch.S = {'l': (-0.53, 1.66), 'r': (0.53, 1.66)}
    # ноги-лінії, черевики (вишневі — колір черевиків можна міняти)
    legm = MAT_INK
    ch.legs = {s: build_leg(ch, s, legm, 0.017, taper=0.76) for s in 'lr'}
    for s in 'lr':
        assign(ch.legs[s]['shoe'], mat(f'B_shoe{s}', '#9c2f4a', edge=0.14, rough=0.45, spec=0.4))
    ch.hip = {'l': (-0.2, 0.8), 'r': (0.2, 0.8)}
    ch.leglen = 0.68
    # квітка (А7)
    ch.flower = empty('B_flower', ch.root)
    stem = curve_obj('B_stem', 3, 0.014, mat('stem', '#3f8a4a'), C_LINE, ch.flower)
    set_curve(stem, [(0, -0.36, -0.02), (0.03, -0.36, 0.2), (0, -0.36, 0.4)])
    leaf = mesh_obj('B_leaf', sphere_bm(0.06, sx=1.0, sz=0.45, u=16, v=8), C_LINE, mat('leaf', '#4f9a5a', edge=0.06), parent=ch.flower, loc=(0.06, -0.36, 0.18))
    leaf.rotation_euler = (0, math.radians(-30), 0)
    pet = mat('petal', '#f0aaa0', edge=0.06, dark=0.85)
    for i in range(6):
        a = 2 * math.pi * i / 6
        mesh_obj(f'B_pet{i}', sphere_bm(0.05, u=16, v=8), C_LINE, pet, parent=ch.flower,
                 loc=(0.07 * math.cos(a), -0.37, 0.42 + 0.07 * math.sin(a)))
    mesh_obj('B_fcenter', sphere_bm(0.045, u=16, v=8), C_LINE, mat('fc', '#f2c230', rough=0.5), parent=ch.flower, loc=(0, -0.4, 0.42))
    return ch


A = build_A()
B = build_B()
for ch in (A, B):
    ch.shadow = mesh_obj(ch.name + '_shadow', disc_bm(1.0, 0.002, 48), C_NO, MAT_SHADOW)
    ch.shadow.rotation_euler = (math.pi / 2, 0, 0)

# ---------------------------------------------------------------- сердечка
def heart_obj(name):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '2D'
    cu.fill_mode = 'BOTH'
    cu.extrude = 0.025
    cu.bevel_depth = 0.012
    sp = cu.splines.new('POLY')
    pts = []
    for i in range(48):
        t = 2 * math.pi * i / 48
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x / 32 * 0.24, y / 32 * 0.24))
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (p[0], p[1], 0, 1)
    sp.use_cyclic_u = True
    o = bpy.data.objects.new(name, cu)
    C_LINE.objects.link(o)
    o.data.materials.append(HEART_M)
    o.rotation_euler = (math.pi / 2, 0, 0)
    return o


HEART_M = mat('heart', '#d8403a', edge=None, rough=0.5, emit=0.15)
HEARTS = [heart_obj(f'heart{i}') for i in range(3)]

# ---------------------------------------------------------------- оточення
def card(name, bm, hexcol, loc, rot=0.0, edge=None, emit=0.0):
    o = mesh_obj(name, bm, C_ENV, mat(name + '_m', hexcol, edge=edge, rough=0.9, spec=0.1, emit=emit), loc=loc)
    o.rotation_euler = (0, rot, 0)
    return o


def box_bm(sx, sy, sz):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= sx; v.co.y *= sy; v.co.z *= sz
    return bm


# підлога: тротуар + трава
card('pavement', box_bm(30, 9, 0.1), '#f0e2c2', (0, -3.3, -0.05), emit=0.2)
card('curb', box_bm(30, 0.25, 0.12), '#c9b896', (0, 1.3, -0.02))
card('grass', box_bm(30, 6, 0.1), '#9cc87e', (0, 4.4, -0.06))
# небо-задник із градієнтом
sky = bpy.data.materials.new('sky')
nt = sky.node_tree
b = nt.nodes['Principled BSDF']
z = objxyz(nt)[2]
c = mixc(nt, mrange(nt, z, 0.0, 4.5), lin('#f4e3c0'), lin('#9fd2d6'))
sock(nt, b.inputs['Base Color'], c); sock(nt, b.inputs['Emission Color'], c)
b.inputs['Emission Strength'].default_value = 0.35
b.inputs['Roughness'].default_value = 1.0
b.inputs['Specular IOR Level'].default_value = 0.0
o = mesh_obj('sky', box_bm(40, 0.1, 14), C_ENV, sky, loc=(0, 7.5, 3))
# пагорби
card('hill1', sphere_bm(1.0, sx=5.5, sy=0.15, sz=1.9, u=48, v=24), '#7fb47c', (-3.0, 6.6, 0.0), edge=5.5, )
card('hill2', sphere_bm(1.0, sx=6.5, sy=0.15, sz=1.5, u=48, v=24), '#a3cc88', (3.6, 6.3, 0.0), edge=6.5)
# сонце
card('sun', disc_bm(0.55, 0.08, 48), '#f6cf5a', (-2.4, 7.2, 3.0), emit=0.6)
# хмари
CLOUDS = []
for i, (cx, cz, s) in enumerate(((-0.6, 3.0, 0.9), (2.6, 2.8, 0.75))):
    g = empty(f'cloud{i}', None, (cx, 6.8, cz))
    for j, (dx, dz, r) in enumerate(((-0.35, 0, 0.28), (0, 0.12, 0.38), (0.38, 0, 0.3), (0.0, -0.08, 0.3))):
        o = card(f'cloud{i}_{j}', sphere_bm(r * s, sy=0.12, u=32, v=16), '#faf6ee', (dx * s, 0, dz * s), emit=0.25)
        o.parent = g
    CLOUDS.append((g, cx))
# дерево
card('trunk', box_bm(0.22, 0.08, 1.6), '#8a5a3a', (-3.55, 2.6, 0.8), edge=0.11)
for j, (dx, dz, r, col) in enumerate(((-0.35, 2.0, 0.55, '#5f9e6a'), (0.3, 2.1, 0.5, '#5f9e6a'), (0, 2.55, 0.6, '#79b07a'))):
    card(f'crown{j}', sphere_bm(r, sy=0.14, u=32, v=16), col, (-3.55 + dx, 2.6 - j * 0.05, dz), edge=r)
# знак зупинки
card('pole', box_bm(0.07, 0.07, 2.4), '#7a7f88', (3.35, 1.9, 1.2))
card('sign', disc_bm(0.36, 0.06, 40), '#2a9d9b', (3.35, 1.84, 2.45))
card('signbar', box_bm(0.36, 0.07, 0.12), '#faf6ee', (3.35, 1.80, 2.45))
card('bench', box_bm(1.3, 0.35, 0.08), '#b07a4a', (2.3, 2.3, 0.55), edge=0.65)
card('benchleg1', box_bm(0.08, 0.3, 0.55), '#6e5240', (1.8, 2.3, 0.27))
card('benchleg2', box_bm(0.08, 0.3, 0.55), '#6e5240', (2.8, 2.3, 0.27))

# ---------------------------------------------------------------- світло, камера, рендер
w = scn.world = bpy.data.worlds.new('w')
w.color = (0.5, 0.6, 0.6)
w.node_tree.nodes['Background'].inputs[0].default_value = lin('#d8ecec')
w.node_tree.nodes['Background'].inputs[1].default_value = 0.4

sun = bpy.data.lights.new('sun', 'SUN')
sun.energy = 1.5
sun.angle = math.radians(8)
so = bpy.data.objects.new('sun', sun)
scn.collection.objects.link(so)
so.rotation_euler = Vector((0.45, 1.0, -0.75)).to_track_quat('-Z', 'Y').to_euler()
# тепле заповнювальне світло з боку камери
fill = bpy.data.lights.new('fill', 'AREA')
fill.energy = 70; fill.size = 6; fill.color = (1.0, 0.92, 0.82)
fo = bpy.data.objects.new('fill', fill)
scn.collection.objects.link(fo)
fo.location = (0, -9, 3.5)
fo.rotation_euler = Vector((0, 1, -0.2)).to_track_quat('-Z', 'Y').to_euler()
if hasattr(fill, 'use_shadow'):
    fill.use_shadow = False

cam_d = bpy.data.cameras.new('cam')
cam_d.type = 'ORTHO'
cam_d.ortho_scale = 8.0
cam = bpy.data.objects.new('cam', cam_d)
scn.collection.objects.link(cam)
tilt = math.radians(9)
target = Vector((0, 0, 1.95))
dirv = Vector((0, math.cos(tilt), -math.sin(tilt)))
cam.location = target - dirv * 25
cam.rotation_euler = (math.pi / 2 - tilt, 0, 0)
scn.camera = cam

R = scn.render
R.engine = 'CYCLES'
R.resolution_x, R.resolution_y = RX, RY
R.resolution_percentage = 100
R.fps = FPS
scn.cycles.samples = SPP
scn.cycles.use_denoising = True
scn.cycles.max_bounces = 4
scn.view_settings.view_transform = 'Standard'
scn.view_settings.look = 'None'
R.image_settings.file_format = 'PNG'

R.use_freestyle = True
R.line_thickness_mode = 'ABSOLUTE'
R.line_thickness = 1.0
fs = bpy.context.view_layer.freestyle_settings
fs.crease_angle = math.radians(120)
for ls in list(fs.linesets):
    fs.linesets.remove(ls)
px_per_H = RX / 8.0


def lineset(name, thick, sil=True, mb=False):
    l = fs.linesets.new(name)
    l.select_by_visibility = True
    l.select_by_edge_types = True
    l.select_by_collection = True
    l.collection = C_LINE
    l.collection_negation = 'INCLUSIVE'
    l.select_silhouette = sil
    l.select_border = sil
    l.select_external_contour = sil
    l.select_crease = False
    l.select_material_boundary = mb
    st = bpy.data.linestyles.new(name + '_st')
    st.color = lin('#2a1d17')[:3]
    st.thickness = thick
    st.thickness_position = 'CENTER'
    st.caps = 'ROUND'
    l.linestyle = st
    return l


lineset('outer', 0.042 * px_per_H)
lineset('inner', 0.042 * px_per_H * 0.6, sil=False, mb=True)

# ---------------------------------------------------------------- анімація
def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def ease(u):
    u = clamp(u)
    return u * u * (3 - 2 * u)


def seg(t, t0, t1):
    return ease((t - t0) / (t1 - t0))


def lerp(a, b, u):
    if isinstance(a, tuple):
        return tuple(lerp(x, y, u) for x, y in zip(a, b))
    return a + (b - a) * u


def hop(t, t0, t1, h):
    if t0 <= t <= t1:
        u = (t - t0) / (t1 - t0)
        return 4 * h * u * (1 - u)
    return 0.0


def land_squash(t, times, dur=0.12, amt=0.08):
    s = 0.0
    for tl in times:
        if tl <= t <= tl + dur:
            s = max(s, amt * math.sin(math.pi * (t - tl) / dur))
    return s


def blink(t, times):
    return any(tb <= t < tb + 0.1 for tb in times)


# пози рук: (E, W) для екранної лівої 'l'; права дзеркальна
def mir(p):
    return (-p[0][0], p[0][1]), (-p[1][0], p[1][1])


A_P = dict(rest=((-0.56, 1.52), (-0.6, 1.17)), watch=((-0.44, 1.36), (-0.06, 1.58)),
           surprise=((-0.68, 1.78), (-0.86, 2.06)), clasp=((-0.5, 1.42), (-0.07, 1.78)),
           up=((-0.62, 2.16), (-0.8, 2.5)))
B_P = dict(rest=((-0.72, 1.36), (-0.78, 1.02)), offer=((-0.82, 1.5), (-1.08, 1.68)),
           wave=((-0.85, 1.75), (-0.95, 2.15)), up=((-0.82, 2.0), (-1.0, 2.36)))


def armpose(P, l_key, r_key, l_key2=None, r_key2=None, u_l=0.0, u_r=0.0):
    El, Wl = P[l_key]
    if l_key2:
        El, Wl = lerp(El, P[l_key2][0], u_l), lerp(Wl, P[l_key2][1], u_l)
    Er, Wr = mir(P[r_key])
    if r_key2:
        E2, W2 = mir(P[r_key2])
        Er, Wr = lerp(Er, E2, u_r), lerp(Wr, W2, u_r)
    return {'l': (El, Wl), 'r': (Er, Wr)}


def state_A(t):
    s = dict(x=-1.35, z=0.0, rot=0.0, roll=0.0, sq=0.0, tilt=0.0, ldeg={'l': 0, 'r': 0}, toe=0.0, lift=0.0)
    # руки
    u_watch = seg(t, 0.3, 0.7) * (1 - seg(t, 2.0, 2.4))
    arms = armpose(A_P, 'rest', 'rest', 'watch', None, u_watch, 0)
    if 3.95 <= t < 6.1:
        u = seg(t, 3.95, 4.15) * (1 - seg(t, 4.7, 5.0))
        arms = armpose(A_P, 'rest', 'rest', 'surprise', 'surprise', u, u)
    if 6.0 <= t < 8.1:
        u = seg(t, 6.0, 6.3)
        arms = armpose(A_P, 'rest', 'rest', 'clasp', 'clasp', u, u)
    if t >= 8.1:
        u = seg(t, 8.1, 8.3) * (1 - seg(t, 9.5, 9.85))
        base = 'clasp' if t < 8.3 else 'rest'
        arms = armpose(A_P, base, base, 'up', 'up', u, u)
    s['arms'] = arms
    # притупування ногою під час очікування
    if 0.6 <= t < 3.7:
        s['toe'] = 22 * max(0.0, math.sin((t - 0.6) * 2 * math.pi * 2.0))
    s['tilt'] = -7 * u_watch
    # стрибок-подив і поворот до B
    s['z'] = hop(t, 3.95, 4.4, 0.16) + hop(t, 8.3, 8.8, 0.32) + hop(t, 8.95, 9.45, 0.32)
    s['sq'] = land_squash(t, (4.4, 8.8, 9.45))
    s['rot'] = 25 * clamp((t - 4.1) / 0.17) * (1 - clamp((t - 8.0) / 0.17))
    if 6.3 <= t < 8.0:
        s['tilt'] = 6 * math.sin((t - 6.3) * 2.2 * math.pi)
        s['z'] += 0.03 * abs(math.sin((t - 6.3) * 2.2 * math.pi))
    # обличчя
    f = dict(eyes='open', look=(0, 0), tilt=0, dz=0, mouth='neutral', blush=0.35)
    if 0.4 <= t < 2.2:
        f.update(look=(-0.6, -0.7), tilt=14, mouth='frown')
    elif 2.2 <= t < 3.9:
        f.update(look=(0.85, 0), tilt=8, mouth='neutral')
    elif 3.9 <= t < 4.7:
        f.update(eyes='saucer', look=(0.5, 0), tilt=-10, dz=0.04, mouth='o')
    elif 4.7 <= t < 6.2:
        f.update(look=(0.7, 0.1), mouth='smile', blush=0.6)
    elif 6.2 <= t < 8.0:
        f.update(eyes='heart', tilt=-8, dz=0.02, mouth='open', blush=1.0)
    elif t >= 8.0:
        f.update(eyes='happy', mouth='open', blush=0.6)
    if f['eyes'] == 'open' and blink(t, (1.3, 3.1, 5.6)):
        f['eyes'] = 'blink'
    s['face'] = f
    return s


def state_B(t):
    s = dict(x=1.35, z=0.0, rot=-25.0, roll=0.0, sq=0.0, tilt=0.0, ldeg={'l': 0, 'r': 0}, toe=0.0, lift=0.0)
    t0, t1 = 1.4, 4.0
    arms = armpose(B_P, 'rest', 'rest')
    if t < t1:
        u = clamp((t - t0) / (t1 - t0))
        ue = 1 - (1 - u) ** 2
        s['x'] = lerp(5.4, 1.35, ue)
        ph = (t - t0) * 2.6 * math.pi * (1 - 0.35 * u)
        amp = 1 - 0.6 * u
        s['z'] = 0.08 * abs(math.sin(ph)) * amp
        s['ldeg'] = {'l': 20 * math.sin(ph) * amp, 'r': -20 * math.sin(ph) * amp}
        s['roll'] = 3.5 * math.sin(ph) * amp
        sw = 0.12 * math.sin(ph) * amp
        arms = armpose(B_P, 'rest', 'rest')
        arms = {k: ((v[0][0] + (sw if k == 'l' else -sw) * 0.5, v[0][1]), (v[1][0] + (sw if k == 'l' else -sw), v[1][1] + abs(sw) * 0.3))
                for k, v in arms.items()}
    s['sq'] = land_squash(t, (4.0,), 0.18, 0.06) + land_squash(t, (8.8, 9.45))
    if 4.0 <= t < 4.9:
        u = seg(t, 4.0, 4.2) * (1 - seg(t, 4.6, 4.85))
        w = 0.08 * math.sin((t - 4.0) * 4 * math.pi)
        arms = armpose(B_P, 'rest', 'rest', None, 'wave', 0, u)
        arms['r'] = ((arms['r'][0][0], arms['r'][0][1]), (arms['r'][1][0] + w * u, arms['r'][1][1]))
    if 4.9 <= t < 8.1:
        u = seg(t, 4.9, 5.5)
        arms = armpose(B_P, 'rest', 'rest', 'offer', None, u, 0)
        s['roll'] = -4 * u
    if t >= 8.1:
        u = seg(t, 8.1, 8.3) * (1 - seg(t, 9.5, 9.85))
        base = 'offer' if t < 8.3 else 'rest'
        arms = armpose(B_P, base, 'rest', 'up', 'up', u, u)
    s['arms'] = arms
    s['z'] += hop(t, 8.3, 8.8, 0.3) + hop(t, 8.95, 9.45, 0.3)
    s['rot'] = -25 * (1 - clamp((t - 8.0) / 0.17))
    if 6.3 <= t < 8.0:
        s['tilt'] = -8 * seg(t, 6.3, 6.6)
    f = dict(eyes='open', look=(-0.6, 0), tilt=0, dz=0, mouth='smile', blush=0.35)
    if 4.0 <= t < 4.8:
        f.update(eyes='happy', mouth='open', blush=0.5)
    elif 4.8 <= t < 6.3:
        f.update(look=(-0.75, 0.15), mouth='smile', blush=0.5)
    elif 6.3 <= t < 8.0:
        f.update(eyes='half', look=(-0.5, -0.3), tilt=-6, mouth='wavy', blush=1.0)
    elif t >= 8.0:
        f.update(eyes='happy', look=(0, 0), mouth='open', blush=0.6)
    if f['eyes'] == 'open' and blink(t, (2.7, 5.4)):
        f['eyes'] = 'blink'
    s['face'] = f
    return s


IMG_CACHE = {}


def apply(ch, s, t):
    r = ch.root
    r.location = (s['x'], 0, s['z'])
    r.rotation_euler = (0, math.radians(s['roll']), math.radians(s['rot']))
    r.scale = (1 + s['sq'] * 0.6, FLAT, 1 - s['sq'])
    ch.neck.rotation_euler = (0, math.radians(s['tilt']), 0)
    dirs = {}
    for k in 'lr':
        E, W = s['arms'][k]
        dirs[k] = pose_arm(ch, ch.arms[k], ch.S[k], E, W)
    sg = {'l': -1, 'r': 1}
    feet = {}
    for k in 'lr':
        toe = s['toe'] if (k == 'r' and ch.name == 'A') else 0.0
        feet[k] = pose_leg(ch, ch.legs[k], ch.hip[k], ch.leglen, s['ldeg'][k], sg[k], toe=toe,
                           lift=0.0)
    if ch.name == 'A':
        for k in 'lr':
            f = feet[k]
            set_curve(ch.pcuff[k], [(f[0], -0.005, f[1] + 0.05), (f[0], -0.005, f[1] + 0.13)])
        E, W = s['arms']['l']
        d = dirs['l']
        ch.watch.location = (W[0] - d.x * 0.03, -0.39, W[1] - d.z * 0.03)
    else:
        E, W = s['arms']['l']
        d = dirs['l']
        ch.flower.location = (W[0] + d.x * 0.08, 0, W[1] + d.z * 0.08 - 0.05)
    # обличчя
    f = s['face']
    path = faces.face_png(FACE_DIR, ch.name, f['eyes'], f['look'], f['tilt'], f['dz'], f['mouth'], f['blush'])
    if path not in IMG_CACHE:
        IMG_CACHE[path] = bpy.data.images.load(path)
    ch.face_img.image = IMG_CACHE[path]
    # контактна тінь
    ch.shadow.location = (s['x'], -0.02, 0.003)
    k = 1.0 / (1 + 2.5 * s['z'])
    ch.shadow.scale = (0.55 * k, 0.28 * k, 1)


def apply_hearts(t):
    for i, h in enumerate(HEARTS):
        ts = 6.35 + i * 0.4
        u = (t - ts) / 1.6
        if 0 <= u <= 1:
            h.hide_render = False
            sc = min(1, u / 0.15) * (1 - clamp((u - 0.8) / 0.2))
            h.location = (-0.1 + (i - 1) * 0.35 + 0.08 * math.sin(u * 6 + i), -0.3, 2.9 + u * 1.0)
            h.scale = (sc * (0.9 + 0.2 * i % 2), sc, sc)
            h.rotation_euler = (math.pi / 2, math.radians(12 * math.sin(u * 5 + i)), 0)
        else:
            h.hide_render = True


def frame(fi):
    t = fi / FPS
    apply(A, state_A(t), t)
    apply(B, state_B(t), t)
    apply_hearts(t)
    for g, cx in CLOUDS:
        g.location.x = cx + 0.06 * t
    R.filepath = os.path.join(OUT, f'f_{fi:04d}.png')
    bpy.ops.render.render(write_still=True)


if LIST:
    frames = [int(x) for x in LIST.split(',')]
else:
    a, b = (int(x) for x in FR.split('-'))
    frames = list(range(a, b + 1, STEP))
for fi in frames:
    if os.path.exists(os.path.join(OUT, f'f_{fi:04d}.png')) and os.environ.get('SKIP'):
        continue
    frame(fi)
    print('done', fi, flush=True)
if os.environ.get('SAVE_BLEND'):
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['SAVE_BLEND'])
