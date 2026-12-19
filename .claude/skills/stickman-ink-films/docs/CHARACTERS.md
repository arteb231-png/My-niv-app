# Characters: the hero, the palette, ready specs, generator, hand-made specs

## The approved hero (v4) and the palette

The hero is the default spec (`specs/hero.json` is empty on purpose; every default lives in `rig/spec.js` → `DEFAULT_SPEC`). Any spec you write is deep-merged over him.

**Body and head**
- **Build:** a stickman about 1.25 m tall with a **big bean-shaped head** (radius 0.2 m, about ⅓ of the total height).
- **Bones:** torso 0.30, upper arm 0.215, forearm 0.215, thigh 0.27, shin 0.265 m.
- **Strokes:** thin variable-width ink limbs that taper at the wrists and ankles.
- **Head:** skin `#f4e6cb`, light `#fff8e8`, shade `#b8a3bf`. A thick ink outline that is heavier at the bottom-left, and a warm rim crescent on the upper right.
- **Face:**
  - **hair:** black ink tufts `#211712`;
  - **eyes:** big oval eyes with white highlights;
  - **brows:** brush-stroke;
  - **cheeks:** pink blush.

**Clothes**
- **Top:**
  - A **blue tee**: base `#2f62c4`, dark `#1d3a7e`, light `#4f86e0`, highlight `#8fb3ea`.
  - A red-and-cream **Ukrainian ornament band** at the hem and on the cuffs: ornament `#d23a2e`, cream `#f6e7c8`.
- **Shorts:** tan, `#c9a46a` with light `#e8cf9c`.
- **Sneakers:** cream, `#f6efe2` with sole `#fffaf2`.
- **Cap:** signature **orange-yellow**, `#e8a12a` with shade `#b86d17`.

**Ink and depth**
- Ink `#211712`.
- **Far limbs** (the ones behind the body) are drawn first in a cool dark `#33293d` with no rim.
- **Near limbs** get a paper halo cut, a warm rim `#ffb257` on the upper right, then ink.

**World palette** (the stage defaults)

| Element | Colour |
|---|---|
| Grass | `#90ad5a` with ink blade strokes |
| Dirt path | `#c9a978` |
| Paving | `#b9ad9c` |
| Boards | `#b9824f`–`#c48d58` |
| Sun | `#ffd49a` (intensity 3.3) |
| Hemisphere light | sky `#bcd7ff` / ground `#7d7048` |
| Haze/fog | `#e6d9c2` (indoor `#e9dcc4`) |
| Sky | warm horizon (0.98,0.87,0.70) → blue (0.34,0.56,0.88), soft inked clouds |
| Hills | `#88a85a`/`#7c9c56` |
| Paper | `#f4e6cb` |

Contrast every character against the scene, for example a blue outfit against warm walls.

**Other ready characters** in `specs/`:

| Spec | Character |
|---|---|
| `granny` | bun, wrinkles, vyshyvanka, cane |
| `teacher` | glasses, jacket |
| `girl` | flower wreath with ribbons, pigtails |
| `kozak` | oseledets hairstyle, moustache, sharovary trousers, sash |
| `wife` | bob haircut, round glasses, mustard jacket, blue skirt |
| `saint` | tall-oval head, bun, navy suit, red handbag |
| `cake_boy` | kid: bean head, tufts, blue cap, tee, shorts (from `scene/cake`) |
| `cake_dad` | heavy adult: wide head, short hair, moustache, tee, trousers (from `scene/cake`) |
| `cake_sis` | thin kid: round head, pigtails, dress (from `scene/cake`) |

`specs/hero.json` is empty on purpose (all defaults). `specs/qa/` holds test specs, not cast.

## Generator (`tools/new_character.py`)

**New looks (Dec 2026):**

| Option | New values |
|---|---|
| hair | `ponytail`, `braid`, `long`, `spiky`, `balding` |
| headwear | `beanie` (knit hat with an optional pompom), `beret` |
| facial | `beard` (full, with a hole around the mouth so speech still reads), `goatee` |
| top pattern | `--pattern plain\|stripes\|dots\|emblem` (tee, hoodie, dress) |
| extras | `tie` (picks a jacket) |

The age pools use them: ponytails and braids for kids and teens, beanies for teens, berets and balding for adults and elders. In a hand-made spec, use for example `"hair":{"style":"braid","ribbon":"#d23a2e"}`, `{"type":"beanie","color":"#c0392b","pom":true}`, `{"type":"beret","tilt":-0.15}`, face extras `"beard"` or `"goatee"` (colour from `hair.beard`), and `top.pattern.dots:"#fff"`. Test specs live in `specs/qa/new/`.


