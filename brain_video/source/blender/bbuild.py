# Збирає сцену Blender із експорту Three.js (scene.glb + meta.json + frames.jsonl) → scene.blend
import bpy, json, math, sys, os
import mathutils as mu
from bpy_extras import anim_utils

BX = sys.argv[sys.argv.index('--') + 1]
meta = json.load(open(f'{BX}/meta.json'))
FR = [json.loads(l) for l in open(f'{BX}/frames.jsonl')]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=f'{BX}/scene.glb')
sc = bpy.context.scene
OB = bpy.data.objects

def cl(p): return mu.Vector((p[0], -p[2], p[1]))
def cq(q): return mu.Quaternion((q[0], q[1], -q[3], q[2]))
def cs(s): return mu.Vector((s[0], s[2], s[1]))

# ---------- матеріали ----------
def MS(node, name, out=False):   # кольоровий сокет вузла Mix (A/B/Result)
    return next(x for x in (node.outputs if out else node.inputs) if x.name == name and x.type == 'RGBA')
def upstream_tex(sock, seen=None):
    out = []
    if not sock.is_linked: return out
    for l in sock.links:
        n = l.from_node
        if n.type == 'TEX_IMAGE': out.append(n)
        for i in n.inputs: out += upstream_tex(i)
    return out

def principled(m):
    for n in m.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED': return n
    return None

def out_node(m):
    for n in m.node_tree.nodes:
        if n.type == 'OUTPUT_MATERIAL' and n.is_active_output: return n
    return next((n for n in m.node_tree.nodes if n.type == 'OUTPUT_MATERIAL'), None)

# група «півсферичне світло» (як HemisphereLight у three: без тіней, за нормаллю)
amb = bpy.data.node_groups.new('AMB', 'ShaderNodeTree')
amb.interface.new_socket('Color', in_out='INPUT', socket_type='NodeSocketColor')
amb.interface.new_socket('Alpha', in_out='INPUT', socket_type='NodeSocketFloat')
amb.interface.new_socket('Color', in_out='OUTPUT', socket_type='NodeSocketColor')
N = amb.nodes; L = amb.links
gi, go = N.new('NodeGroupInput'), N.new('NodeGroupOutput')
geo = N.new('ShaderNodeNewGeometry'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sep.inputs[0])
w = N.new('ShaderNodeMath'); w.operation = 'MULTIPLY_ADD'; w.inputs[1].default_value = 0.5; w.inputs[2].default_value = 0.5; L.new(sep.outputs['Z'], w.inputs[0])
sky_rgb = N.new('ShaderNodeRGB'); sky_rgb.name = 'SKY'; gnd_rgb = N.new('ShaderNodeRGB'); gnd_rgb.name = 'GND'
mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; L.new(w.outputs[0], mix.inputs['Factor']); L.new(gnd_rgb.outputs[0], MS(mix,'A')); L.new(sky_rgb.outputs[0], MS(mix,'B'))
m1 = N.new('ShaderNodeMix'); m1.data_type = 'RGBA'; m1.blend_type = 'MULTIPLY'; m1.inputs['Factor'].default_value = 1
L.new(MS(mix,'Result',True), MS(m1,'A')); L.new(gi.outputs['Color'], MS(m1,'B'))
m2 = N.new('ShaderNodeVectorMath'); m2.operation = 'SCALE'; L.new(MS(m1,'Result',True), m2.inputs[0]); L.new(gi.outputs['Alpha'], m2.inputs['Scale'])
L.new(m2.outputs[0], go.inputs['Color'])

