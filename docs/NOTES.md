# Developer notes

## How it fits together

| Where | What |
|---|---|
| `server.js` | Pages, sockets, live code reloading, and which address goes on the TV |
| `room.js` | One room: players, screens, saving, and everything phones can ask for |
| `games/*.js` | One file per game. `lib.js`, `setup.js` and `cards.js` are shared helpers |
| `games/screens.js` | What each TV and phone should see right now, as plain data |
| `games/menu.js`, `bets.js`, `shop.js`, `settings.js` | Voting and hearts, side bets, power-ups and sabotage, host switches |
| `history.js` | Who played whom, by player id, one line per game in `history.jsonl` |
| `geo.js` | Pin Drop's map and photos, cached for 24h in `geo-cache/` |
| `net.js` | Picking an address, and spotting phones on the TV's network |
| `public/tv*.js`, `public/play*.js` | Draw whatever `screens.js` describes. `common.*`, `icons.js` and `avatars.js` are used by both |

All state is plain JSON, saved to `state.json`, so code can be swapped and the server restarted mid-round.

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
- `frame(c, seconds)` and `input(c, player, stick)` if things move
- `join(c, player)` if a newcomer needs setting up, including a fair starting score if 0 isn't one; `busy(c)` while nobody can join
- `leave(c, player)` if walking out needs handling; `abort(c)` if ending early does

`c` is described in `ctx()` in `room.js`. Wait for `c.here`, not `c.players`, or people who left hold everyone up. Never use anything from `action` as a key or
number unchecked: see `valid` and `stick` in `lib.js`. `award` gives points and `note` records how two players did with each other, for their history.
`npm test` picks the new game up by itself.

## Points

`finish()` adds each score to `player.bank` (2,000 to start), which side bets, the shop and poker spend. A game with `ownBank` settles the bank itself.

## Settings

- `config.json`: `url` null means this machine's own address, for hosting at home. Hosted elsewhere, set the public one, e.g. `https://games.example.com`;
  on https, Pin Drop also offers phone GPS.
- Environment: `PORT` (port 80 needs root or `CAP_NET_BIND_SERVICE`), `STATE`, `GEO_DIR`, `CONFIG`; for tests, `SPEED` and `BETS=0`.
- Pin Drop uses OpenStreetMap, Wikimedia Commons and a free IP lookup, with no API keys. Locations are rounded to 0.01 degree first.
- On a phone: `bash termux.sh`, on wifi or as a hotspot.

## Before putting it on a public server

- **One room only.** `room.js` is ready to be created more than once, but `server.js` makes one. Still to do: create
  one per TV, route phones by code, a state file each, and clean up old rooms. The Pin Drop map (`geo.js`) is shared by the whole server.
- Behind nginx etc. set `trustProxy: true` in config.json (the proxy must append `X-Forwarded-For` and pass WebSocket upgrades), and `url` to the https address.
- Publish an IPv4 address only, or a TV on IPv4 and a phone on IPv6 won't look nearby. Mobile data, VPNs and iCloud Private Relay also hide it; offices,
  dorms and some ISPs share one address between strangers, so prefill only when exactly one game matches.
- Codes are 4 letters with no limit on guesses; add one.
