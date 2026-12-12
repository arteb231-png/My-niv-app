# Рендер віртуальних кадрів у EXR (Combined + Depth). Використання:
#   python brender.py -- <bx_dir> <out_dir> <vf_list|all> [shard k/n] [samples]
import bpy, json, math, sys, os, time
import numpy as np
import mathutils as mu

A = sys.argv[sys.argv.index('--') + 1:]
BX, OUT, SEL = A[0], A[1], A[2]
SHARD = A[3] if len(A) > 3 else '0/1'
SAMPLES = int(A[4]) if len(A) > 4 else 32
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=f'{BX}/scene.blend')
sc = bpy.context.scene; OB = bpy.data.objects
sc.cycles.samples = SAMPLES
for kv in os.environ.get('BXOPT', '').split(';'):
    if '=' in kv:
        k_, v_ = kv.split('='); tgt = sc.render if k_.startswith('r.') else sc.cycles; setattr(tgt, k_.split('.')[-1], eval(v_))
cfg = json.loads(sc['bx']); meta = json.load(open(f'{BX}/meta.json'))
FR = [json.loads(l) for l in open(f'{BX}/frames.jsonl')]
def cl(p): return mu.Vector((p[0], -p[2], p[1]))

# --- матеріали: базовий стан і доступ ---
MAT = {}
for j, m in enumerate(meta['mats']):
    mat = bpy.data.materials.get(m['n'])
    if not mat: continue
    P = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    G = next((n for n in mat.node_tree.nodes if n.type == 'GROUP' and n.node_tree and n.node_tree.name == 'AMB'), None)
    AA = mat.node_tree.nodes.get('ALPHA_AMB')
    if P: MAT[j] = (P, G, AA)
def set_mat(j, s):
    if j not in MAT: return
    P, G, AA = MAT[j]; c, e, ei, op, v = s
    if c and not P.inputs['Base Color'].is_linked:
        P.inputs['Base Color'].default_value = (*c, 1)
        if G and not G.inputs['Color'].is_linked: G.inputs['Color'].default_value = (*c, 1)
    if e is not None:
        if not P.inputs['Emission Color'].is_linked: P.inputs['Emission Color'].default_value = (*e, 1)
        P.inputs['Emission Strength'].default_value = ei if max(e) > 0 else 0
    a = op * v
    if not P.inputs['Alpha'].is_linked: P.inputs['Alpha'].default_value = a
    if AA: AA.outputs[0].default_value = a
BASEMS = meta['basems']
# у Blender імпортер вже поставив базові значення; нормалізуємо Emission Strength як у three
for j in MAT: set_mat(j, BASEMS[j])

BASEVIS = {i: v for i, v in meta['basevis']}
objs = {i: OB.get('o' + str(i)) for i in BASEVIS}
for i, o in objs.items():
    if o: o.hide_render = not BASEVIS[i]

TEXN = {int(k): [(v.split('|', 1)[1], v.split('|', 1)[0]) for v in vs] for k, vs in cfg['TEXSLOT'].items()}
IMG = {}
def set_tex(k, h):
    if h not in IMG:
        fp = f'{BX}/tex/{h}_f.png'
        if not os.path.exists(fp):
            from PIL import Image; Image.open(f'{BX}/tex/{h}.png').transpose(Image.FLIP_TOP_BOTTOM).save(fp)
        IMG[h] = bpy.data.images.load(fp, check_existing=True)
    for mn, nn in TEXN.get(k, []): bpy.data.materials[mn].node_tree.nodes[nn].image = IMG[h]

amb = bpy.data.node_groups['AMB']; SKY, GND = amb.nodes['SKY'], amb.nodes['GND']
SPR = [OB[n] for n in cfg['SPR']]; PTS = {k: OB[v] for k, v in cfg['PTS'].items()}; LIG = [OB[n] if n else None for n in cfg['LIG']]
cam = sc.camera
seeds = np.array(meta['snowSeed'], dtype=np.float64)
snowob = PTS.get(meta['points'][-1]['n'])

def snow_pos(t, c):
    a, b, d, e = seeds.T; B = 9
    if 'ash' in meta:                       # попіл: падає в коробці назовні (як updAsh у main.js)
        A0 = np.array(meta['ash']['min']); A1 = np.array(meta['ash']['max'])
        u = np.fmod(b + t * 0.05 * (0.6 + 0.8 * e), 1)
        x = A0[0] + a * (A1[0] - A0[0]) + 0.1 * np.sin(t * 0.9 + e * 9); yy = A1[1] - (A1[1] - A0[1]) * u; z = A0[2] + d * (A1[2] - A0[2]) + 0.1 * np.cos(t * 0.7 + a * 9)
        return np.stack([x, -z, yy], 1)
    if 'dust' in meta:                      # порошинки в промені проєктора (як updDust у main.js)
        L0 = np.array(meta['dust']['lens']); S0 = np.array(meta['dust']['scr'])
        u = np.fmod(a + t * 0.004 * (0.5 + e), 1); k = (0.08 + 0.85 * u)[:, None]; p = L0 + (S0 - L0) * k; sp = 0.05 + 0.5 * u
        x = p[:, 0] + (b - 0.5) * sp * 1.4 + 0.02 * np.sin(t * 0.7 + e * 9); yy = p[:, 1] + (d - 0.5) * sp + 0.02 * np.sin(t * 0.5 + a * 9); z = p[:, 2]
        return np.stack([x, -z, yy], 1)
    y = np.fmod(b * 7 - t * (0.45 + 0.3 * e), 7); y = np.where(y < 0, y + 7, y)
    x = c[0] + np.fmod(a * B + 0.15 * np.sin(t * 0.8 + e * 9), B) - B / 2
    yy = c[1] - 3 + y
    z = c[2] + np.fmod(d * B + 0.1 * np.cos(t * 0.7 + a * 9), B) - B / 2
    return np.stack([x, -z, yy], 1)

