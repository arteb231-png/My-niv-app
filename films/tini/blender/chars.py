# chars.py — style В character builder (Blender, bpy). Semi-volumetric: head + torso squashed in depth (DEPTH 0.62),
# everything else round. A character is a small object hierarchy driven per frame by set_pose().
import bpy, bmesh, math
from mathutils import Vector, Matrix

H = 0.5            # head diameter (m)
DEPTH = 0.62
INK = (0.165, 0.114, 0.09, 1)

def hexc(h, a=1.0):
    h = h.lstrip('#'); r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), a)

def noline():
    c = bpy.data.collections.get('NoLine')
    if c is None:
        c = bpy.data.collections.new('NoLine'); bpy.context.scene.collection.children.link(c)
    return c

# ---------- materials ----------
_MAT = {}
def mat(name, col, rough=0.75, bump=None, emit=None):
    key = (name, col)
    if key in _MAT: return _MAT[key]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(col) if isinstance(col, str) else col
    b.inputs['Roughness'].default_value = rough
    if 'Specular IOR Level' in b.inputs: b.inputs['Specular IOR Level'].default_value = 0.25
    if bump == 'knit':   # Ф2 knit rib: wave texture -> bump
        w = nt.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 38; w.bands_direction = 'X'
        w.inputs['Distortion'].default_value = 1.5
        bn = nt.nodes.new('ShaderNodeBump'); bn.inputs['Strength'].default_value = 0.35
        nt.links.new(w.outputs['Fac'], bn.inputs['Height']); nt.links.new(bn.outputs['Normal'], b.inputs['Normal'])
    if emit:
        b.inputs['Emission Color'].default_value = hexc(emit); b.inputs['Emission Strength'].default_value = 6
    _MAT[key] = m
    return m

def gloss(name, col):   # brass / glint details (≥ 3 per hero)
    m = mat(name, col, rough=0.25)
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Metallic'].default_value = 0.8
    return m

def link(obj, parent=None, coll=None):
    (coll or bpy.context.scene.collection).objects.link(obj)
    if parent: obj.parent = parent
    return obj

def mesh_obj(name, verts, faces, m=None, parent=None, coll=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    if smooth:
        for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    if m: me.materials.append(m)
    return link(o, parent, coll)

def catmull(pts, n=6):
    out = []
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n; t2 = t * t; t3 = t2 * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in range(2)))
    out.append(pts[-1]); return out

TORSO = [(0.26, 0.93), (0.38, 0.97), (0.42, 1.08), (0.43, 1.30), (0.43, 1.58), (0.42, 1.82), (0.37, 1.97), (0.22, 2.06), (0, 2.09)]

def revolve(name, prof, sx=1.0, sz=1.0, depth=DEPTH, segs=48, m=None, parent=None, coll=None, z0=0.0, flare=None):
    pts = catmull(prof, 6)
    verts, faces = [], []
    for (r, z) in pts:
        for s in range(segs):
            a = 2 * math.pi * s / segs
            rr = r * (flare(z, a) if flare else 1.0)
            verts.append((rr * math.cos(a) * sx * H, rr * math.sin(a) * depth * sx * H, (z - z0) * sz * H))
    n = len(pts)
    for i in range(n - 1):
        for s in range(segs):
            a = i * segs + s; b = i * segs + (s + 1) % segs
            faces.append((a, b, b + segs, a + segs))
    verts.append((0, 0, (pts[0][1] - z0) * sz * H)); c = len(verts) - 1
    for s in range(segs): faces.append((c, (s + 1) % segs, s))
    return mesh_obj(name, verts, faces, m, parent, coll)

def sphere(name, r, m=None, parent=None, coll=None, scale=(1, 1, 1), loc=(0, 0, 0), segs=32, rings=16):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    for v in bm.verts: v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); o.location = loc
    if m: me.materials.append(m)
    return link(o, parent, coll)

def tube(name, pts, r, m, parent=None, coll=None, r_end=None):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True; cu.resolution_u = 8
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    if r_end is not None:
        sp.bezier_points[0].radius = 1.0; sp.bezier_points[-1].radius = r_end / r
    o = bpy.data.objects.new(name, cu); cu.materials.append(m)
    return link(o, parent, coll)

def set_tube(o, pts):
    sp = o.data.splines[0]
    for bp, p in zip(sp.bezier_points, pts): bp.co = p