MI = {m['n']: (j, m) for j, m in enumerate(meta['mats'])}
TEXSLOT = {}          # індекс текстури three → [вузли зображення]
MATBASE = {}
for mat in list(bpy.data.materials):
    if not mat.use_nodes or mat.name not in MI: continue
    j, mm = MI[mat.name]; nt = mat.node_tree; P = principled(mat); O = out_node(mat)
    if O is None or not O.inputs['Surface'].is_linked: continue
    if P is not None:
        if mm['map'] >= 0: TEXSLOT.setdefault(mm['map'], []).extend(n.name + '|' + mat.name for n in upstream_tex(P.inputs['Base Color']))
        if mm['emap'] >= 0: TEXSLOT.setdefault(mm['emap'], []).extend(n.name + '|' + mat.name for n in upstream_tex(P.inputs['Emission Color']))
        MATBASE[j] = (mat, P)
    src = O.inputs['Surface'].links[0].from_socket
    shader = src
    if P is not None and '_BASIC' not in mat.name:
        g = nt.nodes.new('ShaderNodeGroup'); g.node_tree = amb
        bc = P.inputs['Base Color']
        if bc.is_linked: nt.links.new(bc.links[0].from_socket, g.inputs['Color'])
        else: g.inputs['Color'].default_value = bc.default_value
        al = P.inputs['Alpha']
        if al.is_linked: nt.links.new(al.links[0].from_socket, g.inputs['Alpha'])
        else:
            dv = nt.nodes.new('ShaderNodeValue'); dv.name = 'ALPHA_AMB'; dv.outputs[0].default_value = al.default_value; nt.links.new(dv.outputs[0], g.inputs['Alpha'])
        em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(g.outputs[0], em.inputs['Color'])
        add = nt.nodes.new('ShaderNodeAddShader'); nt.links.new(shader, add.inputs[0]); nt.links.new(em.outputs[0], add.inputs[1]); shader = add.outputs[0]
    if '_ADD' in mat.name and P is not None:
        em = nt.nodes.new('ShaderNodeEmission'); bc = P.inputs['Base Color']
        if bc.is_linked: nt.links.new(bc.links[0].from_socket, em.inputs['Color'])
        else: em.inputs['Color'].default_value = bc.default_value
        em.inputs['Strength'].default_value = P.inputs['Alpha'].default_value
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); add = nt.nodes.new('ShaderNodeAddShader')
        nt.links.new(tr.outputs[0], add.inputs[0]); nt.links.new(em.outputs[0], add.inputs[1]); shader = add.outputs[0]
    # односторонність як у three: FrontSide ховає зворот, BackSide — лицьовий бік
    if '_DS' not in mat.name:
        geo2 = nt.nodes.new('ShaderNodeNewGeometry'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); ms = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(geo2.outputs['Backfacing'], ms.inputs[0])
        if '_BS' in mat.name: nt.links.new(tr.outputs[0], ms.inputs[1]); nt.links.new(shader, ms.inputs[2])
        else: nt.links.new(shader, ms.inputs[1]); nt.links.new(tr.outputs[0], ms.inputs[2])
        shader = ms.outputs[0]
    nt.links.new(shader, O.inputs['Surface'])
    emissive = P is not None and (P.inputs['Emission Color'].is_linked or max(P.inputs['Emission Color'].default_value[:3]) > 0) and P.inputs['Emission Strength'].default_value > 0
    try: mat.cycles.emission_sampling = 'AUTO' if (emissive or '_BASIC' in mat.name) else 'NONE'
    except Exception as e: print('es', e)
print('cards tex slots', {k: len(v) for k, v in TEXSLOT.items() if k >= 71})

# ---------- спрайти ----------
sprimg = [bpy.data.images.load(f'{BX}/tex/{h}.png') for h in meta['spriteTex']]
quad = bpy.data.meshes.new('quad'); quad.from_pydata([(-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)], [], [(0, 1, 2, 3)]); quad.uv_layers.new();
for i, uv in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): quad.uv_layers[0].data[i].uv = uv
SPR = []
for k, s in enumerate(meta['sprites']):
    m = bpy.data.materials.new('spr' + str(k)); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); m.cycles.emission_sampling = 'NONE'
    o_ = nt.nodes.new('ShaderNodeOutputMaterial'); im = nt.nodes.new('ShaderNodeTexImage'); im.image = sprimg[s['tex']]
    col = nt.nodes.new('ShaderNodeRGB'); col.name = 'COL'; op = nt.nodes.new('ShaderNodeValue'); op.name = 'OP'
    mc = nt.nodes.new('ShaderNodeMix'); mc.data_type = 'RGBA'; mc.blend_type = 'MULTIPLY'; mc.inputs['Factor'].default_value = 1
    nt.links.new(im.outputs['Color'], MS(mc,'A')); nt.links.new(col.outputs[0], MS(mc,'B'))
    a = nt.nodes.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; nt.links.new(im.outputs['Alpha'], a.inputs[0]); nt.links.new(op.outputs[0], a.inputs[1])
    em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(MS(mc,'Result',True), em.inputs['Color']); tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    if s['add']:
        nt.links.new(a.outputs[0], em.inputs['Strength']); ad = nt.nodes.new('ShaderNodeAddShader'); nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(em.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], o_.inputs['Surface'])
    else:
        mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(a.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o_.inputs['Surface'])
    me = quad.copy(); me.materials.append(m); ob = OB.new('SPR' + str(k), me); sc.collection.objects.link(ob)
    ob.visible_shadow = ob.visible_diffuse = ob.visible_glossy = ob.visible_transmission = ob.visible_volume_scatter = False
    ob.rotation_mode = 'QUATERNION'; ob.hide_render = True; SPR.append(ob.name)

