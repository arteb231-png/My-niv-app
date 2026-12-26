"""Ready camera moves. They join into one take: every move starts from the view where the last one ended.

    keys = film(0, [(2, "close"), (3, "pull_out"), (4, "orbit", {"deg": 70}), (2.5, "push_in")], on=lambda t: hero_place(t))
    shot = Shot("take", 0, keys, light="day", shadow=("follow", 24), sd=0.3)

`on` is the ground point under the hero: a point, or a function of time for somebody who walks. The camera is held round it
by a few numbers: dist from the hero, side in degrees (0 = his face when he looks to +Z, 90 = from +X, 180 = from behind),
eye height, look height, fov, bank, and slide, which moves the hero off the middle of the picture. A move changes some of them.
"""

from types import SimpleNamespace

import numpy as np

from ..core import V

CAMERAS = {}
START = dict(dist=7.4, side=8.0, eye=2.3, look=1.75, fov=42.0, bank=0.0, slide=0.0)


def camera(group):
    def register(f):
        CAMERAS[f.__name__] = SimpleNamespace(play=f, group=group, doc=(f.__doc__ or "").strip())
        return f

    return register


# ---------- the size of the picture: go to a framing ----------
@camera("size")
def wide(s, dist=14.0):
    """The whole place, the hero is small."""
    return dict(dist=dist, eye=3.4, look=2.2)


@camera("size")
def full(s, dist=7.4):
    """From head to feet."""
    return dict(dist=dist, eye=2.3, look=1.75)


@camera("size")
def medium(s, dist=5.0):
    """From the waist up."""
    return dict(dist=dist, eye=2.4, look=2.1)


@camera("size")
def close(s, dist=3.3):
    """The face."""
    return dict(dist=dist, eye=2.65, look=2.55)


@camera("size")
def eyes(s, dist=2.3):
    """Only the eyes: a thought, a suspicion."""
    return dict(dist=dist, eye=2.72, look=2.7, fov=36.0)


@camera("size")
def two_shot(s, gap=2.4):
    """Two people. `on` is one of them, the other stands gap units to +X."""
    return dict(dist=6.4 + 1.3 * gap, eye=2.4, look=1.95, slide=gap / 2)


@camera("size")
def detail(s, height=1.2, dist=2.2):
    """A thing in the hand or on a table, height units over the ground."""
    return dict(dist=dist, eye=height + 0.7, look=height, fov=36.0)


# ---------- movement ----------
@camera("move")
def hold(s):
    """Hardly moves: a joke or an important word needs peace."""
    return dict(dist=0.985 * s["dist"])


@camera("move")
def push_in(s, k=0.62):
    """Slowly nearer: the tension grows."""
    return dict(dist=k * s["dist"], look=s["look"] + 0.45 * (2.5 - s["look"]), eye=s["eye"] + 0.45 * (2.6 - s["eye"]))


@camera("move")
def pull_out(s, k=1.9):
    """Back: the place, or the thing that explains the joke, comes into the picture."""
    return dict(dist=k * s["dist"], look=s["look"] + 0.4 * (1.9 - s["look"]), eye=s["eye"] + 0.6)


@camera("move")
def orbit(s, deg=70.0):
    """Round the hero. A minus sign turns the other way."""
    return dict(side=s["side"] + deg)


@camera("move")
def reveal(s, deg=-150.0):
    """Start behind his back (side=170) and come round to the face."""
    return dict(side=s["side"] + deg, look=2.3, eye=2.45)


@camera("move")
def crane_up(s, up=4.0):
    """Rises and looks down: the end of a film, loneliness, a crowd."""
    return dict(eye=s["eye"] + up, dist=1.15 * s["dist"])


@camera("move")
def crane_down(s, eye=2.3):
    """Comes down from above to the hero: a beginning."""
    return dict(eye=eye, dist=0.8 * s["dist"], look=2.0)


@camera("move")
def rise(s, look=4.5):
    """Looks up from the hero to what is over him: a tower, a ufo, a cloud."""
    return dict(look=look, dist=1.2 * s["dist"], eye=max(0.8, s["eye"] - 0.8))


@camera("move")
def slide(s, by=1.6):
    """Moves the picture along: the hero stands at the edge and something new gets room."""
    return dict(slide=s["slide"] + by)


@camera("move")
def spiral(s, deg=120.0, up=2.5):
    """Round and up at once: magic, triumph."""
    return dict(side=s["side"] + deg, eye=s["eye"] + up, dist=1.25 * s["dist"])


