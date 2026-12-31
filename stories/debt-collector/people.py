"""The cast of Ledger Square. Every spec is new; the rig and the ink look belong to the engine."""

import fast  # noqa: F401  (puts the engine on the path)
from engine.characters.presets import hero


def who(name, body, shape, skin, hair, face, clothes, acc=()):
    return hero.remix(name, body=body, head=dict(shape=shape, skin=skin, hair=hair), face=face, clothes=clothes, accessories=list(acc))


def wear(top, bottom, shoes):
    return dict(top=top, bottom=bottom, shoes=shoes)


# Tall and narrow, a plum coat to the shins, a top hat with a brass band, half-asleep eyes that miss nothing.
collector = who("collector", dict(torso=.345, torsoW=.96, thigh=.325, shin=.325, upperArm=.225, foreArm=.225, headR=.19), "tallOval", "#d9cdbf",
    dict(style="short", color="#8d8a92"), dict(eyes="sleepy", brows="bushy", browColor="#6f6c76", blush=0, extras=["moustache"]),
    wear(dict(type="jacket", color="#3b2f4a", shirt="#efe6d2", tie="#9c2f38"), dict(type="trousers", color="#2b2836"), dict(type="shoes", color="#1f1a22")),
    [dict(type="tophat", color="#2f2740", band="#c99a3a"), dict(type="coat", color="#3b2f4a", length=.47), dict(type="scarf", color="#9c2f38"), dict(type="glasses", color="#c99a3a")])

greg = who("greg", dict(torso=.33, torsoW=1.36, thigh=.25, shin=.24, limbW=1.12), "square", "#e6b48c",
    dict(style="short", color="#5b3a24"), dict(eyes="oval", brows="bushy", extras=["beard-stubble"]),
    wear(dict(type="tee", color="#d8642f", pattern=dict(band="#f4e3c0", emblem=None)), dict(type="shorts", color="#2e4a63"), dict(type="sneakers", color="#58b0a4")),
    [dict(type="headband", color="#f4e3c0")])

maya = who("maya", dict(torso=.29, torsoW=.95, thigh=.275, shin=.27), "circle", "#8f5f43",
    dict(style="bun", color="#2a1c1c"), dict(eyes="oval", brows="thin", extras=[]),
    wear(dict(type="hoodie", color="#e0b13c"), dict(type="trousers", color="#3c5674"), dict(type="sneakers", color="#efe8da")),
    [dict(type="headphones", color="#c94f5b"), dict(type="scarf", color="#4d8f86")])

granny = who("granny", dict(torso=.275, torsoW=1.22, thigh=.2, shin=.195, headR=.2), "circle", "#f0d6bd",
    dict(style="bun", color="#eceaf0"), dict(eyes="button", brows="bushy", browColor="#b9b4bd", blush=.4, extras=["wrinkles"]),
    wear(dict(type="dress", color="#4f7a4a", pattern=dict(dots="#f0e3c4")), dict(type="none"), dict(type="boots", color="#6e3b2a")),
    [dict(type="apron", color="#f3e9d6", pocket="#c94f3a"), dict(type="glasses", color="#7a4a2c")])

painter = who("painter", dict(torso=.32, torsoW=.86, thigh=.3, shin=.295), "egg", "#e9c3a0",
    dict(style="long", color="#b4552d"), dict(eyes="sleepy", brows="thin", extras=["goatee"]),
    wear(dict(type="jacket", color="#5f7fa0", shirt="#f3ead8", tie="#d98f3a"), dict(type="trousers", color="#5a4a3e"), dict(type="shoes", color="#3a2a20")),
    [dict(type="beret", color="#c0392e"), dict(type="scarf", color="#e8c04a")])

merchant = who("merchant", dict(torso=.31, torsoW=1.5, thigh=.225, shin=.215), "wide", "#c98d62",
    dict(style="balding", color="#2b2026"), dict(eyes="button", brows="bushy", extras=["moustache"]),
    wear(dict(type="jacket", color="#2f7a72", shirt="#f3ead8", tie="#e0a92e"), dict(type="trousers", color="#6a3040"), dict(type="shoes", color="#2a1c1c")),
    [dict(type="hat", color="#6a3040", band="#e0a92e")])

baker = who("baker", dict(torso=.33, torsoW=1.42, thigh=.24, shin=.235), "circle", "#f0cbb0",
    dict(style="short", color="#d9d3cc"), dict(eyes="dot", brows="bushy", browColor="#b8b0a8", blush=.6, extras=["moustache"]),
    wear(dict(type="tee", color="#f1ece2"), dict(type="trousers", color="#6b86a0"), dict(type="shoes", color="#4a3428")),
    [dict(type="chefhat", color="#fbf6ea"), dict(type="apron", color="#e2c7a0", pocket="#b5533a")])

theo = who("theo", dict(torso=.3, torsoW=.84, thigh=.285, shin=.28), "tallOval", "#f1dcc2",
    dict(style="curls", color="#6a4a86"), dict(eyes="oval", brows="thin", extras=["freckles"]),
    wear(dict(type="hoodie", color="#7a8f6a"), dict(type="trousers", color="#a08a72"), dict(type="shoes", color="#b86a52")),
    [dict(type="glasses", color="#3a2430", style="square")])