# ---------- точки: зорі, іскри, сніг ----------
def pts_material(name, color, add, vc, soft):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); m.cycles.emission_sampling = 'NONE'
    o_ = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    op = nt.nodes.new('ShaderNodeValue'); op.name = 'OP'; op.outputs[0].default_value = 1
    if vc:
        at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_type = 'INSTANCER'; at.attribute_name = 'col'; nt.links.new(at.outputs['Color'], em.inputs['Color'])
    else: em.inputs['Color'].default_value = (*color, 1)
    if soft:
        lw = nt.nodes.new('ShaderNodeLayerWeight'); pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 3
        inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1
        nt.links.new(lw.outputs['Facing'], inv.inputs[1]); nt.links.new(inv.outputs[0], pw.inputs[0]); fac = pw.outputs[0]
    else:
        v1 = nt.nodes.new('ShaderNodeValue'); v1.outputs[0].default_value = 1; fac = v1.outputs[0]
    a = nt.nodes.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; nt.links.new(fac, a.inputs[0]); nt.links.new(op.outputs[0], a.inputs[1])
    if add:
        nt.links.new(a.outputs[0], em.inputs['Strength']); ad = nt.nodes.new('ShaderNodeAddShader'); nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(em.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], o_.inputs['Surface'])
    else:
        mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(a.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o_.inputs['Surface'])
    return m

