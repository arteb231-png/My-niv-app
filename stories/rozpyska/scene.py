"""«Розписка». Батько приходить до сина по борг і вголос читає рядки, яких не прочитав перед підписом.

Три місця стоять в одному світі: кабінет-лофт над рестораном (біля нуля), телевізор у старій квартирі батьків (TV, x=60),
комірчина Рашида 13 років тому й сьогоднішня кухня за перегородкою (KR, x=120).
Час кожної дії береться зі слів озвучки: T("paper", 3) - початок четвертого слова репліки paper.
"""
import json
from math import cos, pi, sin
from pathlib import Path

import numpy as np

from engine import places, props as P
from engine.animation import Route, sit
from engine.camera import Shot
from engine.camera.moves import plans
from engine.characters import load, measure, pose
from engine.core import V, ease, eye3, lerp, roll, rot, tilt, unit
from engine.effects import EFFECTS
from engine.kit import BRICK, CEILING, CLOTH, GLASS, GLOW, MATTE, PAPER, PLASTER, SHINY, Kit, shade
from engine.lighting import SUNS
from engine.lips import Lips
from engine.moves import act, arms
from engine.scene import Air, Mesh, Scene
import engine.animation as _walks
import engine.moves as _moves

HERE = Path(__file__).resolve().parent
WORDS = json.loads((HERE / "words.json").read_text(encoding="utf-8"))
LINES = {}
for _w in WORDS:
    if _w["w"].strip() in "—-–":
        continue
    LINES.setdefault(_w["line"], []).append(_w)


# --- шви: де одна дія акторa змінюється іншою (сидів - пішов, дійшов - розвернувся), поза перетікає, а не стрибає
SEAMS, SEAM = {}, 0.34                                    # {ім'я: [миті]} заповнюється внизу файла
_draw, _wanted, _kept = pose, [None], {}


class _Caught(Exception):
    pass


def _whole(spec, o, yaw, kw):
    """Поза з явними стопами й руками."""
    b, A = measure(spec), rot(yaw)
    o = np.asarray(o, float)
    feet = kw.get("feet") or [(o + A @ V(0.194 * d * b.size, 0, 0.056 * d), 0) for d in (-1, 1)]
    hands = kw.get("hands") or (None, None)
    low = b.hip + kw.get("bob", 0) * b.size + b.shoulder - 0.9 * (b.upper + b.fore)
    hands = [o + A @ V(d * 3 * (0.1 * b.width + 0.07), low, 0.15) if h is None else np.asarray(h, float) for h, d in zip(hands, (-1, 1))]
    return dict(kw, o=o, yaw=yaw, feet=feet, hands=hands)


def _before(key, at):
    """Якою була поза за мить до шва."""
    if (key, at) not in _kept:
        m = Mesh()
        m.eye, m.shot, m.air = V(0, 2, 8), next(n for n, c in zip(NAMES[::-1], CUTS[::-1]) if at - 0.0005 >= c), Air()
        m.uniforms = {}
        _wanted.append(key)
        try:
            animate(m, at - 0.0005)
            _kept[key, at] = None
        except _Caught as e:
            _kept[key, at] = e.args[0]
        finally:
            _wanted.pop()
    return _kept[key, at]


def pose(m, t, spec, o, yaw=0, **kw):
    key = kw.get("id") or spec.name
    for at in SEAMS.get(key, ()):
        if at <= t < at + SEAM and (old := _before(key, at)) is not None:
            u, new = ease(at, at + SEAM, t), _whole(spec, o, yaw, kw)
            turn = (new["yaw"] - old["yaw"] + pi) % (2 * pi) - pi
            o0, o1 = old["o"], new["o"]
            A0, A1 = rot(old["yaw"]), rot(new["yaw"])
            yaw = old["yaw"] + turn * u
            o = lerp(o0, o1, u)
            kw = dict(kw)
            far = [float(np.linalg.norm(np.asarray(a[0]) - b[0])) for a, b in zip(old["feet"], new["feet"])]
            kw["feet"] = [(lerp(np.asarray(a[0], float), np.asarray(b[0], float), u) + V(0, min(0.14, 0.4 * f) * sin(pi * u), 0), None) for a, b, f in zip(old["feet"], new["feet"], far)]
            kw["hands"] = [o + rot(yaw) @ lerp(A0.T @ (a - o0), A1.T @ (b - o1), u) for a, b in zip(old["hands"], new["hands"])]
            for q in ("turn", "nod", "lean", "bank", "bob"):
                kw[q] = lerp(old.get(q, 0), new.get(q, 0), u)
            break
    if _wanted[-1] == key:
        raise _Caught(_whole(spec, o, yaw, kw))
    return _draw(m, t, spec, o, yaw, **kw)


_walks.pose = _moves.pose = pose


def T(line, i=0, edge="s"):
    """Час слова: за номером або за початком слова."""
    if isinstance(i, str):
        i = next(j for j, w in enumerate(LINES[line]) if w["w"].lower().strip("«»\"").startswith(i))
    return LINES[line][i][edge]


LENGTH = 146.5
lips = Lips(__file__)
SUNS["office_day"] = ((-0.34, 0.78, 0.52), 0.0, 0.0)
SUNS["office_eve"] = ((-0.5, 0.62, 0.6), 0.34, 0.06)
SUNS["office_dawn"] = ((-0.46, 0.7, 0.54), 0.1, 0.0)
SUNS["memory"] = ((-0.3, 0.76, 0.58), 0.42, 0.0)

CREAM, GOLD, BRASS, RED, INK, STEEL, DARK = "#fff3d6", "#f0b92e", "#d9a441", "#c8362c", "#2b2733", "#a9adba", "#4a4d5c"
WOOD, DARKWOOD, TEAL, GREEN, BLUEINK = "#b9804a", "#7a4a2c", "#2f6f73", "#8fc49a", "#2b55c8"

# ---------- нові персонажі ----------
son = load({
    "name": "Артем", "body": dict(torso=0.315, upperArm=0.215, foreArm=0.21, thigh=0.295, shin=0.285, headR=0.195, torsoW=1.04),
    "head": dict(shape="egg", skin="#f0c9a4", hair=dict(style="short", color="#33211a")),
    "face": dict(eyes="oval", brows="brush", browColor="#33211a", blush=0.6, extras=["beard-stubble"]),
    "clothes": dict(top=dict(type="jacket", color="#1f5a5e", shirt="#f4ead6"), bottom=dict(type="trousers", color="#2f3346"), shoes=dict(type="sneakers", color="#f6efe2")),
    "accessories": [],
})
young = load({
    "name": "Артем-17", "body": dict(torso=0.28, upperArm=0.205, foreArm=0.2, thigh=0.265, shin=0.26, headR=0.2, torsoW=0.86, limbW=0.9),
    "head": dict(shape="egg", skin="#f3cfab", hair=dict(style="spiky", color="#33211a")),
    "face": dict(eyes="oval", brows="brush", browColor="#33211a", blush=0.9, extras=["freckles"]),
    "clothes": dict(top=dict(type="hoodie", color="#8a4a3c"), bottom=dict(type="trousers", color="#5b6a7a"), shoes=dict(type="sneakers", color="#d9cdb8")),
    "accessories": [dict(type="backpack", color="#3f6f66")],
})
father = load({
    "name": "Батько", "body": dict(torso=0.325, upperArm=0.205, foreArm=0.2, thigh=0.25, shin=0.24, headR=0.21, torsoW=1.38, limbW=1.12),
    "head": dict(shape="square", skin="#e9b893", hair=dict(style="balding", color="#8f8a86", moustache="#7d7874")),
    "face": dict(eyes="oval", brows="bushy", browColor="#6f6a66", blush=0.5, extras=["moustache-small", "wrinkles"]),
    "clothes": dict(top=dict(type="jacket", color="#7a6a4f", shirt="#e6e0cf", tie="#6e2433"), bottom=dict(type="trousers", color="#4f4840"), shoes=dict(type="shoes", color="#2e2521")),
    "accessories": [dict(type="glasses", style="square", color="#3a2c26")],
})
mother = load({
    "name": "Мама", "body": dict(torso=0.255, upperArm=0.18, foreArm=0.18, thigh=0.205, shin=0.2, headR=0.185, torsoW=0.98, limbW=0.88),
    "head": dict(shape="circle", skin="#f1d6bd", hair=dict(style="bob", color="#c9c6c4")),
    "face": dict(eyes="oval", brows="thin", browColor="#9a9592", blush=0.8, extras=["wrinkles"]),
    "clothes": dict(top=dict(type="jacket", color="#8b86a6", shirt="#efe6da"), bottom=dict(type="skirt", color="#55506b", length=0.36, flare=0.08), shoes=dict(type="shoes", color="#4a3a38")),
    "accessories": [dict(type="scarf", color="#b98a94"), dict(type="bag", color="#6b4a3a")],
})
rashid = load({
    "name": "Рашид", "body": dict(torso=0.33, upperArm=0.215, foreArm=0.21, thigh=0.25, shin=0.24, headR=0.215, torsoW=1.42, limbW=1.18),
    "head": dict(shape="wide", skin="#b87b50", hair=dict(style="short", color="#4a4442", moustache="#4a4442", beard="#5a5350")),
    "face": dict(eyes="oval", brows="bushy", browColor="#3a3230", blush=0.9, extras=["beard", "wrinkles"]),
    "clothes": dict(top=dict(type="tee", color="#c8702f", pattern=dict(stripes="#e9b36a", band=False)), bottom=dict(type="trousers", color="#3d4a4f"), shoes=dict(type="shoes", color="#33272a")),
    "accessories": [dict(type="apron", color="#f4ead2")],
})
reporter = load({
    "name": "Репортерка", "body": dict(torso=0.295, thigh=0.27, shin=0.265, headR=0.195, torsoW=0.95),
    "head": dict(shape="bean", skin="#f6d3b6", hair=dict(style="ponytail", color="#7a3a22")),
    "face": dict(eyes="oval", brows="thin", browColor="#5a2a18", blush=1.2, extras=[]),
    "clothes": dict(top=dict(type="jacket", color="#c2456a", shirt="#fff3e6"), bottom=dict(type="skirt", color="#3a3450", length=0.3, flare=0.05), shoes=dict(type="shoes", color="#3a2430")),
    "accessories": [],
})
BLUSH = [father] + [father.remix("Батько", head={"skin": c}) for c in ("#e6a283", "#e28c72", "#dc7562", "#d45f54")]
CAST = (son, young, father, mother, rashid, reporter)


def mood(t, track, fade=0.27):
    """Як mood() рушія, але настрій може бути й сумішшю: {"sad": 0.6, "tears": 0.8}."""
    i = max((j for j, r in enumerate(track) if t >= r[0]), default=0)
    parts = lambda e: dict(e) if isinstance(e, dict) else {e: 1.0}
    now, k = parts(track[i][1]), ease(track[i][0], track[i][0] + fade, t) if i else 1.0
    if k >= 1:
        return now
    old = parts(track[i - 1][1])
    return {n: old.get(n, 0.0) * (1 - k) + now.get(n, 0.0) * k for n in {**old, **now}}


def way(t, *rows):
    """Точка або число, що плавно переходить між ключами (час, значення)."""
    out = np.asarray(rows[0][1], float)
    for (a, _), (b, q) in zip(rows, rows[1:]):
        if t > a:
            out = lerp(out, np.asarray(q, float), ease(a, b, t)) if t < b else np.asarray(q, float)
    return out


def num(t, *rows):
    return float(way(t, *rows))


# ---------- час: шість кадрів ----------
S1, S2, S3, S4, S5, S6 = CUTS = [0.0, T("news") - 0.12, T("sat") - 0.12, T("forty") - 0.12, T("frame") - 0.1, T("rashid") - 0.12]

# ---------- місця в кабінеті ----------
DX, BACK = -4.65, -4.5                                  # двері та задня стіна
DESK = V(0.15, 0, -1.25)
FSEAT, FYAW = V(-1.78, 0.97, -1.25), 1.2
SSEAT, SYAW = V(2.55, 0.97, -1.5), -1.0
MSEAT, MYAW = V(-3.5, 0.95, -2.75), 0.75
MSTAND = V(-3.2, 0, -1.55)
COOLER = V(-1.95, 0, -4.05)
SAFE = V(4.0, 0, -3.7)
GLASSAT = V(-0.62, 1.61, -1.72)
FRAMEAT = V(3.95, 3.35, -4.4)
FDIR, FSIDE = rot(FYAW) @ V(0, 0, 1), rot(FYAW) @ V(-1, 0, 0)


# ---------- реквізит ----------
def scribble(k, x, y, z, w, colour, seed=0, r=0.008):
    """Підпис від руки."""
    u = np.linspace(0, 1, 27)
    g = np.random.default_rng(seed)
    a, b = g.uniform(0, 6, 2)
    k.path([(x + w * (q - 0.5), y + 0.05 * sin(17 * q + a) * (1.15 - q) + 0.02 * sin(41 * q + b), z) for q in u], r, colour, n=5)


