# Модельний лист персонажа: WHO=V|K|U OUT=dir /tmp/bv/bin/python modelsheet.py
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *  # noqa  (скидає сцену)
import chars
import faces2
from PIL import Image, ImageDraw, ImageFont

WHO = os.environ.get('WHO', 'V')
OUT = os.environ.get('OUT', '/tmp/ms')
SPP = int(os.environ.get('SPP', 24))
os.makedirs(OUT, exist_ok=True)
FD = os.path.join(OUT, '_faces'); os.makedirs(FD, exist_ok=True)
FONT = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
FONTB = '/usr/share/fonts/opentype/inter/Inter-Black.otf'

ch = {'V': chars.build_V, 'K': chars.build_K, 'U': chars.build_U}[WHO]()
shadow = mesh_obj('shadow', disc_bm(1.0, 0.002, 48), C_NO, MAT_SHADOW)
shadow.rotation_euler = (math.pi / 2, 0, 0)

# реквізит для пози «тримає предмет»
prop = None
if WHO in ('V', 'K'):
    prop = chars.bucket('prop', 1.6 if WHO == 'V' else 1.0, ch.root)

# стілець для пози «сидить»: верх спинки нижче підборіддя (§9.5)
seat = empty('seat')
sm = mat('seat_m', '#9c2f4a', edge=0.5, rough=0.7)
mesh_obj('seat_cush', chars.rbox_bm(1.2, 0.5, 0.16, 0.05), C_ENV, sm, parent=seat, loc=(0, 0.05, 0.5))
mesh_obj('seat_back', chars.rbox_bm(1.2, 0.12, 0.62, 0.05), C_ENV, sm, parent=seat, loc=(0, 0.3, 0.85))
mesh_obj('seat_leg', chars.rbox_bm(0.12, 0.3, 0.45, 0.02), C_ENV, mat('seat_l', '#4a4f5a'), parent=seat, loc=(0, 0.1, 0.22))

# студія: підлога + задник
floor = bpy.data.materials.new('floor')
b = floor.node_tree.nodes['Principled BSDF']
b.inputs['Base Color'].default_value = lin('#d9d1c3'); b.inputs['Roughness'].default_value = 1
mesh_obj('floor', chars.rbox_bm(30, 30, 0.1, 0.0), C_ENV, floor, loc=(0, 5, -0.05))
mesh_obj('back', chars.rbox_bm(30, 0.1, 20, 0.0), C_ENV, floor, loc=(0, 6, 5))

w = scn.world = bpy.data.worlds.new('w')
bg = w.node_tree.nodes['Background']
sun = bpy.data.lights.new('sun', 'SUN'); so = bpy.data.objects.new('sun', sun); scn.collection.objects.link(so)
fill = bpy.data.lights.new('fill', 'AREA'); fo = bpy.data.objects.new('fill', fill); scn.collection.objects.link(fo)
fill.size = 6
fill.use_shadow = False if hasattr(fill, 'use_shadow') else None


def light(preset):
    if preset == 'studio':
        sun.energy, sun.color = 1.5, (1, 0.98, 0.95)
        so.rotation_euler = Vector((0.45, 1.0, -0.75)).to_track_quat('-Z', 'Y').to_euler()
        fill.energy, fill.color = 70, (1.0, 0.92, 0.82)
        fo.location = (0, -9, 3.5)
        bg.inputs[0].default_value = lin('#e6e1d8'); bg.inputs[1].default_value = 0.4
    elif preset == 'foyer':   # теплий інтер'єр: лампи табло й апарат попкорну
        sun.energy, sun.color = 2.0, (1.0, 0.85, 0.66)
        so.rotation_euler = Vector((0.5, 1.0, -0.6)).to_track_quat('-Z', 'Y').to_euler()
        fill.energy, fill.color = 130, (1.0, 0.87, 0.72)
        fo.location = (0, -9, 3.5)
        bg.inputs[0].default_value = lin('#8a5a60'); bg.inputs[1].default_value = 0.6
    elif preset == 'hall':    # темний зал, світло від екрана + тепле підсвічування з боку камери
        sun.energy, sun.color = 0.9, (0.75, 0.85, 1.0)
        so.rotation_euler = Vector((0.1, 1.0, -0.25)).to_track_quat('-Z', 'Y').to_euler()
        fill.energy, fill.color = 55, (1.0, 0.78, 0.55)
        fo.location = (0, -9, 3.0)
        bg.inputs[0].default_value = lin('#2a2850'); bg.inputs[1].default_value = 0.4
    elif preset == 'day':     # аудиторія вдень
        sun.energy, sun.color = 1.7, (0.95, 0.98, 1.0)
        so.rotation_euler = Vector((0.6, 1.0, -0.8)).to_track_quat('-Z', 'Y').to_euler()
        fill.energy, fill.color = 80, (1.0, 0.97, 0.92)
        fo.location = (0, -9, 3.5)
        bg.inputs[0].default_value = lin('#cfe0ea'); bg.inputs[1].default_value = 0.6
    fo.rotation_euler = Vector((0, 1, -0.2)).to_track_quat('-Z', 'Y').to_euler()


cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'
cam = bpy.data.objects.new('cam', cam_d); scn.collection.objects.link(cam); scn.camera = cam

R = scn.render
R.engine = 'CYCLES'
scn.cycles.samples = SPP
scn.cycles.use_denoising = True
scn.view_settings.view_transform = 'Standard'
R.image_settings.file_format = 'PNG'
R.image_settings.color_mode = 'RGBA'
R.use_freestyle = True
R.line_thickness_mode = 'ABSOLUTE'
fs = bpy.context.view_layer.freestyle_settings
for l in list(fs.linesets):
    fs.linesets.remove(l)
LS = []


def lineset(name, sil, mb):
    l = fs.linesets.new(name)
    l.select_by_visibility = True; l.select_by_edge_types = True; l.select_by_collection = True
    l.collection = C_LINE; l.collection_negation = 'INCLUSIVE'
    l.select_silhouette = l.select_border = l.select_external_contour = sil
    l.select_crease = False; l.select_material_boundary = mb
    st = bpy.data.linestyles.new(name + '_st'); st.color = lin('#2a1d17')[:3]; st.caps = 'ROUND'
    l.linestyle = st
    LS.append((st, 1.0 if sil else 0.6))


lineset('outer', True, False)
lineset('inner', False, True)


def shoot(name, rx, ry, scale, target, preset='studio', transparent=False):
    light(preset)
    R.resolution_x, R.resolution_y = rx, ry
    R.film_transparent = transparent
    cam_d.ortho_scale = scale
    tilt = math.radians(6)
    d = Vector((0, math.cos(tilt), -math.sin(tilt)))
    cam.location = Vector(target) - d * 25
    cam.rotation_euler = (math.pi / 2 - tilt, 0, 0)
    px_per_H = max(rx, ry) / scale
    for st, k in LS:
        st.thickness = 0.042 * px_per_H * k
    R.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    return R.filepath


def show(objs, on):
    for o in objs:
        o.hide_render = not on
        for c in o.children_recursive:
            c.hide_render = not on


H_TOP = {'V': 3.1, 'K': 2.95, 'U': 2.95}[WHO]
shots = []
seat_objs = [seat]
show(seat_objs, False)
if prop:
    show([prop], False)
if WHO == 'U':
    show([ch.pointer], False)

# 1. анфас
chars.pose(ch, FD, expr='smile', shadow=shadow)
shots.append(('анфас', shoot('a_front', 600, 900, 4.0, (0, 0, 1.6))))
# 2. 3/4
chars.pose(ch, FD, rot=30, expr='neutral', look=(0.4, 0), shadow=shadow)
shots.append(('3/4 (30°)', shoot('b_34', 600, 900, 4.0, (0, 0, 1.6))))
# 3. іде
S = ch.S
sw = 0.14
arms_w = {k: ((v[0][0] + (sw if k == 'l' else -sw) * 0.5, v[0][1]), (v[1][0] + (sw if k == 'l' else -sw), v[1][1] + 0.05)) for k, v in ch.rest.items()}
chars.pose(ch, FD, rot=-20, roll=-4, z=0.05, arms=arms_w, legs=(-14, 10), expr='smile', look=(-0.5, 0), shadow=shadow)
shots.append(('іде', shoot('c_walk', 600, 900, 4.0, (0, 0, 1.6))))
# 4. тримає предмет
if WHO == 'V':
    arms_h = {'l': ((-0.6, 1.5), (-0.3, 1.62)), 'r': ((0.6, 1.5), (0.3, 1.62))}
    dirs = chars.pose(ch, FD, arms=arms_h, expr='joy', shadow=shadow)
    show([prop], True); prop.location = (0, -0.5, 1.05)
elif WHO == 'K':
    arms_h = {'l': ch.rest['l'], 'r': ((0.85, 1.55), (1.05, 1.68))}
    dirs = chars.pose(ch, FD, arms=arms_h, expr='joy', rot=-15, shadow=shadow)
    show([prop], True); hx, hz = chars.hand_pos(ch, 'r', arms_h, dirs, 0.0); prop.location = (hx, -0.3, hz - 0.12)
