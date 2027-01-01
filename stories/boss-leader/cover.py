"""The cover: the boss shouts from the armchair above, everybody rings the bell with the leader below. python tools/cover.py boss-leader; COVER_LANG=en for the English one, COVER_SHORTS=1 keeps both words in the middle, clear of the Shorts interface."""
import os

import cv2 as cv
import numpy as np


def frame(g, shoot, tools):
    V, Shot, U, W = g["V"], g["Shot"], tools["U"], tools["W"]
    name = g["NAME"][os.environ.get("COVER_LANG", "uk")]

    def half(act, t, base, eye, aim, fov, scene_t):
        cam = lambda s: [(s + i, tuple(base + V(*eye)), tuple(base + V(*aim)), fov) for i in (-1.0, 0.0, 1.0)]
        look = dict(light="side", shadow=(tuple(base), 14), sd=0.1, rim=0.25)
        im = shoot(lambda m, _: act(m, t), Shot("cover", 0, cam(0), **look))
        g["shots"][:] = [Shot("cover", 0, cam(scene_t), **look)]     # the light is painted with the same camera
        g["shine"](im, scene_t)
        H = im.shape[0]
        return im[H // 4:H // 4 + H // 2]

    top = half(g["upper"], 3.45, g["START"] + V(2.9, 0, 0), (11.5, 2.4, 6.4), (2.35, 2.15, 0.1), 50, 3.45)
    low = half(g["lower"], 28.05, g["C"], (0.6, 2.1, 9.6), (0.55, 3.45, -1.5), 72, g["LEN"] + 28.05)
    im = np.ascontiguousarray(np.vstack([top, low]))
    H = im.shape[0]
    cv.rectangle(im, (0, H // 2 - round(6 * U)), (W, H // 2 + round(6 * U)), (74, 190, 255), -1)
    tools["stick"](im, tools["plate"](name[0], 170 * U, (255, 96, 74), 0), 0.5, 0.432)
    tools["stick"](im, tools["plate"](name[1], 170 * U, (255, 209, 46), 0), 0.5, 0.568 if os.environ.get("COVER_SHORTS") else 0.925)
    return im
