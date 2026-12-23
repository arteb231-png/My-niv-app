"""Усі персонажі фільму. Дорослі пропорції: менша голова, довші ноги, без рум'янцю."""
import json
from pathlib import Path

OUT = Path(__file__).parent
A = lambda t, col, **k: dict(type=t, color=col, **k)


def c(name, body, head, face, top, bottom, shoes, acc=()):
    body = dict(dict(torso=0.34, torsoW=1.05, thigh=0.35, shin=0.34, upperArm=0.235, foreArm=0.235, headR=0.168, limbW=1.05, handSize=0.95), **body)
    d = dict(name=name, body=body, head=head, face=dict(dict(blush=0), **face), clothes=dict(top=top, bottom=bottom, shoes=shoes), accessories=list(acc))
    (OUT / f"{name}.json").write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


# Кат: чорне худі, червоні смарт-окуляри, темний плащ
c("kat", dict(torso=0.39, torsoW=1.6, thigh=0.36, shin=0.35, upperArm=0.27, foreArm=0.26, limbW=1.35, handSize=1.25),
  dict(shape="square", skin="#c7a48c", hair=dict(style="balding", color="#1b1719")),
  dict(eyes="sleepy", brows="bushy", browColor="#141113", extras=["beard"]),
  A("hoodie", "#1c1b21"), A("trousers", "#25232b"), A("boots", "#0f0e12"),
  [A("glasses", "#0c0b0e", style="square", tint="#ff2d2d"), A("cape", "#4c0d14", length=0.75)])
# В'язень: тіло, у якому прокидається кат. Помаранчева роба, босий
c("viazen", dict(torsoW=0.88, limbW=0.95),
  dict(shape="tallOval", skin="#d3a88b", hair=dict(style="short", color="#2a1d18")),
  dict(eyes="oval", brows="brush", browColor="#231713", extras=["beard-stubble"]),
  A("tee", "#d2521c", pattern=dict(band=False, stripes=False, emblem=None, cuffs=False)), A("trousers", "#b54315"), A("barefoot", "#d3a88b"))
# Друга: наступне тіло в тій самій робі
c("druha", dict(torsoW=0.82, thigh=0.34, shin=0.33, limbW=0.9),
  dict(shape="egg", skin="#e3c1a6", hair=dict(style="long", color="#8c8f98")),
  dict(eyes="oval", brows="thin", browColor="#5f6068", extras=[]),
  A("tee", "#d2521c", pattern=dict(band=False, stripes=False, emblem=None, cuffs=False)), A("trousers", "#b54315"), A("barefoot", "#e3c1a6"))
c("kurier", dict(torsoW=0.95),
  dict(shape="egg", skin="#a9734f", hair=dict(style="short", color="#17120f")),
  dict(eyes="oval", brows="thin", browColor="#17120f", extras=["goatee"]),
  A("jacket", "#0f6f6a", shirt="#d9f3ee"), A("trousers", "#22252c"), A("sneakers", "#e9e9ea"),
  [A("cap", "#0f6f6a"), A("backpack", "#13a094")])
c("lytsar", dict(torso=0.36, torsoW=1.4, limbW=1.3, handSize=1.15),
  dict(shape="circle", skin="#6d7079", hair=dict(style="none", color="#22242b")),
  dict(eyes="sleepy", brows="none", browColor="#22242b", extras=[]),
  A("hoodie", "#565c68"), A("trousers", "#3a3f4a"), A("boots", "#23262e"),
  [A("cape", "#16264f", length=0.7)])
c("chernets", dict(torsoW=1.35, thigh=0.31, shin=0.3),
  dict(shape="circle", skin="#d7b295", hair=dict(style="balding", color="#5b4a3b")),
  dict(eyes="sleepy", brows="thin", browColor="#4a3b2e", extras=["wrinkles"]),
  A("dress", "#3b2a20", pattern=dict(dots=False, band=False, emblem=None, panel=False, cuffs=False)), A("none", "#3b2a20"), A("boots", "#1c1512"),
  [A("sash", "#b08a3a"), A("glasses", "#1a1512", style="round")])
# Натовп
c("yurba1", dict(torsoW=1.15), dict(shape="square", skin="#c89c7e", hair=dict(style="short", color="#3b3029")),
  dict(eyes="dot", brows="bushy", browColor="#2b221c", extras=["beard"]), A("hoodie", "#39424b"), A("trousers", "#2a2d35"), A("boots", "#19181c"), [A("beanie", "#5a1f22", pom=False)])
c("yurba2", dict(torsoW=1.0), dict(shape="egg", skin="#d9b79d", hair=dict(style="bun", color="#4a3a35")),
  dict(eyes="sleepy", brows="thin", browColor="#3a2c27", extras=[]), A("jacket", "#4b2f47", shirt="#1d1a20"), A("skirt", "#2b2531", length=0.42, flare=0.08), A("boots", "#17151a"), [A("headscarf", "#2c3a4c")])
c("yurba3", dict(torsoW=1.45, limbW=1.2), dict(shape="wide", skin="#b98a6c", hair=dict(style="short", color="#1c1816")),
  dict(eyes="sleepy", brows="brush", browColor="#1c1816", extras=["moustache"]), A("jacket", "#6a5631", shirt="#26222a"), A("trousers", "#2d2a30"), A("shoes", "#17151a"), [A("hat", "#2b2320")])
# Чумний лікар: маска з дзьобом домальовується у сцені
c("likar", dict(torso=0.36, torsoW=1.0), dict(shape="tallOval", skin="#141318", hair=dict(style="none", color="#141318")),
  dict(eyes="dot", brows="none", browColor="#141318", extras=[]), A("dress", "#17161c", pattern=dict(dots=False, band=False, emblem=None, panel=False, cuffs=False)), A("none", "#17161c"), A("boots", "#0d0c10"), [A("hat", "#141318"), A("cape", "#17161c", length=0.8)])