def face_material(name, skin, img_path):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 0.8
    if 'Specular IOR Level' in b.inputs: b.inputs['Specular IOR Level'].default_value = 0.2
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / H, 1 / H, 1 / H)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(mp.outputs['Vector'], sep.inputs['Vector'])
    add_u = nt.nodes.new('ShaderNodeMath'); add_u.operation = 'ADD'; add_u.inputs[1].default_value = 0.5
    add_v = nt.nodes.new('ShaderNodeMath'); add_v.operation = 'ADD'; add_v.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs['X'], add_u.inputs[0]); nt.links.new(sep.outputs['Z'], add_v.inputs[0])
    comb = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(add_u.outputs[0], comb.inputs['X']); nt.links.new(add_v.outputs[0], comb.inputs['Y'])
    im = nt.nodes.new('ShaderNodeTexImage'); im.extension = 'CLIP'
    img = bpy.data.images.load(img_path); im.image = img
    nt.links.new(comb.outputs['Vector'], im.inputs['Vector'])
    # front mask: object-space normal Y < -0.15 (the face looks along -Y)
    sepn = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Normal'], sepn.inputs['Vector'])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -0.35; mr.inputs['From Max'].default_value = -0.1
    mr.inputs['To Min'].default_value = 1.0; mr.inputs['To Max'].default_value = 0.0
    nt.links.new(sepn.outputs['Y'], mr.inputs['Value'])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
    nt.links.new(im.outputs['Alpha'], mul.inputs[0]); nt.links.new(mr.outputs['Result'], mul.inputs[1])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    nt.links.new(mul.outputs[0], mix.inputs['Factor'])
    mix.inputs[6].default_value = hexc(skin); nt.links.new(im.outputs['Color'], mix.inputs[7])
    nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    return m, img

def hair_material(name, light, dark):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 0.55
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -0.05; mr.inputs['From Max'].default_value = 0.22
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs[6].default_value = hexc(dark); mix.inputs[7].default_value = hexc(light)
    nt.links.new(mr.outputs['Result'], mix.inputs['Factor'])
    # highlight arc: a thin band high on the cap, on the light side
    mr2 = nt.nodes.new('ShaderNodeMapRange'); mr2.inputs['From Min'].default_value = 0.17; mr2.inputs['From Max'].default_value = 0.19
    nt.links.new(sep.outputs['Z'], mr2.inputs['Value'])
    mr3 = nt.nodes.new('ShaderNodeMapRange'); mr3.inputs['From Min'].default_value = 0.205; mr3.inputs['From Max'].default_value = 0.185
    nt.links.new(sep.outputs['Z'], mr3.inputs['Value'])
    band = nt.nodes.new('ShaderNodeMath'); band.operation = 'MULTIPLY'
    nt.links.new(mr2.outputs['Result'], band.inputs[0]); nt.links.new(mr3.outputs['Result'], band.inputs[1])
    side = nt.nodes.new('ShaderNodeMapRange'); side.inputs['From Min'].default_value = 0.0; side.inputs['From Max'].default_value = -0.12
    nt.links.new(sep.outputs['X'], side.inputs['Value'])
    band2 = nt.nodes.new('ShaderNodeMath'); band2.operation = 'MULTIPLY'
    nt.links.new(band.outputs[0], band2.inputs[0]); nt.links.new(side.outputs['Result'], band2.inputs[1])
    mix2 = nt.nodes.new('ShaderNodeMix'); mix2.data_type = 'RGBA'
    nt.links.new(band2.outputs[0], mix2.inputs['Factor']); nt.links.new(mix.outputs[2], mix2.inputs[6])
    mix2.inputs[7].default_value = (0.95, 0.85, 0.7, 1)
    nt.links.new(mix2.outputs[2], b.inputs['Base Color'])
    return m

