# If you cannot run code

Reproduce the look with whatever you have: an image or video generator, a 3D or 2D animation tool, or hand drawing instructions. Give the tool this specification, including the hex colours. Show it the `references/` images if it accepts images.

## Overall style
A vertical 9:16 cartoon.
- **Characters:** flat 2D hand-inked stickmen, like a children's-book ink drawing coloured with flat fills.
- **World:** a simple, solid 3D world with toon shading in 3 light steps.
- **One drawn finish over both:** slightly wobbly dark-brown ink outlines (`#211712`) on every object edge, fine diagonal cross-hatching in shadowed areas, warm paper grain across the whole image, a soft warm vignette, and pale warm haze (`#e6d9c2`) swallowing distant objects.
- **Light:** warm late-afternoon (`#ffd49a`), coming from the upper left-front. Long soft cast shadows of everything, characters included, fall on the ground toward the lower right.

## Characters
- **Shape:**
  - big bean or egg heads, about ⅓ of the total height;
  - thin tapered ink-line limbs;
  - small mitten hands;
  - simple flat clothes with sharp hems and a few ink fold strokes.
- **Near and far limbs:** the limbs behind the body are darker and cooler (`#33293d`). The near limbs have a thin cream halo where they cross the body and a warm orange rim light (`#ffb257`) on their upper-right edges.
- **Faces:**
  - large oval eyes with white highlights;
  - brush-stroke brows;
  - pink blush;
  - very readable expressions (happy arcs, wide surprised eyes, angry slanted lids);
  - occasional blinks.
- **The hero:**
  - bean head, skin `#f4e6cb`, black tuft hair;
  - an **orange-yellow cap** (`#e8a12a`);
  - a **royal-blue tee** (`#2f62c4`) with a **red/cream Ukrainian ornament band** (`#d23a2e`/`#f6e7c8`) at the hem and cuffs;
  - **tan shorts** (`#c9a46a`);
  - **cream sneakers** (`#f6efe2`).
- **Other characters** change their silhouette: a granny with a bun, headscarf and cane; a girl with a flower wreath and ribbons; a kozak with a long moustache, red sharovary trousers and a blue sash; a teacher in glasses and a jacket.
- Characters stay **flat drawings standing upright in the 3D world**, always turned mostly toward the camera, never seen edge-on.

## World and camera
- **Camera:**
  - an **eye-level** perspective camera (up to half a head above the eyes), never a low angle on a character;
  - **turned 10–40° from a straight side view**;
  - a wide lens, about 70–80° vertical FOV (close-ups about 60°);
  - always moving: slow pushes, arcs and cranes, one new composition every 1.5–3.5 s, cuts only on a jump in place or time.
- **Depth in every frame:**
  - a foreground element at a bottom corner (grass clump, flower pot, crate);
  - the characters in the middle (wide shots: the whole figure; close-ups: the face, with the eyes at 28–45 % of the height);
  - midground fences, kerbs or benches running diagonally away;
  - background houses showing two walls and a pitched roof, round-canopy trees, hills or rooftops fading into haze.
- **Materials:**
  - grass `#90ad5a` with small ink blade strokes;
  - dirt paths `#c9a978`;
  - paving `#b9ad9c`;
  - wooden boards `#b9824f`;
  - pastel house walls (`#e6c9a0`, `#d9a98c`, `#cfd3b0`);
  - sky from a warm cream horizon to soft blue, with inked cumulus clouds.
- **Never:** a flat painted backdrop, a straight-on side view, photorealism, 3D-modelled characters, glossy plastic shading, neon colours, or text on screen other than in-world signs.

## Motion (for video tools)
- 30 fps.
- The camera never stops: gentle push-ins, arcs and cranes in every shot, 0.5–0.8 s eased moves between framings, 1–4° roll, motion blur, and shake only on impacts.
- Snappy cartoon acting: anticipation before actions, squash and stretch, arcs.
- Hold reactions about ½ s after each gag.
- The ink outlines boil subtly, changing every 2 frames.

## Prompt template
"Vertical 9:16 cartoon frame. Flat hand-inked 2D stickman characters with big bean-shaped heads and thin ink limbs stand in a simple volumetric 3D toon-shaded world. Wobbly dark-brown ink outlines, cross-hatching in the shadows, warm paper grain, warm late-afternoon sun with long cast shadows, pale warm haze in the distance. Eye-level wide-lens camera, 25° off side view, foreground grass clump in the bottom corner, fences running diagonally into depth, houses with visible side walls and roofs behind. Main character: orange-yellow cap, royal-blue t-shirt with a red-and-cream Ukrainian ornament band, tan shorts, cream sneakers, big oval eyes with highlights, pink blush. [scene/action]. Characters fill about half the frame height. No text."