def rozpyska(m, place, R=eye3, s=1.0, fold=0.0, sleeve=False, mark=(), hot=0.0):
    """Розписка: друкований борг угорі, дописані синім рядки й підпис унизу. fold=1 - складена навпіл. mark - які рядки підсвічені."""
    k = Kit(m, place, s=s, R=R)
    w, h, page = 1.0, 1.42, "#fbf6e8"
    q, base = k, k
    q.box(0, h / 4, 0, w, h / 2, 0.014, page)
    k = k.sub(0, 0, 0, R=tilt(pi * 0.97 * fold))
    k.box(0, -h / 4, 0, w, h / 2, 0.014, page)
    k.box(0, 0, 0.0076, w, 0.006, 0.002, shade(page, -0.2))
    z = 0.0085
    q.label(0, 0.6, z, 0.72, 0.15, "РОЗПИСКА", page)
    q.box(0, 0.5, z, 0.78, 0.008, 0.002, INK)
    q.label(-0.02, 0.4, z, 0.86, 0.12, "БОРГ: $187 400", page)
    q.label(-0.02, 0.27, z, 0.86, 0.1, "ВІДДАТИ ВСЕ АБО", page)
    q.label(-0.02, 0.16, z, 0.86, 0.1, "УТРИМУВАТИ ДОВІКУ", page)
    q.box(0.4, 0.6, z, 0.09, 0.09, 0.004, "#d9c48a")
    # дописане від руки: на блакитній смужці, щоб було видно з першого погляду
    rows = (("10 РОКІВ: БЕЗ ВІДСОТКІВ", -0.05), ("", -0.18), ("СКЛЯНКА ВОДИ:", -0.31), ("НЕ ЗОБОВ'ЯЗАНИЙ", -0.42))
    for i, (text, y) in enumerate(rows):
        on = mark[i] if i < len(mark) else 0.0
        back = "#fff27a" if on > 0.5 else "#dfeafc"
        k.box(0, y, z - 0.002, 0.93, 0.115, 0.003, back)
        if text:
            k.label(0, y, z + 0.002, 0.9, 0.1, text, back)
        else:
            k.label(-0.25, y, z + 0.002, 0.38, 0.1, "$187 400", back)
            k.label(0.29, y, z + 0.002, 0.3, 0.1, "$1 000", back)
            k.path([(-0.04, y, z + 0.004), (0.1, y, z + 0.004)], 0.007, RED, n=5)
            for e in (-1, 1):
                k.path([(0.065, y + 0.03 * e, z + 0.004), (0.105, y, z + 0.004)], 0.007, RED, n=5)
        k.box(-0.478, y, z, 0.018, 0.115, 0.004, BLUEINK)
    k.label(-0.27, -0.58, z, 0.36, 0.08, "ПІДПИС:", page)
    k.box(0.18, -0.625, z, 0.46, 0.006, 0.002, INK)
    scribble(k, 0.18, -0.585, z + 0.004, 0.4, RED if hot > 0.5 else "#6e2433", 3, 0.0085 + 0.004 * hot)
    if hot > 0:
        a = np.linspace(0, 2 * pi * min(1, hot), 33)
        k.path([(0.18 + 0.29 * cos(b), -0.585 + 0.095 * sin(b), z + 0.006) for b in a], 0.009, RED, n=5)
    k = base
    if sleeve:                                           # прозорий файл із перфорацією
        e = 0.05
        for x in (-w / 2 - e, w / 2 + e):
            k.box(x, 0, 0, 0.02, h + 2 * e, 0.024, "#bfe0f2", SHINY)
        for y in (-h / 2 - e, h / 2 + e):
            k.box(0, y, 0, w + 2 * e, 0.02, 0.024, "#bfe0f2", SHINY)
        k.box(-w / 2 - 0.13, 0, 0, 0.15, h + 2 * e, 0.012, "#d4ecf7", SHINY)
        for i in range(6):
            k.ball(-w / 2 - 0.13, -0.6 + 0.24 * i, 0.008, (0.032, 0.032, 0.003), "#6f97ab", n=11, rows=5)
        for x, l in ((0.2, 0.5), (0.3, 0.34)):
            k.box(x, 0.2, 0.012, 0.018, l, 0.002, "#ffffff", SHINY, R=roll(-0.5))


def wad(m, place, yaw=0.0, s=1.0, R=None):
    """Пачка дрібних купюр у паперовій стрічці."""
    k = Kit(m, place, yaw, s, R=R)
    k.box(0, 0.06, 0, 0.44, 0.11, 0.21, GREEN)
    for i in range(4):
        k.box(0, 0.022 + 0.026 * i, 0, 0.446, 0.004, 0.216, shade(GREEN, -0.3))
    k.box(0, 0.118, 0, 0.4, 0.005, 0.17, shade(GREEN, 0.4))
    k.ball(0.12, 0.12, 0, (0.045, 0.004, 0.055), shade(GREEN, -0.15), n=11, rows=5)
    k.box(-0.05, 0.062, 0, 0.1, 0.122, 0.222, CREAM)
    k.label(-0.05, 0.1245, 0, 0.09, 0.1, "$1", CREAM, R=tilt(-pi / 2))


def bill(m, place, yaw=0.0, s=1.0, R=None):
    k = Kit(m, place, s=s, R=rot(yaw) if R is None else R)
    k.box(0, 0.005, 0, 0.44, 0.006, 0.2, GREEN)
    k.box(0, 0.009, 0, 0.39, 0.003, 0.155, shade(GREEN, 0.4))
    k.ball(0, 0.01, 0, (0.05, 0.003, 0.06), shade(GREEN, -0.1), n=11, rows=5)
    for x in (-0.15, 0.15):
        k.box(x, 0.0105, 0, 0.05, 0.002, 0.07, shade(GREEN, -0.3))


def envelope(m, place, R=eye3, s=1.0, full=1.0):
    """Цупкий конверт із сейфа з сургучевою печаткою."""
    k = Kit(m, place, s=s, R=R)
    c = "#c99a62"
    k.soft(0, 0, 0, 0.95, 0.62, 0.05 + 0.13 * full, c, e=0.25)
    k.sheet([[(-0.46, 0.3, 0.05 + 0.05 * full), (0.46, 0.3, 0.05 + 0.05 * full)], [(-0.03, 0.02, 0.075 + 0.05 * full), (0.03, 0.02, 0.075 + 0.05 * full)]], shade(c, 0.16), CLOTH)
    k.turn(0, 0.03, 0.07 + 0.05 * full, [0.001, 0.07, 0.075, 0.05, 0.001], [0, 0, 0.012, 0.02, 0.02], RED, SHINY, R=tilt(pi / 2), n=19)
    k.label(0, -0.17, 0.075 + 0.035 * full, 0.6, 0.13, "БОРГ", c)
    for x in (-1, 1):
        k.path([(x * 0.46, -0.28, 0.03 + 0.03 * full), (x * 0.06, -0.02, 0.06 + 0.05 * full)], 0.005, shade(c, -0.3), n=5)


def water(m, place, level=1.0, s=1.0):
    """Склянка: скла майже не видно - лише денце, ребра й обідок, а всередині вода."""
    k = Kit(m, place, s=s)
    k.turn(0, 0, 0, [0.001, 0.125, 0.13, 0.001], [0, 0, 0.03, 0.035], "#d8f0f8", SHINY, n=21)
    if level > 0.03:
        k.turn(0, 0.035, 0, [0.12, 0.12 + 0.024 * level, 0.001], [0, 0.3 * level, 0.3 * level + 0.003], "#4fb4ea", SHINY, n=25)
        k.turn(0, 0.036 + 0.3 * level, 0, [0.001, 0.115 + 0.022 * level, 0.001], [0, 0.002, 0.005], "#a8e0fa", SHINY, n=21)
        for i in range(4):
            k.ball(0.125 * cos(1.4 * i + 0.3), 0.09 + 0.06 * i * level, 0.125 * sin(1.4 * i + 0.3), 0.012, "#ffffff", SHINY, n=7, rows=5)
    top = 0.045 + 0.3 * level                                                # над водою - світле скло
    k.turn(0, 0, 0, [0.122 + 0.024 * level, 0.158], [top, 0.43], "#e6f7fd", SHINY, n=25)
    k.path([(0.16 * cos(a), 0.43, 0.16 * sin(a)) for a in np.linspace(0, 2 * pi, 29)], 0.012, "#ffffff", SHINY, n=6)


def cooler(m, place, yaw=0.0, t=0.0, flow=0.0):
    """Кулер: бутель, два крани, піддон, стаканчики збоку. flow - тече вода."""
    k = Kit(m, place, yaw)
    k.soft(0, 0.95, 0, 0.82, 1.9, 0.74, "#eef2f0", e=0.18)
    k.box(0, 0.05, 0, 0.86, 0.1, 0.78, DARK)
    k.box(0, 1.33, 0.345, 0.62, 0.62, 0.06, "#cfd9d8")
    k.box(0, 1.33, 0.36, 0.52, 0.54, 0.05, "#5d7f86")
    k.box(0, 1.04, 0.45, 0.56, 0.05, 0.26, DARK)
    for i in range(7):
        k.box(-0.21 + 0.07 * i, 1.07, 0.45, 0.02, 0.014, 0.22, STEEL, SHINY)
    for x, c in ((-0.13, "#3f8fd8"), (0.13, RED)):
        k.soft(x, 1.54, 0.43, 0.11, 0.1, 0.13, c, SHINY, e=0.4)
        k.rod((x, 1.5, 0.46), (x, 1.42, 0.46), 0.028, STEEL, SHINY, n=9)
    k.box(0, 0.62, 0.372, 0.58, 0.5, 0.02, "#dbe4e2")
    k.label(0, 0.72, 0.386, 0.46, 0.15, "ВОДА", "#dbe4e2")
    k.turn(0, 1.9, 0, [0.14, 0.15, 0.33, 0.34, 0.325, 0.34, 0.325, 0.34, 0.33, 0.12, 0.001], [0, 0.1, 0.24, 0.46, 0.5, 0.54, 0.74, 0.78, 1.0, 1.12, 1.13], "#8fd0f0", GLASS, n=33)
    for i in range(5):
        u = (0.6 * t * (0.4 + flow) + 0.2 * i) % 1
        k.ball(0.12 * sin(5 * i), 2.15 + 0.75 * u, 0.12 * cos(5 * i) + 0.12, 0.03 + 0.02 * (i % 2), "#ffffff", SHINY, n=9, rows=7)
    for i in range(6):
        k.turn(0.48, 0.95 + 0.07 * i, 0.05, [0.1, 0.12], [0, 0.16], "#ffffff", n=15)
    if flow > 0.05:
        k.rod((-0.13, 1.42, 0.46), (-0.13, 1.2, 0.46), 0.016 + 0.004 * sin(40 * t), "#8fd8f8", GLASS, n=7)


def office_door(m, place, open=0.0):
    """Двері кабінету: темна рама, матове скло, табличка, латунна ручка. Завіси ліворуч, відчиняються в кабінет."""
    k = Kit(m, place)
    for x in (-1, 1):
        k.box(x * 0.98, 1.85, 0, 0.2, 3.7, 0.44, "#26343a", CEILING)
        k.box(x * 1.08, 1.85, 0.2, 0.1, 3.8, 0.1, BRASS)
    k.box(0, 3.72, 0, 2.16, 0.22, 0.44, "#26343a", CEILING)
    k.box(0, 3.87, 0.2, 2.36, 0.1, 0.12, BRASS)
    q = k.sub(-0.87, 0, 0.1, -1.72 * open)
    q.box(0.87, 0.6, 0, 1.72, 1.16, 0.1, "#2f6f73")
    for x in (0.12, 1.62):
        q.box(x, 2.36, 0, 0.22, 2.4, 0.1, "#2f6f73")
    q.box(0.87, 3.48, 0, 1.72, 0.22, 0.1, "#2f6f73")
    q.box(0.87, 2.3, 0, 1.3, 2.2, 0.03, "#cfe4e2", GLOW)
    for x in (0.23, 1.51):
        q.box(x, 2.3, 0, 0.04, 2.2, 0.13, BRASS)
    for y in (1.2, 3.38):
        q.box(0.87, y, 0, 1.32, 0.04, 0.13, BRASS)
    for y in (0.35, 0.8):
        q.box(0.87, y, 0.055, 1.36, 0.32, 0.02, shade("#2f6f73", 0.14))
    for z, R in ((0.03, eye3), (-0.03, rot(pi))):
        q.label(0.87, 2.62, z, 1.0, 0.24, "КАБІНЕТ", "#cfe4e2", R=R)
    for z in (0.09, -0.09):
        q.rod((1.6, 1.55, z), (1.6, 2.0, z), 0.035, BRASS, SHINY, n=11)
        for y in (1.58, 1.97):
            q.rod((1.6, y, 0), (1.6, y, z), 0.025, BRASS, SHINY, n=8)
    for y in (0.4, 1.8, 3.2):
        q.rod((0, y - 0.1, 0.06), (0, y + 0.1, 0.06), 0.035, BRASS, SHINY, n=9)


def pendant(m, place, colour=TEAL, drop=1.4):
    """Підвісна лампа в стилі лофт. Нуль - стеля."""
    k = Kit(m, place)
    k.can(0, -0.06, 0, 0.13, 0.06, INK)
    k.rod((0, 0, 0), (0, -drop, 0), 0.018, INK, n=6)
    k.turn(0, -drop - 0.42, 0, [0.52, 0.5, 0.42, 0.2, 0.1, 0.09, 0.001], [0, 0.03, 0.17, 0.34, 0.4, 0.5, 0.52], colour, SHINY, n=33)
    k.turn(0, -drop - 0.425, 0, [0.49, 0.38, 0.12], [0.02, 0.18, 0.32], CREAM, n=33)
    k.ball(0, -drop - 0.34, 0, (0.13, 0.16, 0.13), "#fff1b8", GLOW, n=15, rows=11)


def skyline(m, place, w, h, mood_="day"):
    """Місто за великим вікном: небо, далекі й ближчі будинки, вежа, світло у вікнах."""
    sky, far, near, lit = dict(day=("#a5dbf4", "#9dbccd", "#6f95aa", "#dff1f8"), eve=("#f2a06a", "#9a6a86", "#5c4468", "#ffd76a"), dawn=("#fbdcae", "#c9b7bd", "#8f8fa8", "#fff2c8"))[mood_]
    k = Kit(m, place)
    k.box(0, h / 2, 0.012, w, h, 0.04, sky, GLOW)
    k.box(0, h * 0.3, 0.02, w, h * 0.6, 0.04, shade(sky, 0.3), GLOW)
    k.ball(w * 0.27, h * (0.8 if mood_ == "day" else 0.56), 0.042, (0.24, 0.24, 0.008), "#fff6c9" if mood_ != "eve" else "#ffe08a", GLOW)
    g = np.random.default_rng(6)
    for j, (c, z, y0, y1) in enumerate(((far, 0.045, 0.36, 0.6), (near, 0.065, 0.2, 0.42))):
        x = -w / 2
        while x < w / 2 - 0.08:
            b = min(float(g.uniform(0.26, 0.5)), w / 2 - x)
            y = h * float(g.uniform(y0, y1))
            k.box(x + b / 2, y / 2, z, b - 0.03, y, 0.012, c, GLOW)
            for i in range(int(y / 0.17)):
                for q in range(int(b / 0.13)):
                    if g.random() < (0.55 if mood_ == "eve" else 0.35):
                        k.box(x + 0.07 + 0.12 * q, 0.1 + 0.165 * i, z + 0.008, 0.05, 0.075, 0.004, lit, GLOW)
            x += b
    k.box(-w * 0.18, h * 0.4, 0.05, 0.05, h * 0.62, 0.01, far, GLOW)
    k.ball(-w * 0.18, h * 0.66, 0.05, (0.13, 0.09, 0.01), far, GLOW, n=13, rows=7)