def hair_cap(name, style, m, parent, coll):
    """Parametric cap: longitude phi (0 = face, -Y), latitude theta from the crown. Smooth cut edges."""
    r = 0.53 * H
    def sstep(e0, e1, x):
        t = max(0.0, min(1.0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t)
    NU, NV = 72, 18
    if style == 'side_part':      # Ч7: fringe swept to one side, nape low at the back
        phis = [2 * math.pi * i / NU for i in range(NU)]
        def rng(ph):
            w = ((1 + math.cos(ph)) / 2) ** 2
            lo = 108 - (108 - 60 - 12 * math.sin(ph)) * w
            return 0.0, math.radians(lo)
        closed = True
    else:                         # Ч8: grey band round the back and sides, bald on top
        phis = [math.radians(62 + (298 - 62) * i / (NU - 1)) for i in range(NU)]
        def rng(ph):
            d = min(ph - math.radians(62), math.radians(298) - ph)
            e = sstep(0, math.radians(28), d)
            return math.radians(80 + 14 * (1 - e)), math.radians(112 - 14 * (1 - e))
        closed = False
    verts = []
    for ph in phis:
        t0, t1 = rng(ph)
        for j in range(NV + 1):
            th = t0 + (t1 - t0) * j / NV
            verts.append((r * math.sin(th) * math.sin(ph), -r * DEPTH * 1.04 * math.sin(th) * math.cos(ph), r * math.cos(th)))
    faces = []
    nu = NU if closed else NU - 1
    for i in range(nu):
        i2 = (i + 1) % NU
        for j in range(NV):
            faces.append((i * (NV + 1) + j, i2 * (NV + 1) + j, i2 * (NV + 1) + j + 1, i * (NV + 1) + j + 1))
    o = mesh_obj(name, verts, faces, m, parent, coll)
    if closed:   # weld the crown
        bpy.context.view_layer.objects.active = None
        me = o.data; bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free()
    sol = o.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = 0.03; sol.offset = 1
    return o

# ---------- character ----------
CFG = {
    'hero': dict(  # Т1-Б2-В0-Д2-П2-Г1-Р1-НЖ7-З0-Н1-Ф2-А4+А5+А6-К синій-Ч7-У0-О0-Ір2
        legs=1.0, tw=1.0, th=1.0, top='#2f5fa8', top_bump='knit', cuff='#1f2a55', trousers='#4a4f5a', shoes='#5a2a1c',
        skin='#f3e4c5', hair=('side_part', '#8a4a2a', '#5a2c18'), iris=(74, 122, 184), kind='hero',
        details=['badge', 'pin', 'watch']),
    'boss': dict(  # Т3-Б4-В14(піджак)-Д2-П2-Г4-Р1-НЖ7-З1-Н2-Ф6-А5-К вишневий-Ч8-У0-О3-Ір1
        legs=0.8, tw=1.15 / 0.86, th=1.1 / 1.15, top='#9c2f4a', top_bump=None, cuff='#6e3820', trousers='#3a3550', shoes='#2a1d17',
        skin='#f3e4c5', hair=('bald_sides', '#c8c4c0', '#8e8a86'), iris=(120, 78, 40), kind='boss',
        details=['tie', 'buttons', 'watch']),
}

class Char:
    pass

def build(name, cfg, face_png=None, shadow=False, coll=None):
    c = Char(); c.name = name; c.cfg = cfg; c.shadow = shadow; c.objs = []
    L = cfg['legs']; tw = cfg['tw']; th = cfg['th']
    c.hipZ = (0.93 * L + 0.0) * H     # torso bottom height above ground
    c.root = link(bpy.data.objects.new(name + '_root', None), None, coll)
    c.body = link(bpy.data.objects.new(name + '_body', None), c.root, coll); c.body.location = (0, 0, c.hipZ)
    topm = mat(name + '_top', cfg['top'], bump=cfg['top_bump'])
    c.torso = revolve(name + '_torso', TORSO, sx=tw, sz=th, z0=0.93, m=topm, parent=c.body, coll=coll)
    c.torso_h = (2.09 - 0.93) * th * H
    c.neck = link(bpy.data.objects.new(name + '_neck', None), c.body, coll); c.neck.location = (0, 0, c.torso_h - 0.02 * H)
    if face_png and not shadow:
        fm, c.face_img = face_material(name + '_face', cfg['skin'], face_png)
    else:
        fm = mat(name + '_skin', cfg['skin'], rough=0.8); c.face_img = None
    c.head = sphere(name + '_head', 0.5 * H, fm, c.neck, coll, scale=(1, DEPTH, 1), loc=(0, 0, 0.44 * H), segs=48, rings=24)
    hs, hl, hd = cfg['hair']
    c.hair = hair_cap(name + '_hair', hs, hair_material(name + '_hairm', hl, hd), c.head, coll)
    # arms: sleeve tubes (Р1 with a darker rib cuff) + white glove
    sleeve = mat(name + '_sleeve', cfg['top'], bump=cfg['top_bump'])
    glove = mat('glove', '#faf6ee', rough=0.6)
    c.arms = {}; c.gloves = {}; c.cuffs = {}
    for s in (-1, 1):
        k = 'L' if s < 0 else 'R'
        sh = Vector((s * 0.40 * H * tw, 0, c.torso_h * 0.86))
        c.arms[k] = tube(f'{name}_arm{k}', [sh, sh + Vector((s * 0.1 * H, 0, -0.4 * H)), sh + Vector((s * 0.12 * H, 0, -0.8 * H))], 0.065 * H, sleeve, c.body, coll)
        c.cuffs[k] = sphere(f'{name}_cuff{k}', 0.072 * H, mat(name + '_cuff', cfg['cuff']), c.body, coll, scale=(1, 1, 0.55))
        c.gloves[k] = sphere(f'{name}_glove{k}', 0.085 * H, glove, c.body, coll, scale=(1, 0.8, 1.1))
        thumb = sphere(f'{name}_thumb{k}', 0.035 * H, glove, c.gloves[k], coll, loc=(s * -0.06 * H, -0.03 * H, 0.04 * H))
    c.sh = {'L': Vector((-0.40 * H * tw, 0, c.torso_h * 0.86)), 'R': Vector((0.40 * H * tw, 0, c.torso_h * 0.86))}
    # legs: trousers tubes (НЖ7) + capsule shoes; children of root, posed per frame
    trm = mat(name + '_trousers', cfg['trousers']); shm = mat(name + '_shoes', cfg['shoes'], rough=0.35)
    c.legs = {}; c.shoes = {}
    for s in (-1, 1):
        k = 'L' if s < 0 else 'R'
        hx = s * 0.17 * H * tw
        c.legs[k] = tube(f'{name}_leg{k}', [Vector((hx, 0, c.hipZ + 0.06 * H)), Vector((hx, 0, c.hipZ * 0.5)), Vector((hx, 0, 0.07 * H))], 0.085 * H, trm, c.root, coll)
        c.shoes[k] = sphere(f'{name}_shoe{k}', 0.5, shm, c.root, coll, scale=(0.15 * H, 0.29 * H, 0.12 * H))
    # details with glints
    det = []
    brass = gloss('brass', '#d8b04a')
    if 'badge' in cfg['details']:
        b = mesh_box(name + '_badge', (0.16 * H, 0.02 * H, 0.2 * H), brass, c.torso, coll, loc=(0.2 * H * tw, -0.43 * H * DEPTH * tw, 0.62 * H * th))
        card = mesh_box(name + '_card', (0.12 * H, 0.02 * H, 0.15 * H), mat('card', '#faf6ee', rough=0.4), b, coll, loc=(0, -0.02 * H, -0.005 * H))
        mesh_box(name + '_stripe', (0.1 * H, 0.02 * H, 0.03 * H), mat('stripe', '#2f5fa8', rough=0.4), b, coll, loc=(0, -0.03 * H, 0.04 * H))
    if 'pin' in cfg['details']:
        sphere(name + '_pin', 0.04 * H, gloss('pin', '#f2c230'), c.torso, coll, loc=(-0.22 * H * tw, -0.41 * H * DEPTH * tw, 0.75 * H * th), scale=(1, 0.5, 1))
    if 'watch' in cfg['details']:
        c.watch = sphere(name + '_watch', 0.05 * H, brass, c.body, coll, scale=(1, 0.6, 0.5))
    else: c.watch = None
    if 'tie' in cfg['details']:
        tie = mat('tie', '#1f2a55', rough=0.4)
        mesh_box(name + '_tie', (0.17 * H, 0.04 * H, 0.6 * H), tie, c.torso, coll, loc=(0, -0.43 * H * DEPTH * tw - 0.01, 0.7 * H * th))
        mesh_box(name + '_collar', (0.34 * H, 0.03 * H, 0.12 * H), mat('shirt', '#faf6ee', rough=0.6), c.torso, coll, loc=(0, -0.37 * H * DEPTH * tw, 1.05 * H * th))
        mesh_box(name + '_clip', (0.16 * H, 0.035 * H, 0.03 * H), brass, c.torso, coll, loc=(0, -0.43 * H * DEPTH * tw - 0.02, 0.62 * H * th))
    if 'buttons' in cfg['details']:
        for i, z in enumerate((0.25, 0.42)):
            sphere(f'{name}_btn{i}', 0.035 * H, brass, c.torso, coll, loc=(0.1 * H, -0.43 * H * DEPTH * tw - 0.005, z * H * th), scale=(1, 0.5, 1))
    # contact shadow blob (only on the real character)
    if not shadow:
        c.blob = mesh_disc(name + '_blob', 0.42 * H * tw, c.root, coll)
    c.all = [o for o in bpy.data.objects if o.name.startswith(name + '_')]
    for o in c.all:
        if shadow:
            o.visible_camera = False; o.visible_diffuse = False; o.visible_glossy = False
            o.visible_transmission = False; o.visible_volume_scatter = False; o.visible_shadow = True
        else:
            o.visible_shadow = False
    return c

def mesh_box(name, size, m, parent, coll, loc=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(size) * 0.3, segments=3, affect='EDGES')
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); o.location = loc; me.materials.append(m)
    return link(o, parent, coll)

