"""«Earl, the USB guard»: the film of ../usb-vakhter for American viewers.

The picture is the same scene.py. Here are only the English signs, the English voice and the map from the Ukrainian words,
which time every movement, to the English ones.
"""
import json
import sys
from functools import lru_cache
from pathlib import Path

_here = Path(__file__).resolve().parent
_code = (_here.parent / "usb-vakhter" / "scene.py").read_text(encoding="utf-8")
SIGNS = {"ГНІЗДО": "PORT", "ВЕРХ": "TOP", "НИЗ": "BOTTOM", "ПЕРЕВЕРТАТИ": "FLIP IT", "ОБІД": "LUNCH", "БЕЗ ПЕРЕПУСТКИ": "AUTHORIZED", "НЕ ВСТАВЛЯТИ": "PLUGS ONLY",
         "ШТЕКЕР,": "PLUGS,", "СТІЙ!": "STOP!", "ПРОХІДНА USB": "USB SECURITY", "ВАХТА": "GUARD", "ЧАЙ": "TEA", "КЛЮЧІ": "KEYS",
         "ПРИСТРІЙ USB": "USB DEVICE", "НЕ РОЗПІЗНАНО": "NOT RECOGNIZED", "ОК": "OK"}
for _a, _b in SIGNS.items():
    assert _code.count(f'"{_a}"') == 1, _a
    _code = _code.replace(f'"{_a}"', f'"{_b}"')
WORD = dict(                                                  # the n-th Ukrainian word -> the English word of the same moment
    inside=(0, 1, 3, 4, 5, 6), who=(1, 2, 3, 4, 5, 6, 7), flip=(0, 1, 3, 4, 5, 6, 9), tea=(0, 1, 2, 4, 5, 6, 7, 9),
    two=(0, 1, 2, 2, 3, 4), third=(0, 1, 2, 3, 5, 6, 8), **{"pass": (0, 1, 3, 4)}, relief=(0, 1, 2, 3, 4, 5, 7), answer=(0, 1, 2, 4))
_end = json.loads((_here / "words.json").read_text(encoding="utf-8"))[-1]["e"]
_rows = ((3.6, 3.45), (4.35, 4.1), (5.15, 4.81), (6.2, 5.86), (7.2, 6.86), (8.6, 8.26))          # the camera of the first shot follows the shorter phrase
for _a, _b in (*((f"        ({a}, (", f"        ({b}, (") for a, b in _rows), ("(4.45, 5.5)", "(4.11, 5.16)"), ("return LINES[line][i][edge]", "return LINES[line][WORD[line][i] if line in WORD else i][edge]"), ("LENGTH = 39.0", f"LENGTH = {round((_end + 1.1) * 30) / 30!r}")):
    assert _code.count(_a) == 1, _a
    _code = _code.replace(_a, _b)
exec(compile(_code, str(_here.parent / "usb-vakhter" / "scene.py"), "exec"))


# ---------- words on the picture: the film is rendered without them, tools/film.py dress paints them ----------
from engine.export import caption  # noqa: E402

sys.path.insert(0, str(_here.parent / "tools"))
from cover import plate as _plate, stick as _paste  # noqa: E402

LANGS = ("en",)
HOOK = ("Why USB never fits", "the first time")


@lru_cache(8)
def _hook(i, width):
    return _plate(HOOK[i], (92, 112)[i] * width / 1080, ((255, 255, 255), (255, 209, 46))[i])


def titles(frame, t, lang="en"):
    """One word at a time, higher than usual: YouTube Shorts covers the bottom 672 px and the right 192 px."""
    H, W = frame.shape[:2]
    y = 1390 if t >= T("answer") else 1225                    # under the LUNCH sign
    caption(frame[:round(y / 0.685 * W / 1080)], t, WORDS)
    if t < 2.0:
        for i in (0, 1):
            _paste(frame, _hook(i, W), 0.5, (0.17, 0.23)[i])
