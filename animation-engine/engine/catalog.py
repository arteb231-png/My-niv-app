"""Contact sheets of everything ready-made: python -m engine catalog [cast moves effects street kitchen piano ...] --out out/catalog"""

import cv2 as cv
import numpy as np

from . import places, props
from .animation import sit
from .camera import Shot
from .characters import pose
from .characters import presets as cast
from .core import V, Mesh, up
from .effects import EFFECTS
from .kit import GROUND, LABELS
from .moves import MOVES, act
from .renderer import Renderer
from .review import grid
from .scene import Scene


def _shoot(scene, frames, crop=None, size=None):
    LABELS.clear()  # a film holds 256 texts, all places together have more
    renderer = Renderer(scene, 540)
    try:
        for f in frames:
            im = renderer.draw(f, still=True)
            im = im[crop] if crop else im
            yield cv.resize(im, size, interpolation=cv.INTER_AREA) if size else im
    finally:
        renderer.ctx.release()


def prop_sheet(names, dest, columns=7):
    """Every prop alone on a floor, seen from the front left, all fitted to the same frame."""
    lots, shots = [], []
    for i, name in enumerate(names):
        _, draw, shown = props.CATALOG[name]
        m = Mesh()
        draw(m, **shown)
        v = np.concatenate(m.v)[:, :3]
        lo, hi = v.min(0), v.max(0)
        o = V(60 * (i % 10), 0, 60 * (i // 10))
        lift = V(0, max(0.0, -lo[1]), 0)
        r = max(np.linalg.norm(hi - lo) / 2, 0.2)
        aim = o + lift + (lo + hi) / 2
        eye = aim + V(0.45, 0.32, 0.84) * 4.7 * r
        lots.append((draw, shown, o, lift))
        view = tuple(eye), tuple(aim), 42
        shots.append(Shot(name, i, [(i - 1, *view), (i + 2, *view)], shadow=(tuple(o), max(8, 2 * r))))

    def world(m):
        a = np.linspace(-29, 29, 3)
        x, z = np.meshgrid(a, a)
        for draw, shown, o, lift in lots:
            m.add(np.stack((x + o[0], 0 * x - 0.005, z + o[2]), 2), GROUND, 1, n=np.broadcast_to(up, (3, 3, 3)))
            draw(m, o + lift, **shown)

    scene = Scene(len(names), shots, world, lambda m, t: None)
    pictures = _shoot(scene, [scene.fps * i + 5 for i in range(len(names))], slice(200, 760), (300, 311))
    grid(list(zip(names, pictures)), dest, columns)


def place_picture(name, light=None, **options):
    """A place from its own best view, with characters on its spots."""
    build, eye, aim, fov, own = places.PLACES[name]
    spots = {}
    people = [cast.hero, cast.zoriana, cast.granny, cast.kozak, cast.teacher, cast.girl]

    def animate(m, t):
        for spec, (spot, (x, y, z, yaw)) in zip(people, spots.items()):
            if spot.startswith("seat"):
                sit(m, t, spec, (x, y, z), yaw, id=spot)
            else:
                pose(m, t, spec, V(x, y, z), yaw, id=spot)

    shot = Shot(name, 0, [(-1, eye, aim, fov), (2, eye, aim, fov)], light=light or own, shadow=((0, 0, -2), 24))
    return next(_shoot(Scene(1, [shot], lambda m: spots.update(build(m, **options)), animate), [5]))


def _title(im, text, at=(8, 24)):
    im = np.ascontiguousarray(im)
    cv.putText(im, text, at, cv.FONT_HERSHEY_SIMPLEX, 0.65, (0, 0, 160), 2, cv.LINE_AA)
    return im


def _book(pages, view, animate, dest, columns, size, crop=None, titles=None):
    """Many small scenes, one a second, as one sheet."""
    shot = Shot("sheet", 0, [(-1, *view), (pages + 1, *view)], light="day", shadow=((0, 4, 0), 14))
    scene = Scene(pages, [shot], lambda m: places.ground(m, "paving"), animate)
    out = []
    for i, im in enumerate(_shoot(scene, [scene.fps * i + 3 for i in range(pages)], crop, size)):
        for text, at in titles(i):
            im = _title(im, text, at)
        out.append(im)
    out += [np.full_like(out[0], 255)] * (-len(out) % columns)
    dest.parent.mkdir(parents=True, exist_ok=True)
    cv.imwrite(str(dest), np.vstack([np.hstack(out[i : i + columns]) for i in range(0, len(out), columns)]), [cv.IMWRITE_JPEG_QUALITY, 88])


def move_sheet(names, dest, who=cast.hero):
    """Three moments of every move."""
    rows, pages = 3, -(-len(names) // 3)

    def animate(m, t):
        for j, n in enumerate(names[3 * int(t + 1e-6) :][:rows]):
            for i, u in enumerate(MOVES[n].show):
                act(m, u, who, n, V((i - 1) * 2.5, (rows - 1 - j) * 4.2, 0), 0.45, id=f"{n}{i}", **({"on": 0} if n in ("sleep", "lie") else {}))

    titles = lambda p: [(n, (6, 18 + 232 * j)) for j, n in enumerate(names[3 * p :][:rows])]
    _book(pages, ((0, 5.6, 22), (0, 6.1, 0), 36), animate, dest, 6, (400, 711), titles=titles)


def cast_sheet(names, dest):
    """Every role from the front and from three quarters."""
    rows, pages = 3, -(-len(names) // 3)
    people = [cast.role(n) for n in names]

    def animate(m, t):
        p = 3 * int(t + 1e-6)
        for j, spec in enumerate(people[p : p + rows]):
            for i, yaw in enumerate((0.0, 0.7)):
                pose(m, 1.2, spec, V((i - 0.5) * 2.3, (rows - 1 - j) * 4.2, 0), yaw, id=f"{spec.name}{i}", expression=spec.expression)

    titles = lambda p: [(n, (6, 18 + 232 * j)) for j, n in enumerate(names[3 * p :][:rows])]
    _book(pages, ((0, 5.8, 22), (0, 6.3, 0), 36), animate, dest, 6, (400, 711), titles=titles)


def effect_sheet(names, dest):
    faces = dict(exclaim="gasp", question="think", idea="idea", hearts="pray", dizzy_stars="dizzy", snore="sleep", anger="hips", sweat="shiver", notes="groove", gloom="slump", speech="talk")

    def animate(m, t):
        n = names[int(t + 1e-6)]
        e, o = EFFECTS[n], V(0, 0, 0)
        u = e.show if e.life else e.show + 2
        if e.group in ("signs", "sky"):
            head = act(m, 1.2, cast.hero, faces.get(n, "point_up"), o, 0.3).head
            o = head if e.group == "signs" else o
        elif n in ("bang", "hit", "explosion", "sparkles"):
            o = V(0, 1.6, 0)
        elif n == "laser":
            o = V(-2, 1.6, 0)
        elif n == "speed_lines":
            o = act(m, 0.6, cast.hero, "run", V(-0.6, 0, 0), 1.35).place
        more = dict(laser=dict(to=(4, 0.4, 0)), speed_lines=dict(yaw=1.35), firework=dict(up=4.6, s=0.8))
        e.draw(m, V(-1.4, 0, -1) if n == "firework" else o, u, **{**e.options, **more.get(n, {})})

    _book(len(names), ((0, 2.6, 11), (0, 2.5, 0), 40), animate, dest, 8, (300, 389), slice(180, 880), lambda i: [(names[i], (8, 22))])


def draw(names, out):
    """names: groups, props, places, or the words cast, moves, effects."""
    names = list(names)
    sheets = dict(cast=lambda: cast_sheet([n for g in cast.ROLES.values() for n in g], out / "cast.jpg"), effects=lambda: effect_sheet(list(EFFECTS), out / "effects.jpg"))

    def moves():
        for g in dict.fromkeys(x.group for x in MOVES.values()):
            move_sheet([n for n, x in MOVES.items() if x.group == g], out / f"moves-{g}.jpg")

    sheets["moves"] = moves
    wanted = [n for n in sheets if n in names or not names]
    rest = [n for n in names if n not in sheets]
    out.mkdir(parents=True, exist_ok=True)
    for n in wanted:
        sheets[n]()
    if rest or not names:
        _things(rest, out)
    print(out)


def _things(names, out):
    out.mkdir(parents=True, exist_ok=True)
    groups = list(dict.fromkeys(g for g, _, _ in props.CATALOG.values()))
    known = {*groups, *props.CATALOG, *places.PLACES}
    if set(names) - known:
        raise ValueError(f"Unknown: {', '.join(sorted(set(names) - known))}. Groups: {', '.join(groups)}. Places: {', '.join(places.PLACES)}. Also: cast, moves, effects")
    if not names:
        for g in groups:
            prop_sheet([n for n, (group, _, _) in props.CATALOG.items() if group == g], out / f"props-{g}.jpg")
    chosen = [n for n, (g, _, _) in props.CATALOG.items() if {n, g} & set(names)]
    if chosen:
        prop_sheet(chosen, out / "props.jpg")
    chosen = [n for n in places.PLACES if n in names or not names]
    if chosen:
        grid([(n, place_picture(n)) for n in chosen], out / "places.jpg", 4)
