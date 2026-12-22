# Kairos art bible

Made with the art-direction and art-bible method from
[Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) (MIT, © Donchitos).

**Mood.** A warm, hand-made London where kindness matters. It should feel like opening a good toy box.

| | Rule |
|---|---|
| Camera | Close behind the player, slight tilt; outdoors the ground curves away. |
| Shapes | Faceted low poly. Every edge is chamfered, every post tapers. No bare cubes, no pixel art, nothing Minecraft-like. |
| People | The sculpted people are the most detailed thing on screen. Props stay simpler than faces. |
| Colour | One 32-colour palette for props (`scripts/blockbench-props.js`). Grass is never neon; the strongest colour is kept for things you can use. |
| Light | Two tones: cool in shade, warm in light. The sun sits around 45°, never overhead. Values in `world-light.ts`. |
| Outline | One ink line, drawn by the renderer. Never model or paint outlines. |
| Detail | On the side the player sees. A prop is 200–2,400 triangles. |
| Signature | Violet and gold, and light that spills from doors, lamps and torches. |

## Making a prop
1. Describe it in `scripts/blockbench-props.js`, or draw it in Blockbench and save to `assets-src/blockbench/`.
2. Run `scripts/build-props.mjs` (its header says how). `--from-files` exports hand-edited projects.
3. Place it with `prop(group, "bench", x, z)` from `props3d.ts`. Repeats are batched for you.

## What we looked at, and what we took
Studied for ideas only; no art, code or characters were copied from these games.

- **Animal Crossing: Pocket Camp, The Sims Mobile, Heartopia, inZOI**: one short goal at a time, needs that speak up only when low, a phone as the menu, the world left clear.
- **[Polyworld](https://github.com/softmax-universe/polyworld)** (MIT, © 2026 Softmax): two-colour toon ramp, rim light, a raking sun and a palette per time of day. Rewritten for three.js; no source copied.
- **[Making low poly look good](https://gamedeveloper.com/design/how-to-make-low-poly-look-good)**: flat colours, lighting does the work, warm highlights and cool shade, even polygon density.

## Licences
- Props and their `.bbmodel` files are original Kairos work, modelled in [Blockbench](https://github.com/JannisX11/blockbench) (GPL-3.0 tool; its licence does not cover what you make with it). Blockbench itself is not shipped.
- Polyworld and Claude Code Game Studios are MIT. Ideas and method were used, not files, so no notice has to ship; they are credited here all the same.
