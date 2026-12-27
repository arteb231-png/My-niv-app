"""Предмети із sets.py за мірками каталогу. Запуск із теки animation-engine."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); sys.path.insert(0, ".")
import sets as S
from engine.catalog import prop_sheet
from engine import props
from engine.quality import _report, rate_prop
from engine.core import V, eye3
Z = V(0, 0, 0)
def at(name, f):
    """Предмет зі сталим місцем у кімнаті переносить у нуль."""
    def draw(m, p=Z, **q):
        keep = getattr(S, name); setattr(S, name, V(*p))
        try: f(m)
        finally: setattr(S, name, keep)
    return draw
def plan(m, p=Z, **q):
    S.morning_plan(S.flat.thought(m, V(*p) + V(0, 1.1, 0), eye3), 0.5, (1, 1, 1))
OWN = dict(pedal=at("PEDAL", lambda m: S.pedal(m)), minute=lambda m, p=Z, **q: S.minute(m, V(*p) + V(0, 0.15, 0)), jar=lambda m, p=Z, **q: S.time_jar(m, p, fill=0.9), clock=at("CLOCK", lambda m: S.clock(m, 7.0, 1.0)),
           microwave=at("MICRO", lambda m: S.microwave(m)), frozen=at("MICRO", lambda m: S.microwave(m, "0:29", ice=1, bird=1)), opened=at("MICRO", lambda m: S.microwave(m, "0:00", door=1)), quilt=at("BED", lambda m: S.quilt(m, 1.0)), pillows=at("BED", lambda m: S.pillows(m)),
           knitting=lambda m, p=Z, **q: S.knitting(m, V(*p) + V(-0.25, 1.5, 0), V(*p) + V(0.25, 1.5, 0), 3.4, 0.3), yarn=lambda m, p=Z, **q: S.yarn(m, V(*p) + V(0, 0.27, 0)), beard=lambda m, p=Z, **q: S.beard(m, V(*p) + V(0, 1.6, 0), eye3, 0.75, 1.0), plan=plan)
UP = dict(pedal=1.62)
bad = 0
for n, f in OWN.items():
    r = rate_prop(f); bad += not r["passed"]
    _report("detail", n, r["passed"], f"{r['parts']} parts, {r['triangles']} tri, {r['looks']} looks, flat {r['flat']:.0%} {'; '.join(r['weak'])}")
    props.CATALOG["new: " + n] = ("own", lambda m, place=Z, f=f, n=n: f(m, V(*place) + V(0, UP.get(n, 0), 0)), {})
prop_sheet(["new: " + n for n in OWN] + ["microwave", "alarm_clock"], Path(__file__).parent / "out" / "new-props.jpg", 5)
sys.exit(bad)
