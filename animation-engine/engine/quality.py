"""Is a new prop or place as rich as the ones in the catalog? python -m engine quality films/x

A prop is a function (m, place, ...) in scene.py, a place is what world(m) builds.
"""

import inspect

import numpy as np

from .checks import _report
from .core import Mesh, V

# A sign of a poor prop: too few parts, triangles or materials, or one bare flat face that takes over.
PROP = dict(parts=10, triangles=2000, looks=4, flat=0.30)
PLACE = dict(parts=1000, triangles=90_000, looks=80)
SAMPLES = ("stove", "barrel", "bicycle")


def measure(m):
    """Parts, triangles, different colours and materials, share of the largest plain flat face."""
    if not m.count:
        return dict(parts=0, triangles=0, looks=0, flat=1.0)
    v, i = np.concatenate(m.v).astype(float), np.concatenate(m.i).reshape(-1, 3)
    p = v[:, :3][i]
    c = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    double = np.linalg.norm(c, axis=1)
    look = v[i[:, 0], 9] * 2**25 + v[i[:, 0], 10]
    size = max(np.linalg.norm(np.ptp(v[:, :3], axis=0)), 1e-6)
    n = np.round(c / np.maximum(double[:, None], 1e-9), 1)
    plane = np.round((n * p[:, 0]).sum(1) / size, 2)
    _, same = np.unique(np.column_stack((look, n, plane)), axis=0, return_inverse=True)
    flat = np.bincount(same.ravel(), double).max() / max(double.sum(), 1e-9)
    return dict(parts=len(m.v), triangles=len(i), looks=len(np.unique(look)), flat=float(flat))


def weak(got, need):
    """What is missing, in words."""
    out = [f"{k} {got[k]} of {need[k]}" for k in ("parts", "triangles", "looks") if got[k] < need[k]]
    if "flat" in need and got["flat"] > need["flat"]:
        out.append(f"a bare flat face takes {got['flat']:.0%}")
    return out


def rate_prop(draw, **options):
    """One weak sign is allowed, two are not. `draw.simple = True` marks a thing that is plain in life: a cloud, a heart."""
    m = Mesh()
    draw(m, V(0, 0, 0), **options)
    got = measure(m)
    signs = weak(got, PROP)
    return dict(got, weak=signs, passed=len(signs) < 2 or getattr(draw, "simple", False))


def rate_place(world):
    m = Mesh()
    world(m)
    got = measure(m)
    kinds = np.concatenate(m.v)[:, 9] if m.count else np.zeros(1)
    # Snowy mountains and other sets that are not built with Kit follow their own rules.
    if np.mean(kinds >= 80) < 0.5:
        return dict(got, weak=[], passed=True, skipped=True)
    signs = weak(got, PLACE)
    return dict(got, weak=signs, passed=not signs)


def own_props(space):
    """Functions (m, place, ...) written in a scene file itself."""
    out = {}
    for name, f in space.items():
        if inspect.isfunction(f) and not name.startswith("_") and f.__module__ == space.get("__name__"):
            args = list(inspect.signature(f).parameters.values())
            if [a.name for a in args[:2]] == ["m", "place"] and all(a.default is not a.empty for a in args[2:]):
                out[name] = f
    return out


def rate(space):
    """Every prop and the place of a scene. space is the namespace of scene.py."""
    scene = space["scene"]
    scene = next(iter(scene.values())) if isinstance(scene, dict) else scene
    results = {name: rate_prop(f) for name, f in own_props(space).items()}
    results["world"] = rate_place(scene.world)
    for name, r in results.items():
        text = f"{r['parts']} parts, {r['triangles']} triangles, {r['looks']} colours and materials"
        if name != "world":
            text += f", largest flat face {r['flat']:.0%}"
        if r.get("skipped"):
            text = "not a Kit set"
        elif r["weak"]:
            text += " | weak: " + "; ".join(r["weak"])
        _report("detail", name, r["passed"], text)
    return results


def picture(space, dest):
    """New props next to three finished ones, in the same light."""
    from . import props
    from .catalog import prop_sheet

    own = own_props(space)
    if not own:
        return None
    dest.parent.mkdir(parents=True, exist_ok=True)
    try:
        for name, f in own.items():
            props.CATALOG["new: " + name] = ("own", lambda m, place=V(0, 0, 0), f=f: f(m, place), {})
        prop_sheet(["new: " + n for n in own] + list(SAMPLES), dest, min(4, len(own) + len(SAMPLES)))
    finally:
        for name in own:
            props.CATALOG.pop("new: " + name)
    return dest
