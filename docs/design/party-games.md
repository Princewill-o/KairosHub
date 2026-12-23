# Fellowship Games

Called "party" in the code and in links (`#party/CODE`), so old invites keep working.

Eleven live games for up to 12 players, with computer players filling in. All rules, arenas and models are our own.

| Game | From | What you do |
| --- | --- | --- |
| Bible Build Battle | many stories | Build the scene you are given, tour everyone's, give stars |
| Higher Ground | Genesis 7 | Climb to the ark before the water reaches you |
| Walls of Jericho | Joshua 6 | Stay up while the wall falls away |
| The Lost Sheep | Luke 15 | Two teams bring sheep home |
| Armour of God | Ephesians 6 | Collect all the pieces |
| Through the Sea | Exodus 14 | Cross before the water closes |
| Manna Rush | Exodus 16 | Gather what falls |
| The Narrow Way | Matthew 7 | Stand on the right answer |
| The Fiery Furnace | Daniel 3 | Jump the low flames, stand under the high ones; the outer stones fall away |
| Giants Fall | 1 Samuel 17 | Everybody against Goliath: gather stones, get round his shield, sling |
| Run the Race | Hebrews 12:1 | Three laps by chariot, with slides, speed strips and gifts |

Every round opens with a countdown and ends on a podium. In Walls of Jericho, The Lost Sheep, Armour of God, Manna Rush and The Fiery Furnace you can dash, which knocks rivals aside. The **Kairos Cup** plays five different games in a row with points for every place.

## Parts
- `server/party/`: rules, physics and content. The browser runs the same files for offline practice.
- `server/live.mjs`: parties and the shared world on one server. `api/live.js` is the Vercel entry; `npm run world-server` runs it anywhere else.
- `server/party/more.mjs`, `hazards.mjs`, `track.mjs`: the furnace, the giant and the race. Flames, waves and courses follow the game clock, so every screen draws the same thing.
- `world-runtime/source/components/game/party/`: connection, 3D stage and screens.

## How it stays up
Vercel closes each connection at 300 s and spreads players over several machines. A player's connection is replaced before it closes. Somebody who lands on the wrong machine knocks again until they reach the game; the game itself only moves (through the shared cache) when its machine has stopped receiving new connections. Whoever takes a game checks nobody else took it at the same moment, and if two copies ever run, one steps down. The host keeps the job through an 8 s blink. If a machine disappears without warning (a new version going live, say), another takes the game from its last copy after 18 s, and players keep their seats for 43 s while they find it. `party-loss.test.mjs` checks this. The server decides positions, scores and results; the browser only asks.

## Fairness on a slow line
Each move says which moment the player was looking at, and flames and waves are judged at that moment. Each reset has a number, so moves sent before a player heard about it are ignored. `party-more.test.mjs` plays with simulated people up to 220 ms away and fails if any of them is burnt after a good jump or pulled back for no reason.

## Safety
No free typing: players use set phrases. Names are cleaned. Joining is by code, link or "Find a game now".

## Checking
`node --test party.test.mjs` plays every game locally. The GitHub workflow "Live play check" puts six players on the real site for over five minutes and fails if anyone disagrees on a result. Start it by hand with `stay` = 420, and push something while it runs to check that a new version going live doesn't end games.

## Limits
Free-plan hosting has a monthly allowance and live games use it while anyone is connected. Quiet world connections are dropped after five minutes.

## The building inventory

- `server/party/items.mjs` is the one list of everything you can build with: about 200 items on seven shelves, each with its size in squares, usual colour, whether it takes paint, how high you can stand on it, and other words people might search for. A piece is sent as its place in that list, so new items only ever go at the end.
- A plot stores each piece once, at its lowest corner. `filled` works out every square it covers; `canPlace` refuses overlaps and anything off the plot, on the server as well as on screen; `fitAt` slides a big piece until it fits round the square you point at. Pointing at any square of a piece removes all of it.
- `item-models.ts` draws every item in code in our own low-poly style. White parts take the paint colour, the rest keep their own. People are the game's own costumed cast, and animals the game's own animals, frozen into still models. They are our idea of these people, not a claim about how anyone looked.
- `scripts/item-pictures.mjs` photographs every item into `public/party/items.webp`, in list order. Run it after adding or changing a model (set `CHROMIUM` to a browser path if Playwright has none). It also reports anything larger than its space.
- `FOR_STORY` in `content.mjs` fills the "For this story" shelf and the starting quick row. `SAMPLES` holds a full build of every story for the computer players. Tests check that both exist for every story, and that every build fits with nothing overlapping.
- Controls: E opens the inventory, 1 to 9 pick from the quick row, R turns, right-click or X removes, Z undoes, middle-click copies a piece, scroll or pinch zooms. On a phone it is all buttons.

## Blessings and the December upgrades

- `server/party/blessings.mjs` holds four pick-ups shared by most games: Eagle's wings (jump higher), Hinds' feet (run faster), Shield of faith (blocks one hit) and Trumpet blast (pushes rivals back). A game lists the ones it uses in `blessings`; its arena lists where they lie in `bless`. The speed and height checks on the server allow for them, and for springs.
- A box with kind `spring` throws whoever lands on it into the air. The rule is in `physics.mjs`, so it is the same on every screen.
- What each game gained: Higher Ground, fountains and animals; Walls of Jericho, seven trumpets that bring down rows; The Lost Sheep, a wolf and a lost sheep worth three; Armour of God, shoes, shield and sword that do something, and a second lion late on; Through the Sea, jets from the walls and springs over wide gaps; Manna Rush, quail flocks, golden pots and a double portion; The Narrow Way, 42 more questions and quick rounds; The Fiery Furnace, embers and the fourth man; Giants Fall, raising friends and golden stones; Run the Race, three more courses, two more gifts and flocks on the road.
- `stage-extra.ts` draws all of that, and dresses each arena with models from the building inventory.
- `RULES_VERSION` in `content.mjs` goes up when old copies could no longer play fairly with new ones. The live server asks an older copy to update; practising offline still works.
- `scripts/video-check.mjs` (workflow "Church video check") asks YouTube for every church video from the live site.

