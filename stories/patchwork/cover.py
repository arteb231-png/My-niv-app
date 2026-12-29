"""The cover: the same girl twice - in the puddle with a limp string above, in the patchwork balloon below."""
import cv2 as cv
import numpy as np


def frame(g, shoot, tools):
    V, Shot, A, C, U, W = g["V"], g["Shot"], g["A"], g["C"], tools["U"], tools["W"]

    def half(act, t, base, eye, aim, fov, scene_t, light):
        cam = lambda s: [(s + i, tuple(base + V(*eye)), tuple(base + V(*aim)), fov) for i in (-1.0, 0.0, 1.0)]
        look = dict(light=light, shadow=(tuple(base), 14), sd=0.1, rim=0.25)
        im = shoot(lambda m, _: act(m, t), Shot("cover", 0, cam(0), **look))
        g["shots"][:] = [Shot("cover", 0, cam(scene_t), **look)]     # the light is painted with the same camera
        g["shine"](im, scene_t)
        H = im.shape[0]
        return im[H // 4:H // 4 + H // 2]

    top = half(g["upper"], 9.7, A, (1.35, 1.8, 6.6), (1.4, 1.35, 0.4), 60, 9.7, "soft")
    low = half(g["lower"], 13.5, C, (0.1, 4.1, 15.0), (0.4, 5.75, 0), 82, 16 + 13.5, "above")
    im = np.ascontiguousarray(np.vstack([top, low]))
    H = im.shape[0]
    cv.rectangle(im, (0, H // 2 - round(6 * U)), (W, H // 2 + round(6 * U)), (74, 190, 255), -1)
    tools["stick"](im, tools["plate"]("YOUR PLAN", 128 * U, (206, 216, 240), 0), 0.5, 0.435)
    tools["stick"](im, tools["plate"]("GOD’S PLAN", 128 * U, (255, 209, 46), 0), 0.5, 0.925)
    return im
