"""Ink stickman cast. A character is the same JSON spec that stickman-ink-films uses (rig/spec.js)."""

import json
from dataclasses import dataclass, replace
from functools import lru_cache
from pathlib import Path

CAST = Path(__file__).with_name("cast")

DEFAULT = {
    "name": "hero",
    "body": dict(torso=0.30, upperArm=0.215, foreArm=0.215, thigh=0.27, shin=0.265, headR=0.2,
                 torsoW=1.0, limbW=1.0, taper=1.0, handSize=1.0),
    "head": dict(shape="bean", skin="#f4e6cb", skinLight="#fff8e8", skinShade="#b8a3bf",
                 hair=dict(style="tufts", color="#211712")),
    "face": dict(eyes="oval", brows="brush", browColor=None, blush=1.0, extras=[]),
    "clothes": {
        "top": dict(type="tee", color="#2f62c4", dark="#1d3a7e", light="#4f86e0", shirt="#f3ead8", tie=None,
                    pattern=dict(band=True, stripes=False, dots=False, emblem="sun", panel=False, cuffs=True)),
        "bottom": dict(type="shorts", color="#c9a46a", light="#e8cf9c", length=0.36, flare=0.08, band=False),
        "shoes": dict(type="sneakers", color="#f6efe2", sole="#fffaf2", accent=None),
    },
    "accessories": [dict(type="cap", color="#e8a12a", dark="#b86d17")],
    "palette": dict(ink="#211712", rim="#ffb257", ornament="#d23a2e", cream="#f6e7c8"),
}
CHOICES = {
    "head.shape": "bean circle egg square tallOval wide",
    "head.hair.style": "tufts none short bob pigtails bun oseledets twobuns curls ponytail braid long spiky balding",
    "face.eyes": "oval dot sleepy button",
    "face.brows": "brush thin bushy none",
    "clothes.top.type": "tee hoodie vyshyvanka jacket dress none",
    "clothes.bottom.type": "shorts trousers sharovary skirt none",
    "clothes.shoes.type": "sneakers shoes boots barefoot",
}
ACCESSORIES = (
    "cap hat panama sunhat wreath headscarf beanie beret glasses scarf backpack bag cape cane sash "
    # Drawn in wear.py.
    "crown hardhat firehat chefhat peaked tophat cowboy pirate wizard santa knight spacehelmet headphones nursecap bunnyears "
    "catears horns halo bow eyepatch headband graduation partyhat sporthelmet goggles mask ninja veil turban "
    "apron coat vest tie bowtie medal necklace stethoscope armor badge airtank wings toolbelt lifebelt quiver"
).split()

