# Спільна бібліотека стилю Б («печиво») для Blender: матеріали, геометрія, руки, ноги.
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix

FLAT = 0.25
DEPTH = 0.62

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
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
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

