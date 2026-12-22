# The game lives on the device

Everything needed to play is inside the app, and can be downloaded whole on the website (More, then Your save, then Download the whole game). No part of play waits for a server.

| Part | Where it is |
|---|---|
| World, films, voices, games, kids' walk | in the app; on the web, kept by `public/sw.js` as they are used, or all at once |
| King James Bible | `public/scripture/kjv` (public domain text, packed from github.com/aruljohn/Bible-kjv, MIT). In the UK, rights in printing the KJV belong to the Crown; check before printing it commercially |
| Progress | the device's own storage |
| Other players | optional: only if a world server is set (docs/ONLINE.md). Without one the game is simply solo, with no "Reconnecting" |
| Accounts, save sync, friends, live message feed, WEB Bible look-ups | need a connection, and say so quietly when there isn't one |

## One save, website and app
`public/saves.mjs` packs all progress into one code (`KAIROS1.…`) or file. The same code works in both. Signed-in players sync through `/api/family/save`: the newest revision wins, and if two devices both moved on the player is asked which to keep. Friend encryption keys and button layouts stay on the device.

The sync route needs migration `20261222180000_kairos_saves.sql` and a new deploy of the `kairos-family` function.

## Phones
`public/phone.mjs`: phones and tablets always play in landscape. The apps lock it. In a phone browser the game sits in one frame that is turned a quarter while the phone is upright, so it is landscape either way and nothing reloads. The phone start screen (`phone-start.mjs`) is separate from the website's landing page and never scrolls.

## When something breaks
One bad frame is skipped, not fatal. A broken panel closes. A lost picture (phones take graphics memory back) restarts lighter, three times, before giving up. The last ten faults are kept on the device under `kairos-crash-log`.