# Face channels, same numbers as face/faces.js. The rest of the engine's names are kept as extra moods.
CHANNELS = (
    "eyeW eyeH happyArc pupil lidAngry lidSad browY browSad browAngry mouthOpen mouthCurve mouthW teeth blush "
    "sweat tears blink gazeX gazeY"
).split()
_BASE = dict(eyeW=1, eyeH=1, mouthCurve=0.4, mouthW=0.8)
EMOTIONS = {
    "neutral": {},
    "happy": dict(happyArc=1, browY=0.012, mouthOpen=0.75, mouthCurve=1.3, mouthW=1.25, teeth=0.6, blush=1),
    "surprised": dict(eyeW=1.25, eyeH=1.3, pupil=1, browY=0.03, browSad=0.3, mouthOpen=1, mouthCurve=-0.1,
                      mouthW=0.55, blush=0.2),
    "angry": dict(eyeW=1.05, lidAngry=1, browY=-0.008, browAngry=1, mouthOpen=0.4, mouthCurve=-0.5, mouthW=1,
                  teeth=1, blush=0.3),
    "sad": dict(eyeW=0.95, eyeH=0.95, lidSad=0.7, browY=0.008, browSad=1, mouthOpen=0.15, mouthCurve=-1,
                mouthW=0.75, blush=0.1, sweat=1),
    "smug": dict(eyeH=0.8, lidAngry=0.45, browY=0.004, browAngry=0.3, mouthCurve=1, mouthW=0.95, blush=0.3),
    "scared": dict(eyeW=1.2, eyeH=1.35, pupil=1, lidSad=0.2, browY=0.03, browSad=1, mouthOpen=0.6,
                   mouthCurve=-0.9, mouthW=0.9, teeth=1, sweat=1),
    "joy": dict(happyArc=1, browY=0.016, mouthOpen=0.9, mouthCurve=1.5, mouthW=1.3, teeth=0.7, blush=1.2),
    "laugh": dict(eyeH=0.7, happyArc=1.3, browY=0.02, browSad=0.2, mouthOpen=1.25, mouthCurve=1.6, mouthW=1.35,
                  teeth=1, blush=1.4, tears=0.35),
    "fear": dict(eyeW=1.3, eyeH=1.45, pupil=1, lidSad=0.3, browY=0.035, browSad=1.2, mouthOpen=0.7,
                 mouthCurve=-1.1, teeth=1, sweat=1.2),
    "rage": dict(eyeW=1.1, eyeH=0.9, lidAngry=1.3, browY=-0.012, browAngry=1.4, mouthOpen=0.8, mouthCurve=-0.8,
                 mouthW=1.15, teeth=1, blush=0.9),
    "cry": dict(eyeW=0.9, eyeH=0.85, lidSad=1, browY=0.012, browSad=1.3, mouthOpen=0.7, mouthCurve=-1.3,
                mouthW=0.95, blush=0.6, tears=1),
    "shock": dict(eyeW=1.4, eyeH=1.5, pupil=1, browY=0.045, browSad=0.2, mouthOpen=1.3, mouthCurve=-0.3,
                  mouthW=0.6, sweat=0.6),
    "smile": dict(mouthCurve=1.2, mouthW=1.05, blush=0.5, browY=0.004),
    "squint": dict(eyeH=0.5, lidAngry=0.2, browY=-0.006, browAngry=0.4, mouthCurve=-0.2),
    "determined": dict(lidAngry=0.55, browY=-0.004, browAngry=0.8, mouthCurve=0.1, mouthW=0.9),
    "blink": dict(blink=1),
}


def face(expression):
    """Name, {name: weight, channel: value} or a ready tuple -> tuple of channel values."""
    if isinstance(expression, tuple):
        return expression
    mix = {expression: 1.0} if isinstance(expression, str) else dict(expression)
    own = {k: mix.pop(k) for k in list(mix) if k in CHANNELS}
    unknown = set(mix) - set(EMOTIONS)
    if unknown:
        raise ValueError(f"Unknown expression {', '.join(sorted(unknown))}. Use {', '.join(EMOTIONS)}")
    total = sum(mix.values()) if mix else 0
    if total < 1:
        mix["neutral"] = mix.get("neutral", 0) + 1 - total
        total = 1
    out = {c: 0.0 for c in CHANNELS}
    for name, w in mix.items():
        for c in CHANNELS:
            out[c] += w / total * EMOTIONS[name].get(c, _BASE.get(c, 0))
    out.update(own)
    return tuple(round(float(out[c]), 4) for c in CHANNELS)


def _merge(a, b):
    if not isinstance(b, dict):
        return b
    out = dict(a) if isinstance(a, dict) else {}
    for k, v in b.items():
        out[k] = _merge(out.get(k), v)
    return out


def tint(a, b, t):
    p, q = ([int(c[i : i + 2], 16) for i in (1, 3, 5)] for c in (a, b))
    return "#" + "".join(f"{int(x + (y - x) * t + 0.5):02x}" for x, y in zip(p, q))