iris = who("iris", dict(torso=.3, torsoW=.98, thigh=.265, shin=.26), "egg", "#b97f58",
    dict(style="braid", color="#5c5560", ribbon="#d9a23a"), dict(eyes="sleepy", brows="brush", extras=["wrinkles"]),
    wear(dict(type="vyshyvanka", color="#d9cdb8", pattern=dict(band=False)), dict(type="skirt", color="#27506a"), dict(type="boots", color="#5a3420")),
    [dict(type="vest", color="#7a4a2c") if False else dict(type="apron", color="#7a4f34", pocket="#c99a3a"), dict(type="goggles", color="#c99a3a")])

dale = who("dale", dict(torso=.31, torsoW=1.1, thigh=.26, shin=.255), "bean", "#eec6a2",
    dict(style="tufts", color="#a8743c"), dict(eyes="oval", brows="brush", extras=["moustache-small"]),
    wear(dict(type="hoodie", color="#8f2f3a"), dict(type="trousers", color="#4a5a48"), dict(type="sneakers", color="#d9d0c0")),
    [dict(type="santa", color="#c8322c")])

sam = who("sam", dict(torso=.315, torsoW=1.04, thigh=.28, shin=.275), "egg", "#dba57c",
    dict(style="short", color="#4a3a34"), dict(eyes="sleepy", brows="brush", extras=["beard-stubble"]),
    wear(dict(type="hoodie", color="#8fa3ad"), dict(type="trousers", color="#5b5a66"), dict(type="shoes", color="#8a5a44")))

fan = who("fan", dict(torso=.28, torsoW=.92, thigh=.26, shin=.26), "bean", "#f3cfae",
    dict(style="pigtails", color="#e08a3a", ribbon="#58b0a4"), dict(eyes="oval", brows="thin", extras=["freckles"]),
    wear(dict(type="jacket", color="#c65b7c", shirt="#f3ead8", tie="#f3ead8"), dict(type="skirt", color="#4a3a5a"), dict(type="boots", color="#f0e0c8")),
    [dict(type="beanie", color="#58b0a4")])

# Neighbours for the queue and the square.
_n = [("#f0d2b0", "short", "#3a2a20", "hoodie", "#4d7f9a", "beanie", "#d9a23a"), ("#7a4f38", "curls", "#1f1618", "jacket", "#a8524a", "scarf", "#e9dcc0"),
      ("#e8bd94", "bob", "#8a4a2c", "dress", "#5a4f86", "beret", "#e8c04a"), ("#c98d62", "short", "#241a1c", "jacket", "#5d7a4e", "cap", "#b5533a"),
      ("#f4dcc8", "ponytail", "#e2c26a", "hoodie", "#c9743c", "scarf", "#4d8f86"), ("#dba57c", "balding", "#9a948e", "jacket", "#6a5a4a", "scarf", "#8d63c9"),
      ("#8f5f43", "twobuns", "#2a1c1c", "dress", "#c94f5b", "scarf", "#f3e6cc"), ("#efcfae", "spiky", "#b06a2c", "hoodie", "#6d8f5a", "headphones", "#d2433a")]
folk = [who(f"n{i}", dict(torso=.28 + .02 * (i % 3), torsoW=(1.0, 1.25, .9, 1.35, .95, 1.15, 1.0, .92)[i], thigh=.235 + .02 * (i % 4), shin=.235 + .02 * (i % 4)),
            ("bean", "egg", "circle", "wide", "tallOval", "square", "circle", "bean")[i], s, dict(style=h, color=hc, ribbon=ac), dict(eyes=("oval", "dot", "button", "sleepy")[i % 4], brows=("brush", "thin", "bushy")[i % 3], extras=[["moustache"], [], [], ["beard"], ["freckles"], ["moustache", "wrinkles"], [], []][i]),
            wear(dict(type=top, color=tc, **(dict(shirt="#efe6d2", tie=ac) if top == "jacket" else {})), dict(type="none") if top == "dress" else dict(type="trousers", color=("#3c4a63", "#4a3c34", "#444", "#5a4a5e")[i % 4].replace("#444", "#444444")), dict(type="boots", color=("#3a2a24", "#6a4a34")[i % 2])),
            [dict(type=acc, color=ac)])
        for i, (s, h, hc, top, tc, acc, ac) in enumerate(_n)]

main = (collector, greg, maya, granny, painter, merchant, baker, theo, iris, dale, sam, fan)

mom = who("mom", dict(torso=.29, torsoW=1.12, thigh=.25, shin=.245), "circle", "#8f5f43",
    dict(style="bob", color="#8a7f82"), dict(eyes="oval", brows="thin", extras=["wrinkles"]),
    wear(dict(type="dress", color="#a8524a", pattern=dict(dots="#f0e3c4")), dict(type="none"), dict(type="boots", color="#5a3420")),
    [dict(type="scarf", color="#e0b13c")])
