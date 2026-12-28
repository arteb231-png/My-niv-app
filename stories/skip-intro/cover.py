"""Обкладинка: одне обличчя навпіл - зліва до кліка, справа після."""
import numpy as np


def frame(g, shoot, tools):
    V, Shot, Kit, U, W = g["V"], g["Shot"], g["Kit"], tools["U"], tools["W"]
    pose, mood = g["pose"], g["mood"]

    def man(spec, o, face, turn=0.0):
        def animate(m, t):
            pose(m, 0.4, spec, o, 0.0, turn=turn, nod=0.02, hands=[o + V(-1.0, 1.2, 0.3), o + V(1.0, 1.2, 0.3)], expression=face)
            g["swim_ring"](m, o + V(0, g["measure"](spec).hip + 0.24, 0))
            if spec is g["old"]:
                g["P"].bench(m, o + V(1.75, 0, -0.1), w=2.3, colour="#8a5a38")
                g["judge_cat"](m, o + V(1.02, 0.98, 0.1), -0.15, head=-0.62, nod=0.02, lids=0.5, t=0.3, s=1.12, colour="#a9afc6")
        return animate

    cam = lambda o: [(i, tuple(o + V(0.12, 2.5, 5.1)), tuple(o + V(0.12, 2.3, 0)), 48) for i in (-1.0, 0.0, 1.0)]
    a, b = g["STOPS"]["summer"] + V(0, 0, 0.35), g["Z"] + V(0, 0, 1.2)
    left = shoot(man(g["tymish"], a, "joy"), Shot("cover", 0, cam(a), light="day", shadow=(tuple(a), 12), sd=0.1))
    right = shoot(man(g["old"], b, "shock"), Shot("cover", 0, cam(b), light="dusk", shadow=(tuple(b), 14), sd=0.1))
    H = left.shape[0]
    x, y = np.meshgrid(np.arange(W), np.arange(H))
    line = x - (W / 2 - (y - H * 0.42) * 0.09)                 # трохи скісний розріз
    im = np.where(line[..., None] < 0, left, right).astype("f4")
    edge = np.clip(1 - (np.abs(line) - 7 * U) / (2 * U), 0, 1)[..., None]
    im = np.ascontiguousarray((im * (1 - edge) + 255 * edge).astype("u1"))
    tools["stick"](im, tools["plate"]("НЕ ТИСНИ!", 172 * U, (255, 209, 46), 3), 0.5, 0.17)
    btn = g["_button"]("ПРОПУСТИТИ ЗАСТАВКУ", W, 0.0)
    for _ in range(3):                                         # темніше скло, щоб напис читався в сітці
        g["_paste"](im, btn, W / 2, 0.69 * H, 0.62, 1.0)
    tools["stick"](im, cursor(210 * U), 0.8, 0.765)
    return im


def cursor(h):
    """Стрілка миші, що тягнеться до кнопки."""
    from PIL import Image, ImageDraw, ImageFilter
    q = h / 19
    p = [(0, 0), (0, 16), (3.8, 12.6), (6.4, 18.6), (9.2, 17.4), (6.7, 11.6), (11.8, 11.2)]
    pts = [((x + 3) * q, (y + 3) * q) for x, y in p]
    im = Image.new("RGBA", (round(18 * q), round(26 * q)), (0, 0, 0, 0))
    ImageDraw.Draw(im).polygon([(x, y + q) for x, y in pts], fill=(0, 0, 0, 170))
    im = im.filter(ImageFilter.GaussianBlur(q * 0.7))
    d = ImageDraw.Draw(im)
    d.line(pts + pts[:2], fill=(22, 16, 30, 255), width=round(2.2 * q), joint="curve")
    d.polygon(pts, fill=(255, 255, 255, 255))
    return im
