# scene.py — «Тіні не вміють брехати». Office wall + desk lamp; every character has an invisible shadow double
# whose pose shows what the character really feels. Run: /tmp/bv/bin/python scene.py
# env: FRAMES=a:b (end exclusive) · RES=720 (width, 9:16) · SPP=12 · OUT=dir · TIMING=path · STEP=n
import sys, os, math, json, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
from mathutils import Vector, Euler
import chars as C
from faces import draw_face

H = C.H
FPS = 30
TIMING = os.environ.get('TIMING', os.path.expanduser('~/.claude/skills/stickman-ink-films/out/tini_vo_timing.json'))
T = json.load(open(TIMING))
PH = {p['id']: p for p in T['phrases']}
def W(pid, i):              # start of word i of phrase pid
    return PH[pid]['words'][i]['start']
ENV = T['lipsync']['env']
TOTAL = 24.0
NF = int(TOTAL * FPS)
OUT = os.environ.get('OUT', '/tmp/tini_frames'); os.makedirs(OUT, exist_ok=True)
RES = int(os.environ.get('RES', '720'))

# ---------------- helpers ----------------
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease(t): t = clamp(t); return t * t * (3 - 2 * t)
def eio(t): t = clamp(t); return 0.5 - 0.5 * math.cos(math.pi * t)
def ramp(t, a, b): return ease((t - a) / (b - a)) if b > a else float(t >= a)
def lerp(a, b, t): return a + (b - a) * t
def lv(a, b, t): return tuple(lerp(x, y, t) for x, y in zip(a, b))
def back(t):                 # overshoot ease
    t = clamp(t); s = 1.7; t -= 1; return t * t * ((s + 1) * t + s) + 1

def talk_at(t, speaker):
    for p in T['phrases']:
        if p['speaker'] == speaker and p['start'] - 0.05 <= t <= p['end'] + 0.05:
            i = int(t * FPS)
            return clamp(ENV[i] * 1.6 if i < len(ENV) else 0.0)
    return 0.0

def blink_at(t, seed):
    for b in [0.9, 3.4, 5.9, 8.3, 11.1, 13.6, 16.1, 19.0, 21.9, 23.2]:
        bb = b + seed
        if bb <= t < bb + 0.15: return math.sin((t - bb) / 0.15 * math.pi)
    return 0.0

# ---------------- world ----------------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
NL = C.noline()
WALL_Y = 1.6

