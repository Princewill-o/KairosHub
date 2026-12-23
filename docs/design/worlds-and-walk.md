# The Grand Lobby, lands, towns and the Bible Walk

**Lobby.** The website's and phones' Play button opens `grand-lobby`. Eight doors: holy places, countries, Bible Walk, Kairos World (online), Kairos Life (offline), LTBS stories, missions, games. The welcome desk opens the character studio. The hall, its doors and its crowd are our own design.

**Lands.** `game/core/lands.ts` lists 12 countries and 11 holy places as features on a 44 x 38 grid. One list makes both the walkable tiles and the scenery (`components/game/world/lands3d.ts`). To add a place, add an entry to `LANDS`; `walk.test.mjs` checks that every door in it can be reached. Places are impressions, not surveys, and church names in countries are invented: they are not Kharis branches.

**Towns.** `game/core/towns.ts` gives each branch town one of four street plans, a house style and a landmark. `withHolyCorners` adds chapels, prayer gardens and scripture stones to open grass on maps that already existed (London, Greater London, the woodland).

**Bible Walk.** `assets-src/bible-walk/*.txt` has one line per chapter: `Title|key verses #setting @who`. `node scripts/build-walk.mjs` checks every verse exists and writes `public/bible-walk.json`. `game/core/bible-walk.ts` turns a line and the chapter's own KJV words into a film: an opening, one shot per key verse, a question. Verses are read by the narrator and are word for word; long ones stop at a pause, marked with an ellipsis. Titles, settings and questions are ours. The cross is only ever shown empty and at a distance. In Genesis 1 nobody appears until verse 27.

**Voices.** Genesis and John are recorded (`RECORDED`). Every other chapter uses the device's own voice; the Android app asks the phone through the text-to-speech plugin.

**Accounts on a device.** `public/players.mjs`: up to eight named players, optional PIN, a full save each. The PIN keeps honest people honest; it does not encrypt the save. Switching signs out of the online account and holds sync until somebody signs in again, so one player's save can never overwrite another's.

## People in the lobbies
`game/core/lobby-crowd.ts` gives everybody something to do: look over a door and go through it, sit, queue at the desk, stop to chat, photograph the windows, or greet you. They find their way round furniture, pass each other on the right, and stay put while you talk to them. `lobby-people.ts` holds who they are, where they can go and what they say. The party campfire and the hall's animals use the same code. `lobby-crowd.test.mjs` runs ten minutes of it and fails if anybody walks through something, gets stuck, or runs out of things to do.
