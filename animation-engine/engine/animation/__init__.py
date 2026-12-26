from math import cos, pi, sin

import numpy as np
from scipy.ndimage import gaussian_filter1d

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


class Route:
    """A long walk along points on the ground: round corners, up and down steps, stops on the way.

        way = Route([(0, 0), (12, 0), (12, -20)], start=0.5, stops=[(6.0, 1.5)])
        way.walk(m, t, hero)                       # in animate
        Shot("tour", 0, way.camera(0, 20), shadow=("follow", 46))

    points are (x, z) or (x, y, z). stops are (time, how long). pace is steps per second.
    """

    def __init__(self, points, start=0.0, stride=0.85, pace=2.3, stops=(), corner=1.1):
        p = np.array([(q[0], 0.0, q[1]) if len(q) == 2 else tuple(q[:3]) for q in points], float)
        reach = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p[:, [0, 2]], axis=0), axis=1))]
        if len(p) < 2 or np.any(np.diff(reach) < 1e-6):
            raise ValueError("A route needs at least two different points")
        u = np.arange(-4.0, reach[-1] + 4.0, 0.05)
        q = np.stack([np.interp(u, reach, p[:, i]) for i in range(3)], 1)
        for end, a, b in ((u < 0, p[0], p[1]), (u > reach[-1], p[-1], p[-2])):  # straight on past both ends
            way = (b - a) * (1, 0, 1)
            q[end] = a - way / np.linalg.norm(way) * np.where(u < 0, -u, u - reach[-1])[end, None]
        height = q[:, 1]
        q = gaussian_filter1d(q, corner / 0.1, axis=0)
        q[:, 1] = gaussian_filter1d(height, 3)
        d = np.gradient(q[:, [0, 2]], axis=0)
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q[:, [0, 2]], axis=0), axis=1))]
        a, b = (int(np.argmin(np.abs(u - e))) for e in (0, reach[-1]))
        self._s, self._q, self._yaw = s - s[a], q, np.unwrap(np.arctan2(d[:, 0], d[:, 1]))
        self.length, self.start, self.stride, self.pace = float(s[b] - s[a]), start, stride, pace
        # Times when the walker moves; a stop begins with both feet on the ground.
        self._t, self._phase, time, phase = [start], [0.0], start, 0.0
        for when, rest in sorted(stops):
            step = max(phase, float(np.ceil((when - time) * pace + phase - 1e-9)))
            time += (step - phase) / pace
            phase = step
            self._t += [time, time + rest]
            self._phase += [phase, phase]
            time += rest
        last = float(np.floor(self.length / stride))
        self.end = time + max(0.0, last - phase) / pace
        self._t.append(self.end + 1e-6)
        self._phase.append(max(last, phase))

    def phase(self, t):
        """How many steps are done."""
        return float(np.interp(t, self._t, self._phase))

    def place(self, s):
        """The point and the direction (yaw) after s units of way."""
        return V(*(np.interp(s, self._s, self._q[:, i]) for i in range(3))), float(np.interp(s, self._s, self._yaw))

    def at(self, t):
        """Where the walker is at the time t: (point, yaw)."""
        return self.place(self.phase(t) * self.stride)

    def walk(self, m, t, spec, running=False, **pose_args):
        phase = self.phase(t)
        o, yaw = self.at(t)
        A = rot(yaw)

        def at(j, d):
            q, a = self.place((j + 0.5) * self.stride)
            return q + rot(a) @ V(0.17 * d, 0, 0)

        feet = steps(phase, at, heading=lambda j: self.place((j + 0.5) * self.stride)[1], contact=0.69 if running else 1.0)
        going = min(1.0, abs(self.phase(t + 0.12) - self.phase(t - 0.12)) / (0.24 * self.pace))
        swing = cos(phase * pi) * going
        size = measure(spec).size
        hands = [o + size * (A @ V(0.42 * d, 1.13 + going * (0.42 * running + 0.13 * swing**2), 0.12 + d * swing * 0.48)) for d in (-1, 1)]
        given = pose_args.pop("hands", None) or (None, None)
        return pose(
            m, t, spec, o, yaw, feet=feet, hands=[h if g is None else g for h, g in zip(hands, given)],
            bob=(0.14 if running else 0.07) * sin(phase * pi) ** 2, lean=(0.16 if running else 0.043) * going, bank=0.054 * swing, **pose_args,
        )

    def camera(self, t0, t1, back=6.5, side=1.0, height=3.3, aim=2.2, ahead=1.5, fov=50, every=0.5, soft=1.2):
        """Keys for one Shot that goes with the walker. back < 0 puts the camera in front, looking at the face; side is to the walker's right."""
        keys = []
        for t in np.arange(t0 - every, t1 + 2 * every, every):
            near = np.linspace(-soft, soft, 9) + t
            spots, yaws = zip(*(self.at(q) for q in near))
            o, yaw = np.mean(spots, 0), float(np.mean(yaws))
            A = rot(yaw)
            keys.append((float(t), tuple(o + A @ V(-side, height, -back)), tuple(o + A @ V(0, aim, ahead)), fov))
        return keys
