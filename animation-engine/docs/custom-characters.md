# A new ink stickman on the same walk

Every character is one JSON spec, the same file that stickman-ink-films reads. Write only what differs from the hero.

```json
{
  "name": "Ivan",
  "body": { "torso": 0.32, "torsoW": 1.15, "thigh": 0.28, "shin": 0.27 },
  "head": { "shape": "egg", "skin": "#f0d2b0", "hair": { "style": "short", "color": "#3a2a20" } },
  "face": { "eyes": "dot", "brows": "bushy", "extras": ["moustache"] },
  "clothes": {
    "top": { "type": "hoodie", "color": "#3f7a6a" },
    "bottom": { "type": "trousers", "color": "#4a4668" },
    "shoes": { "type": "boots", "color": "#3a2a24" }
  },
  "accessories": [{ "type": "beanie", "color": "#d23a2e" }]
}
```

| Part | Choices |
|---|---|
| `head.shape` | bean, circle, egg, square, tallOval, wide |
| `head.hair.style` | tufts, none, short, bob, pigtails, bun, oseledets, twobuns, curls, ponytail, braid, long, spiky, balding |
| `face.eyes` / `face.brows` | oval, dot, sleepy, button / brush, thin, bushy, none |
| `face.extras` | freckles, wrinkles, moustache, moustache-small, beard, beard-stubble, goatee |
| `clothes.top.type` | tee, hoodie, vyshyvanka, jacket, dress, none |
| `clothes.top.pattern` | band, stripes, dots, panel, cuffs, emblem (sun, star, heart) |
| `clothes.bottom.type` | shorts, trousers, sharovary, skirt, none |
| `clothes.shoes.type` | sneakers, shoes, boots, barefoot |
| `accessories` | cap, hat, panama, sunhat, wreath, headscarf, beanie, beret, glasses, scarf, backpack, bag, cape, cane, sash, crown, hardhat, firehat, chefhat, peaked, tophat, cowboy, pirate, wizard, santa, knight, spacehelmet, headphones, nursecap, bunnyears, catears, horns, halo, bow, eyepatch, headband, graduation, partyhat, sporthelmet, goggles, mask, ninja, veil, turban, apron, coat, vest, tie, bowtie, medal, necklace, stethoscope, armor, badge, airtank, wings, toolbelt, lifebelt, quiver |

A part given only by its `color` gets its own dark and light shades. A top other than a tee has no pattern unless you list one.

```sh
python -m engine new stories/casting --from character-swap
```

Put `ivan.json` into `stories/casting/`. In `scene.py` keep the world, camera, light and walk, and replace the final `scene` assignment.

```python
from pathlib import Path
from engine.characters import load

ivan = load(Path(__file__).with_name("ivan.json"))
taras = hero.remix("Taras", head={"hair": {"style": "curls"}}, accessories=[])
scene = {"hero": make(hero), "ivan": make(ivan), "taras": make(taras)}
```

```sh
python -m engine still stories/casting --at 0.6 2.9 3.6
python -m engine check stories/casting
```

Open `out/grid.jpg` and `out/checks.json`.

1. **Feet first.** A planted heel and toe should move less than 2 pixels at 1080 × 1920.
2. **Head.** The skull mask is tested against the width and height of the chosen head shape.
3. **Light.** The shaded edge should be at least 20% brighter than the neighbouring cheek.
4. **Camera.** Isolated changes in jerk and rotation inside each shot.

If those pass, render the variants and watch the motion. Likeness is your judgement.
