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

## People

Original chunky low-poly toys, sculpted in `kairos-body.ts` and painted in `kairos-paint.ts`.

- Large tapered head in one of five shapes (square, round, pear, tall, wide), pill eyes, wedge nose, short body, arms held slightly out.
- Clothes are painted on; anything that changes the outline (hats, hair, beards, belts, cloaks, bags) is modelled.
- Up to about 9,500 triangles. Never blocky pixels, and never a likeness of a known character.

## Movement

`toy-motion.ts` holds the numbers (tested); `person-fx3d.ts` draws the effects.

- Walks bounce and lean, the head follows a beat late, landings squash. People standing still have small habits.
- Effects pop past full size and then shrink away. Nothing is created while the game runs.
- With reduced motion on, bounce, habits and effects are off and a move becomes a held pose.
- Moves: X on a keyboard, press the left stick on a controller, or the Moves button on touch.

## Worlds

`world-dress.ts` finishes every map, so a new map gets this without extra work.

- Outdoors: a graded sky, low-poly clouds, grass, flowers, pebbles and shrubs. Doors and paths stay clear. Ground cover is drawn in 14-tile patches, and only near the viewer.
- Indoors: a ceiling with lamps, panelled walls, pictures, a rug, plants and real doors, coloured by the kind of room. Ceilings and the front wall face one way, so the overhead camera still sees in.
- Pavement is cool grey so warm buildings and people stand out from it.

## Pictures of people

`scripts/capture-people.mjs` draws the wardrobe portraits and the character studio's buttons from the game's own models. Run it after changing bodies, clothes or options.

## Kharis messages

`public/kharis-messages.mjs` holds the study breakdowns. Titles, dates and passages come from the church's podcast listing; the study notes are ours and must stay labelled as not the preacher's words. Never add a quotation from a sermon without checking the recording.

## Bible stories

- `soft-shapes.ts`: use `carved` instead of a plain box and `tapered` for stone and mud brick, so nothing reads as a block.
- LTBS chapters stand on `story-land3d.ts` (hills, harvest, wilds, palace, Babylon, den); `story-scene3d.ts` adds each chapter's props and people. Keep the walkway, x 11 to 19, clear.
- Kids' walk pictures: run `scripts/capture-kids.mjs` after changing people or props.
