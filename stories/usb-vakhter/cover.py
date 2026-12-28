"""Обкладинка: вахтер із чаєм крутить гніздо, а за ним сердита велетенська Устина."""
from math import pi


def frame(g, shoot, tools):
    V, Shot, U = g["V"], g["Shot"], tools["U"]
    MID, AT, CX, CZ, Z0 = g["MID"], g["AT"], g["CX"], g["CZ"], g["Z0"]
    turn, EYE = pi - 0.3, V(-0.25, 2.75, 2.5)

    def animate(m, t):
        g["socket"](m, MID, turn)
        g["flash"](m, V(MID[0] + 0.25, MID[1] - 0.95, -9.2), 0.0)
        g["crank"](m, V(CX, 0, CZ), 0.6)
        g["barrier"](m, V(2.95, 0, -3.95), 0.0)
        g["signal"](m, V(MID[0], 5.95, Z0 + 0.45), 0.0)
        g["lamp"](m, g["LAMP"], 1.0, 0.0)
        n = len(m.v)
        g["giant"](m, g["T"]("try2", 3) + 0.4)
        for v in m.v[n:]:
            v[:, :3] = EYE + (v[:, :3] + V(-0.2, 0.85, 6) - EYE) * 0.6    # той самий вигляд, але ближче й різкіше
        cup = AT + V(-0.36, 1.0, 0.7)
        g["tea"](m, cup, -0.6)
        g["pose"](m, 0.4, g["vakhter"], AT, 0.3, turn=-0.1, nod=-0.05, lean=-0.03, hands=[cup + V(0.02, 0.12, 0.1), g["grip"](g["T"]("laugh"))], feet=g["planted"](0.3), expression="laugh")

    cam = [(i, tuple(EYE), (-0.62, 3.0, -4), 58) for i in (-1.0, 0.0, 1.0)]
    im = shoot(animate, Shot("cover", 0, cam, light="port", shadow=((0, 0, -2), 12), sd=0.1))
    tools["stick"](im, tools["plate"]("ЧОМУ USB", 158 * U, (255, 255, 255), 3), 0.5, 0.14)
    tools["stick"](im, tools["plate"]("НЕ ЛІЗЕ?", 196 * U, (255, 209, 46), 3), 0.5, 0.24)
    return im