```bash
python3 tools/new_character.py --list                                   # every option value
python3 tools/new_character.py --random --seed 11 --count 3 --prefix ep1 --cast-sheet out/ep1_cast.png
python3 tools/new_character.py --name baba --age elder --build short --hair bun --headwear headscarf --extras cane --sheet
```
- Options: `--age kid|teen|adult|elder`, `--build thin|average|heavy|tall|short`, `--head`, `--hair`, `--headwear`, `--facial`, `--glasses`, `--top/--bottom/--shoes`, `--extras scarf,bag,...`, `--skin`, `--eyes`, `--hue`. Anything not given is chosen at random (`--seed` makes it repeatable).
- The palette is **auto-distinct**: each new character is scored against `specs/*.json` (`--against none` to ignore them) and against the rest of the new cast (different hue ≥ 50°, different headwear, hair and head shape, age/build mix).
- Specs go to `specs/` (`--out-dir` to change; it must stay inside the package root for sheets to render). `--cast-sheet` makes a labelled line-up PNG; always look at it.
- Check a hand-made character on its sheet before using it:

```bash
python3 make_character.py specs/<name>.json --out out/<name>/      # out/<name>/sheet.png (turnaround + emotions) + still.png
python3 make_character.py --lineup specs/hero.json,specs/<name>.json --out out/lineup.png
```

### Outfits by age

- `tools/new_character.py` draws outfits from age-appropriate pools, still random and distinct:

| Age | Top | Bottom | Shoes | Headwear | Extras |
|---|---|---|---|---|---|
| kid | tee / hoodie / dress | shorts | sneakers | cap / panama | backpack |
| teen | hoodie / jacket | trousers | — | cap | — |
| adult | jacket / tee / vyshyvanka | trousers / skirt | shoes | hat / headscarf | bag |
| elder | vyshyvanka / jacket / dress | trousers / sharovary / skirt | shoes / boots | hat / headscarf | cane |

- Colours get calmer with age.
- `--ages all` gives one character per age group (or a list: `--ages kid,kid,adult`). Any explicit option still wins over the pool.

## Hand-made character

**Fast path:** `tools/new_character.py` (step 2) writes a full spec from a few parameters or at random, keeps the cast distinct, dresses each age appropriately (--ages all = kid, teen, adult, elder) and makes a cast sheet. Then fine-tune the JSON by hand if needed.

**By hand:**

1. Copy the closest preset: `cp specs/granny.json specs/<name>.json`. Change `name`, then edit in this order:
   1. `body`: bone lengths in m, `headR`, `torsoW` for bulk, `limbW`, `taper`.
   2. `head`:
      - `shape`: bean, circle, egg, square, tallOval or wide;
      - `skin`;
      - `hair.style`: tufts, none, short, bob, pigtails, bun, twobuns, curls, oseledets, ponytail, braid, long, spiky or balding;
      - `hair.color`.
   3. `face`:
      - `eyes`: oval, dot, sleepy or button;
      - `brows`: brush, thin, bushy or none;
      - `blush`;
      - `extras`: freckles, moustache, moustache-small, wrinkles, beard-stubble, beard or goatee.
   4. `clothes`:
      - `top.type`: tee, hoodie, vyshyvanka, jacket, dress or none;
      - `bottom.type`: shorts, trousers, sharovary, skirt or none;
      - `shoes.type`: sneakers, shoes, boots or barefoot.

      Giving only `color` derives the shades.
   5. `accessories`: cap, hat, panama, sunhat, wreath, headscarf, beanie, beret, glasses{style:round|square, tint}, scarf, backpack, bag, cape, cane or sash.
   6. `motion`: walkBounce, lean, energy, idleSway, armSwing, stride.
2. Make characters differ in **silhouette** (head shape, height, bulk, hair, one signature accessory), not only in colour.
3. Run `python3 make_character.py specs/<name>.json --out out/<name>/` and check the sheet: readable face, clean overlaps, colours that pop against the scene.
4. Use it with `make_scene.py --chars <name>,...`, or swap actors at render time: `--q 'a=specs/<name>.json&b=specs/girl.json'`.

The full schema and the drawing internals are in `docs/KIT_REFERENCE.md`.