def merge_spec(raw):
    """Same rules as mergeSpec() in rig/spec.js: a part given only by its colour gets its own shades."""
    raw = json.loads(json.dumps(raw))
    c = raw.get("clothes", {})
    for part, shades in (
        ("top", dict(dark=("#1a1430", 0.42), light=("#fff2dc", 0.22))),
        ("bottom", dict(light=("#fff2dc", 0.35))),
        ("shoes", dict(sole=("#fff2dc", 0.4))),
    ):
        if c.get(part, {}).get("color"):
            for k, (to, t) in shades.items():
                c[part].setdefault(k, tint(c[part]["color"], to, t))
    if raw.get("head", {}).get("skin"):
        raw["head"].setdefault("skinLight", tint(raw["head"]["skin"], "#ffffff", 0.55))
        raw["head"].setdefault("skinShade", tint(raw["head"]["skin"], "#6e5a8a", 0.38))
    out = _merge(DEFAULT, raw)
    top = c.get("top", {})
    if top.get("type", "tee") != "tee" and "pattern" not in top:
        out["clothes"]["top"]["pattern"] = {}
    for path, options in CHOICES.items():
        v = out
        for k in path.split("."):
            v = v[k]
        if v not in options.split():
            raise ValueError(f"{out['name']}: {path} = {v!r}. Use {', '.join(options.split())}")
    for a in out["accessories"]:
        if a["type"] not in ACCESSORIES:
            raise ValueError(f"{out['name']}: accessory {a['type']!r}. Use {', '.join(ACCESSORIES)}")
    return out


# Skull half-sizes in head radii: width, up, down, front, back.
SHAPES = dict(
    bean=(1.02, 0.95, 1.01, 1.05, 0.97),
    circle=(1.0, 1.0, 1.0, 1.0, 1.0),
    egg=(1.02, 1.10, 0.98, 1.0, 1.0),
    square=(1.0, 0.90, 0.97, 1.0, 1.0),
    tallOval=(0.86, 1.16, 1.16, 0.92, 0.92),
    wide=(1.12, 0.88, 0.88, 1.03, 1.03),
)


@lru_cache(None)
def _data(text):
    return merge_spec(json.loads(text))


@dataclass(frozen=True)
class CharacterSpec:
    name: str
    text: str = "{}"  # the raw JSON spec; hashable, so one spec can key materials and casts
    expression: object = "neutral"

    def __post_init__(self):
        merge_spec(json.loads(self.text))
        face(self.expression)

    @property
    def data(self):
        return _data(self.text)

    @property
    def ratio(self):
        w, up, down, *_ = SHAPES[self.data["head"]["shape"]]
        return 2 * w / (up + down)

    @property
    def band(self):
        return round(self.ratio - 0.04, 4), round(self.ratio + 0.04, 4)

    def has(self, kind):
        return next((a for a in self.data["accessories"] if a["type"] == kind), None)

    def remix(self, name, **parts):
        """A variation: hero.remix("Marko", head={"hair": {"style": "spiky"}}, accessories=[])."""
        return replace(self, name=name, text=json.dumps(_merge(json.loads(self.text), parts), ensure_ascii=False))


def load(source, name=None, expression="neutral"):
    """A spec file from stickman-ink-films (path), a cast name or a dict -> CharacterSpec."""
    if isinstance(source, dict):
        raw, stem = source, source.get("name", "character")
    else:
        path = Path(source)
        path = path if path.suffix else CAST / f"{source}.json"
        raw, stem = json.loads(path.read_text(encoding="utf-8-sig")), path.stem
    return CharacterSpec(name or stem, json.dumps(raw, ensure_ascii=False), expression)


hero, girl, granny, halia, petro, kozak, wife, teacher, saint = map(
    load, ("hero", "girl", "granny", "halia", "petro", "kozak", "wife", "teacher", "saint")
)
cake_boy, cake_dad, cake_sis = map(load, ("cake_boy", "cake_dad", "cake_sis"))
zoriana, myron, lev = map(load, ("zoriana", "myron", "lev"))
cast = (hero, girl, granny, halia, petro, kozak, wife, teacher, saint, cake_boy, cake_dad, cake_sis, zoriana, myron, lev)

# Ready roles for any story. `role("chef")` or `from engine.characters.presets import chef`.
ROLES = dict(
    work="doctor nurse chef policeman policewoman firefighter builder farmer businessman boss courier pilot captain detective judge scientist painter lifeguard".split(),
    fairy="king queen prince princess knight wizard witch pirate sultan archer vampire ninja angel devil elf santa cowboy astronaut superhero supergirl".split(),
    people="boy little_girl student graduate gamer rapper hacker athlete boxer grandpa bride groom".split(),
)


@lru_cache(None)
def role(name):
    return load(name)


def __getattr__(name):
    if any(name in names for names in ROLES.values()):
        return role(name)
    raise AttributeError(name)