else:
    arms_h = {'l': ch.rest['l'], 'r': ((0.7, 1.75), (0.82, 2.05))}
    dirs = chars.pose(ch, FD, arms=arms_h, expr='sly', rot=-15, shadow=shadow)
    show([ch.pointer], True); hx, hz = chars.hand_pos(ch, 'r', arms_h, dirs, 0.0); ch.pointer.location = (hx, 0, hz - 0.1)
shots.append(('тримає предмет', shoot('d_hold', 600, 900, 4.0, (0, 0, 1.6))))
if prop:
    show([prop], False)
if WHO == 'U':
    show([ch.pointer], False)
# 5. сидить: таз на подушці, гомілки звисають
ll = ch.leglen
ch.leglen = 0.42
sit_z = 0.58 - ch.hip['l'][1]
show(seat_objs, True)
arms_s = {k: ((v[0][0] * 0.95, v[0][1]), (v[1][0] * 0.8, v[1][1] + 0.02)) for k, v in ch.rest.items()}
chars.pose(ch, FD, z=sit_z, arms=arms_s, expr='tired', shadow=shadow)
shadow.location.z = 0.003
shots.append(('сидить', shoot('e_sit', 600, 900, 4.0, (0, 0, 1.6))))
show(seat_objs, False)
ch.leglen = ll
# 6. силует (тест чорного)
chars.pose(ch, FD, expr='neutral', shadow=shadow)
show([bpy.data.objects['floor'], bpy.data.objects['back'], shadow], False)
p = shoot('f_sil', 600, 900, 4.0, (0, 0, 1.6), transparent=True)
show([bpy.data.objects['floor'], bpy.data.objects['back'], shadow], True)
im = Image.open(p).convert('RGBA')
a = im.split()[3]
sil = Image.new('RGB', im.size, (0xee, 0xe8, 0xdc))
sil.paste((0, 0, 0), (0, 0), a.point(lambda v: 255 if v > 128 else 0))
sil.save(p)
shots.append(('силует', p))

# тон голови в локаціях
def lab(c):
    r, g, b_ = [((v / 255) / 12.92 if v / 255 <= 0.04045 else (((v / 255) + 0.055) / 1.055) ** 2.4) for v in c[:3]]
    X = (0.4124 * r + 0.3576 * g + 0.1805 * b_) / 0.95047
    Y = 0.2126 * r + 0.7152 * g + 0.0722 * b_
    Z = (0.0193 * r + 0.1192 * g + 0.9505 * b_) / 1.08883
    f = lambda t: t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116
    return 116 * f(Y) - 16, 200 * (f(Y) - f(Z))


