# Developer notes

- Run: `PORT=8080 node server.js`. Port 80 (no port to type on the TV) needs root or `CAP_NET_BIND_SERVICE`.
- TV: `http://<ip>/tv` (Tizen TVs are detected at `/`). Phones: `http://<ip>`
- The TV it was built for is a 2017 Samsung, Tizen 3.0 = **Chrome 47**: keep `public/common.js`, `tv.js`, `tv.css` to ES5, no CSS grid/gap/vars/clamp (sim.js checks)
- Live edits: saving in `games/` hot-swaps rules and prompts; saving in `public/` reloads every screen; drafts and scores survive.
  `server.js` changes need a restart (the game resumes from state.json)
- Logs go to stdout (`!!` = error; a broken save keeps the old code running)
- Tests: `node test/sim.js`, `CHROME=<path> node test/ui.js 0-11`, sim.js takes a game id (run in parallel). They touch games/fib.js, which harmlessly hot-reloads the live server.
- Pin Drop: `geo.js` downloads an unlabeled OpenStreetMap map (Overpass) + Wikimedia Commons photos into `geo-cache/` for 24h; no API keys.
  The host taps the town guessed from the internet connection (free IP lookup, also cached 24h) or types a place.
  Map/photo lookups use the location rounded to 0.01 degree.
- `config.json`: `url` null = use this machine's own LAN IP (hosting at home). When hosted elsewhere, set it to the public
  address, e.g. `https://games.example.com`; on https the host is also offered phone GPS.
- Flow: lobby (join) -> menu (everyone votes, `games/menu.js`) -> game -> final -> menu. A new game needs `name, min, color, blurb, rules`
  in its module plus an icon in `public/icons.js`; `node test/menu.js` checks the voting rules.
- Working on it while people play: edit a second copy, test there, then copy it over between games.
- Extras: `games/settings.js` (host switches), `bets.js` (before a game), `shop.js` (power-ups/sabotage; add an item to `ITEMS`).
  Leaving mid-game sets `player.sit`; games wait on `c.here`, not `c.players`, and may export `leave(c, p)`. `BETS=0` turns bets off for tests;
  `SIT=1 node test/sim.js <game>` has someone walk out partway.
- Points bank: `server.js` `finish()` adds each game's score to `player.bank` (2,000 to start; wins before the bank existed were credited at
  1,000 each). A game with `ownBank` (poker) settles the bank itself, and `abort` refunds bets if the host ends it early.
- Nearby games: `net.js` compares network addresses. At home every private address counts as the same network; on a public server, devices behind one
  router share a public IPv4 (or IPv6 /64). The code is only prefilled while a TV on that network has `/tv` open.
- Phone hosting: `bash termux.sh` in Termux (wifi or hotspot).

## Before putting it on a public server

- **One room only.** All state is a single `S`; each TV needs its own room and code first.
- Behind nginx etc. set `trustProxy: true` in config.json (the proxy must append `X-Forwarded-For` and pass WebSocket upgrades), and `url` to the https address.
- Publish an IPv4 address only, or a TV on IPv4 and a phone on IPv6 won't look nearby. Mobile data, VPNs and iCloud Private Relay also hide it; offices,
  dorms and some ISPs share one address between strangers, so prefill only when exactly one game matches.
- Codes are 4 letters with no limit on guesses; add one.
