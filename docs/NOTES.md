# Developer notes

## How it fits together

| Where | What |
|---|---|
| `server.js` | Pages, sockets, live code reloading, and which address goes on the TV |
| `rooms.js` | All the rooms: finding, creating, offering nearby ones, limits, and clearing out old ones |
| `room.js` | One room: players, screens, saving, and everything phones can ask for |
| `games/*.js` | One file per game. `lib.js`, `setup.js` and `cards.js` are shared helpers |
| `games/screens.js` | What each TV and phone should see right now, as plain data |
| `games/menu.js`, `bets.js`, `shop.js`, `settings.js` | Voting and hearts, side bets, power-ups and sabotage, host switches |
| `geo/` | Pin Drop's maps and photos, cached for 24h in `geo-cache/` and shared by rooms playing the same area |
| `net.js` | Picking an address, and spotting phones on the TV's network |
| `public/tv*.js`, `public/play*.js` | Draw whatever `screens.js` describes. `common.*`, `icons.js` and `avatars.js` are used by both |
| `public/keep.js`, `public/history.js` | What the phone remembers, and working out how you've done against people |

A room's state is plain JSON in `rooms/CODE.json`, so code can be swapped and the server restarted mid-round. A room pauses itself when everyone has
gone and picks up where it was; unused ones are dropped from memory after 10 minutes and deleted after 30 days.

## Rooms and people

- **A TV has a room.** It remembers the code in localStorage. `/tv?c=CODE` shows an existing room on another screen, and `/tv?new` starts another.
- **A person belongs to their phone.** localStorage holds an id, a private key, name, icon, points, hearts, settings and finished games (`keep.js`), and brings
  them to any room on the same site. `rev` says which copy is newer. The server only accepts an id with its key, but believes the points a phone brings: fine
  among friends, and the thing accounts would fix. Another address (laptop, phone, public site) is a separate localStorage, so a separate you.
- **Only the host's phone** (known by its key) can send what's in `forHost` in `room.js`, whatever the page shows.
- `games/settings.js` lists settings for the room and for each person. Distances become text only in `games/units.js`.

## Working on it

- `npm test` runs everything (about 3 minutes); `npm test -- quick` skips the real browsers; `npm test -- sling poker` runs matches.
  Browser tests need a Chromium: Playwright's is found by itself, or set `CHROME`.
- `npm run lint` and `npm run format`.
- Saving a file in `games/` swaps the rules in place, and `public/` reloads every screen without losing drafts or scores. Other files need a
  restart. If a save doesn't load, the old code keeps running and the log shows `!!`.
- While people are playing, work in a second copy and move it over between games.
- **The TV browser may be ancient** (built for a 2017 Samsung: Chrome 47). Everything in `public/*.js`, `tv.css` and `common.css` is ES5 with no CSS grid,
  gap, variables or clamp. The linter and `test/content.js` check.

## Adding a game

Copy a small one, such as `oddone.js`, and list it in `games/index.js`. It needs `name, min, color, blurb, rules`, an icon in `public/icons.js`, and:

- `start(c)`, `tick(c)` (5 times a second), `action(c, player, message)`, `tv(c)`, `phone(c, player)`
- `frame(c, seconds)` and `input(c, player, stick)` if things move: `frame` runs about 30 times a second and returns what the TV should draw, or null for no news
- `join(c, player)` if a newcomer needs setting up, including a fair starting score if 0 isn't one; `busy(c)` while nobody can join
- `leave(c, player)` if walking out needs handling; `abort(c)` if ending early does

`c` is described in `ctx()` in `room.js`. Wait for `c.here`, not `c.players`, or people who left hold everyone up. Never use anything from `action` as a key or
number unchecked: see `valid` and `stick` in `lib.js`. `award` gives points and `note` records how two players did with each other, for their history.
`npm test` picks the new game up by itself.

### Controls to reuse

Return these from `phone(c, player)`; each is drawn by the matching form in `public/play-*.js`.