chars.pose(ch, FD, expr='smile', shadow=shadow)
head_z = ch.neck.matrix_world.translation.z + ch.head_z
tones = []
for preset, nm in (('foyer', 'фойє'), ('hall', 'зал'), ('day', 'аудиторія')):
    p = shoot('g_head_' + preset, 400, 400, 1.6, (0, 0, head_z), preset)
    im = Image.open(p).convert('RGB')
    vals = []
    for (fx, fz) in ((-0.33, 0.06), (0.33, 0.06), (0.0, -0.36), (0.0, 0.07), (-0.3, -0.25), (0.3, -0.25)):
        px = int(200 + fx * 250); pz = int(200 - fz * 250)
        for dx in range(-3, 4):
            for dz in range(-3, 4):
                vals.append(lab(im.getpixel((px + dx, pz + dz))))
    Ls = sorted(v[0] for v in vals); Bs = sorted(v[1] for v in vals)
    tones.append((nm, p, Ls[len(Ls) // 2], Bs[len(Bs) // 2]))

# вирази
faces2.expression_sheet(os.path.join(OUT, 'h_expr.png'), WHO, FD, FONT)

# ---------------------------------------------------------------- збірка листа
INFO = {
    'V': ('«ВИ» — головний', 'Т1-Б5-В(худі)-Д2-П3-Г3-Р1-НЖ7-З2-Н1-Ф8-А0-К бірюзовий/кремовий-Ч2-У0-О5-Ір4',
          [('худі', '#2a9d9b'), ('рубчик/каптур', '#1f7d7b'), ('штани', '#1f2a55'), ('кеди', '#f1e6cf'), ('волосся', '#d0642a'), ('тінь волосся', '#9a3e1a'), ('шкіра', '#f3e4c5'), ('латунь', '#d8b04a')],
          'Прикмети: 3D-окуляри на лобі, нашивка «РЯД 7». Блики: бігунок, наконечники шнурків, лінзи.'),
    'K': ('КАСИР — антагоніст', 'Т3-Б4-В(жилет)-Д2-П1-Г4-Р3-НЖ7-З1-Н2-Ф1-А4-К помаранчевий/білий-Ч7-У2-О3-Ір1',
          [('жилет', '#e07a2e'), ('смуга', '#faf6ee'), ('кашкет тінь', '#b05214'), ('метелик', '#1f2a55'), ('штани', '#4a4f5a'), ('вуса/волосся', '#2a1d17'), ('шкіра', '#f3e4c5'), ('латунь', '#d8b04a')],
          'Прикмети: кашкет-«відерце», бейдж «КАСИР», вуса. Блики: ґудзики, бейдж, кашкет.'),
    'U': ('УЧЕНИЙ — другорядний', 'Т5-Б4-В(піджак)-Д3-П2-Г4-Р2-НЖ7-З1-Н2-Ф6-А7-К оливковий/кремовий-Ч8-У0-О2+О4-Ір5',
          [('піджак', '#7a8a3a'), ('лацкани', '#5e6c2a'), ('сорочка', '#f1e6cf'), ('краватка', '#9c2f4a'), ('штани', '#6e3820'), ('сиве', '#c8c4c0'), ('шкіра', '#f3e4c5'), ('латунь', '#d8b04a')],
          'Прикмети: указка, квадратні окуляри, борода, лисина. Спільних значень з головними ≤ 3.'),
}[WHO]
W = 6 * 300 + 40
sheet = Image.new('RGB', (W, 2400), (0xee, 0xe8, 0xdc))
d = ImageDraw.Draw(sheet)
fT, fS, fX = ImageFont.truetype(FONTB, 46), ImageFont.truetype(FONT, 26), ImageFont.truetype(FONT, 22)
d.text((30, 24), f'Модельний лист · {INFO[0]}', fill=(0x2a, 0x1d, 0x17), font=fT)
d.text((30, 84), INFO[1], fill=(0x5a, 0x4a, 0x40), font=fS)
y0 = 130
for i, (nm, p) in enumerate(shots):
    im = Image.open(p).convert('RGB').resize((300, 450), Image.LANCZOS)
    sheet.paste(im, (20 + i * 300, y0))
    d.text((20 + i * 300 + 150, y0 + 468), nm, fill=(0x2a, 0x1d, 0x17), font=fS, anchor='mm')
y1 = y0 + 500
for i, (nm, p, Lv, bv) in enumerate(tones):
    im = Image.open(p).convert('RGB').resize((300, 300), Image.LANCZOS)
    sheet.paste(im, (20 + i * 300, y1))
    d.text((20 + i * 300 + 150, y1 + 318), f'{nm}: L* {Lv:.0f}, b* {bv:+.0f}', fill=(0x2a, 0x1d, 0x17), font=fX, anchor='mm')
x = 20 + 3 * 300 + 30
d.text((x, y1), 'Кольори (HEX)', fill=(0x2a, 0x1d, 0x17), font=fS)
for i, (nm, hx) in enumerate(INFO[2]):
    yy = y1 + 44 + i * 34
    d.rectangle([x, yy, x + 26, yy + 26], fill=hx, outline=(0x2a, 0x1d, 0x17), width=2)
    d.text((x + 40, yy + 13), f'{nm}  {hx}', fill=(0x2a, 0x1d, 0x17), font=fX, anchor='lm')
d.text((x, y1 + 44 + 8 * 34 + 6), 'Контур #2a1d17, 4,2 % діаметра голови;', fill=(0x2a, 0x1d, 0x17), font=fX)
d.text((x, y1 + 44 + 8 * 34 + 34), 'внутрішні лінії 60 %. Тісний інтер\'єр: × 0,65.', fill=(0x2a, 0x1d, 0x17), font=fX)
d.text((30, y1 + 400), INFO[3], fill=(0x5a, 0x4a, 0x40), font=fS)
ex = Image.open(os.path.join(OUT, 'h_expr.png')).convert('RGB')
ex = ex.resize((W - 40, int(ex.height * (W - 40) / ex.width)), Image.LANCZOS)
y2 = y1 + 450
sheet.paste(ex, (20, y2))
sheet = sheet.crop((0, 0, W, y2 + ex.height + 20))
sheet.save(os.path.join(OUT, f'modelnyi-lyst-{WHO}.png'))
print('SHEET', os.path.join(OUT, f'modelnyi-lyst-{WHO}.png'), [(t[0], round(t[2]), round(t[3])) for t in tones])
