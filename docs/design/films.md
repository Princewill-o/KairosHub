# Films, voices and missions

## Films
A film is data (`game/core/film.ts`): a set, a cast, crowds, and steps. Each step has one spoken line, a camera and things for people to do, and lasts as long as the line. `film-stage.ts` acts it out, `film-player.tsx` shows it with captions, Pause, Skip, Next and a Voices switch.

- `bible-films.ts`: an opening for all 24 LTBS chapters, plus the fight itself for David and Goliath. Characters speak short KJV lines or plain retellings. Nothing graphic: Goliath sways and falls.
- `life-films.ts`: a scene for every Kairos Life decision, one line of data each. It ends on the Kharis message the decision links to and the question that message puts.
- Preview any of them: `/world/index.html?film=david:4:end` or `?scene=t-shoplift&kind=temptation&age=20`.

Crowds are posed once and drawn in one batch, so an army of 80 costs about as much as three people. Reduced motion keeps the camera still and puts people straight in their places.

**Messages.** The questions (`ASKS`) and every line spoken in a scene are written for the game. They are never presented as the preacher's words.

## Voices
Recorded with Kokoro v1.0 (hexgrad, Apache-2.0) on our own machine; no person's voice was copied. `node scripts/voices/lines.mjs > lines.json`, then `python3 scripts/voices/record.py lines.json <model folder>`. Unchanged lines are kept. A line with no recording falls back to the device's own voice, then to reading time. `films.test.mjs` fails if a line has no recording.

## Missions
`game/core/missions.ts`: one mission per message, four steps, the first always the study. The game reports what happened with `did("pray")`, `did("read", "LUK 16")` and so on. Finishing pays Grace online, and strengthens the walk with God in Kairos Life.

## Animals
`animals3d.ts` builds every four-legged animal from its proportions, and birds from theirs. Original work. `wildlife3d.ts` lets them loose outdoors.