def mesh_disc(name, r, parent, coll):
    m = bpy.data.materials.new(name + 'm'); m.use_nodes = True; nt = m.node_tree
    out = nt.nodes['Material Output']; nt.nodes.remove(nt.nodes['Principled BSDF'])
    tc = nt.nodes.new('ShaderNodeTexCoord'); grad = nt.nodes.new('ShaderNodeTexGradient'); grad.gradient_type = 'SPHERICAL'
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / r, 1 / r, 1)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], grad.inputs['Vector'])
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); dk = nt.nodes.new('ShaderNodeBsdfDiffuse'); dk.inputs['Color'].default_value = (0.02, 0.015, 0.01, 1)
    mx = nt.nodes.new('ShaderNodeMixShader'); pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'MULTIPLY'; pw.inputs[1].default_value = 0.7
    nt.links.new(grad.outputs['Fac'], pw.inputs[0]); nt.links.new(pw.outputs[0], mx.inputs[0])
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(dk.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])
    verts = [(0, 0, 0.003)] + [(r * math.cos(a) * 1.0, r * math.sin(a) * 0.75, 0.003) for a in [2 * math.pi * i / 32 for i in range(32)]]
    faces = [(0, i + 1, (i + 1) % 32 + 1) for i in range(32)]
    o = mesh_obj(name, verts, faces, m, parent, noline(), smooth=False)
    o.visible_shadow = False
    return o

