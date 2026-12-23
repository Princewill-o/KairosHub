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