def big_window(m, place, w, h):
    """Рама великого лофтового вікна з шибками й підвіконням."""
    k = Kit(m, place)
    c = "#26343a"
    for i in range(5):
        k.box(-w / 2 + w * i / 4, h / 2, 0.12, 0.13 if i in (0, 4) else 0.06, h + 0.12, 0.16, c)
    for i in range(4):
        k.box(0, h * i / 3, 0.12, w + 0.12, 0.13 if i in (0, 3) else 0.06, 0.16, c)
    k.box(0, -0.1, 0.26, w + 0.5, 0.1, 0.52, WOOD)
    for i, x in enumerate((-w * 0.4, w * 0.42)):
        P.plant(m, k.at(x, -0.05, 0.28), 0.4 * i, 0.42, pot=("#c9643a", "#e6ddcf")[i])


def tag(m, place, text, u, s=1.0):
    """Цінник, який батько подумки чіпляє на речі."""
    if u <= 0:
        return
    d = np.asarray(m.eye) - place
    k = Kit(m, place, float(np.arctan2(d[0], d[2])), s * u)
    k.box(0, 0, 0, 0.98, 0.4, 0.035, "#7a5a1e")
    k.box(0, 0, 0.012, 0.92, 0.34, 0.035, "#ffd84a", GLOW)
    k.label(0.05, 0, 0.032, 0.78, 0.3, text, "#ffd84a")
    k.ball(-0.42, 0, 0.035, (0.035, 0.035, 0.01), "#7a5a1e", n=9, rows=5)
    k.path([(-0.42, 0, 0.03), (-0.52, 0.18, 0.03), (-0.46, 0.34, 0.0)], 0.01, INK, n=5, bend=True)


def table_lamp(m, place):
    k = Kit(m, place)
    k.can(0, 0, 0, 0.17, 0.045, BRASS, SHINY)
    k.rod((0, 0.04, 0), (0, 0.52, 0), 0.022, BRASS, SHINY, n=9)
    k.path([(-0.24, 0.55, 0), (0, 0.6, 0), (0.24, 0.55, 0)], 0.016, BRASS, SHINY, n=7, bend=True)
    k.soft(0, 0.6, 0, 0.66, 0.2, 0.27, "#2f7a55", SHINY, e=0.5)
    k.box(0, 0.51, 0, 0.5, 0.02, 0.16, "#fff1b8", GLOW)
    for i in range(5):
        k.ball(0.17, 0.48 - 0.035 * i, 0.09, 0.012, GOLD, SHINY, n=6, rows=5)


def desk(m, place):
    """Стіл ресторатора: дубова стільниця, сталеві рами, шухляди, меню, лампа."""
    k = Kit(m, place)
    k.soft(0, 1.54, 0, 2.55, 0.13, 1.6, WOOD, e=0.12)
    k.box(0, 1.44, 0, 2.4, 0.08, 1.45, DARKWOOD)
    for x in (-1.12, 1.12):
        for z in (-0.62, 0.62):
            k.box(x, 0.72, z, 0.1, 1.42, 0.1, "#26343a")
        k.box(x, 0.08, 0, 0.1, 0.1, 1.3, "#26343a")
        k.box(x, 1.36, 0, 0.1, 0.08, 1.3, "#26343a")
    k.box(0.72, 1.0, 0, 0.66, 0.84, 1.2, "#2f6f73")
    for i in range(3):
        k.box(0.72, 0.74 + 0.27 * i, 0.61, 0.58, 0.23, 0.03, shade("#2f6f73", 0.12))
        k.rod((0.62, 0.74 + 0.27 * i, 0.65), (0.82, 0.74 + 0.27 * i, 0.65), 0.018, BRASS, SHINY, n=7)
    k.solid(0, 0, 2.4, 1.45, 1.6, name="desk")
    table_lamp(m, k.at(1.08, 1.605, -0.5))
    for i in range(3):                                   # меню шести ресторанів
        k.box(0.98 + 0.02 * i, 1.62 + 0.03 * i, 0.35, 0.4, 0.028, 0.54, ("#8a2f3a", "#1f5a5e", "#d9a441")[i], R=rot(0.15 * i))
    k.label(1.02, 1.697, 0.35, 0.3, 0.13, "МЕНЮ", "#d9a441", R=rot(0.3) @ tilt(-pi / 2))
    k.turn(0.92, 1.605, -0.02, [0.001, 0.09, 0.095, 0.08], [0, 0, 0.24, 0.24], "#26343a", n=17)
    for i, c in enumerate((RED, "#3f8fd8", GOLD)):
        k.rod((0.92, 1.64, -0.02), (0.92 + 0.08 * cos(2.1 * i), 2.02, -0.02 + 0.08 * sin(2.1 * i)), 0.014, c, n=6)


def guest_chair(m, place, yaw=0.0, colour="#b5653a", s=1.0):
    """Крісло для гостя: шкіряна сидушка на трубчастих ногах. Висота 0.95."""
    k = Kit(m, place, yaw, s)
    k.soft(0, 0.86, 0, 0.98, 0.2, 0.92, colour, CLOTH, e=0.4, n=29, rows=13)
    k.soft(0, 1.62, -0.48, 0.96, 0.86, 0.16, colour, CLOTH, R=tilt(-0.14), e=0.4, n=29, rows=13)
    for x in (-0.46, 0.46):
        k.path([(x, 0.03, 0.42), (x, 0.78, 0.4), (x, 0.78, -0.42), (x, 0.03, -0.5)], 0.035, "#26343a", SHINY, n=9)
        k.path([(x, 0.78, -0.42), (x, 1.9, -0.6)], 0.035, "#26343a", SHINY, n=9)
        k.path([(x, 0.8, 0.36), (x, 1.24, 0.34), (x, 1.26, -0.5)], 0.03, "#26343a", SHINY, n=9, bend=True)
        k.soft(x, 1.27, -0.05, 0.11, 0.06, 0.6, DARKWOOD, e=0.5, n=13, rows=9)
    for i in range(3):
        for j in range(2):
            k.ball(-0.26 + 0.26 * i, 1.48 + 0.3 * j, -0.385 - 0.035 * j, 0.026, shade(colour, -0.35), n=8, rows=6)
    k.solid(0, 0, 0.9, 0.85, 0.94, name="guest chair")


def mop(m, a, b):
    """Швабра мотузками догори: держак від підлоги (a), на кінці (b) - головка, з якої звисають мотузки."""
    k = Kit(m)
    a, b = np.asarray(a, float), np.asarray(b, float)
    k.rod(tuple(a), tuple(b), 0.035, WOOD, n=9)
    k.soft(*b, 0.42, 0.13, 0.15, "#3f8fd8", SHINY, e=0.4, n=17, rows=9)
    for i in range(17):
        x, z = -0.21 + 0.42 * i / 16, 0.07 * (-1) ** i
        q = b + V(x, 0.05, 0)
        k.path([tuple(q), tuple(q + V(0.25 * x, 0.1, 0.5 * z)), tuple(q + V(0.6 * x, 0.02, 1.7 * z)), tuple(q + V(0.75 * x, -0.42 - 0.05 * sin(5 * i), 1.8 * z))], 0.03, ("#f4ead2", "#e0d2b2")[i % 2], CLOTH, n=6, bend=True)


def cot(m, place, yaw=0.0):
    """Розкладачка, застелена картатою ковдрою, з подушкою."""
    k = Kit(m, place, yaw)
    for x in (-1.25, 0, 1.25):
        for z, e in ((-0.5, 0.5), (0.5, -0.5)):
            k.rod((x - 0.12, 0.03, z), (x + 0.12, 0.62, e), 0.03, STEEL, SHINY, n=8)
    for z in (-0.55, 0.55):
        k.rod((-1.5, 0.66, z), (1.5, 0.66, z), 0.045, STEEL, SHINY, n=9)
    k.soft(0, 0.74, 0, 2.95, 0.2, 1.05, "#efe4cc", CLOTH, e=0.3, n=33, rows=11)
    k.soft(0.35, 0.82, 0.02, 2.2, 0.17, 1.14, "#b5463c", CLOTH, e=0.3, n=33, rows=11)
    for i in range(7):
        k.box(-0.6 + 0.32 * i, 0.905, 0.02, 0.05, 0.012, 1.02, ("#f0d9a0", "#6e2433")[i % 2], CLOTH)
    for i in range(4):
        k.box(0.35, 0.907, -0.36 + 0.25 * i, 2.05, 0.012, 0.05, "#f0d9a0", CLOTH)
    k.soft(-1.12, 0.95, 0, 0.58, 0.24, 0.85, "#ffffff", CLOTH, e=0.55, n=25, rows=13)
    k.solid(0, 0, 3.0, 1.1, 0.8, name="cot")


# ---------- кабінет ----------
W0, W1, HI = -6.6, 7.0, 6.3
WX, WY, WW, WH = 0.55, 1.75, 3.3, 3.15                  # вікно


def rug(m, place, w, d, colours):
    """Килим рушія, але ромб посередині лежить окремими шарами: в оригіналі два шари збігаються й мерехтять."""
    P.rug(m, place, w=w, d=d, colours=colours)
    k, (a, b, c) = Kit(m, place), colours
    W, D = w / 2 - 0.55, d / 2 - 0.55
    for i, (q, col) in enumerate(((1.02, b), (0.8, a), (0.55, b), (0.35, c))):
        x, z, e = q * W * 0.8, q * D * 0.95, 0.062 + 0.008 * i
        k.sheet([[(0, e, -z), (x, e, 0)], [(-x, e, 0), (0, e, z)]], col, CLOTH)


def office_world(m):
    k = Kit(m)
    places.ground(m, "boards", 13.6, 21, V(0.2, 0, 6))
    wall, side = "#d9c6ab", "#2c5f63"
    # задня стіна з прорізом для дверей: побілена цегла
    a, b = DX - 0.98, DX + 0.98
    for x0, x1, y0, y1 in ((W0, a, 0, HI), (a, b, 3.72, HI), (b, W1, 0, HI)):
        k.box((x0 + x1) / 2, (y0 + y1) / 2, BACK - 0.15, x1 - x0, y1 - y0, 0.3, wall, BRICK)
    for x, f in ((W0, 1), (W1, -1)):
        k.box(x - 0.1 * f, HI / 2, 3, 0.2, HI, 15, side, CEILING)
        k.box(x + 0.04 * f, 0.2, 3, 0.08, 0.4, 15, "#26343a", CEILING)
        k.box(x + 0.04 * f, 1.9, 3, 0.06, 0.07, 15, BRASS, CEILING)
    for x0, x1 in ((W0, a), (b, W1)):
        k.box((x0 + x1) / 2, 0.2, BACK + 0.04, x1 - x0, 0.4, 0.08, "#26343a", CEILING)
    k.box(0.2, HI + 0.1, 3, W1 - W0 + 0.4, 0.2, 15.4, "#cbbfae", CEILING)
    for i in range(4):                                    # балки й труби під стелею
        k.box(0.2, HI - 0.2, BACK + 0.8 + 2.6 * i, W1 - W0, 0.36, 0.32, DARKWOOD, CEILING)
    k.rod((W0, HI - 0.65, BACK + 0.35), (W1, HI - 0.65, BACK + 0.35), 0.11, "#b56a3a", SHINY)
    for i in range(5):
        k.box(W0 + 1.2 + 2.8 * i, HI - 0.65, BACK + 0.32, 0.1, 0.3, 0.3, "#26343a")
    # коридор за дверима
    k.box(DX, 2.4, -8.2, 3.6, 4.8, 0.2, "#e2b27c", CEILING)
    for x in (-1.8, 1.8):
        k.box(DX + x, 2.4, -6.4, 0.2, 4.8, 3.8, "#c98f5f", CEILING)
    k.box(DX, 0.02, -6.4, 3.6, 0.04, 3.9, "#8a5a3a")
    P.picture(m, V(DX + 0.1, 2.7, -8.08), w=1.1, h=0.9)
    P.plant(m, V(DX - 1.15, 0, -7.6), h=1.9)
    big_window(m, V(WX, WY, BACK), WW, WH)
    places.radiator(k.sub(WX, 0, BACK + 0.02), 2.4)
    desk(m, DESK)
    rug(m, V(0.1, 0, -0.6), w=6.6, d=3.6, colours=("#8a2f3a", "#e9c98a", "#1f5a5e"))
    # шість ресторанів у рамках: чотири на стіні над кулером, два на правій стіні
    for i, (x, y) in enumerate(((-3.05, 4.5), (-2.05, 4.5), (-3.05, 3.65), (-2.05, 3.65))):
        P.picture(m, V(x, y, BACK), w=0.72, h=0.56, text=str(i + 1), colour=("#e8b04a", "#c8644a", "#6fa8a0", "#8d86b8")[i], frame=DARKWOOD)
    for i, z in enumerate((-2.9, -1.6)):
        P.picture(m, V(W1 - 0.0, 3.4, z), -pi / 2, w=1.0, h=0.8, text=str(i + 5), colour=("#d98aa0", "#7fb86a")[i], frame=DARKWOOD)
    P.bookshelf(m, V(6.1, 0, -4.05), w=1.6, h=4.0, colour=DARKWOOD, seed=4)
    P.plant(m, V(2.55, 0, -4.0), h=2.0, pot="#e6ddcf")
    P.bin(m, V(2.5, 0, -4.05), s=0.55, colour="#26343a")
    P.floor_lamp(m, V(-5.95, 0, -2.6), colour="#d9a441", h=3.9)
    g = k.sub(-6.25, 0, -0.6, pi / 2)                    # комод із кавою
    g.box(0, 0.75, 0, 2.2, 1.5, 0.8, DARKWOOD)
    for i in range(3):
        g.box(-0.72 + 0.72 * i, 0.8, 0.41, 0.64, 1.1, 0.03, "#8a5a3a")
        g.ball(-0.72 + 0.72 * i, 1.1, 0.45, 0.035, BRASS, SHINY, n=9, rows=7)
    P.coffee_machine(m, g.at(-0.5, 1.5, 0), pi / 2, 0.9, colour="#26343a")
    P.trophy(m, g.at(0.55, 1.5, 0.05), pi / 2, 1.0)
    for x, c in ((-4.4, TEAL), (0.35, "#b5463c"), (2.9, TEAL)):
        pendant(m, V(x, HI, -0.9), c, 1.35)
    m_ = k.sub(COOLER[0], 0, COOLER[2])
    m_.solid(0, 0, 0.84, 0.76, 3.0, name="cooler")
    k.solid(SAFE[0], SAFE[2], 1.9, 1.5, 2.2, name="safe")


