"""Обкладинка: склянка води між багровим батьком і спокійним сином, заголовок великий."""
from engine.camera import Shot


def frame(space, shoot, tools):
    world = space["pose"].__globals__
    plate, stick, U = tools["plate"], tools["stick"], tools["U"]
    calm = list(world["BLUSH"])
    world["BLUSH"][:] = [calm[3]] * len(calm)              # для обкладинки батько вже червоний
    eye, aim = (-0.45, 2.45, 2.75), (-0.78, 2.72, -1.7)
    shot = Shot("evening", 0, [(t, eye, aim, 58) for t in (-1, 0, 1, 2)], light="office_eve", shadow=((0, 0, -1), 11), sd=0.2)
    im = shoot(lambda m, t: space["animate"](m, 110.6), shot)
    world["BLUSH"][:] = calm
    stick(im, plate("НЕ ПРОЧИТАВ", 128 * U, "#fff3d6", 2), 0.5, 0.075)
    stick(im, plate("РОЗПИСКУ", 168 * U, "#ffd23e", 2), 0.5, 0.18)
    stick(im, plate("$187 400", 118 * U, "#ff6b5a", -3), 0.29, 0.885)
    stick(im, plate("чи $1 000?", 118 * U, "#8ef0a8", -3), 0.68, 0.945)
    return im