def gn_instancer(name, radius, mat):
    ng = bpy.data.node_groups.new(name, 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    gi, go = ng.nodes.new('NodeGroupInput'), ng.nodes.new('NodeGroupOutput')
    m2p = ng.nodes.new('GeometryNodeMeshToPoints'); ico = ng.nodes.new('GeometryNodeMeshIcoSphere'); ico.inputs['Radius'].default_value = radius; ico.inputs['Subdivisions'].default_value = 2
    sm = ng.nodes.new('GeometryNodeSetMaterial'); sm.inputs['Material'].default_value = mat
    iop = ng.nodes.new('GeometryNodeInstanceOnPoints')
    ng.links.new(gi.outputs[0], m2p.inputs['Mesh']); ng.links.new(m2p.outputs[0], iop.inputs['Points']); ng.links.new(ico.outputs['Mesh'], sm.inputs['Geometry']); ng.links.new(sm.outputs[0], iop.inputs['Instance'])
    ng.links.new(iop.outputs[0], go.inputs[0]); return ng

PTS = {}
for p in meta['points']:
    n = len(p['pos']) // 3; vs = [tuple(cl(p['pos'][i * 3:i * 3 + 3])) for i in range(n)]
    me = bpy.data.meshes.new('P' + p['n']); me.from_pydata(vs, [], [])
    if p['vc']: me.attributes.new('col', 'FLOAT_COLOR', 'POINT')
    ob = OB.new('P' + p['n'], me); sc.collection.objects.link(ob)
    if p['parent'] != 'o0': ob.parent = OB[p['parent']]; ob.matrix_parent_inverse = mu.Matrix()
    if p['att']: r = 0.5 * p['size'] * 0.49 * (0.6 if p['tex'] >= 0 else 1)
    else: r = 0.5 * p['size'] / 960 * 3800 * 0.49
    soft = p['tex'] >= 0
    mat = pts_material('PM' + p['n'], p['color'], p['add'], p['vc'], soft)
    md = ob.modifiers.new('inst', 'NODES'); md.node_group = gn_instancer('GN' + p['n'], r, mat)
    ob.visible_shadow = ob.visible_diffuse = ob.visible_glossy = False
    PTS[p['n']] = ob.name
    print('points', p['n'], n, 'r', round(r, 4))

# ---------- світло ----------
LIG = []
for l in meta['lights']:
    if l['type'] == 'HemisphereLight': LIG.append(None); continue
    if l['type'] == 'DirectionalLight':
        ld = bpy.data.lights.new(l['n'], 'SUN'); ld.angle = math.radians(2.5)
    else:
        ld = bpy.data.lights.new(l['n'], 'POINT'); ld.shadow_soft_size = 0.04
    try: ld.use_shadow = bool(l['shadow']) or l['type'] == 'PointLight'
    except Exception: pass
    ob = OB.new('L' + l['n'], ld); sc.collection.objects.link(ob); ob.rotation_mode = 'QUATERNION'; LIG.append(ob.name)

# ---------- камера ----------
cd = bpy.data.cameras.new('cam'); cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24; cd.clip_start = 0.05; cd.clip_end = 5000; cd.dof.use_dof = True
cam = OB.new('CAM', cd); sc.collection.objects.link(cam); sc.camera = cam; cam.rotation_mode = 'QUATERNION'

# ---------- світ: лише для освітлення відбиттями (небо домальовується в пості) ----------
wd = bpy.data.worlds.new('W'); sc.world = wd; wd.use_nodes = True
bg = wd.node_tree.nodes.get('Background') or wd.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = 0.0

# ---------- ключові кадри: об'єкти, камера ----------
def fill_curves(ob, path, n, arr):   # arr: list of tuples per keyframe (frame, values...)
    ob.keyframe_insert(path, frame=arr[0][0])
    act = ob.animation_data.action; cb = anim_utils.action_get_channelbag_for_slot(act, ob.animation_data.action_slot)
    for i in range(n):
        fc = next(f for f in cb.fcurves if f.data_path == path and f.array_index == i)
        fc.keyframe_points.clear(); fc.keyframe_points.add(len(arr))
        co = []
        for a in arr: co += [a[0], a[1 + i]]
        fc.keyframe_points.foreach_set('co', co)
        fc.keyframe_points.foreach_set('interpolation', [1] * len(arr))   # LINEAR
        fc.update()

anim = {}
for r in FR:
    for a in r['tr']: anim.setdefault(a[0], {})[r['vf']] = a
print('animated objects', len(anim))
VFS = [r['vf'] for r in FR]
for idx, d in anim.items():
    ob = OB.get('o' + str(idx))
    if ob is None: continue
    ob.rotation_mode = 'QUATERNION'
    L0, Q0, S0 = ob.location.copy(), ob.rotation_quaternion.copy(), ob.scale.copy()
    al, aq, asc = [], [], []; prev = None
    for vf in VFS:
        a = d.get(vf)
        if a: l, q, s = cl(a[1:4]), cq(a[4:8]), cs(a[8:11])
        else: l, q, s = L0, Q0.copy(), S0
        if prev is not None and prev.dot(q) < 0: q = -q
        prev = q
        al.append((vf, *l)); aq.append((vf, *q)); asc.append((vf, *s))
    fill_curves(ob, 'location', 3, al); fill_curves(ob, 'rotation_quaternion', 4, aq); fill_curves(ob, 'scale', 3, asc)

al, aq, af = [], [], []; prev = None
for r in FR:
    c = r['cam']; q = mu.Quaternion((1, 0, 0), math.pi / 2) @ mu.Quaternion(c['q'])
    if prev is not None and prev.dot(q) < 0: q = -q
    prev = q; al.append((r['vf'], *cl(c['p']))); aq.append((r['vf'], *q))
fill_curves(cam, 'location', 3, al); fill_curves(cam, 'rotation_quaternion', 4, aq)
cd.keyframe_insert('lens', frame=1)
act = cd.animation_data.action; cb = anim_utils.action_get_channelbag_for_slot(act, cd.animation_data.action_slot); fc = cb.fcurves[0]
fc.keyframe_points.clear(); fc.keyframe_points.add(len(FR)); co = []
for r in FR: co += [r['vf'], 12 / math.tan(math.radians(r['cam']['fov']) / 2)]
fc.keyframe_points.foreach_set('co', co); fc.keyframe_points.foreach_set('interpolation', [1] * len(FR)); fc.update()

# ---------- рендер ----------
sc.render.engine = 'CYCLES'; cy = sc.cycles
cy.device = 'CPU'; cy.samples = 32; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.02
cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
cy.max_bounces = 6; cy.diffuse_bounces = 1; cy.glossy_bounces = 1; cy.transmission_bounces = 2; cy.transparent_max_bounces = 24; cy.volume_bounces = 0
cy.caustics_reflective = cy.caustics_refractive = False; cy.blur_glossy = 1.0
cy.sample_clamp_indirect = 4
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.5
sc.render.film_transparent = True; sc.render.use_persistent_data = True
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 720, 1280, 100
sc.render.fps = 30
sc.view_settings.view_transform = 'Standard'
vl = sc.view_layers[0]; vl.use_pass_z = True
im = sc.render.image_settings
try: im.media_type = 'MULTI_LAYER_IMAGE'
except Exception as e: print('media_type', e)
im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '16'; im.exr_codec = 'ZIP'; print('img', getattr(im, 'media_type', None), im.file_format)
sc.frame_start, sc.frame_end = 1, meta['vframes']

sc['bx'] = json.dumps({'TEXSLOT': TEXSLOT, 'SPR': SPR, 'PTS': PTS, 'LIG': LIG})
bpy.ops.wm.save_as_mainfile(filepath=f'{BX}/scene.blend')
print('BUILD OK')