# ---------- the feeling of the picture ----------
@camera("feeling")
def low(s, eye=0.7):
    """From the ground up: he is great or terrible."""
    return dict(eye=eye, look=2.2, dist=max(4.6, 0.85 * s["dist"]))


@camera("feeling")
def high(s, eye=6.5):
    """From above: he is small and in trouble."""
    return dict(eye=eye, look=1.4, dist=max(5.0, 0.9 * s["dist"]))


@camera("feeling")
def top(s, eye=11.0):
    """Almost straight down: a map of what happens."""
    return dict(eye=eye, dist=2.4, look=0.4)


@camera("feeling")
def dutch(s, bank=9.0):
    """The horizon tilts: something is wrong. Straighten it with level."""
    return dict(bank=bank, dist=0.92 * s["dist"])


@camera("feeling")
def level(s):
    """Back to a straight horizon and the usual lens."""
    return dict(bank=0.0, fov=START["fov"], slide=0.0)


@camera("feeling")
def vertigo(s, fov=70.0):
    """The hero keeps his size while the background runs away: he understands everything."""
    return dict(fov=fov, dist=s["dist"] * np.tan(np.deg2rad(s["fov"] / 2)) / np.tan(np.deg2rad(fov / 2)))


# ---------- fast: one or two in a film ----------
@camera("fast")
def snap(s, dist=2.9):
    """A quick jump to the face for a reaction. Give it 0.4-0.6 s, then hold."""
    return dict(dist=dist, eye=2.6, look=2.55)


@camera("fast")
def whip(s):
    """A quick turn to somebody else: (0.5, "whip", {"on": the other}). Then hold."""
    return {}


@camera("fast")
def over_shoulder(s, deg=152.0, off=0.55):
    """From behind the shoulder of the hero to what he sees."""
    return dict(side=deg, dist=3.6, eye=2.9, look=2.3, slide=off)


def _view(s, p):
    a = np.deg2rad(s["side"])
    away, right = V(np.sin(a), 0, np.cos(a)), V(np.cos(a), 0, -np.sin(a))
    aim = np.asarray(p, float) + s["slide"] * right
    return aim + s["dist"] * away + V(0, s["eye"], 0), aim + V(0, s["look"], 0)


def film(start, steps, on=(0, 0, 0), step=0.2, **first):
    """Keys of one Shot out of ready moves.

    steps: (seconds, name) or (seconds, name, options). Among the options, on= gives the camera to somebody else, and dist, side,
    eye, look, fov, bank, slide set a number directly. first: the numbers of the opening view, such as side=170.
    """
    unknown = {k for k in first if k not in START} | {r[1] for r in steps if r[1] not in CAMERAS}
    if unknown:
        raise ValueError(f"Unknown: {', '.join(sorted(unknown))}. Moves: {', '.join(CAMERAS)}. Numbers: {', '.join(START)}")
    if not steps or any(r[0] <= 0 for r in steps):
        raise ValueError("Every camera move needs its seconds")
    where = lambda p, t: np.asarray(p(t) if callable(p) else p, float)
    s, t, keys = dict(START, **first), float(start), []
    keys.append((t - 1, *map(tuple, _view(s, where(on, t - 1))), s["fov"], s["bank"]))
    for row in steps:
        seconds, name, options = row[0], row[1], dict(row[2] if len(row) > 2 else {})
        new = options.pop("on", on)
        numbers = CAMERAS[name].play
        own = numbers.__code__.co_varnames[1 : numbers.__code__.co_argcount]
        extra = {k: v for k, v in options.items() if k not in own}
        if set(extra) - set(START):
            raise ValueError(f"{name}: unknown {', '.join(set(extra) - set(START))}")
        end = {**s, **numbers(s, **{k: v for k, v in options.items() if k in own}), **extra}
        n = max(2, int(np.ceil(seconds / step)))
        for i in range(n):
            u = i / n
            e = u * u * (3 - 2 * u)
            now = {k: s[k] + (end[k] - s[k]) * e for k in s}
            now["dist"] = s["dist"] * (end["dist"] / s["dist"]) ** e
            if name == "vertigo":  # the size of the hero stays exactly the same
                now["dist"] = s["dist"] * np.tan(np.deg2rad(s["fov"] / 2)) / np.tan(np.deg2rad(now["fov"] / 2))
            q = t + u * seconds
            p = where(on, q) * (1 - e) + where(new, q) * e
            keys.append((q, *map(tuple, _view(now, p)), now["fov"], now["bank"]))
        s, on, t = end, new, t + seconds
    for q in (t, t + 1):
        keys.append((q, *map(tuple, _view(s, where(on, q))), s["fov"], s["bank"]))
    return keys