def plane(name, size, loc, rot, m, coll=NL):
    me = bpy.data.meshes.new(name)
    sx, sy = size
    me.from_pydata([(-sx / 2, -sy / 2, 0), (sx / 2, -sy / 2, 0), (sx / 2, sy / 2, 0), (-sx / 2, sy / 2, 0)], [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new(name, me); o.location = loc; o.rotation_euler = rot; me.materials.append(m); coll.objects.link(o)
    return o

def box(name, size, loc, m, coll=NL, rot=(0, 0, 0)):
    o = C.mesh_box(name, size, m, None, coll, loc=loc); o.rotation_euler = rot
    return o

def wall_mat():
    m = bpy.data.materials.new('wall'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.95
    if 'Specular IOR Level' in b.inputs: b.inputs['Specular IOR Level'].default_value = 0.1
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 14; n.inputs['Detail'].default_value = 6
    cr = nt.nodes.new('ShaderNodeMix'); cr.data_type = 'RGBA'; cr.inputs[6].default_value = C.hexc('#e9dcc0'); cr.inputs[7].default_value = C.hexc('#f3e8d2')
    nt.links.new(n.outputs['Fac'], cr.inputs['Factor']); nt.links.new(cr.outputs[2], b.inputs['Base Color'])
    bn = nt.nodes.new('ShaderNodeBump'); bn.inputs['Strength'].default_value = 0.08
    nt.links.new(n.outputs['Fac'], bn.inputs['Height']); nt.links.new(bn.outputs['Normal'], b.inputs['Normal'])
    return m

def floor_mat():
    m = bpy.data.materials.new('floor'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.6
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.0, 6.0, 1.0)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    br = nt.nodes.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 1.2; br.inputs['Mortar Size'].default_value = 0.006
    br.inputs['Color1'].default_value = C.hexc('#a8744a'); br.inputs['Color2'].default_value = C.hexc('#8f5f3a'); br.inputs['Mortar'].default_value = C.hexc('#5a3a22')
    nt.links.new(mp.outputs['Vector'], br.inputs['Vector']); nt.links.new(br.outputs['Color'], b.inputs['Base Color'])
    return m

wall = plane('wall', (12, 10), (0, WALL_Y, 5.0), (math.pi / 2, 0, 0), wall_mat())
floor = plane('floor', (12, 8), (0, -1.5, 0), (0, 0, 0), floor_mat())
side_l = plane('sidewall', (8, 10), (-2.6, -1.0, 5.0), (math.pi / 2, 0, math.pi / 2), C.mat('side', '#d9c9a8', rough=0.95))
box('skirting', (12, 0.03, 0.12), (0, WALL_Y - 0.015, 0.06), C.mat('skirt', '#6e3820', rough=0.5))
box('dado', (12, 0.02, 0.03), (0, WALL_Y - 0.012, 0.95), C.mat('dado', '#c9b28a', rough=0.5))
# props at the edges of the wall, never in the middle where the shadows play
def clock(loc):
    rim = C.sphere('clock_rim', 0.17, C.mat('clockrim', '#1f2a55', rough=0.4), None, NL, scale=(1, 0.18, 1), loc=loc)
    face = C.sphere('clock_face', 0.145, C.mat('clockface', '#faf6ee', rough=0.5), None, NL, scale=(1, 0.12, 1), loc=(loc[0], loc[1] - 0.025, loc[2]))
    hands = []
    for i, (l, w) in enumerate(((0.09, 0.016), (0.12, 0.01))):
        h = box(f'clock_hand{i}', (w, 0.01, l), (loc[0], loc[1] - 0.05, loc[2]), C.mat('ink', '#2a1d17'))
        hands.append(h)
    for k in range(12):
        a = k * math.pi / 6
        box(f'tick{k}', (0.012, 0.01, 0.025), (loc[0] + 0.12 * math.sin(a), loc[1] - 0.045, loc[2] + 0.12 * math.cos(a)), C.mat('ink', '#2a1d17'), rot=(0, a, 0))
    return hands
CLOCK = (-1.15, WALL_Y - 0.02, 2.05)
clock_hands = clock(CLOCK)
# chart «ПЛАН» on the right
def chart(loc):
    box('chart_board', (0.62, 0.02, 0.46), loc, C.mat('board', '#faf6ee', rough=0.6))
    box('chart_frame', (0.66, 0.015, 0.5), (loc[0], loc[1] + 0.006, loc[2]), C.mat('frame', '#6e3820', rough=0.5))
    hs = [0.12, 0.2, 0.16, 0.3]
    cols = ['#2a9d9b', '#d8962a', '#d8403a', '#23946a']
    for i, (hh, cc) in enumerate(zip(hs, cols)):
        box(f'bar{i}', (0.09, 0.02, hh), (loc[0] - 0.2 + i * 0.13, loc[1] - 0.015, loc[2] - 0.17 + hh / 2), C.mat('bar' + cc, cc, rough=0.5))
chart((1.55, WALL_Y - 0.02, 1.75))
# filing cabinet left + plant right
box('cabinet', (0.5, 0.45, 0.95), (-2.05, WALL_Y - 0.26, 0.475), C.mat('cab', '#7a8a3a', rough=0.5))
for i in range(3):
    box(f'drawer{i}', (0.42, 0.02, 0.26), (-2.05, WALL_Y - 0.49, 0.17 + i * 0.3), C.mat('drw', '#8a9a4a', rough=0.5))
    box(f'handle{i}', (0.12, 0.03, 0.025), (-2.05, WALL_Y - 0.505, 0.25 + i * 0.3), C.gloss('brass', '#d8b04a'))
pot = C.revolve('pot', [(0.0, 0.0), (0.16, 0.0), (0.2, 0.35), (0.22, 0.38), (0.0, 0.38)], depth=1.0, m=C.mat('pot', '#e07a2e', rough=0.5), coll=NL)
pot.location = (1.6, WALL_Y - 0.35, 0); pot.scale = (2, 2, 2)
for i in range(7):
    a = i * 2 * math.pi / 7
    leaf = C.sphere(f'leaf{i}', 0.14, C.mat('leaf', '#23946a', rough=0.6), None, NL, scale=(0.45, 0.25, 1.3),
                    loc=(1.6 + 0.12 * math.cos(a), WALL_Y - 0.35 + 0.1 * math.sin(a), 0.55 + 0.05 * (i % 2)))
    leaf.rotation_euler = (0.35 * math.sin(a), 0.35 * math.cos(a), a)
    leaf.visible_shadow = True

# desk lamp on a side table: the only hard light in the room
LAMP = Vector((1.35, -1.0, 1.1))
AIM = Vector((-0.6, WALL_Y, 1.15))
TX, TY = 1.42, -1.02
tbl_m = C.mat('table', '#6e3820', rough=0.45)
box('table_top', (0.55, 0.42, 0.04), (TX, TY, 0.78), tbl_m)
for dx in (-0.22, 0.22):
    for dy in (-0.16, 0.16):
        box('table_leg', (0.035, 0.035, 0.76), (TX + dx, TY + dy, 0.38), tbl_m)
lamp_m = C.mat('lampbody', '#d8403a', rough=0.35)
lamp_parts = []
lamp_parts.append(C.sphere('lamp_base', 0.09, lamp_m, None, NL, scale=(1, 1, 0.25), loc=(TX + 0.05, TY - 0.06, 0.81)))
arm = C.tube('lamp_arm', [Vector((TX + 0.05, TY - 0.06, 0.82)), Vector((TX + 0.08, TY - 0.07, 1.0)), LAMP - Vector((0, 0, 0.0))], 0.012, C.mat('lampmetal', '#2a1d17', rough=0.3), None, NL)
lamp_parts.append(arm)
shade = C.revolve('lamp_shade', [(0.03, 0.0), (0.06, 0.02), (0.1, 0.1), (0.13, 0.16)], depth=1.0, m=lamp_m, coll=NL)
shade.location = LAMP
d = (AIM - LAMP).normalized(); shade.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); lamp_parts.append(shade)
glow = C.sphere('lamp_bulb', 0.045, C.mat('bulb', '#fff2c8', emit='#fff2c8'), shade, NL, loc=(0, 0, 0.12)); lamp_parts.append(glow)
for o in lamp_parts + [bpy.data.objects['table_top']]:
    o.visible_shadow = False
for o in bpy.data.objects:
    if o.name.startswith('table_leg'): o.visible_shadow = False

key = bpy.data.lights.new('key', 'SPOT'); key.energy = 330; key.shadow_soft_size = 0.025
key.spot_size = math.radians(118); key.spot_blend = 0.65; key.color = (1.0, 0.92, 0.8)
keyo = bpy.data.objects.new('key', key); sc.collection.objects.link(keyo)
keyo.location = LAMP + d * 0.12; keyo.rotation_euler = (-d).to_track_quat('Z', 'Y').to_euler()
keyo.light_linking.receiver_collection = NL
CH = bpy.data.collections.new('Chars'); sc.collection.children.link(CH)
def area(name, loc, tgt, energy, size, col, coll):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = energy; l.size = size; l.color = col; l.use_shadow = False
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if coll: o.light_linking.receiver_collection = coll
    return o
area('ckey', (2.0, -2.0, 2.2), (0.0, 1.0, 1.1), 60, 1.2, (1.0, 0.9, 0.78), CH)     # warm, from the lamp side
area('cfill', (-1.6, -1.2, 1.6), (0.0, 1.0, 1.1), 18, 2.0, (0.7, 0.78, 1.0), CH)   # cool fill from the left
area('crim', (-0.8, 1.45, 2.4), (0.0, 1.0, 1.2), 25, 1.0, (1.0, 0.85, 0.7), CH)    # rim from behind
wd = bpy.data.worlds.new('w'); wd.use_nodes = True
wd.node_tree.nodes['Background'].inputs[0].default_value = (0.32, 0.27, 0.24, 1); wd.node_tree.nodes['Background'].inputs[1].default_value = 0.22
sc.world = wd

# ---------------- characters ----------------
FACE = {}
for n in ('hero', 'boss'):
    FACE[n] = os.path.join(OUT, f'_face_{n}_{os.getpid()}.png')
    draw_face('neutral', kind=C.CFG[n]['kind'], iris=C.CFG[n]['iris']).save(FACE[n])
hero = C.build('hero', C.CFG['hero'], FACE['hero'], coll=CH)
boss = C.build('boss', C.CFG['boss'], FACE['boss'], coll=CH)
hs = C.build('hs', C.CFG['hero'], shadow=True, coll=NL)
bs = C.build('bs', C.CFG['boss'], shadow=True, coll=NL)
# hero's mug (only in the coffee shot)
mug_m = C.mat('mug', '#faf6ee', rough=0.35)
mug = C.revolve('mug', [(0.0, 0.0), (0.42, 0.0), (0.45, 0.05), (0.45, 0.95), (0.4, 1.0), (0.0, 0.92)], depth=1.0, m=mug_m, coll=CH)
mug.scale = (0.11, 0.11, 0.2)
handle = C.tube('mug_handle', [Vector((0.42, 0, 0.75)), Vector((0.75, 0, 0.5)), Vector((0.42, 0, 0.25))], 0.07, mug_m, mug, CH)
heart = C.sphere('mug_heart', 0.09, C.mat('heart', '#d8403a', rough=0.4), mug, CH, scale=(1, 0.3, 1), loc=(0, -0.44, 0.55))
mug_s = C.revolve('mug_s', [(0.0, 0.0), (0.45, 0.0), (0.45, 1.0), (0.0, 1.0)], depth=1.0, m=mug_m, coll=NL)
mug_s.scale = (0.11, 0.11, 0.2)
for o in (mug, handle, heart): o.visible_shadow = False
mug_s.visible_camera = False; mug_s.visible_diffuse = False; mug_s.visible_glossy = False
# the viewer's hand with a phone (shadow only) for the loop
hand_m = C.mat('handm', '#888888')
vh = bpy.data.objects.new('viewer_hand', None); NL.objects.link(vh)
palm = C.sphere('vh_palm', 0.05, hand_m, vh, NL, scale=(1.1, 0.5, 1.2))
phone = box('vh_phone', (0.075, 0.012, 0.15), (0, -0.03, 0.06), hand_m); phone.parent = vh
fingers = []
for i in range(4):
    f_ = C.tube(f'vh_f{i}', [Vector((-0.03 + i * 0.02, 0, 0.05)), Vector((-0.035 + i * 0.022, -0.02, 0.09)), Vector((-0.04 + i * 0.025, -0.035, 0.12))], 0.009, hand_m, vh, NL)
    fingers.append(f_)
thumb = C.tube('vh_thumb', [Vector((0.04, 0, 0.0)), Vector((0.06, -0.02, 0.05)), Vector((0.045, -0.035, 0.09))], 0.011, hand_m, vh, NL)
wrist = C.tube('vh_wrist', [Vector((0, 0.01, -0.03)), Vector((0.0, 0.02, -0.2)), Vector((0.02, 0.03, -0.5))], 0.035, hand_m, vh, NL)
for o in [palm, phone, thumb, wrist] + fingers:
    o.visible_camera = False; o.visible_diffuse = False; o.visible_glossy = False; o.visible_shadow = True
vh.location = (0, -10, 0); vh.scale = (1.5, 1.5, 1.5)

# ---------------- poses (all limb coordinates in H units, body-local; x right, -y = front, z up) ----------------
def h3(v): return tuple(c * H for c in v)

def arms_of(c, L, R):
    return {'L': (h3(L[0]), h3(L[1])), 'R': (h3(R[0]), h3(R[1]))}

def mirror(a):            # mirror a right-arm spec to the left
    return ((-a[0][0], a[0][1], a[0][2]), (-a[1][0], a[1][1], a[1][2]))

def blend_arms(A, B, t):
    return {k: (lv(A[k][0], B[k][0], t), lv(A[k][1], B[k][1], t)) for k in ('L', 'R')}

def S(c):                 # shoulder height in H
    return c.torso_h * 0.86 / H

def ARMS(c, name, t=0.0):
    s = S(c); w = 0.4 * c.cfg['tw']
    R = {
        'rest':   ((w + 0.08, 0.0, s - 0.45), (w + 0.07, -0.05, s - 0.88)),
        'wave':   ((w + 0.35, -0.05, s + 0.05), (w + 0.42 + 0.12 * math.sin(t * 14), -0.1, s + 0.5)),
        'thumb':  ((w + 0.3, -0.3, s - 0.1), (w + 0.25, -0.5, s + 0.3)),
        'hips':   ((w + 0.3, 0.02, s - 0.35), (w - 0.02, -0.04, s - 0.66)),
        'behind': ((w + 0.08, 0.15, s - 0.45), (0.12, 0.32, s - 0.75)),
        'facepalm': ((0.45, -0.55, s - 0.25), (0.12, -0.42, s + 0.55)),
        'sky':    ((w + 0.25, -0.25, s + 0.45), (w + 0.35, -0.35, s + 1.0)),
        'head':   ((w + 0.45, -0.15, s + 0.45), (0.32, -0.15, s + 0.95)),
        'cross':  ((w + 0.06, -0.3, s - 0.55), (-0.14, -0.44, s - 0.42)),
        'mug':    ((w + 0.3, -0.35, s - 0.4), (w + 0.42, -0.72, s - 0.2)),
        'hug':    ((w + 0.1, -0.3, s - 0.12), (0.05, -0.5, s + 0.0)),
        'hugknee': ((w + 0.02, -0.5, s - 0.48), (0.12, -0.95, s - 0.42)),
        'shrug':  ((w + 0.4, -0.05, s - 0.4), (w + 0.55, -0.2, s - 0.15)),
    }
    return R[name]

def arms_pose(c, Lname, Rname, t=0.0, tL=None):
    Lr = ARMS(c, Lname, t if tL is None else tL); Rr = ARMS(c, Rname, t)
    if Lname in ('cross',):     # left arm crosses the other way, a bit lower
        Lr = ((Lr[0][0], Lr[0][1], Lr[0][2] + 0.06), (Lr[1][0] - 0.02, Lr[1][1] + 0.04, Lr[1][2] - 0.1))
    return arms_of(c, mirror(Lr), Rr)

def stand_feet(c, spread=0.17):
    w = spread * c.cfg['tw']
    return {'L': h3((-w, 0, 0)), 'R': h3((w, 0, 0))}

def walk_feet(c, ph, amp=0.28):
    w = 0.17 * c.cfg['tw']
    zl = max(0, math.sin(ph)) * 0.12; zr = max(0, -math.sin(ph)) * 0.12
    return {'L': h3((-w, -amp * math.sin(ph), zl)), 'R': h3((w, amp * math.sin(ph), zr))}

def base(c, x, y, yaw=0.0):
    return dict(x=x, y=y, yaw=yaw, arms=arms_pose(c, 'rest', 'rest'), feet=stand_feet(c))

def sit_hug(c, p, k=1.0):
    """sit on the floor hugging the knees (profile reads on the wall). k blends from standing (0) to sitting (1)."""
    drop = c.hipZ - 0.12 * H
    p['hip'] = -drop * k
    p['lean'] = 0.32 * k
    p['head'] = (0, 30 * k, 0)
    w = 0.17 * c.cfg['tw']
    fy = -0.8 * k
    p['feet'] = {s: h3((sx * w, fy, 0)) for s, sx in (('L', -1), ('R', 1))}
    knee_z = lerp(c.hipZ / H * 0.5, 0.95, k)
    p['knees'] = {s: h3((sx * w, lerp(-0.05, -0.72, k), knee_z)) for s, sx in (('L', -1), ('R', 1))}
    p['arms'] = blend_arms(p['arms'], arms_pose(c, 'hugknee', 'hugknee'), k)
    return p

def kneel(c, p, k=1.0):
    drop = c.hipZ * 0.55
    p['hip'] = -drop * k
    w = 0.17 * c.cfg['tw']
    p['feet'] = {s: h3((sx * w, lerp(0, 0.75, k), 0)) for s, sx in (('L', -1), ('R', 1))}
    p['knees'] = {s: h3((sx * w, lerp(-0.05, -0.25, k), lerp(c.hipZ / H * 0.5, 0.06, k))) for s, sx in (('L', -1), ('R', 1))}
    p['toe'] = {'L': 1.2 * k, 'R': 1.2 * k}
    return p

def crouch(c, p, k=1.0):
    p['hip'] = -0.35 * H * k
    w = 0.2 * c.cfg['tw']
    p['feet'] = {s: h3((sx * w, 0, 0)) for s, sx in (('L', -1), ('R', 1))}
    p['knees'] = {s: h3((sx * w * 1.2, -0.35 * k, c.hipZ / H * 0.5)) for s, sx in (('L', -1), ('R', 1))}
    p['lean'] = 0.3 * k
    return p

# ---------------- timeline ----------------
# key times (s)
tASK, tYES, tMON, tLAMP, tCOF, tNO, tLOOP = (PH[k]['start'] for k in ('ask', 'yes', 'monster', 'lamp', 'coffee', 'no', 'loop'))
t_walk0 = W('lamp', 1); t_walk1 = W('lamp', 6) + 0.45    # boss walks from «поки» to the end of «лампи»
t_sit0 = PH['lamp']['end'] + 0.05; t_sit1 = t_sit0 + 0.9
t_hug0 = W('no', 0) - 0.05; t_hug1 = t_hug0 + 0.45
HERO0 = (-0.58, 0.7); HERO1 = (-0.5, 0.7)
BOSS0 = (1.0, -0.26); BOSS1 = (0.6, 0.7)
def at_wall(sxw, y):      # double x so that its shadow centre lands at wall x = sxw
    k = (WALL_Y - LAMP.y) / (y - LAMP.y); return LAMP.x + (sxw - LAMP.x) / k
SIT_Y, HUG_Y = 0.55, 0.5
def prof_yaw(x, y, side):  # yaw that turns a figure exactly side-on to the lamp ray (a clean profile on the wall)
    r = Vector((x - LAMP.x, y - LAMP.y)).normalized()
    f = (-r.y, r.x) if side == 'L' else (r.y, -r.x)
    return math.degrees(math.atan2(f[0], -f[1]))
PL_H = prof_yaw(HERO0[0], HERO0[1], 'L')
PR_HUG = prof_yaw(at_wall(-0.36, HUG_Y), HUG_Y, 'R')
PL_SIT = prof_yaw(at_wall(0.32, SIT_Y), SIT_Y, 'L')
PL_HUG = prof_yaw(at_wall(-0.08, HUG_Y), HUG_Y, 'L')

def double_xf(c_double, x, y, yaw, base_scale=1.0, push=0.0):
    """place a shadow double behind its real character along the lamp ray (same shadow, never shades the real one)."""
    P = Vector((x, y, 0)); d = (P - LAMP)
    dist = Vector((d.x, d.y)).length
    s = 1 + push / max(dist, 0.3)
    Q = LAMP + d * s
    return Q.x, Q.y, Q.z, s * base_scale

def hero_pose(t):
    p = base(hero, *HERO0)
    expr, mix, look, head = 'happy', None, (0.0, 0.0), (0, 0, 0)
    if t < tASK:                         # hook: waves at us
        p['arms'] = arms_pose(hero, 'rest', 'wave', t); expr = 'happy'; head = (0, 0, 6 * math.sin(t * 3))
    elif t < tYES:                       # boss asks
        k = ramp(t, tASK, tASK + 0.25)
        p['arms'] = blend_arms(arms_pose(hero, 'rest', 'wave', t), arms_pose(hero, 'rest', 'rest'), k)
        expr = 'surprised' if t > W('ask', 2) else 'neutral'; look = (0.8, 0.1)
    elif t < tMON:                       # «Залюбки!» forced grin + thumbs up
        k = ramp(t, tYES + 0.1, tYES + 0.35)
        p['arms'] = blend_arms(arms_pose(hero, 'rest', 'rest'), arms_pose(hero, 'rest', 'thumb'), back(k) if k < 1 else 1)
        expr = 'grin'; look = (0.6, 0.0); head = (8, 0, -5 * k)
    elif t < t_walk0:                    # monster: frozen grin, sweating, eyes on the giant shadow
        p['arms'] = arms_pose(hero, 'rest', 'rest'); expr = 'grin'; look = (0.9, 0.7); head = (12, 6, 0)
        p['bx'] = 0.004 * math.sin(t * 40)
    elif t < tCOF:                       # watches the boss walk away from the lamp
        p['arms'] = arms_pose(hero, 'rest', 'rest'); look = (lerp(0.9, 0.7, ramp(t, t_walk0, t_walk1)), lerp(0.7, 0.2, ramp(t, t_walk0, t_walk1)))
        expr = 'surprised' if t > t_sit0 else 'neutral'; head = (15, 0, 0)
        if t > t_sit0: expr, mix = 'surprised', ('soft', ramp(t, t_sit0 + 0.3, t_sit1))
    elif t < tNO:                        # walks over with a mug
        k = ramp(t, tCOF - 0.1, tCOF + 0.9)
        x = lerp(HERO0[0], HERO1[0], k); p['x'] = x
        if 0 < k < 1:
            p['feet'] = walk_feet(hero, k * 2 * math.pi * 1.5); p['yaw'] = 35 * math.sin(math.pi * k)
            p['hip'] = -abs(math.sin(k * 2 * math.pi * 1.5)) * 0.03 * H
        p['arms'] = arms_pose(hero, 'rest', 'mug'); p['yaw'] = 25 * ramp(t, tCOF, tCOF + 0.5); expr = 'shy'; look = (0.9, 0.0); head = (25 * ramp(t, tCOF + 0.6, tCOF + 1.2), 0, 8)
    elif t < tLOOP:                      # the boss refuses
        p['x'] = HERO1[0]; p['yaw'] = 25; p['arms'] = arms_pose(hero, 'rest', 'mug'); head = (25, 0, 8)
        expr, mix = 'shy', ('surprised', ramp(t, W('no', 1), W('no', 1) + 0.3)); look = (1.0, 0.0)
        if t > PH['no']['end'] + 0.2: expr, mix = 'surprised', ('happy', ramp(t, PH['no']['end'] + 0.2, PH['no']['end'] + 0.6)); look = (-0.6, 0.6)
    else:                                # loop: looks straight at the viewer
        p['x'] = HERO1[0]; p['arms'] = arms_pose(hero, 'rest', 'mug'); head = (lerp(25, 0, ramp(t, tLOOP, tLOOP + 0.4)), 0, 0)
        expr = 'surprised'; look = (0, 0)
        if t > W('loop', 5): expr, mix = 'surprised', ('happy', ramp(t, W('loop', 5), W('loop', 5) + 0.3))
    p['head'] = head
    return p, dict(expr=expr, mix=mix, look=look, talk=talk_at(t, 'hero'), blink=blink_at(t, 0.0))

def boss_pose(t):
    p = base(boss, *BOSS0, yaw=-35)
    if tASK - 0.2 <= t < tYES: p['yaw'] = 25
    p['arms'] = arms_pose(boss, 'hips', 'hips')
    expr, mix, look, head = 'stern', None, (-0.9, 0.2), (-10, 0, 0)
    if t < tLAMP:
        breathe = 1 + 0.02 * math.sin(t * 2.4); p['sq'] = breathe
        if tASK <= t < tYES: head = (-14, -4 + 4 * math.sin(t * 9) * talk_at(t, 'boss'), 0)
        if t >= tMON: look = (-0.6, 0.0)
    elif t < tCOF:
        k = ramp(t, t_walk0, t_walk1)
        x = lerp(BOSS0[0], BOSS1[0], k); y = lerp(BOSS0[1], BOSS1[1], k); p['x'], p['y'] = x, y
        if t < t_walk0 + 0.25: p['yaw'] = lerp(-35, 160, ease((t - t_walk0) / 0.25))
        elif t < t_walk1 - 0.05: p['yaw'] = 160
        else: p['yaw'] = lerp(160, 360 - 12, ease((t - t_walk1 + 0.05) / 0.45))
        if 0 < k < 1:
            p['feet'] = walk_feet(boss, k * 2 * math.pi * 3, 0.24)
            p['hip'] = -abs(math.sin(k * 2 * math.pi * 3)) * 0.03 * H
            p['arms'] = arms_pose(boss, 'behind', 'behind')
        else:
            p['arms'] = arms_pose(boss, 'behind', 'behind') if t > t_walk0 else arms_pose(boss, 'hips', 'hips')
        expr = 'stern' if t < t_walk1 else 'neutral'; look = (-0.7, 0.0); head = (-12, -6, 0)
    elif t < tNO:
        p['x'], p['y'], p['yaw'] = BOSS1[0], BOSS1[1], -12
        p['arms'] = arms_pose(boss, 'behind', 'behind'); look = (-0.9, -0.1); head = (-18, 0, 0)
        expr, mix = 'neutral', ('soft', ramp(t, W('coffee', 2), W('coffee', 2) + 0.3))
    elif t < tLOOP:
        p['x'], p['y'], p['yaw'] = BOSS1[0], BOSS1[1], -6
        k = ramp(t, tNO, tNO + 0.3)
        p['arms'] = blend_arms(arms_pose(boss, 'behind', 'behind'), arms_pose(boss, 'cross', 'cross'), k)
        head = (lerp(-18, 28, k), 4, -6); look = (0.7, 0.3); expr = 'grumpy'
    else:
        p['x'], p['y'], p['yaw'] = BOSS1[0], BOSS1[1], -6
        p['arms'] = arms_pose(boss, 'cross', 'cross'); head = (lerp(28, 0, ramp(t, tLOOP, tLOOP + 0.4)), 0, 0)
        expr = 'surprised'; look = (0, 0)
    p['head'] = head
    return p, dict(expr=expr, mix=mix, look=look, talk=talk_at(t, 'boss'), blink=blink_at(t, 0.37))

def hero_double(t, real):
    """what the hero really feels"""
    p = dict(real); p['arms'] = dict(real['arms']); yaw = real['yaw']
    x, y = real['x'], real['y']
    if t < tASK:
        k = ramp(t, 0.35, 0.75)
        p['arms'] = blend_arms(real['arms'], arms_pose(hero, 'rest', 'facepalm'), k)
        p['lean'] = 0.25 * k; p['head'] = (0, 18 * k, 0); p['sq'] = 1 - 0.06 * k
    elif t < tYES:
        k = ramp(t, W('ask', 2), W('ask', 2) + 0.3)
        p['arms'] = blend_arms(arms_pose(hero, 'rest', 'facepalm'), arms_pose(hero, 'rest', 'rest'), ramp(t, tASK, tASK + 0.3))
        p['head'] = (0, 10 * k, 0); p['sq'] = 1 - 0.08 * k; p['lean'] = 0.1 * k
    elif t < tMON:                       # drops to the knees, arms to the sky — profile
        k = ramp(t, W('yes', 0), W('yes', 0) + 0.35)
        yaw = lerp(real['yaw'], PL_H, k)
        p['arms'] = blend_arms(arms_pose(hero, 'rest', 'rest'), arms_pose(hero, 'sky', 'sky', t), k)
        p = kneel(hero, p, k); p['lean'] = -0.25 * k; p['head'] = (0, -25 * k, 0)
        sh = 0.01 * math.sin(t * 35) * k; p['bx'] = sh
    elif t < t_walk0:                    # cowering under the monster
        k = ramp(t, tMON - 0.3, tMON + 0.2)
        p['arms'] = arms_pose(hero, 'head', 'head'); p = crouch(hero, p, k); p['bx'] = 0.012 * math.sin(t * 38)
        p['head'] = (0, 20, 0)
    elif t < tCOF:                       # straightens up, curious
        k = ramp(t, t_walk0 + 0.6, t_walk1)
        p['arms'] = blend_arms(arms_pose(hero, 'head', 'head'), arms_pose(hero, 'rest', 'rest'), k)
        p = crouch(hero, p, 1 - k); p['head'] = (25 * k, lerp(20, -5, k), 0)
    elif t < tNO:
        pass                             # same as real (walks with the mug)
    elif t < tLOOP:                      # gets hugged, then hugs back
        k = ramp(t, t_hug0 + 0.25, t_hug1 + 0.1)
        yaw = PR_HUG
        kk = ramp(t, t_hug0, t_hug1)
        x = lerp(real['x'], at_wall(-0.36, HUG_Y), kk); y = lerp(real['y'], HUG_Y, kk)
        k2 = ramp(t, W('no', 2), W('no', 2) + 0.25)
        p['arms'] = blend_arms(arms_pose(hero, 'rest', 'mug'), arms_pose(hero, 'hug', 'hug'), k2)
        p['head'] = (0, 14 * k2, 0); p['lean'] = 0.12 * k2
    else:                                # waves at the viewer's hand
        yaw = lerp(PR_HUG, 0, ramp(t, tLOOP, tLOOP + 0.3)); kk = ramp(t, tLOOP, tLOOP + 0.4)
        x = lerp(at_wall(-0.36, HUG_Y), real['x'], kk); y = lerp(HUG_Y, real['y'], kk)
        k = ramp(t, W('loop', 4), W('loop', 4) + 0.25)
        p['arms'] = blend_arms(arms_pose(hero, 'rest', 'rest'), arms_pose(hero, 'rest', 'wave', t), k)
    p['yaw'] = yaw
    return p, x, y

def boss_double(t, real):
    """what the boss really feels"""
    p = dict(real); p['arms'] = dict(real['arms']); yaw = real['yaw']
    x, y = real['x'], real['y']
    if t < t_sit0:
        pass                             # mirrors him: the size alone makes the monster
    elif t < tNO:
        k = ramp(t, t_sit0, t_sit1)
        yaw = lerp(real['yaw'], PL_SIT, ramp(t, t_sit0, t_sit0 + 0.35))
        p['arms'] = blend_arms(arms_pose(boss, 'behind', 'behind'), arms_pose(boss, 'rest', 'rest'), k)
        p = sit_hug(boss, p, k)
        kk = ramp(t, t_sit0, t_sit0 + 0.6)
        x = lerp(real['x'], at_wall(0.32, SIT_Y), kk); y = lerp(real['y'], SIT_Y, kk)
        lift = ramp(t, W('coffee', 2), W('coffee', 2) + 0.35)    # lifts the head at «кави»
        p['head'] = (0, lerp(30, -8, lift), 0)
    elif t < tLOOP:                      # leaps up and hugs him
        k = ramp(t, t_hug0, t_hug0 + 0.2)
        yaw = lerp(PL_SIT, PL_HUG, k)
        p = sit_hug(boss, p, 1 - k)
        kk = ramp(t, t_hug0, t_hug1)
        x = lerp(at_wall(0.32, SIT_Y), at_wall(-0.08, HUG_Y), kk); y = lerp(SIT_Y, HUG_Y, kk)
        j = clamp((t - t_hug0) / 0.4)
        p['z'] = 0.12 * math.sin(math.pi * j) if j < 1 else 0
        p['arms'] = blend_arms(arms_pose(boss, 'rest', 'rest'), arms_pose(boss, 'hug', 'hug'), ramp(t, t_hug0 + 0.1, t_hug1))
        p['head'] = (0, 14, 0); p['lean'] = 0.12
        p['sq'] = 1 + 0.03 * math.sin((t - t_hug1) * 9) * (t > t_hug1)
    else:
        yaw = lerp(PL_HUG, 0, ramp(t, tLOOP, tLOOP + 0.3)); kk = ramp(t, tLOOP, tLOOP + 0.4)
        x = lerp(at_wall(-0.08, HUG_Y), real['x'], kk); y = lerp(HUG_Y, real['y'], kk)
        k = ramp(t, W('loop', 4) + 0.1, W('loop', 4) + 0.35)
        p['arms'] = blend_arms(arms_pose(boss, 'rest', 'rest'), arms_pose(boss, 'wave', 'rest', t + 0.4), k)
    p['yaw'] = yaw
    return p, x, y

HAND_Y = 0.3
at_hand_x = LAMP.x + (-0.3 - LAMP.x) / ((WALL_Y - LAMP.y) / (HAND_Y - LAMP.y))
HAND_YAW = math.atan2(-(at_hand_x - LAMP.x), HAND_Y - LAMP.y)   # phone face turned to the lamp
def viewer_hand(t):
    if t < tLOOP - 0.1: return None
    k = ramp(t, tLOOP - 0.1, W('loop', 3))
    wave = math.sin((t - W('loop', 4)) * 9) * 0.25 * ramp(t, W('loop', 4), W('loop', 5))
    loc = Vector((at_hand_x + 0.04 * wave, HAND_Y, lerp(-0.2, 1.42, back(k))))
    rot = Euler((0.1, wave, HAND_YAW))
    return loc, rot

# ---------------- camera ----------------
CAMS = [  # (t0, t1, (loc0, tgt0, lens0), (loc1, tgt1, lens1))
    (0.0, tASK, ((-0.75, -2.2, 1.3), (-0.8, WALL_Y, 1.15), 22), ((-0.77, -2.0, 1.28), (-0.8, WALL_Y, 1.15), 22)),       # C1 hero + both shadows
    (tASK, tYES, ((1.95, -1.35, 1.42), (0.95, -0.2, 1.3), 26), ((1.9, -1.3, 1.42), (0.95, -0.2, 1.32), 27)),            # C2 boss, lamp, giant shadow
    (tYES, tMON, ((-0.95, -0.9, 1.15), (-1.1, WALL_Y, 0.95), 19), ((-0.97, -0.8, 1.13), (-1.1, WALL_Y, 0.95), 20)),  # C3 hero + kneeling shadow
    (tMON, tLAMP, ((-1.0, -1.4, 0.45), (-0.7, WALL_Y, 1.5), 17), ((-1.0, -1.5, 0.42), (-0.65, WALL_Y, 1.6), 16)),     # C4 the monster on the wall
    (tLAMP, t_sit0, ((0.35, -2.5, 1.45), (0.8, 0.0, 1.05), 22), ((-0.2, -1.7, 1.2), (-0.05, WALL_Y, 0.85), 22)),        # C5 boss walks away from the lamp
    (t_sit0, tCOF, ((0.05, -0.75, 0.75), (0.1, WALL_Y, 0.6), 22), ((0.05, -0.62, 0.74), (0.1, WALL_Y, 0.6), 23)),          # C5b the reveal: his shadow sits down
    (tCOF, tLOOP, ((-0.15, -1.45, 1.1), (-0.05, WALL_Y, 0.98), 22), ((-0.15, -1.35, 1.1), (-0.05, WALL_Y, 1.0), 22)),   # C6 two-shot, shadows hug
    (tLOOP, TOTAL, ((-0.15, -1.4, 1.1), (-0.05, WALL_Y, 1.02), 22), ((-0.2, -2.0, 1.25), (-0.1, WALL_Y, 1.05), 21)),    # C7 loop
]
camd = bpy.data.cameras.new('cam'); camd.sensor_fit = 'VERTICAL'; camd.sensor_height = 36
cam = bpy.data.objects.new('cam', camd); sc.collection.objects.link(cam); sc.camera = cam
def cam_at(t):
    for t0, t1, a, b in CAMS:
        if t0 <= t < t1 or (t1 == TOTAL and t >= t0):
            k = eio((t - t0) / (t1 - t0))
            loc = Vector(lv(a[0], b[0], k)); tgt = Vector(lv(a[1], b[1], k)); lens = lerp(a[2], b[2], k)
            if t >= tCOF and t < tLOOP and t > t_hug0:      # small push-in on the hug
                loc = loc + Vector((0, 0.25 * ease((t - t_hug0) / 1.2), 0))
            return loc, tgt, lens
    return Vector((0, -3, 1.2)), Vector((0, WALL_Y, 1)), 25

# ---------------- render setup ----------------
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.cycles.samples = int(os.environ.get('SPP', '12')); sc.cycles.use_denoising = True
try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception: pass
sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 1; sc.cycles.transmission_bounces = 0
sc.cycles.use_adaptive_sampling = True
sc.render.resolution_x = RES; sc.render.resolution_y = RES * 16 // 9; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.render.image_settings.file_format = 'PNG'
sc.render.use_freestyle = True; sc.render.line_thickness_mode = 'ABSOLUTE'
vl = sc.view_layers[0]; fs = vl.freestyle_settings
ls = fs.linesets[0] if fs.linesets else fs.linesets.new('ink')
ls.select_by_collection = True; ls.collection = NL; ls.collection_negation = 'EXCLUSIVE'
ls.select_silhouette = True; ls.select_border = True; ls.select_crease = True
st = bpy.data.linestyles.new('ink'); st.color = (0.0232, 0.0122, 0.0086); st.thickness = 2.4 * RES / 540; ls.linestyle = st
fs.crease_angle = math.radians(130)

def set_face(c, f):
    img = draw_face(f['expr'], talk=f['talk'], look=f['look'], blink=f['blink'], kind=c.cfg['kind'], iris=c.cfg['iris'], mix=f['mix'])
    img.save(FACE[c.name]); c.face_img.reload()

def place_double(dbl, p, x, y):
    X, Y, Z, s = double_xf(dbl, x, y, p['yaw'])
    q = dict(p); q['x'], q['y'] = X, Y; q['z'] = Z + p.get('z', 0) * s
    C.set_pose(dbl, q); dbl.root.scale = (s, s, s)

def frame(fi):
    t = fi / FPS
    hp, hf = hero_pose(t); bp, bf = boss_pose(t)
    C.set_pose(hero, hp); C.set_pose(boss, bp)
    set_face(hero, hf); set_face(boss, bf)
    hd, hx, hy = hero_double(t, hp); bd, bx_, by_ = boss_double(t, bp)
    place_double(hs, hd, hx, hy); place_double(bs, bd, bx_, by_)
    # mug in the right glove during the coffee scene and after
    show_mug = t >= tCOF - 0.05
    for o in (mug, handle, heart): o.hide_render = not show_mug
    mug_s.hide_render = not show_mug
    if show_mug:
        bpy.context.view_layer.update()
        g = hero.gloves['R'].matrix_world.translation
        mug.location = g + Vector((0.0, -0.03, -0.05)); mug.rotation_euler = (0, 0, 0)
        gs = hs.gloves['R'].matrix_world.translation
        mug_s.location = gs + Vector((0.0, -0.03, -0.05)) ; mug_s.scale = tuple(v * hs.root.scale[0] for v in (0.11, 0.11, 0.2))
        if t > t_hug0: mug_s.hide_render = True
    vhp = viewer_hand(t)
    if vhp: vh.location, vh.rotation_euler = vhp
    else: vh.location = (0, -10, 0)
    # wall clock ticks
    clock_hands[1].rotation_euler = (0, math.radians(6 * int(t)), 0)
    clock_hands[0].rotation_euler = (0, math.radians(300 + 0.5 * t), 0)
    for h_ in clock_hands:
        a = h_.rotation_euler[1]; L_ = h_.dimensions[2] * 0.5
        h_.location = (CLOCK[0] + L_ * math.sin(a), CLOCK[1] - 0.05, CLOCK[2] + L_ * math.cos(a))
    loc, tgt, lens = cam_at(t)
    cam.location = loc; cam.rotation_euler = (tgt - loc).to_track_quat('-Z', 'Y').to_euler(); camd.lens = lens

DEBUG = os.environ.get('DEBUG')
if DEBUG:      # show the doubles, hide the real ones, look from the front (DEBUG=3: shadows only)
    for o in hs.all + bs.all: o.visible_camera = DEBUG != '3'
    for o in hero.all + boss.all: o.hide_render = True
    _frame = frame
    def frame(fi):
        _frame(fi)
        if DEBUG in ('2', '3'): return
        cam.location = Vector((-0.2, -2.6, 1.2)); cam.rotation_euler = (Vector((-0.2, WALL_Y, 1.0)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); camd.lens = 18

if __name__ == '__main__':
    fr = os.environ.get('FRAMES', '0:%d' % NF)
    if ',' in fr: frames = [int(v) for v in fr.split(',')]
    else:
        a, b = (int(v) for v in fr.split(':')); frames = list(range(a, min(b, NF), int(os.environ.get('STEP', '1'))))
    for fi in frames:
        path = os.path.join(OUT, 'f%04d.png' % fi)
        if os.path.exists(path) and not os.environ.get('FORCE'): continue
        t0 = time.time(); frame(fi)
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        print(f'FRAME {fi} {time.time() - t0:.1f}s', flush=True)
    for n in FACE.values():
        try: os.remove(n)
        except OSError: pass
