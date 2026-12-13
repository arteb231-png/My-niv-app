# Модельні листи «Селища без знаків»: WHO=T|Z|C|H|car OUT=dir /tmp/bv/bin/python modelsheet_selo.py
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'film-popcorn'))
sys.path.insert(0, HERE)
from lib import *  # noqa  (скидає сцену)
import chars, faces2
import chars_selo as cs
from PIL import Image, ImageDraw, ImageFont

WHO = os.environ.get('WHO', 'T')
OUT = os.environ.get('OUT', '/tmp/ms')
SPP = int(os.environ.get('SPP', 16))
os.makedirs(OUT, exist_ok=True)
FD = os.path.join(OUT, '_faces'); os.makedirs(FD, exist_ok=True)
FONT = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
FONTB = '/usr/share/fonts/opentype/inter/Inter-Black.otf'

shadow = mesh_obj('shadow', disc_bm(1.0, 0.002, 48), C_NO, MAT_SHADOW)
shadow.rotation_euler = (math.pi / 2, 0, 0)

floor = bpy.data.materials.new('floor')
b = floor.node_tree.nodes['Principled BSDF']
b.inputs['Base Color'].default_value = lin('#d9d1c3'); b.inputs['Roughness'].default_value = 1
FLOOR = mesh_obj('floor', chars.rbox_bm(40, 40, 0.1, 0.0), C_ENV, floor, loc=(0, 5, -0.05))
BACK = mesh_obj('back', chars.rbox_bm(40, 0.1, 20, 0.0), C_ENV, floor, loc=(0, 8, 5))

w = scn.world = bpy.data.worlds.new('w')
bg = w.node_tree.nodes['Background']
sun = bpy.data.lights.new('sun', 'SUN'); so = bpy.data.objects.new('sun', sun); scn.collection.objects.link(so)
fill = bpy.data.lights.new('fill', 'AREA'); fo = bpy.data.objects.new('fill', fill); scn.collection.objects.link(fo)
fill.size = 8
if hasattr(fill, 'use_shadow'):
    fill.use_shadow = False


def light(preset):
    if preset == 'studio':
        sun.energy, sun.color = 1.5, (1, 0.98, 0.95)
        so.rotation_euler = Vector((0.45, 1.0, -0.75)).to_track_quat('-Z', 'Y').to_euler()
        fill.energy, fill.color = 90, (1.0, 0.92, 0.82)
        bg.inputs[0].default_value = lin('#e6e1d8'); bg.inputs[1].default_value = 0.4
    elif preset == 'village':   # сонячний полудень на площі: тепле сонце, блакитне небо
        sun.energy, sun.color = 1.8, (1.0, 0.93, 0.8)
        so.rotation_euler = Vector((0.55, 1.0, -0.85)).to_track_quat('-Z', 'Y').to_euler()
        fill.energy, fill.color = 135, (1.0, 0.95, 0.88)
        bg.inputs[0].default_value = lin('#bcd8ec'); bg.inputs[1].default_value = 0.6
    fo.location = (0, -12, 4.0)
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
for nm, sil in (('outer', True), ('inner', False)):
    l = fs.linesets.new(nm)
    l.select_by_visibility = True; l.select_by_edge_types = True; l.select_by_collection = True
    l.collection = C_LINE; l.collection_negation = 'INCLUSIVE'
    l.select_silhouette = l.select_border = l.select_external_contour = sil
    l.select_crease = False; l.select_material_boundary = not sil
    st = bpy.data.linestyles.new(nm + '_st'); st.color = lin('#2a1d17')[:3]; st.caps = 'ROUND'
    l.linestyle = st
    LS.append((st, 1.0 if sil else 0.6))


def shoot(name, scale, target, preset='studio', transparent=False, rx=600, ry=900, yaw=0.0):
    light(preset)
    R.resolution_x, R.resolution_y = rx, ry
    R.film_transparent = transparent
    cam_d.ortho_scale = scale
    tilt = math.radians(8)
    d = Vector((math.sin(math.radians(yaw)) * math.cos(tilt), math.cos(math.radians(yaw)) * math.cos(tilt), -math.sin(tilt)))
    cam.location = Vector(target) - d * 30
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    px_per_H = max(rx, ry) / scale
    for st, k in LS:
        st.thickness = max(1.2, 0.042 * px_per_H * k)
    R.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    return R.filepath


def silhouette(name, scale, target):
    show([FLOOR, BACK, shadow], False)
    p = shoot(name, scale, target, transparent=True)
    show([FLOOR, BACK, shadow], True)
    im = Image.open(p).convert('RGBA')
    a = im.split()[3]
    sil = Image.new('RGB', im.size, (0xee, 0xe8, 0xdc))
    sil.paste((0, 0, 0), (0, 0), a.point(lambda v: 255 if v > 128 else 0))
    sil.save(p)
    return p


