"""Усі персонажі «Не бути». Дорослі пропорції, без рум'янцю. Коміри, корони й бутафорію домальовує сцена."""
import json
from pathlib import Path

OUT = Path(__file__).parent
A = lambda t, col, **k: dict(type=t, color=col, **k)
PLAIN = dict(dots=False, band=False, stripes=False, emblem=None, panel=False, cuffs=False)


def c(name, body, head, face, top, bottom, shoes, acc=()):
    body = dict(dict(torso=0.34, torsoW=1.02, thigh=0.35, shin=0.34, upperArm=0.24, foreArm=0.24, headR=0.170, limbW=1.0, handSize=0.95), **body)
    d = dict(name=name, body=body, head=head, face=dict(dict(blush=0), **face), clothes=dict(top=top, bottom=bottom, shoes=shoes), accessories=list(acc))
    (OUT / f"{name}.json").write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


# Хлопець із майбутнього: сірий худі, скуйовджений, ходить у театр, як у кіно
c("khlopets", dict(torsoW=0.96), dict(shape="egg", skin="#e2b795", hair=dict(style="spiky", color="#5a3520")),
  dict(eyes="oval", brows="brush", browColor="#40251a", extras=["freckles"]),
  A("hoodie", "#8b919c"), A("trousers", "#33435f"), A("sneakers", "#e9e6de", accent="#d23a2e"))
# Гамлет: чорний оксамит, довге обличчя, трагічні брови
c("hamlet", dict(torso=0.36, torsoW=0.96, thigh=0.37, shin=0.36), dict(shape="tallOval", skin="#ead0b8", hair=dict(style="bob", color="#1d1715")),
  dict(eyes="oval", brows="thin", browColor="#1d1715", extras=[]),
  A("jacket", "#22202a", shirt="#ded8cc"), A("trousers", "#1b1a22"), A("boots", "#121016"), [A("cape", "#191720", length=0.8)])
# Офелія: актор у сукні та кривій перуці (жінок тоді не грали жінки)
c("ofeliia", dict(torso=0.35, torsoW=1.12, limbW=1.1, handSize=1.15), dict(shape="square", skin="#dcb295", hair=dict(style="braid", color="#c79a45")),
  dict(eyes="oval", brows="bushy", browColor="#33241c", extras=["beard-stubble"]),
  A("dress", "#b9c4bd", pattern=PLAIN), A("none", "#b9c4bd"), A("shoes", "#5d4a3a"), [A("wreath", "#7f9a5a")])
# Шекспір: високе чоло, сережка, чорнильні пальці, безсонні очі
c("shekspir", dict(torso=0.35, torsoW=0.98), dict(shape="egg", skin="#e0bd9f", hair=dict(style="balding", color="#4a2f20")),
  dict(eyes="sleepy", brows="thin", browColor="#3d281c", extras=["moustache-small", "goatee"]),
  A("jacket", "#4a2b26", shirt="#e6dcc6"), A("trousers", "#2f2523"), A("shoes", "#1c1513"))
# Мама й дядько
c("maty", dict(torso=0.35, torsoW=1.2, handSize=1.05), dict(shape="circle", skin="#dcb096", hair=dict(style="bun", color="#8c3f1f")),
  dict(eyes="oval", brows="bushy", browColor="#4d2413", extras=["moustache-small"]),
  A("dress", "#6b1f35", pattern=PLAIN), A("none", "#6b1f35"), A("shoes", "#2a1a1c"))
c("diadko", dict(torso=0.36, torsoW=1.5, limbW=1.2, handSize=1.1), dict(shape="wide", skin="#cf9f80", hair=dict(style="short", color="#6b5a45")),
  dict(eyes="sleepy", brows="bushy", browColor="#4d3f30", extras=["beard"]),
  A("jacket", "#7a5a1e", shirt="#402018"), A("trousers", "#3a2a22"), A("boots", "#1a1412"), [A("cape", "#5c1420", length=0.8)])
# Зала
c("yabluchnytsia", dict(torso=0.33, torsoW=1.25), dict(shape="circle", skin="#d99f7f", hair=dict(style="bun", color="#54382a")),
  dict(eyes="dot", brows="thin", browColor="#3b271d", extras=["freckles"]),
  A("dress", "#6f7d4a", pattern=PLAIN), A("none", "#6f7d4a"), A("boots", "#2b211c"), [A("headscarf", "#cfc3a6")])
c("chobotar", dict(torsoW=1.25, limbW=1.15, handSize=1.15), dict(shape="square", skin="#b98563", hair=dict(style="short", color="#2a1f19")),
  dict(eyes="sleepy", brows="bushy", browColor="#231a15", extras=["beard"]),
  A("vyshyvanka", "#8f7c5c", pattern=PLAIN), A("trousers", "#4a3b2e"), A("boots", "#241c17"), [A("beanie", "#5b3a2a", pom=False)])
c("shliakhtych", dict(torso=0.36), dict(shape="tallOval", skin="#e3c4aa", hair=dict(style="bob", color="#7a4a24")),
  dict(eyes="sleepy", brows="thin", browColor="#5a361b", extras=["moustache-small", "goatee"]),
  A("jacket", "#2c4a5c", shirt="#e8e0d0"), A("trousers", "#24303a"), A("shoes", "#15161a"), [A("hat", "#1f2c36", band="#c79a45"), A("cape", "#243c4b", length=0.6)])
c("pianytsia", dict(torso=0.35, torsoW=1.4), dict(shape="wide", skin="#d58d72", hair=dict(style="tufts", color="#8a7a66")),
  dict(eyes="sleepy", brows="brush", browColor="#5e5244", extras=["moustache"]),
  A("tee", "#7a4a3a", pattern=PLAIN), A("trousers", "#3b3430"), A("boots", "#1e1916"))
c("divchyna", dict(torso=0.33, torsoW=0.9, limbW=0.9), dict(shape="egg", skin="#e6c3a6", hair=dict(style="long", color="#a5562b")),
  dict(eyes="oval", brows="thin", browColor="#6e3a1e", extras=["freckles"]),
  A("dress", "#4c5a74", pattern=PLAIN), A("none", "#4c5a74"), A("boots", "#231d1c"))
