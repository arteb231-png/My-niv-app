"""Обкладинка: дві долі одного вогню - мертвий ліхтарик угорі, маяк унизу."""
import cv2 as cv
import numpy as np


def frame(g, shoot, tools):
    V, Shot, A, B, U, W = g["V"], g["Shot"], g["A"], g["B"], tools["U"], tools["W"]

    def half(act, t, base, eye, aim, fov, scene_t):
        cam = lambda s: [(s + i, tuple(base + V(*eye)), tuple(base + V(*aim)), fov) for i in (-1.0, 0.0, 1.0)]
        look = dict(light="cold", shadow=(tuple(base), 14), sd=0.1, rim=0.15)
        im = shoot(lambda m, _: act(m, t), Shot("cover", 0, cam(0), **look))
        g["shots"][:] = [Shot("cover", 0, cam(scene_t), **look)]     # промені малюються тією ж камерою
        g["shine"](im, scene_t)
        H = im.shape[0]
        return im[H // 4:H // 4 + H // 2]

    eye = V(-0.9, 2.2, 8.4)                                    # фокус на героях, а не на вежі
    FAR = tuple(eye + (V(0.25, 4.15, -4) - eye) * 0.54)
    top = half(g["upper"], 9.6, A, (0.55, 1.75, 6.2), (0.3, 1.35, 0.2), 60, 9.6)
    low = half(g["lower"], 14.3, B, (-0.9, 2.2, 8.4), FAR, 86, 16 + 14.3)
    im = np.ascontiguousarray(np.vstack([top, low]))
    H = im.shape[0]
    cv.rectangle(im, (0, H // 2 - round(6 * U)), (W, H // 2 + round(6 * U)), (74, 190, 255), -1)
    tools["stick"](im, tools["plate"]("ТВІЙ ПЛАН", 122 * U, (206, 216, 240), 0), 0.5, 0.435)
    tools["stick"](im, tools["plate"]("БОЖИЙ ПЛАН", 122 * U, (255, 209, 46), 0), 0.5, 0.92)
    return im
