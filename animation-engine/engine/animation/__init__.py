from math import cos, pi, sin

import numpy as np

from ..characters import measure, pose
from ..core import V, ease, lerp, rot, up


def steps(phase, at, heading=None, contact=1.0):
    # A foot stays on a single tread until the other foot has landed.
    feet = []
    for d in (-1, 1):
        offset = (d + 1) // 2
        n = 2 * int(np.floor((phase - offset) / 2)) + offset
        w = ease(contact, 2, phase - n)
        a, b = at(n, d), at(n + 2, d)
        pitch = () if heading is None else (rot(lerp(heading(n), heading(n + 2), w)),)
        feet.append(
            (
                lerp(a, b, w) + up * ((0.28 if contact == 1 else 0.54) * sin(w * pi)),
                n if phase - n <= contact else None,
                *pitch,
            )
        )
    return feet


def turn(t, start, end, yaw0, yaw1):
    return lerp(yaw0, yaw1, ease(start, end, t))


def gesture(t, start, end):
    return sin(pi * ease(start, end, t))


def mood(t, track, blinks=(), fade=8 / 30):
    """Ease between emotions: mood(t, [(0, "neutral"), (2.6, "surprised")], blinks=(.8,)) for expression=."""
    mix = {track[0][1]: 1.0}
    for start, name in track[1:]:
        k = ease(start, start + fade, t)
        if k > 0:
            mix = {n: w * (1 - k) for n, w in mix.items() if w * (1 - k) > 0}
            mix[name] = mix.get(name, 0) + k
    shut = max((1 - ease(0.04, 0.1, abs(t - b)) for b in blinks), default=0)
    return {**mix, "blink": shut}


def sit(m, t, spec, seat, yaw=0, legs=0.5, **pose_args):
    """Sit on a seat: `seat` is the point on its top where the hips rest (chair, bench and sofa tops are 0.95 high).

    The feet reach the floor under the knees; legs=(0..1) stretches them forward. On a high seat they dangle.
    """
    b, A = measure(spec), rot(yaw)
    seat = np.asarray(seat, float)
    top = seat[1]
    ahead = 0.92 * b.thigh + 0.55 * b.shin * legs
    floor = max(0.0, top - 0.9 * b.shin)
    o = V(seat[0], 0, seat[2])
    feet = [(o + A @ V(0.2 * d * b.size, floor, ahead), 0) for d in (-1, 1)]
    swing = 0.0 if floor == 0 else 0.12 * sin(3 * t)
    if swing:
        feet = [(p + A @ V(0, 0, swing * d), None) for d, (p, _) in zip((-1, 1), feet)]
    lift = top + 0.17 * b.width - b.hip
    knees = [o + A @ V(d * 0.3 * b.size, top + 0.24, 0.72 * b.thigh) for d in (-1, 1)]
    hands = pose_args.pop("hands", None) or (None, None)
    hands = [k if h is None else h for h, k in zip(hands, knees)]
    return pose(m, t, spec, o, yaw, feet=feet, hands=hands, bob=lift / b.size, **pose_args)


def walk(m, t, spec, origin, yaw=0, stride=0.85, cadence=2.3, running=False, wave=0, **pose_args):
    phase = t * cadence
    A = rot(yaw)

    def at(j, d):
        return origin + A @ V(0.17 * d, 0, (j + 0.5) * stride)

    feet = steps(phase, at, contact=0.69 if running else 1.0)
    o = origin + A[:, 2] * phase * stride
    swing = cos(phase * pi)
    size = measure(spec).size
    hands = [
        o + size * (A @ V(0.42 * d, 1.13 + 0.42 * running + 0.13 * swing**2, 0.12 + d * swing * 0.48))
        for d in (-1, 1)
    ]
    hands[1] = lerp(hands[1], o + size * (A @ V(0.75 + 0.14 * sin(t * 16), 2.71, 0.32)), wave)
    return pose(
        m,
        t,
        spec,
        o,
        yaw,
        feet=feet,
        hands=hands,
        bob=(0.14 if running else 0.07) * sin(phase * pi) ** 2,
        lean=0.16 if running else 0.043,
        bank=0.054 * swing,
        **pose_args,
    )