# ---------- телевізор у старій квартирі ----------
TV = V(60, 0, 0)
TW, TH, TY = 4.7, 3.75, 1.35                              # отвір екрана: ширина, висота, низ
SY = 1.0                                                 # на стільки піднята вулиця за екраном


def tv_world(m):
    k = Kit(m, TV)
    # вулиця з новим рестораном (за екраном)
    s = k.sub(0, SY, 0)
    s.box(0, -0.1, -6, 26, 0.2, 11.6, "#c7b59a")
    for i in range(8):
        for j in range(5):
            s.box(-7 + 2 * i + (j % 2), 0.004, -1.6 - 1.4 * j, 1.92, 0.012, 1.32, ("#cfbea4", "#c2af92", "#d6c6ad")[(i + j) % 3])
    places.building(m, s.at(0.2, 0, -7.4), w=8.4, floors=3, colour="#a8523e", shop=" ", awning=("#1f5a5e", CREAM), brick=True, balcony=False)
    s.box(0.1, 4.1, -6.35, 4.0, 0.92, 0.16, "#1f3f44")
    s.box(0.1, 4.1, -6.28, 3.84, 0.76, 0.1, "#ffe2a0", GLOW)
    s.label(0.1, 4.1, -6.22, 3.6, 0.66, "ШОСТИЙ", "#ffe2a0")
    places.building(m, s.at(-8.6, 0, -7.8), w=8.0, floors=3, colour="#d9b98a", shop="КВІТИ", fine=False)
    places.building(m, s.at(8.9, 0, -7.8), w=8.0, floors=4, colour="#8fa6a0", shop="КНИГИ", fine=False)
    s.box(0, 14, -20, 90, 40, 0.3, "#9ed8f2", CEILING)
    for x, y in ((-6, 9), (5, 11)):
        for q, r in ((-1.1, 0.8), (0, 1.15), (1.1, 0.75)):
            s.ball(x + q, y, -17, (r * 1.3, r * 0.75, 0.3), "#ffffff", GLOW, n=15, rows=9)
    for x in (-1.85, 1.95):                              # стійки стрічки та кулі
        s.can(x, 0, -2.75, 0.24, 0.07, BRASS, SHINY)
        s.rod((x, 0.05, -2.75), (x, 1.35, -2.75), 0.05, BRASS, SHINY)
        s.ball(x, 1.42, -2.75, 0.09, GOLD, SHINY, n=13, rows=9)
    for i, (x, y, c) in enumerate(((-2.6, 3.2, RED), (-3.0, 2.75, GOLD), (-2.25, 2.7, "#3f8fd8"), (2.75, 3.15, GOLD), (3.15, 2.7, RED), (2.4, 2.65, "#6fa8a0"))):
        s.ball(x, y, -4.6, (0.33, 0.4, 0.33), c, SHINY, n=17, rows=11)
        s.path([(x, y - 0.4, -4.6), (x * 0.98, 1.4, -4.6), (2.7 * np.sign(x), 0.1, -4.6)], 0.012, INK, n=5, bend=True)
    # кімната перед екраном: шпалери, тумба, корпус телевізора
    paper, x0, x1, y0, y1 = "#a88a5c", -TW / 2 - 0.12, TW / 2 + 0.12, TY - 0.12, TY + TH + 0.12
    for a, b, c, d in ((-9, x0, 0, 8), (x1, 9, 0, 8), (x0, x1, y1, 8), (x0, x1, 0, y0)):
        k.box((a + b) / 2, (c + d) / 2, -0.12, b - a, d - c, 0.2, paper, PAPER)
    for a, b, c, d in ((x0 - 0.14, x0 + 0.13, y0 - 0.14, y1 + 0.14), (x1 - 0.13, x1 + 0.14, y0 - 0.14, y1 + 0.14), (x0, x1, y1 - 0.13, y1 + 0.14), (x0, x1, y0 - 0.14, y0 + 0.13)):
        k.box((a + b) / 2, (c + d) / 2, 0.1, b - a, d - c, 0.3, "#211f29", SHINY)
    k.ball(x1 - 0.02, y0, 0.26, (0.035, 0.035, 0.02), "#ff4a38", GLOW, n=9, rows=7)
    k.label(0, y0 - 0.005, 0.254, 0.62, 0.13, "ВЕСНА", "#211f29")
    k.box(0, 0.55, 0.5, 5.6, 1.1, 1.0, DARKWOOD)
    k.box(0, 1.13, 0.5, 5.8, 0.08, 1.1, WOOD)
    for i in range(4):
        k.box(-2.05 + 1.37 * i, 0.56, 1.01, 1.26, 0.86, 0.04, "#8a5a3a")
        k.ball(-1.6 + 1.37 * i, 0.58, 1.05, 0.045, BRASS, SHINY, n=9, rows=7)
    P.vase(m, k.at(-2.6, 1.17, 0.75), s=0.55)
    P.clock(m, k.at(-3.1, 5.6, 0), hour=19.2, r=0.4, colour=DARKWOOD)
    P.picture(m, k.at(3.15, 4.3, 0), w=0.8, h=1.0, colour="#cbb89a")
    places.ground(m, "boards", 18, 16, k.at(0, 0, 7.9))
    k.box(0, 7.95, 5, 18, 0.2, 10.4, "#c9b48c", CEILING)
    rug(m, k.at(0, 0, 3.1), w=5.4, d=2.6, colours=("#6e2433", "#e0c48a", "#3f5a6a"))
    P.sofa(m, k.at(0, 0, 5.1), pi, w=4.4, colour="#6b5a48", pillows=("#a8523e", "#c9a35a"))
    P.floor_lamp(m, k.at(3.3, 0, 3.6), colour="#e0a44a", h=4.0)
    k.can(-3.1, 0, 4.6, 0.5, 0.06, DARKWOOD)
    k.rod((-3.1, 0, 4.6), (-3.1, 1.2, 4.6), 0.06, DARKWOOD)
    k.can(-3.1, 1.2, 4.6, 0.6, 0.07, WOOD)
    P.paper_cup(m, k.at(-3.0, 1.27, 4.6), colour="#d9cdb8")


# ---------- Рашид: комірчина 13 років тому | перегородка | кухня сьогодні ----------
KR = V(120, 0, 0)
WALLX = 0.0


def rashid_world(m):
    k = Kit(m, KR)
    places.ground(m, "boards", 9, 17, k.at(-4.5, 0, 5))
    places.ground(m, "tiles", 9, 17, k.at(4.5, 0, 5))
    # минуле: стара комірчина
    k.box(-4.5, 3, -3.1, 9, 6, 0.2, "#c79a5e", PLASTER)
    k.box(-4.5, 0.75, -2.97, 9, 1.5, 0.08, "#7a5a3c")
    k.box(-4.5, 1.54, -2.94, 9, 0.08, 0.14, DARKWOOD)
    k.box(-7.6, 3, 1, 0.2, 6, 9, "#b98a50", CEILING)
    for y in (3.1, 4.1):
        k.box(-3.6, y, -2.72, 4.6, 0.09, 0.62, WOOD)
        for x in (-5.6, -3.6, -1.6):
            k.box(x, y - 0.16, -2.8, 0.08, 0.26, 0.42, DARKWOOD)
        for i in range(7):
            x = -5.55 + 0.65 * i
            if (i + int(y)) % 3 == 0:
                P.pot(m, k.at(x, y + 0.05, -2.7), s=0.62, colour=("#b5463c", "#3f6f8f")[i % 2])
            else:
                P.jar(m, k.at(x, y + 0.05, -2.7), s=0.72, colour=("#c8362c", "#e0a02c", "#6f8f3a", "#8a4a6a")[i % 4])
    P.sack(m, k.at(-6.7, 0, -2.1), h=1.7, text="РИС")
    P.sack(m, k.at(-6.9, 0, -1.0), 0.5, h=1.4, colour="#c9a878", text="СІЛЬ")
    P.window(m, k.at(-6.4, 2.1, -3.0), w=1.3, h=1.5, scene="snow", frame=DARKWOOD)
    cot(m, k.at(-3.0, 0, 1.75), 0.08)
    pendant(m, k.at(-2.6, 6, -0.4), "#8a4a3a", 1.5)
    P.bucket(m, k.at(-0.85, 0, -0.9), s=1.1, fill="#8fd0f0")
    # перегородка
    k.box(WALLX, 3, -0.4, 0.5, 6, 5.4, "#4a3a34", CEILING)
    k.box(WALLX, 3, 2.32, 0.56, 6, 0.08, WOOD)
    # сьогодні: світла кухня ресторану, стіл для своїх
    k.box(4.5, 3, -3.1, 9, 6, 0.2, "#efe6d2", CEILING)
    g = np.random.default_rng(2)
    for i in range(18):
        for j in range(7):
            k.box(0.55 + 0.46 * i, 1.6 + 0.3 * j, -2.985, 0.44, 0.28, 0.03, ("#3f8f8a", "#58a59c", "#2f7a78", "#74b8aa")[int(g.integers(4))], SHINY)
    k.box(8.3, 3, 1, 0.2, 6, 9, "#dfd2b8", CEILING)
    for i, (n, w) in enumerate((("stove", 0), ("cup", 0), ("cup", 0))):
        x = 5.9 if i == 0 else 1.55 + 1.75 * (i - 1)
        if n == "stove":
            P.stove(m, k.at(x, 0, -2.2), lit=True)
        else:
            P.cupboard(m, k.at(x, 0, -2.25), colour="#d9a441", w=1.7)
    P.pot(m, k.at(5.6, 2.02, -2.1), s=0.9, colour="#b5463c")
    P.pan(m, k.at(1.2, 2.0, -2.2), 0.4)
    P.basket(m, k.at(2.0, 2.0, -2.3), kind="tomato")
    P.bread(m, k.at(3.3, 2.0, -2.2), 0.3)
    k.rod((0.5, 4.35, -2.7), (1.6, 4.35, -2.7), 0.04, BRASS, SHINY)
    k.rod((3.7, 4.35, -2.7), (5.9, 4.35, -2.7), 0.04, BRASS, SHINY)
    for i in range(6):
        x = (0.75, 1.3, 3.95, 4.5, 5.05, 5.6)[i]
        k.path([(x, 4.35, -2.7), (x, 4.2, -2.66)], 0.015, STEEL, SHINY, n=5)
        k.turn(x, 3.72, -2.64, [0.001, 0.16 + 0.02 * (i % 3), 0.18 + 0.02 * (i % 3)], [0, 0.02, 0.12], ("#b56a3a", STEEL)[i % 2], SHINY, R=tilt(0.0), n=17)
        k.rod((x, 3.84, -2.64), (x, 4.22, -2.66), 0.02, INK, n=6)
    board = k.sub(2.65, 4.2, -2.93)                     # крейдяна дошка замість рахунку
    board.box(0, 0, 0, 1.75, 1.2, 0.07, DARKWOOD)
    board.box(0, 0, 0.02, 1.6, 1.05, 0.06, "#26342f")
    board.label(0, 0.2, 0.055, 1.4, 0.32, "РАХУНОК:", "#26342f")
    for x in (1.9, 4.2):
        pendant(m, k.at(x, 6, 0.2), "#b5463c", 1.15)
    P.round_table(m, TABLE, r=0.85, colour="#e9d2a8")
    P.stool(m, k.at(4.55, 0, -0.35), colour="#b5463c")
    P.stool(m, k.at(2.0, 0, -0.35), colour="#1f5a5e")


TABLE = KR + V(3.3, 0, 0.3)
spots = {}


def world(m):
    office_world(m)
    tv_world(m)
    rashid_world(m)


# ---------- дія ----------
def quiet_feet(o, yaw, spec, plant=True):
    b, A = measure(spec), rot(yaw)
    return [(o + A @ V(0.194 * d * b.size, 0, 0.056 * d), 0 if plant else None) for d in (-1, 1)]


def stand(m, t, spec, o, yaw, was=None, at=0.0, long=0.45, **kw):
    """Стоїть у точці; was - попередній поворот, з якого довертається за long секунд від моменту at."""
    o = np.asarray(o, float)
    turning = was is not None and t < at + long
    if was is not None:
        yaw = was + (yaw - was) * ease(at, at + long, t)
    return pose(m, t, spec, o, yaw, feet=quiet_feet(o, yaw, spec, not turning), **kw)


def seat(m, t, spec, at, yaw, down=0.0, up=1e9, step=None, **kw):
    """Сидить на at; сідає в мить down, підводиться з миті up."""
    h = 1 - ease(down, down + 0.45, t) + ease(up, up + 0.45, t)
    if h <= 0.001:
        return sit(m, t, spec, at, yaw, **kw)
    b, A = measure(spec), rot(yaw)                         # підводиться: ноги на підлозі, таз іде вгору
    gone = A @ V(0, 0, 0.45) if step is None else step
    o = V(at[0], 0, at[2])
    under = [o + A @ V(0.2 * d * b.size, 0, 0.92 * b.thigh + 0.275 * b.shin) for d in (-1, 1)]
    after = [p for p, _ in quiet_feet(o + gone, yaw, spec)]
    w = ease(0.1, 0.9, h)
    feet = [(lerp(p, q, w) + V(0, 0.1 * sin(pi * w), 0), None if 0 < w < 1 else 0) for p, q in zip(under, after)]
    return pose(m, t, spec, o + gone * h, yaw, feet=feet, bob=(at[1] + 0.17 * b.width - b.hip) * (1 - h) / b.size, **kw)


def sheet_pose(swing=0.0, up=0.62, dist=0.98, high=1.98):
    """Аркуш у руках батька: середина та поворот. Лицем до батькових очей; swing відвертає його до глядача."""
    n = unit((-FDIR * cos(swing) + FSIDE * sin(swing)) * cos(up) + V(0, sin(up), 0))
    y = unit(V(0, 1, 0) - n * n[1])
    return V(FSEAT[0], high + 0.17 * swing, FSEAT[2]) + (dist + 0.06 * swing) * FDIR + 0.24 * swing * FSIDE, np.column_stack((np.cross(y, n), y, n))


def swing_at(t):
    """Коли камера читає через плече, аркуш трохи повернутий до неї."""
    a, b, c, d = T("paper", "якщо") - 0.5, T("paper", "а") - 0.4, T("paper", "зменшується") + 0.1, T("paper", "подавати") - 0.4
    e, f = T("voice", 1), T("voice", 7) + 0.15
    return 0.85 * max(ease(p, p + 0.6, t) * (1 - ease(q, q + 0.6, t)) for p, q in ((a, b), (c, d), (e, f)))


