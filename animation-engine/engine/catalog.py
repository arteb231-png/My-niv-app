"""Contact sheets of the props and the places: python -m engine catalog [street kitchen piano ...] --out out/catalog"""

import cv2 as cv
import numpy as np

from . import places, props
from .animation import sit
from .camera import Shot
from .characters import pose
from .characters import presets as cast
from .core import V, Mesh, up
from .kit import GROUND
from .renderer import Renderer
from .review import grid
from .scene import Scene


def _shoot(scene, frames, crop=None, size=None):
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


def draw(names, out):
    out.mkdir(parents=True, exist_ok=True)
    groups = list(dict.fromkeys(g for g, _, _ in props.CATALOG.values()))
    known = {*groups, *props.CATALOG, *places.PLACES}
    if set(names) - known:
        raise ValueError(f"Unknown: {', '.join(sorted(set(names) - known))}. Groups: {', '.join(groups)}. Places: {', '.join(places.PLACES)}")
    if not names:
        for g in groups:
            prop_sheet([n for n, (group, _, _) in props.CATALOG.items() if group == g], out / f"props-{g}.jpg")
    chosen = [n for n, (g, _, _) in props.CATALOG.items() if {n, g} & set(names)]
    if chosen:
        prop_sheet(chosen, out / "props.jpg")
    chosen = [n for n in places.PLACES if n in names or not names]
    if chosen:
        grid([(n, place_picture(n)) for n in chosen], out / "places.jpg", 4)
    print(out)