def show(objs, on):
    for o in objs:
        o.hide_render = not on
        for c in o.children_recursive:
            c.hide_render = not on


def lab(c):
    r, g, b_ = [((v / 255) / 12.92 if v / 255 <= 0.04045 else (((v / 255) + 0.055) / 1.055) ** 2.4) for v in c[:3]]
    Y = 0.2126 * r + 0.7152 * g + 0.0722 * b_
    Z = (0.0193 * r + 0.1192 * g + 0.9505 * b_) / 1.08883
    f = lambda t: t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116
    return 116 * f(Y) - 16, 200 * (f(Y) - f(Z))


def head_tone(name, head_obj, r=0.5):
    hz = head_obj.matrix_world.translation
    p = shoot(name, 1.6 * r / 0.5, tuple(hz), 'village', rx=400, ry=400)
    im = Image.open(p).convert('RGB')
    # шкіра: пікселі в центральному колі голови, без ліній, очей і рум'янцю (L* > 55, |a*| мале)
    vals = []
    for px in range(120, 281, 4):
        for pz in range(120, 281, 4):
            if (px - 200) ** 2 + (pz - 200) ** 2 > 80 ** 2:
                continue
            Lv, bv = lab(im.getpixel((px, pz)))
            if Lv > 55:
                vals.append((Lv, bv))
    Ls = sorted(v[0] for v in vals); Bs = sorted(v[1] for v in vals)
    return p, Ls[len(Ls) // 2], Bs[len(Bs) // 2]


shots = []
tones = []
expr_who = None
INFO = None

if WHO in ('T', 'Z'):
    ch = cs.build_T() if WHO == 'T' else cs.build_Z()
    expr_who = WHO
    T = (0, 0, 1.6)
    chars.pose(ch, FD, expr='smile', shadow=shadow)
    if WHO == 'Z':
        show([ch.rope], False)
    shots.append(('анфас', shoot('a_front', 4.0, T)))
    chars.pose(ch, FD, rot=30, expr='neutral', look=(0.4, 0), shadow=shadow)
    shots.append(('3/4 (30°)', shoot('b_34', 4.0, T)))
    sw = 0.14
    arms_w = {k: ((v[0][0] + (sw if k == 'l' else -sw) * 0.5, v[0][1]), (v[1][0] + (sw if k == 'l' else -sw), v[1][1] + 0.05)) for k, v in ch.rest.items()}
    if WHO == 'T':
        trac = cs.build_tractor()
        show([trac.root], False)
        chars.pose(ch, FD, rot=-20, roll=-4, z=0.05, arms=arms_w, legs=(-14, 10), expr='smile', look=(-0.5, 0), shadow=shadow)
        shots.append(('іде', shoot('c_walk', 4.0, T)))
        # за кермом трактора: кивок
        show([trac.root], True)
        cs.pose_tractor(trac, 0, 0, t=0.3)
        ll = ch.leglen; ch.leglen = 0.42
        arms_d = {'l': ((-0.55, 1.45), (-0.2, 1.7)), 'r': ((0.55, 1.45), (0.2, 1.7))}
        chars.pose(ch, FD, x=0, y=0.62, z=1.54 - ch.hip['l'][1], arms=arms_d, expr='joy', tilt=12, shadow=None)
        shadow.hide_render = True
        shots.append(('у тракторі, кивок', shoot('d_tractor', 5.2, (0, 0, 1.8), yaw=-30)))
        shadow.hide_render = False
        ch.leglen = ll
        show([trac.root], False)
    else:
        arms_r = {'l': arms_w['l'], 'r': ((0.62, 1.48), (0.95, 1.4))}
        dirs = chars.pose(ch, FD, rot=-20, roll=-4, z=0.04, arms=arms_r, legs=(-12, 10), expr='smile', look=(-0.5, 0), shadow=shadow)
        hx, hz = chars.hand_pos(ch, 'r', arms_r, dirs, 0.0)
        show([ch.rope], True)
        set_curve(ch.rope, [(hx * math.cos(math.radians(-20)), -0.1, hz), (1.4, -0.4, 0.9), (2.2, -0.3, 1.3)])
        shots.append(('іде з мотузкою', shoot('c_walk', 4.0, T)))
        show([ch.rope], False)
        arms_wave = {'l': ch.rest['l'], 'r': ((0.7, 1.95), (0.85, 2.45))}
        chars.pose(ch, FD, arms=arms_wave, expr='joy', shadow=shadow)
        shots.append(('махає', shoot('d_wave', 4.0, T)))
    chars.pose(ch, FD, expr='neutral', shadow=shadow)
    shots.append(('силует', silhouette('f_sil', 4.0, T)))
    chars.pose(ch, FD, expr='smile', shadow=shadow)
    # голова — на висоті шиї + head_z
    ch.neck.location.z += ch.head_z; bpy.context.view_layer.update()
    hp, Lv, bv = head_tone('g_head', ch.neck)
    ch.neck.location.z -= ch.head_z
    tones.append(('площа, день', hp, Lv, bv))
    INFO = {
        'T': ('ТРАКТОРИСТ — другорядний', 'Т3-Б4-В(сорочка в клітинку + комбінезон)-Д2-П1-Г4-Р3-НЖ7-З1-Н3-Ф2-А5(бриль)-К синій/коричневий-Ч1-У3-О3-Ір1',
              [('сорочка', '#4a7ab8'), ('клітинка', '#faf6ee'), ('комбінезон', '#7a5230'), ('бриль', '#e8c870'), ('стрічка', '#d8403a'), ('вуса', '#5a3a22'), ('шкіра', '#efdabc'), ('латунь', '#d8b04a')],
              'Прикмети: солом\'яний бриль, вуса, шлейки з латунними ґудзиками. Сидить у червоному тракторі.'),
        'Z': ('ЖІНКА З КОРОВОЮ — другорядна', 'Т4-Б3-В(сукня в горошок + фартух)-Д1-П2-Г2-Р2-НЖ1-З0-Н1-Ф3-А6(хустка)-К зелений/вишневий-Ч3-У0-О1(вії)-Ір3',
              [('сукня', '#5a8a4a'), ('горошок', '#7aa868'), ('фартух', '#faf6ee'), ('вишивка/пояс', '#d8403a'), ('хустка', '#b8324a'), ('волосся', '#8a4a2a'), ('шкіра', '#f3e4c5'), ('мотузка', '#c8a878')],
              'Прикмети: хустка з вузлом під підборіддям, фартух із червоною смугою, мотузка до корови.'),
    }[WHO]

elif WHO == 'C':
    c = cs.build_C()
    expr_who = 'C'
    T = (0.35, 0, 1.4)
    cs.pose_C(c, FD, expr='smile', shadow=shadow)
    shots.append(('профіль, голова до нас', shoot('a_front', 5.0, T)))
    cs.pose_C(c, FD, rot=25, expr='neutral', look=(0.3, 0), shadow=shadow)
    shots.append(('3/4', shoot('b_34', 5.0, T)))
    cs.pose_C(c, FD, walk=0.25, expr='smile', look=(0.5, 0), tail=0.3, shadow=shadow)
    shots.append(('іде', shoot('c_walk', 5.0, T)))
    cs.pose_C(c, FD, bow=1.0, expr='joy', shadow=shadow)
    shots.append(('кланяється', shoot('d_bow', 5.0, T)))
    cs.pose_C(c, FD, expr='neutral', shadow=shadow)
    shots.append(('силует', silhouette('f_sil', 5.0, T)))
    cs.pose_C(c, FD, expr='smile', shadow=shadow)
    bpy.context.view_layer.update()
    hp, Lv, bv = head_tone('g_head', c.head)
    tones.append(('площа, день', hp, Lv, bv))
    INFO = ('КОРОВА — учасниця руху', 'Тварина-картка: тулуб-капсула вздовж X, голова завжди до камери; морда й рот — геометрією, очі — декаль',
            [('шерсть', '#f6f1e6'), ('плями', '#3a2a22'), ('морда/вим\'я', '#f0a8a0'), ('роги', '#efe3c8'), ('ремінець', '#d8403a'), ('дзвоник', '#d8b04a'), ('копита', '#3a2a22'), ('очі', '#3a2a22')],
            'Прикмети: дзвоник на червоному ремінці, чубчик, вії. Гег: кланяється (шия вниз + голова кивком).')

elif WHO == 'H':
    h = cs.build_H()
    expr_who = 'H'
    T = (0, 0, 0.55)
    cs.pose_H(h, FD, expr='neutral', sit=1.0, shadow=shadow)
    shots.append(('сидить', shoot('a_sit', 2.0, T)))
    cs.pose_H(h, FD, expr='smile', sit=0.0, shadow=shadow, rot=20)
    shots.append(('стоїть 3/4', shoot('b_stand', 2.0, T)))
    cs.pose_H(h, FD, expr='suspect', sit=1.0, head_turn=-25, head_tilt=-12, shadow=shadow)
    shots.append(('пильний погляд', shoot('c_stare', 2.0, T)))
    cs.pose_H(h, FD, expr='surprise', sit=0.0, flap=1.0, shadow=shadow)
    shots.append(('змах крил', shoot('d_flap', 2.0, T)))
    cs.pose_H(h, FD, expr='neutral', sit=1.0, shadow=shadow)
    shots.append(('силует', silhouette('f_sil', 2.0, T)))
    cs.pose_H(h, FD, expr='smile', sit=1.0, shadow=shadow)
    bpy.context.view_layer.update()
    hp, Lv, bv = head_tone('g_head', h.headpiv, 0.23)
    tones.append(('площа, день', hp, Lv, bv))
    INFO = ('КУРКА — свідок і фінальний удар', 'Тварина-картка: тулуб-яйце, голова-коло 0,46 з декаллю очей; дзьоб і гребінь — геометрією',
            [('пір\'я', '#f6ecd8'), ('крило', '#e6d0a8'), ('гребінь', '#e03a2e'), ('дзьоб/лапи', '#f0a030'), ('очі', '#c07a20'), ('контур', '#2a1d17'), ('', '#ffffff'), ('', '#ffffff')][:6],
            'Прикмети: потрійний гребінь, сережки. Гег фіналу: дивиться просто в камеру, сідає на порожній стовп.')

elif WHO == 'car':
    V = chars.build_V()
    car = cs.build_car()
    expr_who = None
    ll = V.leglen; V.leglen = 0.3
    arms_d = {'l': ((-0.5, 1.45), (-0.2, 1.62)), 'r': ((0.5, 1.45), (0.2, 1.62))}

    def seat_v(expr, look=None, tilt=0):
        chars.pose(V, FD, x=0, y=0.15, z=0.0, arms=arms_d, expr=expr, look=look, tilt=tilt)
    cs.pose_car(car, 0, 0)
    seat_v('smile')
    shots.append(('анфас', shoot('a_front', 4.4, (0, 0, 1.55))))
    cs.pose_car(car, 0, 0, steer=-20)
    seat_v('fear', tilt=-6)
    shots.append(('3/4, страх', shoot('b_34', 4.4, (0, 0, 1.55), yaw=-30)))
    cs.pose_car(car, 0, 0, bounce=0.05)
    seat_v('joy')
    shots.append(('профіль, радість', shoot('c_side', 4.4, (0, 0, 1.4), yaw=-75)))
    seat_v('neutral')
    shots.append(('силует', silhouette('f_sil', 4.4, (0, 0, 1.55))))
    seat_v('smile')
    V.neck.location.z += V.head_z; bpy.context.view_layer.update()
    hp, Lv, bv = head_tone('g_head', V.neck)
    V.neck.location.z -= V.head_z
    tones.append(('площа, день', hp, Lv, bv))
    INFO = ('«ВИ» ЗА КЕРМОМ — головний', 'Той самий «Ви» з «Середнього попкорну»; машинка-«мильниця» без даху, кермо перед грудьми, номер «ВИ 001»',
            [('кузов', '#f2c230'), ('смуга', '#faf6ee'), ('хром', '#d8d4cc'), ('скло', '#bfe4f2'), ('шини', '#2e2a32'), ('фари', '#fff4c8'), ('худі', '#2a9d9b'), ('волосся', '#d0642a')],
            'Ноги сховані в кузові; руки на кермі. Камера на машинку — до ±35° від анфасу, профіль лише на проїзді.')

if expr_who:
    faces2.expression_sheet(os.path.join(OUT, f'h_expr_{expr_who}.png'), expr_who, FD, FONT)

# ---------------------------------------------------------------- збірка листа
n = len(shots)
W = max(6, n) * 300 + 40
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
x = 20 + 300 + 40
d.text((x, y1), 'Кольори (HEX)', fill=(0x2a, 0x1d, 0x17), font=fS)
for i, (nm, hx) in enumerate(INFO[2]):
    if not nm:
        continue
    yy = y1 + 44 + i * 34
    d.rectangle([x, yy, x + 26, yy + 26], fill=hx, outline=(0x2a, 0x1d, 0x17), width=2)
    d.text((x + 40, yy + 13), f'{nm}  {hx}', fill=(0x2a, 0x1d, 0x17), font=fX, anchor='lm')
d.text((30, y1 + 360), INFO[3], fill=(0x5a, 0x4a, 0x40), font=fS)
y2 = y1 + 410
if expr_who:
    ex = Image.open(os.path.join(OUT, f'h_expr_{expr_who}.png')).convert('RGB')
    ex = ex.resize((W - 40, int(ex.height * (W - 40) / ex.width)), Image.LANCZOS)
    sheet.paste(ex, (20, y2))
    y2 += ex.height
sheet = sheet.crop((0, 0, W, y2 + 20))
outp = os.path.join(OUT, f'modelnyi-lyst-{WHO}.png')
sheet.save(outp)
print('SHEET', outp, [(t[0], round(t[2]), round(t[3])) for t in tones])