FLAT = rot(FYAW + pi) @ tilt(-pi / 2 + 0.02)              # файл лежить на столі, написами до батька
FILEAT = V(-0.6, 1.625, -0.95)


# --- тайминг кабінету
SLAP = T("debt") - 0.05
UPSON, ATSAFE, OPEN, GRAB = T("safe") - 0.15, T("safe", 3) - 0.15, T("safe", 5) - 0.1, T("safe", 5) + 0.35
DUMP = (T("safe", 8) + 0.35, T("safe", 14) + 0.25)
TAKE, UNFOLD = T("unfold") + 0.05, T("unfold", 1)
POUR = (T("pour", 1) - 0.1, T("pour", 4))
PUT = T("pour", 7) + 0.25
MUP, MSAY = T("whisper") - 1.0, T("son")
LEAVE = T("doorway", 5, "e") - 0.25
COUNT = (S4, T("forty", 5, "e"))


def money(m, t):
    """Гроші на столі: висипаються з конверта, переходять із купи «нелічені» до «лічені», зникають із батьком."""
    if t < DUMP[0] or t > LEAVE + 0.6:
        return
    n = 10
    done = n * ease(0, 1, (t - COUNT[0]) / (COUNT[1] - COUNT[0]) * 0.96) if t > COUNT[0] else 0.0
    for i in range(n):
        a = V(0.12 + 0.02 * (i % 2), 1.605 + 0.115 * (i // 3), -1.5 + 0.25 * (i % 3))
        b = V(-0.42 + 0.02 * (i % 3), 1.605 + 0.115 * (i % 5), -1.72 + 0.27 * (i // 5)) + V(0.0, 0, 0)
        u = min(1.0, max(0.0, done - i))
        p = lerp(a, b, ease(0, 1, u)) + V(0, 0.35 * sin(pi * u), 0)
        p = p + ease(T("where") - 0.05, T("where", 2), t) * V(0.68, 0, 0.42)
        yaw = 0.25 * sin(3 * i) + 1.1 * u
        start = DUMP[0] + (DUMP[1] - DUMP[0]) * 0.8 * i / n
        if t < start:
            continue
        f = min(1.0, (t - start) / 0.28)
        p = p + V(0, 0.95 * (1 - f * f), 0)
        wad(m, p, yaw + 2.5 * (1 - f))
    g = np.random.default_rng(8)
    for i in range(7):
        x, z, q = g.uniform(0.0, 0.6), g.uniform(-1.05, -0.72), g.uniform(-0.8, 0.8)
        if t > DUMP[0] + 0.2 * i and t < COUNT[0] + 0.45 * i:
            bill(m, V(x, 1.607 + 0.004 * i, z), q)


def file_and_sheet(m, t):
    """Розписка: у файлі в руках, на столі, потім аркуш у батькових руках."""
    if t < SLAP or t >= S5:
        return None
    if t < TAKE:
        rozpyska(m, FILEAT, FLAT, 0.72, fold=1.0, sleeve=True)
        return None
    for q in (0,):                                       # порожній файл лишився на столі
        k = Kit(m, FILEAT, R=FLAT, s=0.72)
        k.box(0, 0, 0, 1.1, 1.52, 0.012, "#d4ecf7", SHINY)
        k.box(-0.63, 0, 0, 0.15, 1.52, 0.012, "#bfe0f2", SHINY)
    fold = 1 - ease(UNFOLD, UNFOLD + 0.7, t)
    c, R = sheet_pose(swing_at(t))
    u = ease(TAKE, TAKE + 0.55, t)
    red = T("child")
    shakes = ease(red - 0.1, red + 0.05, t) * (1 - ease(T("child", 2, "e"), T("child", 2, "e") + 0.4, t))
    down = ease(T("maybe") + 0.9, T("maybe") + 1.7, t)
    c = lerp(FILEAT + V(0, 0.05, 0), c, u) + shakes * (V(0.1, 0.42, 0.1) + 0.12 * sin(23 * t) * FSIDE)
    c = lerp(c, FILEAT + V(0.02, 0.03, 0.02), down)
    if down >= 1:
        R = FLAT
    elif down > 0:
        n = unit(lerp(R[:, 2], FLAT[:, 2], down))
        y = unit(lerp(R[:, 1], FLAT[:, 1], down) - n * (lerp(R[:, 1], FLAT[:, 1], down) @ n))
        R = np.column_stack((np.cross(y, n), y, n))
    mark = [float(T("paper", a) <= t < T("paper", b, "e") + 0.15) for a, b in (("якщо", "нарах"), ("а", 23), ("подавати", "старості"), ("ніхто", "зобов"))]
    if t > T("paper", "зобов", "e") + 0.2:
        mark = [0, 0, 0, 0]
    rozpyska(m, c, R, 0.72, fold=fold, mark=mark, hot=ease(T("voice", 5) - 0.1, T("voice", 6) + 0.1, t))
    sw = swing_at(t)
    return [c + 0.72 * (R @ V(x, -0.18 + 0.25 * sw, 0.02)) for x in (0.53, -0.53 - 0.06 * sw)] if down < 1 else None


def act_father(m, t):
    if t < S2:                                            # заходить без стуку
        o, yaw = f_in.at(t)
        c = o + rot(yaw) @ V(0, 1.72, 0.62)
        R = rot(yaw) @ tilt(-0.12) @ roll(0.05 * sin(5 * t))
        rozpyska(m, c, R, 0.62, fold=1.0, sleeve=True)
        hands = [c + 0.62 * (R @ V(x, -0.45, 0.0)) for x in (-0.68, 0.52)]
        face = mood(t, [(0, "determined"), (T("door", 11), "smug"), (T("door", 17), "neutral")])
        f_in.walk(m, t, father, hands=hands, turn=num(t, (0, 0.0), (T("mum") - 0.3, 0.0), (T("mum") + 0.2, -0.35), (T("mum", 3), 0.15)), expression=face)
        return
    sat_down = T("sat", 1)
    if t < sat_down - 0.05:
        f_go.walk(m, t, father, expression="determined")
        return
    base = dict(down=sat_down - 0.05, up=LEAVE, step=V(0.03, 0, 0.12))
    desk_l, desk_r = V(-0.95, 1.68, -0.82), V(-0.9, 1.68, -1.72)     # права рука ближче до камери (d=-1), ліва далі
    hands, turn, nod, lean = [desk_l, desk_r], 0.0, 0.0, 0.05
    grip = file_and_sheet(m, t)
    talk = lips.speaking(t, "father")
    if t < S4:
        look = T("sat", 4)
        turn = num(t, (look - 0.1, -0.1), (look + 0.35, -0.85), (look + 0.95, -0.6), (look + 1.3, 0.5), (T("sat", 7) + 0.1, 0.5), (T("sat", 10), 0.05), (T("debt", "мати"), 0.05), (T("debt", "хворіє"), -0.5), (T("debt", "сестра"), 0.1))
        nod = num(t, (look, 0.0), (look + 0.4, -0.18), (T("sat", 9), 0.0))
        face = mood(t, [(0, "neutral"), (look, "squint"), (T("sat", 9), "determined"), (T("debt", 1), "smug"), (T("debt", 3), "determined"), (T("debt", 8), "smug"), (T("debt", "хворіє"), "sad"), (T("debt", "дзвонить"), "angry"), (T("debt", "обов"), "smug"), (T("safe", 6), "surprised"), (T("count", 1), "smug")])
        slap = ease(SLAP - 0.45, SLAP - 0.12, t) * (1 - ease(SLAP - 0.1, SLAP + 0.02, t))
        if SLAP - 0.6 < t < SLAP:
            p = lerp(V(-1.15, 1.75, -0.95), FILEAT, ease(SLAP - 0.12, SLAP, t)) + V(0, 0.75 * slap, 0)
            rozpyska(m, p, FLAT, 0.72, fold=1.0, sleeve=True)
            hands[0] = p + V(-0.35, 0.05, 0.1)
        elif t >= SLAP:
            tapping = 0.09 * abs(sin(6.5 * t)) * talk * (t < T("debt", 5))
            hands[0] = FILEAT + V(-0.32, 0.09 + tapping, 0.12)
        count = ease(T("debt", 3), T("debt", 3) + 0.3, t) * (1 - ease(T("debt", "мати"), T("debt", "мати") + 0.35, t))
        hands[0] = lerp(hands[0], FSEAT + 0.75 * FDIR + 0.55 * FSIDE + V(0, 1.15 + 0.07 * sin(7 * t), 0), count)
        point = ease(T("debt", "будеш") - 0.1, T("debt", "будеш") + 0.2, t) * (1 - ease(T("debt", "обов", "e"), T("debt", "обов", "e") + 0.4, t))
        hands[0] = lerp(hands[0], FSEAT + 1.2 * FDIR + 0.3 * FSIDE + V(0, 1.42 + 0.09 * sin(8 * t) * talk, 0), point)
        thumb = ease(T("debt", "мати"), T("debt", "хворіє"), t) * (1 - ease(T("debt", "сестра"), T("debt", "сестра") + 0.4, t))
        hands[1] = lerp(hands[1], FSEAT - 0.25 * FDIR - 0.75 * FSIDE + V(0, 1.3, 0), thumb)
        lean = 0.06 + 0.13 * point
    elif t < TAKE:                                        # рахує 40 хвилин і лишається незадоволений
        c = COUNT[1]
        busy = 1 - ease(c - 0.1, c + 0.3, t)
        u = (2.6 * t) % 1
        l = V(-0.42, 1.95 + 0.06 * sin(16 * t), -1.35)
        r = lerp(V(0.05, 1.9, -1.35), V(-0.4, 1.98, -1.55), ease(0, 1, u))
        hands = [lerp(desk_l, l, busy), lerp(desk_r, r, busy)]
        nod, lean = 0.32 * busy, 0.05 + 0.17 * busy
        shove = ease(T("where") - 0.25, T("where"), t) * (1 - ease(T("where", 2, "e"), T("where", 3), t))
        hands[1] = lerp(hands[1], V(-0.62, 1.95, -1.6) + 0.4 * V(1, 0, 0.6) * ease(T("where") - 0.05, T("where", 2), t), shove)
        ask = ease(T("where", 3), T("where", 3) + 0.25, t) * (1 - ease(T("where", 6, "e"), T("where", 6, "e") + 0.3, t))
        for i, z in ((0, 0.75), (1, -0.75)):
            hands[i] = lerp(hands[i], FSEAT + 0.8 * FDIR + z * FSIDE + V(0, 1.02 + 0.06 * sin(8 * t) * talk, 0), ask)
        doc = ease(T("where", 7), T("where", 8), t) * (1 - ease(T("where", 17, "e"), T("where", 17, "e") + 0.3, t))
        hands[0] = lerp(hands[0], FILEAT + V(-0.2, 0.12 + 0.13 * abs(sin(5.2 * t)), 0.12), doc)
        turn = num(t, (S4, 0.0), (T("lines", 1), 0.0), (T("lines", 2), 0.3), (T("lines", 6), 0.05))
        nod += num(t, (T("lines", 1), 0.0), (T("lines", 2), 0.35), (T("lines", 5), 0.0))
        face = mood(t, [(0, "squint"), (T("forty", 6), "neutral"), (T("forty", 8), "angry"), (T("where", 3), "rage"), (T("where", 7), "angry"), (T("where", 16), "smug"), (T("lines", 2), "surprised"), (T("lines", 6), "smug")])
        if t < T("forty", 5, "e"):                        # ворушить губами без голосу
            base_face = dict(squint=1.0)
            base_face.update(mouthOpen=0.32 * abs(sin(11 * t)) * (0.5 + 0.5 * sin(2.3 * t) ** 2), mouthW=0.6 + 0.15 * sin(7 * t))
            face = base_face
    else:                                                 # читає вголос, багровіє
        nod = num(t, (TAKE, 0.1), (UNFOLD, 0.36), (T("paper", "подавати"), 0.36), (T("paper", "зобов", "e") + 0.2, 0.24), (T("child") - 0.15, 0.0), (T("maybe", 2), 0.0), (T("maybe", 3) + 0.2, 0.3), (T("maybe", "ви"), 0.05), (T("glass"), 0.22), (T("glass", 6), 0.0), (T("doorway"), 0.0), (LEAVE, 0.25))
        turn = num(t, (TAKE, 0.0), (T("maybe"), -0.05), (T("maybe", 2), -0.2), (T("pour"), -0.2), (T("pour", 2), -0.7), (T("pour", 6), -0.45), (PUT, -0.15), (T("glass", 12), -0.25), (MSAY, -0.8), (T("doorway", 3), -0.4))
        if t > T("paper") - 0.1 and t < T("paper", "зобов", "e"):
            turn += 0.05 * sin(1.7 * t)
        face = mood(t, [(0, "smug"), (T("paper", 1), "smug"), (T("paper", "якщо"), "neutral"), (T("paper", "років"), "surprised"), (T("paper", "зменшується"), "shock"), (T("paper", "подавати"), "scared"), (T("voice"), "sad"), (T("voice", 7), "rage"), (T("maybe", 1), "angry"), (T("maybe", "любите"), "neutral"), (T("maybe", "мами"), "sad"), (T("glass", 2), "neutral"), (T("glass", 9), "sad")])
        hot = ease(T("voice", 7), T("voice", 8), t) * (1 - ease(T("maybe", "ви"), T("maybe", "твердили"), t))
        if hot > 0.02:
            from engine.characters.presets import CHANNELS, face as read_face
            face = dict(zip(CHANNELS, read_face(face)))
            face["blush"] = face["blush"] + 2.6 * hot
            face["sweat"] = max(face["sweat"], 0.7 * hot)
        if grip:
            hands = list(grip)
            hands[0] = lerp(hands[0], FSEAT + 0.35 * FDIR + 0.5 * FSIDE + V(0, 0.22, 0), min(1.0, swing_at(t) / 0.7))   # ближча рука не затуляє рядків
        lean = 0.05 + 0.1 * ease(T("child") - 0.1, T("child") + 0.1, t) * (1 - ease(T("maybe"), T("maybe", 1), t)) - 0.05 * ease(T("maybe", 3), T("maybe", 5), t)
    if t >= LEAVE + 0.5:
        f_out.walk(m, t, father, nod=0.22, expression="sad")
        return
    red = ease(T("voice", 6), T("voice", 7) + 0.35, t) * (1 - ease(T("maybe", "ви"), T("maybe", "документами"), t))
    calm = -0.3 * (1 - ease(TAKE - 0.2, TAKE + 0.3, t)) * ease(S3 + 1.2, S3 + 2.0, t)      # обличчя трохи до глядача
    turn = turn + calm
    seat(m, t, BLUSH[round(4 * red)], FSEAT, FYAW, hands=hands, turn=turn, nod=nod, lean=lean, expression=lips(t, face, who="father", power=1.3), **base)
    if T("voice", 7) < t < T("maybe"):                    # пара з вух
        head = V(FSEAT[0], 2.75, FSEAT[2])
        for i in range(8):
            u = (1.3 * t + i / 8) % 1
            for s in (-1, 1):
                m.air.emit(head + s * (0.55 + 0.5 * u) * FSIDE + V(0, 0.25 * u + 0.04 * i, 0), 0.06 + 0.12 * u, 0.5 * (1 - u), 2, i)
        EFFECTS["anger"].draw(m, V(FSEAT[0] + 0.1, 2.9, FSEAT[2]), t - T("voice", 7))


def act_mother(m, t):
    if t < S2:
        m_in.walk(m, t, mother, nod=0.42, turn=-0.05, hands=[None, None], expression="sad")
        return
    if t < S4:
        o, yaw = MSTAND, 1.0
        sick = ease(T("debt", "мати"), T("debt", "хворіє"), t) * (1 - ease(T("debt", "сестра"), T("debt", "дзвонить"), t))
        cough = 0.07 * abs(sin(9 * t)) * sick
        A = rot(yaw)
        clasp = [o + A @ V(x, 1.05, 0.42) for x in (-0.06, 0.08)]
        mouth = o + A @ V(-0.08, 1.95, 0.5)
        clasp[0] = lerp(clasp[0], mouth, sick)
        stand(m, t, mother, o, yaw, hands=clasp, nod=0.36 + cough, lean=0.05 + cough, turn=num(t, (S3, 0), (T("safe", 6), 0), (T("safe", 9), 0.2)), expression=mood(t, [(0, "sad"), (T("safe", 8), "surprised"), (T("count"), "sad")]))
        return
    if t < MUP + 0.45:                                    # сидить під стіною, мовчить
        A = rot(MYAW)
        o = V(MSEAT[0], 0, MSEAT[2])
        lap = [o + A @ V(x, 1.28, 0.5) for x in (-0.12, 0.14)]
        hope = ease(T("maybe", "лікування"), T("maybe", "мами") + 0.3, t) * (1 - ease(T("maybe", "цьому"), T("pour"), t))
        nod = 0.4 - 0.4 * hope - 0.3 * ease(MUP - 0.4, MUP, t)
        nod -= 0.25 * ease(T("paper", "склянку"), T("paper", "води"), t) * (1 - ease(T("voice"), T("voice", 2), t))
        face = mood(t, [(0, "sad"), (T("paper", "склянку"), "surprised"), (T("voice", 1), "sad"), (T("maybe", "мами"), {"sad": 0.6, "tears": 0.8}), (T("pour"), "sad")])
        seat(m, t, mother, MSEAT, MYAW, up=MUP, hands=lap, nod=nod, turn=0.15 + 0.2 * hope, expression=face)
        return
    if t < LEAVE:                                         # крок до сина: «Синку...»
        o, yaw = m_step.at(t)
        A = rot(yaw)
        reach = ease(MSAY - 0.3, MSAY + 0.1, t) * (1 - ease(T("doorway", 1), T("doorway", 3), t))
        low = [o + A @ V(x, 1.05, 0.42) for x in (-0.06, 0.08)]
        low[1] = lerp(low[1], o + A @ V(0.12, 1.62, 0.95), reach)
        face = mood(t, [(0, "sad"), (MSAY - 0.2, {"sad": 0.7, "tears": 0.7}), (T("doorway", 4), "cry")])
        m_step.walk(m, t, mother, hands=low, nod=num(t, (MUP, 0.15), (MSAY - 0.2, -0.14), (T("doorway", 2), -0.14), (T("doorway", 4), 0.4)), expression=lips(t, face, who="mother", power=1.3))
        return
    m_out.walk(m, t, mother, nod=0.42, expression="sad")


# шляхи
f_in = Route([(DX, -6.7), (DX, -5.0), (DX + 0.05, -3.6), (DX + 0.2, -2.0)], start=0.05, pace=1.75, stride=0.8, corner=0.5)
m_in = Route([(DX - 0.05, -10.3), (DX - 0.05, -5.0), (DX + 0.95, -3.4), (DX + 1.45, -2.6)], start=0.6, pace=1.6, stride=0.5, corner=0.5)
f_go = Route([(-4.2, -1.2), (-3.0, -0.6), (-2.0, -0.45), (-1.75, -1.13)], start=S3 - 1.4, pace=2.45, stride=0.62, corner=0.4)
f_out = Route([(-1.75, -1.13), (-1.9, -0.45), (-2.7, -0.45), (-4.3, -1.6), (DX, -3.4), (DX, -9.0)], start=LEAVE + 0.5, pace=2.7, stride=0.85, corner=0.7)
m_step = Route([(-3.15, -2.6), (-2.4, -2.85), (-1.5, -2.8)], start=MUP + 0.4, pace=3.2, stride=0.42, corner=0.3)
m_out = Route([(-1.6, -2.8), (-3.0, -3.0), (DX, -3.9), (DX, -9.0)], start=LEAVE, pace=2.9, stride=0.62, corner=0.6)
SBEHIND, SCOOL, SSERVE = V(0.85, 0, -2.6), V(-1.08, 0, -3.42), V(-0.28, 0, -2.62)
s_safe = Route([(2.17, -1.27), (2.2, -2.3), (3.05, -2.62)], start=UPSON + 0.5, pace=2.8, stride=0.5, corner=0.35)
s_back = Route([(3.0, -2.62), (0.9, -2.6)], start=GRAB + 0.05, pace=3.4, stride=0.7, corner=0.3)
s_cool = Route([(0.85, -2.6), (0.0, -3.1), (-1.0, -3.42)], start=T("maybe", "цьому") + 0.1, pace=3.3, stride=0.6, corner=0.4)
s_serve = Route([(-1.08, -3.42), (-0.9, -2.95), (-0.3, -2.62)], start=POUR[1] - 0.05, pace=2.7, stride=0.42, corner=0.3)


def act_son(m, t):
    yaw0 = -0.62
    if t < UPSON + 0.45:                                  # за столом: спокійний
        look = T("sat", 4)
        A = rot(SYAW)
        o = V(SSEAT[0], 0, SSEAT[2])
        fold = [o + A @ V(x, 1.72, 0.92) for x in (-0.12, 0.14)]
        face = mood(t, [(0, "neutral"), (S1 + 1.2, "surprised"), (look, "neutral"), (T("debt", 2), "surprised"), (T("debt", "мати"), "neutral"), (T("debt", "будеш"), "squint"), (T("debt", "обов"), "neutral")])
        seat(m, t, son, SSEAT, SYAW, up=UPSON, hands=fold, lean=0.04, nod=0.02, turn=num(t, (S3, -0.1), (T("debt", "мати"), -0.1), (T("debt", "хворіє"), -0.35), (T("debt", "будеш"), -0.1)), expression=face)
        return
    if t < GRAB + 0.05:                                   # до сейфа
        o, yaw = s_safe.at(t)
        there = SAFE + V(-0.55, 1.45, 0.95)
        reach = ease(ATSAFE - 0.1, OPEN - 0.1, t)
        rest = o + rot(yaw) @ V(0.42, 1.2, 0.2)
        s_safe.walk(m, t, son, hands=[None, lerp(rest, there, reach)], turn=0.2, expression="neutral")
        if t > GRAB - 0.2:
            envelope(m, there + V(0, 0, 0.1), rot(0.6), 0.85)
        return
    if t < S4 and t < s_back.end:                         # з конвертом до столу
        o, yaw = s_back.at(t)
        c = o + rot(yaw) @ V(0, 1.6, 0.66)
        envelope(m, c, rot(yaw), 0.85)
        s_back.walk(m, t, son, hands=[c + rot(yaw) @ V(-0.36, 0, 0), c + rot(yaw) @ V(0.36, 0, 0)], expression="neutral")
        return
    if t < S4:                                            # висипає гроші
        u = ease(DUMP[0] - 0.15, DUMP[0] + 0.15, t)
        out = ease(DUMP[1] - 0.1, DUMP[1] + 0.35, t)
        c = V(0.25, 2.5 + 0.05 * sin(18 * t) * u * (1 - out), -1.75)
        R = rot(yaw0) @ roll(2.6 * u)
        if out < 1:
            envelope(m, c + V(0, -0.1 * out, 0), R, 0.85, full=1 - ease(DUMP[0], DUMP[1], t))
        lay = [SBEHIND + rot(yaw0) @ V(-0.38, 1.62, 0.62), SBEHIND + rot(yaw0) @ V(0.38, 1.62, 0.62)]
        hands = [lerp(c + V(-0.35, 0.12, 0), lay[0], out), lerp(c + V(0.38, 0.12, 0), lay[1], out)]
        face = mood(t, [(0, "neutral"), (T("count") - 0.2, "smug")])
        stand(m, t, son, SBEHIND, yaw0, was=-pi / 2, at=s_back.end - 0.02, long=0.3, hands=hands, lean=0.1 + 0.05 * out, nod=0.12 * out, turn=-0.12, expression=lips(t, face, who="hero", power=1.2))
        return
    if t < s_cool.start:                                  # чекає, відповідає
        A = rot(yaw0)
        cross = [SBEHIND + A @ V(0.2, 1.75, 0.4), SBEHIND + A @ V(-0.2, 1.68, 0.42)]
        lay = [SBEHIND + A @ V(-0.4, 1.63, 0.6), SBEHIND + A @ V(0.4, 1.63, 0.6)]
        w = max(ease(a, a + 0.3, t) * (1 - ease(b, b + 0.35, t)) for a, b in ((T("lines") - 0.2, T("unfold")), (T("maybe") - 0.3, T("maybe", "цьому"))))
        hands = [lerp(a, b, w) for a, b in zip(cross, lay)]
        show = ease(T("lines", 2) - 0.25, T("lines", 2) + 0.05, t) * (1 - ease(T("lines", 5, "e"), T("lines", 5, "e") + 0.35, t))
        hands[0] = lerp(hands[0], FILEAT + V(0.35, 0.22 + 0.05 * sin(9 * t), -0.25), show)
        sign = ease(T("maybe", 2) - 0.1, T("maybe", 2) + 0.2, t) * (1 - ease(T("maybe", "ви"), T("maybe", "ви") + 0.4, t))
        hands[0] = lerp(hands[0], SBEHIND + A @ V(-0.5, 1.85 + 0.05 * sin(8 * t), 0.95), sign)
        life = ease(T("maybe", "про"), T("maybe", "склянку"), t) * (1 - ease(T("maybe", "на", "e"), T("maybe", "лікування"), t))
        hands[1] = lerp(hands[1], SBEHIND + A @ V(0.55, 1.85 + 0.07 * sin(6 * t), 0.7), life)
        heart = ease(T("maybe", "на"), T("maybe", "лікування"), t) * (1 - ease(T("maybe", 27), T("maybe", "цьому"), t))
        hands[1] = lerp(hands[1], SBEHIND + A @ V(0.02, 1.82, 0.42), heart)
        turn = num(t, (S4, -0.15), (T("maybe", "на"), -0.15), (T("maybe", "лікування"), -0.5), (T("maybe", 27), -0.5), (T("maybe", "цьому"), -0.12))
        face = mood(t, [(0, "neutral"), (T("where", 3), "squint"), (T("lines") - 0.1, "neutral"), (T("lines", 6), "smug"), (T("paper", 2), "neutral"), (T("paper", "зменшується"), "smug"), (T("voice"), "neutral"), (T("maybe", "лікування"), {"sad": 0.45}), (T("maybe", 27), "determined")])
        nods = 0.1 * sin(8 * (t - T("lines", 6))) * (T("lines", 6) < t < T("lines", 7, "e"))
        stand(m, t, son, SBEHIND, yaw0, hands=hands, lean=0.03 + 0.12 * w, nod=0.04 + 0.08 * w + nods, turn=turn, expression=lips(t, face, who="hero", power=1.2))
        return
    if t < PUT + 0.35:                                    # наливає води й несе
        if t < s_cool.end + 0.02 and t < POUR[0] + 0.25:
            s_cool.walk(m, t, son, expression="neutral")
            return
        tap = COOLER + V(-0.13, 1.08, 0.46)
        if t < s_serve.start:
            u = ease(s_cool.end, s_cool.end + 0.25, t)
            level = ease(POUR[0] + 0.3, POUR[1] - 0.2, t)
            A = rot(-2.0)
            water(m, tap, level)
            stand(m, t, son, SCOOL, -1.95, was=s_cool.at(s_cool.end)[1], at=s_cool.end - 0.05, long=0.3, hands=[SCOOL + A @ V(-0.36, 1.1, 0.2), tap + V(0.17, 0.2, 0.05)], nod=0.22, turn=0.0, lean=0.08, expression="neutral")
            return
        o, yaw = s_serve.at(t)
        held = o + rot(yaw) @ V(0.18, 1.62, 0.62)
        p = way(t, (s_serve.start, tap), (s_serve.start + 0.3, held)) if t < s_serve.start + 0.3 else lerp(held, GLASSAT, ease(PUT - 0.5, PUT, t))
        water(m, p, 1.0)
        s_serve.walk(m, t, son, hands=[None, p + V(0.16, 0.2, -0.05)], nod=0.12, expression="neutral")
        return
    if t < S5:                                            # біля склянки; «більше не приходьте»; тиша
        water(m, GLASSAT, 1.0)
        o, was = s_serve.at(t)
        yaw = num(t, (PUT + 0.35, -0.5), (T("free"), -0.5), (T("free", 2) + 0.4, 0.12))
        A = rot(yaw)
        away = ease(LEAVE, LEAVE + 0.6, t)
        lay = [o + A @ V(-0.44, 1.2, 0.18), o + A @ V(0.44, 1.2, 0.18)]
        push = GLASSAT + V(0.16, 0.16, -0.1)
        hands = [lay[0], lerp(push, lay[1], ease(T("glass", 3), T("glass", 4) + 0.2, t))]
        give = ease(T("glass", 8), T("glass", 9), t) * (1 - ease(T("glass", 11), T("glass", 11) + 0.4, t))
        hands[0] = lerp(hands[0], o + A @ V(-0.42, 1.65, 0.72), give)
        stop = ease(T("glass", 11), T("glass", 11) + 0.25, t) * (1 - ease(T("glass", 13, "e") + 0.1, T("glass", 13, "e") + 0.6, t))
        hands[0] = lerp(hands[0], o + A @ V(-0.3, 1.95, 0.85), stop)
        breath = ease(T("free", 3), T("free", 5), t) * (1 - ease(T("free", 7), T("free", 9), t))
        turn = num(t, (PUT, -0.1), (MSAY, -0.1), (MSAY + 0.35, -0.55), (T("doorway", 1), -0.55), (T("doorway", 2), 0.3), (T("free"), 0.3), (T("free", 1), -0.6), (T("free", 3), -0.1), (T("free", 8), 0.05))
        face = mood(t, [(0, "neutral"), (T("glass", 5), "smile"), (T("glass", 11), "determined"), (MSAY + 0.2, {"sad": 0.6}), (T("doorway", 3), {"sad": 0.35, "gazeY": 0.3}), (T("free", 2), "neutral"), (T("free", 8), "smile")])
        stand(m, t, son, o, yaw, was=was if t < T("free") else yaw if t < T("free", 2) + 0.42 else None, at=PUT + 0.35 if t < T("free") else T("free", 2) + 0.02, long=0.4, hands=hands, nod=0.05 - 0.2 * breath, lean=-0.05 * breath, bob=0.03 * breath, turn=turn, expression=lips(t, face, who="hero", power=1.2))
        return


def office_scene(m, t):
    k = Kit(m)
    name = "day" if t < S4 else "eve" if t < S5 else "dawn"
    skyline(m, V(WX, WY, BACK - 0.02), WW, WH, name)
    going = ease(0.0, 0.3, t + 0.22) if t < S3 else num(t, (S3, 0.0), (LEAVE + 0.9, 0.0), (LEAVE + 1.4, 1.0)) if t < S5 else 0.0
    if S2 > t > T("mum", 6):
        going = 1.0
    office_door(m, V(DX, 0, BACK), going)
    flow = ease(POUR[0] + 0.1, POUR[0] + 0.3, t) * (1 - ease(POUR[1] - 0.25, POUR[1] - 0.1, t))
    cooler(m, COOLER, 0.0, t, flow)
    opened = ease(OPEN - 0.05, OPEN + 0.35, t) * (1 - ease(GRAB + 0.4, GRAB + 0.9, t))
    P.safe(m, SAFE, 0.0, colour="#4f6a70", open=0.72 * opened, gold=False)
    if t < GRAB - 0.2:
        envelope(m, SAFE + V(-0.3, 1.55, 0.35), eye3, 0.8)
    # годинник: у «сорок хвилин» стрілки біжать
    hour = 11.2 if t < S4 else 16.35 + 0.667 * ease(S4 + 0.1, COUNT[1], t) if t < S5 else 9.1
    P.clock(m, V(-2.55, 5.5, BACK + 0.02), hour=hour, r=0.52, colour="#26343a")
    # хто встає, той відсуває свій стілець
    back = 1 - ease(T("sat", 1) - 0.05, T("sat", 1) + 0.4, t) + ease(LEAVE, LEAVE + 0.4, t) if t > S2 else 0.0
    guest_chair(m, V(FSEAT[0], 0, FSEAT[2]) - 0.55 * back * FDIR, FYAW)
    if t > S2:
        guest_chair(m, V(MSEAT[0], 0, MSEAT[2]) + V(0, 0, 0.5) * ease(MUP + 0.1, MUP + 0.5, t), MYAW, "#6f8f86")
    if t < S5:
        P.office_chair(m, V(SSEAT[0], 0, SSEAT[2]) + V(0.1, 0, 1.2) * ease(UPSON, UPSON + 0.42, t), SYAW, colour="#7a3a2c")
    if t >= S5:
        water(m, GLASSAT, 1.0)
        hang(m, t)
        return
    if S3 < t < T("debt"):                               # погляд бухгалтера: ціна на кожній речі
        for i, (p, text, a) in enumerate(((V(1.35, 2.75, -1.75), "$90", 0.0), (V(4.0, 2.65, -2.85), "$2 400", 0.35), (V(0.55, 4.15, -4.1), "$3 100", 0.7), (V(-2.0, 3.5, -3.5), "$350", 1.05))):
            a += T("sat", 4)
            tag(m, p, text, ease(a, a + 0.16, t) * (1.14 - 0.14 * ease(a + 0.16, a + 0.3, t)) * (1 - ease(T("sat", 10), T("sat", 10) + 0.2, t)))
    money(m, t)
    act_father(m, t)
    act_mother(m, t)
    if t > S2:
        act_son(m, t)


def hang(m, t):
    """Свою розписку він вішає в рамку над сейфом."""
    put = T("frame", 4) + 0.35
    u = ease(S5, put, t)
    c = lerp(FRAMEAT + V(-1.05, -0.85, 0.95), FRAMEAT, u)
    tip = num(t, (S5, 0.12), (put, 0.09), (T("frame", 7), 0.09), (T("frame", 7) + 0.35, -0.04), (T("frame", 7) + 0.6, 0.0))
    k = Kit(m, c, R=roll(tip))
    w, h = 1.16, 1.58
    k.box(0, 0, 0, w, h, 0.06, "#26343a")
    k.box(0, 0, 0.03, w - 0.06, h - 0.06, 0.03, "#efe2c4")
    rozpyska(m, k.at(0, 0, 0.055), roll(tip), 0.86)
    for x in (-1, 1):
        k.box(x * w / 2, 0, 0.05, 0.11, h + 0.11, 0.12, GOLD, SHINY)
        k.box(x * (w / 2 - 0.04), 0, 0.1, 0.03, h, 0.05, shade(GOLD, 0.35), SHINY)
    for y in (-1, 1):
        k.box(0, y * h / 2, 0.05, w + 0.11, 0.11, 0.12, GOLD, SHINY)
        k.box(0, y * (h / 2 - 0.04), 0.1, w, 0.03, 0.05, shade(GOLD, 0.35), SHINY)
        for x in (-1, 1):
            k.ball(x * w / 2, y * h / 2, 0.12, 0.085, shade(GOLD, 0.2), SHINY, n=13, rows=9)
    o = V(2.62, 0, -2.85)
    free = ease(T("frame", 7) + 0.4, T("frame", 7) + 0.8, t)
    yaw = num(t, (S5, 2.35), (T("frame", 7) + 0.4, 2.35), (T("frame", 8) + 0.5, 0.35))
    A = rot(yaw)
    grab = [k.at(-w / 2, -h * 0.36, 0.12), k.at(-w * 0.18, -h / 2, 0.14)]
    rest = [o + A @ V(-0.18, 1.72, 0.42), o + A @ V(0.2, 1.68, 0.44)]
    hands = [lerp(grab[1], rest[0], free), lerp(grab[0], rest[1], free)]
    face = mood(t, [(0, "neutral"), (T("frame", 7), "smile"), (T("frame", 11), "smug"), (T("frame", 13), "happy")])
    b = 1 - ease(0, 0.4, abs(yaw - 2.35)) if yaw != 0.35 else 0
    turning = T("frame", 7) + 0.35 < t < T("frame", 8) + 0.55
    pose(m, t, son, o, yaw, feet=quiet_feet(o, yaw, son, not turning), hands=hands, nod=-0.2 * (1 - free), turn=num(t, (S5, 0.2), (T("frame", 7), 0.2), (T("frame", 8) + 0.5, 0.0), (T("frame", 13), 0.0), (T("frame", 14), 0.5)), expression=face)


def tv_scene(m, t):
    k = Kit(m, TV)
    s = k.sub(0, SY, 0)
    cut = T("news", 7) + 0.15
    # стрічка: ціла, потім дві половинки падають
    a, b, y, z = -1.85, 1.95, 1.3, -2.75
    if t < cut:
        q = [(lerp(a, b, u), y - 0.14 * sin(pi * u), z + 0.02) for u in np.linspace(0, 1, 17)]
        k_ = np.array([[(x, yy + 0.09, zz) for x, yy, zz in q], [(x, yy - 0.09, zz) for x, yy, zz in q]])
        s.sheet(k_, RED, CLOTH)
        s.ball(0.05, y - 0.14, z + 0.05, (0.2, 0.13, 0.06), shade(RED, 0.15), CLOTH, n=13, rows=9)
    else:
        f = min(1.0, (t - cut) / 0.4) ** 2
        for x, d in ((a, 1), (b, -1)):
            q = [(x + d * 1.85 * u * cos(1.35 * f), y - 1.85 * u * sin(1.35 * f), z + 0.02) for u in np.linspace(0, 1, 9)]
            s.sheet(np.array([[(p, r + 0.09, zz) for p, r, zz in q], [(p, r - 0.09, zz) for p, r, zz in q]]), RED, CLOTH)
    o = s.at(0.05, 0, -3.65)
    snip = V(TV[0] + 0.05, SY + 1.3, -2.75)
    up_ = ease(cut + 0.1, cut + 0.5, t)
    hand = lerp(snip + V(0.42, 0.34, 0.0), o + V(0.75, 2.75 + 0.08 * sin(10 * t), 0.3), up_)
    q = Kit(m, hand, s=0.75, R=roll(2.3 * (1 - up_) - 0.4 * up_))              # великі ножиці
    op = 0.35 * abs(sin(7 * (t - S2))) if t < cut else 0.12
    for d in (-1, 1):
        g = q.sub(0, 0, 0.06, R=roll(d * op))
        g.box(0, 0.36, 0, 0.09, 0.7, 0.03, "#e6e9f0", SHINY)
        g.path([(0.11 * d + 0.1 * cos(c), -0.15 + 0.12 * sin(c), 0) for c in np.linspace(0, 2 * pi, 17)], 0.03, GOLD, SHINY, n=7)
    pose(m, t, son, o, 0.0, feet=quiet_feet(o, 0, son), hands=[o + V(-0.5, 1.15 + 1.45 * up_, 0.25), hand], turn=0.12 * sin(1.5 * t), nod=-0.05, expression=mood(t, [(0, "smile"), (cut, "joy")]), id="son-news")
    r = s.at(-1.45, 0, -2.1)
    mic = r + V(0.55, 1.75, 0.45)
    P.microphone(m, mic, 0.3, 1.0, colour="#c2456a")
    pose(m, t, reporter, r, 0.35, feet=quiet_feet(r, 0.35, reporter), hands=[None, mic + V(0, -0.1, 0)], turn=0.15 * sin(2 * t), nod=0.05 * sin(6 * t), expression={"happy": 0.7, "mouthOpen": 0.4 + 0.4 * abs(sin(9 * t))})
    rc = s.at(1.6, 0, -4.35)
    act(m, t, rashid, "clap", rc, -0.2, expression="joy", id="rashid-news")
    if t > cut:
        EFFECTS["confetti"].draw(m, s.at(0.1, 0.05, -4.3), t - cut, area=1.6, height=4.6, n=110)
    # екранна графіка новин виїжджає знизу
    pop = ease(T("news", 4) + 0.1, T("news", 4) + 0.45, t)
    if pop > 0.02:
        y = TY - 0.75 * (1 - pop)
        k.box(-0.3, y + 0.6, -0.1, 2.5, 0.28, 0.03, RED, GLOW)
        k.label(-0.3, y + 0.6, -0.08, 2.35, 0.25, "МІСЦЕВІ НОВИНИ", RED)
        k.box(0.05, y + 0.27, -0.1, 3.2, 0.32, 0.03, "#fbf6ea", GLOW)
        k.label(0.05, y + 0.27, -0.08, 3.05, 0.28, "6-Й РЕСТОРАН", "#fbf6ea")
    # батьки на дивані, спиною до нас
    see = T("news", 5) + 0.1
    fp, mp = k.at(-0.92, 0.95, 4.95), k.at(1.0, 0.98, 4.85)
    lean = 0.28 * ease(see, see + 0.35, t)
    point = ease(T("news", 7), T("news", 8), t)
    fo = V(fp[0], 0, fp[2])
    tip = [fo + rot(pi) @ V(x, 1.3, 0.6) for x in (-0.35, 0.3)]
    tip[0] = lerp(tip[0], fo + rot(pi) @ V(-0.5, 2.15, 1.05), point)
    sit(m, t, father, fp, pi, hands=tip, lean=lean, turn=num(t, (S2, 0), (T("news", 9), 0.0), (T("news", 9) + 0.4, 0.75)), expression=mood(t, [(0, "surprised"), (T("news", 8), "smug")]), id="father-tv")
    mo = V(mp[0], 0, mp[2])
    sit(m, t, mother, mp, pi, hands=[mo + rot(pi) @ V(x, 1.1, 0.5) for x in (-0.1, 0.12)], nod=num(t, (S2, 0.0), (T("news", 9), 0.0), (T("news", 9) + 0.5, 0.3)), turn=-0.1, expression="surprised", id="mother-tv")


GO = T("rashid", "називає") - 0.42                               # камера минає перегородку


def rashid_scene(m, t):
    k = Kit(m, KR)
    # минуле: швабра й ліжко
    ro, yo = k.at(-3.35, 0, 0.0), k.at(-1.95, 0, 0.1)
    if t < GO + 0.8:
        give = ease(S6 + 0.6, T("rashid", "швабру") + 0.1, t)
        bed = ease(T("rashid", "швабру", "e"), T("rashid", "ліжко") + 0.15, t)
        a = lerp(k.at(-2.8, 0.0, 0.8), k.at(-2.6, 0.0, 0.76), give)
        b = a + V(0.04 - 0.04 * give, 1.98, -0.05)
        mop(m, a, b)
        hold = lambda u: lerp(a, b, u)
        rh = [lerp(ro + V(-0.4, 1.2, 0.35), ro + rot(0.62) @ V(-0.4, 1.35, 0.95), bed), lerp(hold(0.62), ro + V(0.45, 1.25, 0.4), ease(T("rashid", "швабру"), T("rashid", "швабру", "e"), t))]
        pose(m, t, rashid, ro, 0.62, feet=quiet_feet(ro, 0.62, rashid), hands=rh, turn=num(t, (S6, 0.3), (T("rashid", "швабру"), 0.3), (T("rashid", "ліжко") + 0.1, -0.3)), nod=0.06 + 0.2 * bed, expression=mood(t, [(0, "happy")]), id="rashid-then")
        yh = [lerp(yo + V(-0.42, 1.0, 0.25), hold(0.45), ease(T("rashid", "дав"), T("rashid", "швабру"), t)), lerp(yo + V(0.4, 1.0, 0.2), hold(0.55), ease(T("rashid", "швабру"), T("rashid", "швабру", "e"), t))]
        pose(m, t, young, yo, -0.62, feet=quiet_feet(yo, -0.62, young), hands=yh, turn=num(t, (S6, -0.25), (T("rashid", "ліжко"), -0.25), (T("rashid", "називає"), -0.6)), nod=num(t, (S6, 0.25), (T("rashid", "дав"), -0.1)), expression=mood(t, [(0, "sad"), (T("rashid", "дав"), "surprised"), (T("rashid", "швабру"), "smile")]))
    if t < GO - 0.5:
        return
    # сьогодні: чай за столом для своїх
    top = TABLE + V(0, 1.6, 0)
    P.borscht(m, top + V(-0.3, 0.02, 0.28), s=0.95)
    P.bread(m, top + V(0.12, 0.02, -0.38), 0.5, 0.8)
    water(m, top + V(0.42, 0.01, 0.3), 1.0, 0.95)
    sp, rp = k.at(2.0, 0.95, -0.35), k.at(3.18, 0, -0.95)
    hug = ease(T("rashid", "називає"), T("rashid", "сином"), t)
    pay = ease(T("rashid", "і"), T("rashid", "жодного") + 0.1, t)
    no = ease(T("rashid", "не"), T("rashid", "виставив"), t)
    joy = ease(T("rashid", "рахунок"), T("rashid", "рахунок", "e"), t)
    syaw = 0.75
    so = V(sp[0], 0, sp[2])
    A = rot(syaw)
    purse = so + A @ V(0.1, 1.78, 0.85)
    if pay > 0.05 and joy < 1:
        q = Kit(m, purse + V(0, 0.06, 0.05) + V(0, -0.5 * joy, 0), R=rot(0.2) @ tilt(-0.5), s=max(0.05, pay))
        q.soft(0, 0, 0, 0.46, 0.3, 0.09, "#6b3a26", e=0.3, n=17, rows=9)
        q.box(0, 0.17, 0, 0.36, 0.1, 0.02, GREEN)
        q.ball(0.16, 0, 0.05, 0.025, GOLD, SHINY, n=8, rows=6)
    sh = [lerp(so + A @ V(-0.35, 1.68, 0.62), purse + V(-0.22, 0, 0), pay * (1 - joy)), lerp(so + A @ V(0.38, 1.68, 0.68), purse + V(0.22, 0.02, 0), pay * (1 - joy))]
    sit(m, t, son, sp, syaw, hands=sh, turn=num(t, (GO, 0.2), (T("rashid", "жодного"), 0.2), (T("rashid", "не"), 0.45), (T("rashid", "рахунок"), 0.35)), nod=-0.08 - 0.05 * joy, expression=mood(t, [(0, "smile"), (T("rashid", "і"), "smile"), (T("rashid", "виставив"), "surprised"), (T("rashid", "рахунок"), "laugh")]), id="son-now")
    B = rot(-0.45)
    rh = [lerp(rp + B @ V(-0.45, 1.3, 0.35), so + V(0.18, 2.12, -0.2), hug), rp + B @ V(0.5, 1.25, 0.35)]
    rh[1] = lerp(rh[1], rp + B @ V(0.3 + 0.16 * sin(11 * t) * no, 1.95, 0.85), no * (1 - joy))
    rh[1] = lerp(rh[1], rp + B @ V(0.12, 1.72, 0.45), joy)
    pose(m, t, rashid, rp, -0.45, feet=quiet_feet(rp, -0.45, rashid), hands=rh, turn=num(t, (GO, -0.35), (T("rashid", "не"), -0.35), (T("rashid", "не") + 0.2, -0.2)) + 0.2 * sin(10 * t) * no * (1 - joy), nod=0.08, expression=mood(t, [(0, "happy"), (T("rashid", "не"), "smile"), (T("rashid", "рахунок"), "laugh")]), id="rashid-now")
    for i in range(3):
        u = (0.5 * t + i / 3) % 1
        m.air.emit(top + V(-0.3 + 0.05 * sin(3 * t + i), 0.35 + 0.45 * u, 0.28), 0.09, 0.28 * (1 - u), 2, i)
    z = ease(T("rashid", "виставив"), T("rashid", "рахунок"), t)              # на дошці крейдою: нуль
    if z > 0.02:
        a = np.linspace(0, 2 * pi * z, 33) + 0.4
        k.path([(2.65 + 0.17 * cos(q), 3.98 + 0.24 * sin(q), -2.86) for q in a], 0.03, "#fdfbf0", n=7)


def animate(m, t):
    name = m.shot if isinstance(m.shot, str) else m.shot.name
    t = max(t, dict(zip(NAMES, CUTS))[name])
    dict(tv=tv_scene, rashid=rashid_scene).get(name, office_scene)(m, t)


# ---------- камера ----------
def look(t, eye, aim, fov=44.0, bank=0.0):
    """План: звідки й куди. Числа для plans(): камера тримає план, повільно наближаючись, і перелітає до наступного."""
    e, a = np.asarray(eye, float), np.asarray(aim, float)
    d = e - a
    return (t, dict(side=float(np.degrees(np.arctan2(d[0], d[2]))), dist=float(np.hypot(d[0], d[2])), eye=float(e[1]), look=float(a[1]), fov=fov, bank=bank, slide=0.0), (a[0], 0, a[2]))


def run(start, *rows, **kw):
    return plans(start, [look(*r) for r in rows], **kw)


SHEET, SR = sheet_pose(0.85)


def page(y, d):
    """Очі камери навпроти рядка аркуша на висоті y (у частках аркуша), на відстані d."""
    p = SHEET + 0.72 * y * SR[:, 1]
    return p + d * SR[:, 2], p


FHEAD = V(FSEAT[0] + 0.05, 2.55, FSEAT[2])
NAMES = ["enter", "tv", "talk", "evening", "frame", "rashid"]

shots = [
    Shot("enter", S1, run(S1,
        (S1, (-3.6, 1.7, 1.9), (DX + 0.1, 2.25, -4.0), 50),
        (T("door", 6), (-3.5, 2.45, 2.1), (DX + 0.15, 2.1, -2.6), 44),
        (T("door", 12), (-3.9, 2.3, 1.0), (DX + 0.18, 1.95, -2.1), 38),
        (T("mum", 1), (-1.9, 2.2, 1.0), (DX + 0.95, 1.65, -3.2), 42),
        (T("mum", 4), (-2.5, 1.75, 0.7), (DX + 1.4, 1.62, -2.7), 36),
    ), light="office_day", shadow=((-3, 0, -2), 12), sd=0.2),
    Shot("tv", S2, [(t, tuple(TV + V(*e)), tuple(TV + V(*a)), f) for t, e, a, f in (
        (S2 - 0.3, (0.15, 2.95, 2.5), (0.05, 2.65, -3), 52),
        (T("news", 2), (0.1, 3.0, 3.4), (0.05, 2.7, -3), 52),
        (T("news", 5), (0.1, 3.5, 7.0), (0.05, 2.75, -1.0), 51),
        (T("news", 7), (0.2, 4.3, 10.2), (0.05, 2.75, 0), 50),
        (S3 + 0.5, (0.3, 4.25, 10.6), (0.05, 2.75, 0), 49))],
        light="office_day", shadow=(tuple(TV + V(0, 0, 0)), 13), sd=0.3),
    Shot("talk", S3, run(S3,
        (S3, (0.6, 2.7, 6.2), (-1.0, 1.9, -1.4), 46),
        (T("sat", 4) + 0.1, (1.15, 3.0, 7.4), (0.55, 2.35, -2.4), 50),
        (T("sat", 9) + 0.2, (0.35, 2.5, 5.6), (-1.1, 2.0, -1.3), 42),
        (T("debt", 1), (0.5, 2.55, 3.3), (-1.35, 2.2, -1.25), 40),
        (T("debt", 4), (1.35, 2.7, 3.4), (-1.2, 2.2, -1.25), 42),
        (T("debt", "мати") + 0.05, (-1.6, 2.1, 3.0), (-3.05, 1.7, -1.55), 38),
        (T("debt", "дзвонить") - 0.1, (0.7, 2.35, 2.2), (-1.55, 2.3, -1.25), 40),
        (T("debt", "це"), (0.55, 2.55, 3.6), (2.35, 2.25, -1.5), 38),
        (ATSAFE + 0.15, (5.3, 2.75, 1.7), (3.35, 1.95, -3.1), 44),
        (T("safe", 8) + 0.1, (1.1, 3.05, 4.4), (0.1, 2.0, -1.8), 44),
        (T("count") - 0.05, (0.35, 2.5, 2.4), (0.75, 2.45, -2.6), 42),
    ), light="office_day", shadow=((0, 0, -1), 11), sd=0.2),
    Shot("evening", S4, run(S4,
        (S4, (0.35, 3.0, 5.4), (-1.45, 2.75, -1.7), 50),
        (T("forty", 6) + 0.2, (0.9, 2.45, 2.7), (-1.45, 2.25, -1.25), 40),
        (T("where", 7), (1.0, 2.9, 4.0), (-1.0, 2.05, -1.25), 42),
        (T("lines", 1) - 0.1, (-0.2, 2.6, 3.6), (0.35, 2.15, -2.1), 42),
        (T("lines", 6), (0.0, 2.6, 1.7), (0.72, 2.55, -2.6), 40),
        (T("unfold", 1), (0.55, 2.6, 3.0), (-1.3, 2.15, -1.2), 42),
        (T("paper", 2), (0.0, 2.25, 1.75), (-1.6, 2.3, -1.25), 42),
        (T("paper", "якщо") + 0.1, *page(-0.3, 1.45), 66),
        (T("paper", "а") + 0.05, (-0.1, 2.3, 1.5), (-1.6, 2.35, -1.25), 40),
        (T("paper", "$187") + 0.1, *page(-0.33, 1.4), 65),
        (T("paper", "подавати") + 0.35, (0.3, 2.5, 2.7), (0.75, 2.4, -2.5), 42),
        (T("paper", "ніхто"), (-0.1, 2.3, 1.5), (-1.6, 2.35, -1.25), 40),
        (T("voice", 3) + 0.15, *page(-0.6, 1.2), 62),
        (T("voice", 8) + 0.2, (-0.25, 2.35, 1.35), (-1.6, 2.5, -1.25), 42),
        (T("maybe") - 0.05, (0.2, 2.65, 3.0), (-0.3, 2.3, -2.0), 46),
        (T("maybe", 3), (-0.15, 2.6, 1.6), (0.65, 2.45, -2.6), 42),
        (T("maybe", "про"), (0.95, 2.85, 3.9), (-0.3, 2.1, -1.9), 46),
        (T("maybe", "лікування"), (-1.6, 2.2, 1.6), (-3.35, 2.0, -2.7), 38),
        (T("maybe", 27) + 0.1, (-0.3, 2.6, 1.7), (0.65, 2.45, -2.6), 40),
        (T("pour", 2), (0.55, 2.55, 0.9), (-1.6, 2.0, -3.7), 44),
        (T("pour", 7) + 0.3, (0.35, 2.75, 2.7), (-0.75, 2.05, -1.7), 44),
        (T("glass", 3), (0.45, 2.15, 0.95), (-0.7, 1.95, -1.65), 40),
        (T("glass", 8), (-0.95, 2.55, 1.5), (-0.25, 2.45, -2.6), 42),
        (T("whisper") + 0.3, (0.15, 2.45, 0.45), (-1.32, 1.95, -2.8), 42),
        (T("doorway") + 0.1, (-0.75, 2.55, 1.15), (-0.2, 2.5, -2.6), 42),
        (T("free") - 0.1, (0.9, 2.9, 5.6), (-2.6, 2.0, -3.0), 48),
        (T("free", 4), (-0.15, 2.6, 2.7), (-0.2, 2.35, -2.6), 42),
    ), light="office_eve", shadow=((0, 0, -1), 11), sd=0.2),
    Shot("frame", S5, run(S5,
        (S5, (1.9, 2.75, 2.1), (3.2, 2.85, -3.6), 46),
        (T("frame", 7) + 0.4, (2.9, 3.05, 0.6), (3.45, 3.0, -3.8), 46),
        (T("frame", 10), (2.35, 2.9, 1.8), (3.25, 2.85, -3.5), 46),
    ), light="office_dawn", shadow=((2, 0, -2), 10), sd=0.25),
    Shot("rashid", S6, [(t, tuple(KR + V(*e)), tuple(KR + V(*a)), f) for t, e, a, f in (
        (S6 - 0.4, (-2.5, 2.7, 7.6), (-2.7, 1.75, -0.4), 47),
        (T("rashid", 4), (-2.5, 2.75, 7.2), (-2.72, 1.7, -0.4), 47),
        (T("rashid", "ліжко") + 0.15, (-2.45, 2.85, 6.9), (-2.72, 1.55, -0.2), 47),
        (GO + 0.45, (-0.2, 2.6, 6.4), (-0.1, 1.8, -0.4), 46),
        (T("rashid", "мене"), (1.9, 2.45, 5.6), (2.35, 1.95, -0.4), 46),
        (T("rashid", "сином"), (2.5, 2.45, 5.2), (2.62, 2.0, -0.5), 45),
        (T("rashid", "не"), (2.7, 2.45, 4.9), (2.72, 2.1, -0.6), 45),
        (T("rashid", "рахунок"), (2.75, 2.5, 5.0), (2.78, 2.25, -0.7), 45),
        (LENGTH + 0.3, (2.8, 2.65, 5.7), (2.85, 2.35, -0.8), 45))],
        light="memory", shadow=(tuple(KR), 11), sd=0.3),
]

scene = Scene(length=LENGTH, fps=30, shots=shots, world=world, animate=animate, cast=CAST, cues=(), music=0, max_cuts=7)

# мить кожного шва знайшов seams.py: перший кадр, на якому поза стрибала
SEAMS.update({name: [(f - 1) / 30 + 0.0003 for f in frames] for name, frames in {
    "Артем": (1169, 1235, 1253, 3227, 3255, 3286, 3343),
    "Батько": (557, 570, 702, 2006, 2946, 3735, 3750),
    "Мама": (3540, 3553, 3735),
}.items()})
