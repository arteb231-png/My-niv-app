import numpy as np

from ..core import unit, up

SUNS = {
    "dawn": ((-0.942, 0.255, 0.206), 1.0, 0.0),
    "noon": ((-0.697, 0.68, 0.221), 0.0, 0.0),
    "dusk": ((0.856, 0.24, -0.35), 0.86, 0.24),
    "night": ((0.45, 0.62, -0.64), 0.0, 0.94),
    # A sun in front of the houses, for streets and yards: facades are lit, shadows stay short.
    "day": ((-0.46, 0.7, 0.55), 0.0, 0.0),
    # Lamp light for rooms: high, from the camera side, so the walls of a set do not shade it.
    "indoor": ((-0.34, 0.8, 0.5), 0.0, 0.0),
    "alpine": ((-0.824, 0.557, -0.105), 0.0, 0.0),
}


def sunlight(o, scale, z, snap=0):
    x = unit(np.cross(up, z))
    y = np.cross(z, x)
    matrix = np.eye(4)
    matrix[:3, :3] = np.vstack([x, y, -z]) / scale
    matrix[:3, 3] = -matrix[:3, :3] @ o
    if snap:
        matrix[:2, 3] = np.round(matrix[:2, 3] * snap / 2) * 2 / snap
    return matrix
