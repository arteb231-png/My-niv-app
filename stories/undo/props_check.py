"""Предмети із sets.py за мірками каталогу. Запуск із теки animation-engine."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); sys.path.insert(0, ".")
import sets as S
from engine.catalog import prop_sheet
from engine import props
from engine.quality import _report, rate_prop
from engine.core import V, eye3
def cloud(f, **q):
    def draw(m, place=V(0, 0, 0), yaw=0, s=1):
        f(S.thought(m, V(*place) + V(0, 1.1, 0), eye3), 1.2)
    return draw
OWN = dict(big_button=S.big_button, restore=lambda m, p=V(0, 0, 0), **q: S.big_button(m, p, text="RESTORE", colour=S.GREEN, glow=1), remote=S.remote, clipboard=lambda m, p=V(0, 0, 0), **q: S.clipboard(m, p, text="НОЖИЦІ"),
           lampshade=lambda m, p=V(0, 0, 0), **q: S.lampshade(m, p, eye3), scissors=S.scissors, glass=S.glass, charger=S.charger, loading=cloud(S.loading), iron=cloud(S.iron_scene), knees=cloud(S.knees_scene), charger_cloud=cloud(S.charger_scene))
UP = dict(big_button=0.9, restore=0.9, remote=0.4, clipboard=0.6, lampshade=0.5)
bad = 0
for n, f in OWN.items():
    r = rate_prop(f); bad += not r["passed"]
    _report("detail", n, r["passed"], f"{r['parts']} parts, {r['triangles']} tri, {r['looks']} looks, flat {r['flat']:.0%} {'; '.join(r['weak'])}")
    props.CATALOG["new: " + n] = ("own", lambda m, place=V(0, 0, 0), f=f, n=n: f(m, V(*place) + V(0, UP.get(n, 0), 0)), {})
prop_sheet(["new: " + n for n in OWN] + ["stove", "phone", "alarm_clock"], Path(__file__).parent / "out" / "new-props.jpg", 5)
sys.exit(bad)