# ---------- pose ----------
def V(*a): return Vector(a)

def set_pose(c, p):
    """p: dict with x,y,yaw(deg), lean (fwd rad), roll (side rad), hip (body z offset, m), sq (squash),
    head (yaw,pitch,roll deg), arms {'L':(elbow,hand),'R':...} in body-local metres, feet {'L':(x,y,z),'R':...} root-local,
    knees {'L':vec,'R':vec} optional."""
    c.root.location = (p.get('x', 0), p.get('y', 0), p.get('z', 0))
    c.root.rotation_euler = (0, 0, math.radians(p.get('yaw', 0)))
    sq = p.get('sq', 1.0)
    c.body.location = (p.get('bx', 0), p.get('by', 0), c.hipZ + p.get('hip', 0))
    c.body.rotation_euler = (p.get('lean', 0), p.get('roll', 0), math.radians(p.get('twist', 0)))
    c.body.scale = (1 / math.sqrt(sq), 1 / math.sqrt(sq), sq)
    hy, hp, hr = p.get('head', (0, 0, 0))
    c.neck.rotation_euler = (math.radians(hp), math.radians(hr), math.radians(hy))
    c.neck.scale = (math.sqrt(sq), math.sqrt(sq), 1 / sq)
    for k in ('L', 'R'):
        el, ha = p['arms'][k]
        sh = c.sh[k]
        set_tube(c.arms[k], [sh, V(*el), V(*ha)])
        hv = V(*ha); d = (hv - V(*el)).normalized()
        c.cuffs[k].location = hv - d * 0.02 * H
        c.cuffs[k].rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        c.gloves[k].location = hv + d * 0.06 * H
        c.gloves[k].rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        if c.watch is not None and k == 'L':
            c.watch.location = hv - d * 0.07 * H; c.watch.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    # legs from the hip joints (follow the body offset) to the feet
    bodyM = c.body.matrix_basis
    for s, k in ((-1, 'L'), (1, 'R')):
        hip_local = V(s * 0.17 * H * c.cfg['tw'], 0, 0.06 * H)
        hipw = bodyM @ hip_local
        f = V(*p['feet'][k]) if 'feet' in p else V(s * 0.17 * H * c.cfg['tw'], 0, 0)
        foot = V(f.x, f.y, f.z + 0.07 * H)
        knee = V(*p['knees'][k]) if p.get('knees') else (hipw + foot) / 2
        set_tube(c.legs[k], [hipw, knee, foot])
        c.shoes[k].location = (f.x, f.y - 0.06 * H, f.z + 0.06 * H)
        c.shoes[k].rotation_euler = (p.get('toe', {}).get(k, 0), 0, 0)