| Field | What the player gets |
|---|---|
| `input` | A text box. `key` must be unique to the question, so drafts aren't mixed up |
| `draw` | A drawing pad. Unsent text and drawings are sent automatically at zero: use `pastGrace` to wait for them |
| `options`, `buttons` | Big buttons. Include something like `q: g.n` and check it, or a double tap can answer the next question |
| `map` | A map to drop a pin on |
| `stick` | A joystick. Each game sets its feel with `travel`, `follow`, `full` and `dash` (see `stickForm`): long and graded in Bumper Brawl, short and crisp in the maze |
| `swipe` | A pad that sends one direction per swipe, as `input(c, player, {x, y})` with one of them 1 or -1 |
| `sling`, `poker` | The Blast Radius slingshot and the card table |

For options before a game (speed, edges, theme), use `games/setup.js`: `snake.js` is the shortest example. Power-ups and sabotage are lists in `games/shop.js`.
Anything moving on the TV gets its own `public/tv-*.js`, hooked into `openArena` and `paint` in `tv-arena.js`.

### Things that have bitten us

- **Look at it.** Rule tests passed while the snake's tail floated apart from its body. Tests save pictures in `couchbox-shots` in the temp folder.
- Everybody's TV page is muted after a reload until it's clicked, so sounds can seem broken after an update. The page says so.
- Use `c.lead`, not `c.host`, for in-game choices: the host may be sitting out.
- Phones drop out for a moment all the time, and rooms pause when empty. Never treat a missing player as gone for good.

## Bots

`node bots --help`. They join as ordinary phones (with `bot: true`), so the server needs nothing special.

| Where | What |
|---|---|
| `bots/bots.js` | A group of bots, sharing one extra TV socket to see the board. That socket counts as a TV on: a new TV at home is then asked which room to show |
| `bots/player.js` | One bot: when to answer. **What a brain has to provide is described at the top** |
| `bots/brains/*.js` | How to play each game, recognized by what the phone shows. `room.js` votes, bets and shops |
| `bots/claude.js` | Asking Claude through the installed `claude` program: opt-in, no tools, with a limit, and the ordinary brain takes over if it's late |
| `bots/client.js`, `bots/random.js` | The socket, and pressing things at random; `test/sim.js` uses both |

They wait until a person is in the room, and leave alone a game that several people started without them (`--jump-in` overrides). Run them on the server's
own machine: Pin Drop's bots look targets up in its map cache, and guess near the middle without it.

A new game works with bots only after it gets a brain: `test/bots.js` fails until then. `node test/bots-bench.js snake easy,easy,hard,hard` shows
how often each skill wins. On a test server with `SPEED` set, give the bots the same `SPEED`.

## Points

`finish()` adds each score to `player.bank` (2,000 to start), which side bets, the shop and poker spend. A game with `ownBank` settles the bank itself.

## Settings

- `config.json`: `url` null means this machine's own address, for hosting at home. Hosted elsewhere, set the public one, e.g. `https://games.example.com`;
  on https, Pin Drop also offers phone GPS.
- Environment: `PORT` (port 80 needs root or `CAP_NET_BIND_SERVICE`), `ROOMS`, `GEO_DIR`, `CONFIG`; for tests, `SPEED` and `BETS=0`.
- Pin Drop uses OpenStreetMap, Wikimedia Commons and a free IP lookup, with no API keys. Locations are rounded to 0.01 degree first.
- On a phone: `bash termux.sh`, on wifi or as a hotspot.

## Before putting it on a public server

- Behind nginx etc. set `trustProxy: true` in config.json (the proxy must append `X-Forwarded-For` and pass WebSocket upgrades), and `url` to the https address.
- Strangers are limited: 15 wrong codes per 10 minutes, 10 new rooms an hour and 60 connections per network, and 2,000 rooms in all. People on the server's own
  network aren't.
- Publish an IPv4 address only, or a TV on IPv4 and a phone on IPv6 won't look nearby. Mobile data, VPNs and iCloud Private Relay also hide it. Offices, dorms
  and some ISPs share one address between strangers, who would then see each other's room codes and player counts (nothing else).
- Pin Drop's sources are free public services meant for light use. With many rooms in many towns, host the map data or pay for it.
- Not done: accounts, and any moderation of names or drawings.
