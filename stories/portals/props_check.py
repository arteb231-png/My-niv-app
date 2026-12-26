"""Предмети із sets.py за мірками каталогу (engine.quality бачить лише scene.py). Запуск із теки animation-engine."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); sys.path.insert(0, ".")
import sets as S
from engine.catalog import prop_sheet
from engine import props
from engine.quality import _report, rate_prop
from engine.core import V
OWN = dict(leaf=(S.leaf, {}), frame=(S.frame, {}), plate=(S.plate, {}), yeti=(S.yeti, dict(wave=1.0)), space_fridge=(S.space_fridge, dict(open=1.0)), milk=(S.milk, {}),
           closet_shell=(S.closet_shell, {}), closet_doors=(S.closet_doors, {}), flip_sign=(S.flip_sign, {}), paper_roll=(S.paper_roll, dict(tail=1.2)), privy=(S.privy, {}), porch=(S.porch, {}))
bad = 0
for n, (f, o) in OWN.items():
    r = rate_prop(f, **o); bad += not r["passed"]
    _report("detail", n, r["passed"], f"{r['parts']} parts, {r['triangles']} tri, {r['looks']} looks, flat {r['flat']:.0%} {'; '.join(r['weak'])}")
    props.CATALOG["new: " + n] = ("own", lambda m, place=V(0, 0, 0), f=f, o=o: f(m, V(*place) + (V(0, 1, 0) if f in (S.milk, S.plate, S.flip_sign) else 0), **o), {})
prop_sheet(["new: " + n for n in OWN] + ["stove", "barrel", "bicycle"], Path(__file__).parent / "out" / "new-props.jpg", 5)
sys.exit(bad)