cur_vis, cur_ms, cur_tex = {}, {}, {}
texstate = {}
# стан текстур накопичується послідовно: проходимо всі записи до потрібних кадрів
def apply(r):
    # видимість
    want = {i: v for i, v in r['vv']}
    for i in set(cur_vis) | set(want):
        v = want.get(i, BASEVIS[i])
        if cur_vis.get(i, BASEVIS[i]) != v and objs.get(i): objs[i].hide_render = not v
        cur_vis[i] = v
    # матеріали
    wm = {j: s for j, s in r['ms']}
    for j in set(cur_ms) | set(wm):
        s = wm.get(j, BASEMS[j])
        if cur_ms.get(j) != s: set_mat(j, s)
        cur_ms[j] = s
    # світло
    for l, ob, m in zip(r['lights'], LIG, meta['lights']):
        if m['type'] == 'HemisphereLight':
            k = l['i'] * l['v'] / math.pi
            SKY.outputs[0].default_value = (*[x * k for x in l['c']], 1); GND.outputs[0].default_value = (*[x * k for x in l['g']], 1); continue
        on = l['v'] and l['i'] > 0; ob.hide_render = not on
        ob.data.color = l['c']
        if m['type'] == 'DirectionalLight':
            ob.data.energy = l['i']; d = cl(l['d']); ob.rotation_quaternion = mu.Vector((0, 0, -1)).rotation_difference(d)
        else:
            ob.data.energy = l['i'] * 4 * math.pi; ob.location = cl(l['p'])
    # камера: глибина різкості як у DOF-шейдері three (радіус кружка ≈ ap·7·1.6·|z−f|/z пкс при 720)
    c = r['cam']; tn = math.tan(math.radians(c['fov']) / 2); lens = 12 / tn
    A_ = max(1e-5, c['ap'] * 11.2 * c['focus'] / (640 * tn) * 0.5)
    cam.data.dof.focus_distance = c['focus']; cam.data.dof.aperture_fstop = max(0.3, (lens / 1000) / A_)
    cam.data.clip_end = c['far'] + 500
    # спрайти
    on = {s[0]: s for s in r['spr']}
    cq = cam.matrix_world.to_quaternion()
    for k, ob in enumerate(SPR):
        s = on.get(k)
        if not s: ob.hide_render = True; continue
        ob.hide_render = False; ob.location = cl(s[1]); ob.scale = (s[2], s[3], 1)
        ob.rotation_quaternion = cq @ mu.Quaternion((0, 0, 1), s[4])
        nt = ob.active_material.node_tree; nt.nodes['OP'].outputs[0].default_value = s[5]; nt.nodes['COL'].outputs[0].default_value = (*s[6], 1)
    # точки
    pv = {p['n']: p for p in r['pts']}
    for n, ob in PTS.items():
        p = pv.get(n); ob.hide_render = p is None
        if not p: continue
        ob.modifiers[0].node_group  # noqa
        mat = bpy.data.materials['PM' + n]; mat.node_tree.nodes['OP'].outputs[0].default_value = p['op']
        if 'col' in p:
            col = np.array(p['col'], dtype=np.float32).reshape(-1, 3); rgba = np.concatenate([col, np.ones((len(col), 1), np.float32)], 1)
            ob.data.attributes['col'].data.foreach_set('color', rgba.ravel()); ob.data.update()
    if snowob and not snowob.hide_render:
        sp = snow_pos(r['t'], r['env']['snow'][1:4]).astype(np.float32)
        snowob.data.vertices.foreach_set('co', sp.ravel()); snowob.data.update()

if SEL == 'all': want = None
else: want = set(int(x) for x in SEL.split(','))
k, n = map(int, SHARD.split('/'))
todo = [r for r in FR if not r['pad'] and (want is None or r['vf'] in want)]
todo = todo[k::n] if want is None else todo
todoset = {r['vf'] for r in todo}
t0 = time.time(); done = 0
for r in FR:                       # стан текстур — накопичувальний, тож проходимо всі записи по порядку
    for kk, h in r['tex']: texstate[kk] = h
    if r['vf'] not in todoset: continue
    fn = f'{OUT}/v{r["vf"]:05d}.exr'
    if os.path.exists(fn): continue
    for kk, h in texstate.items():
        if cur_tex.get(kk) != h: set_tex(kk, h); cur_tex[kk] = h
    sc.frame_set(r['vf']); apply(r)
    sc.render.filepath = fn
    bpy.ops.render.render(write_still=True)
    done += 1; print(f'RENDERED vf {r["vf"]} f {r["f"]} {r["id"]} {(time.time() - t0) / done:.1f}s/frame', flush=True)
print('ALLDONE', done)
