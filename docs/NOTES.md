# Developer notes

What's next: [TODO.md](TODO.md). What words mean: [GLOSSARY.md](GLOSSARY.md). Why things are the way they are: [plans/](plans/).

## How it fits together

| Where | What |
|---|---|
| `server.js` | Pages, sockets, live code reloading, and which address goes on the TV |
| `rooms.js` | All the rooms: finding, creating, offering nearby ones, limits, and clearing out old ones |
| `room.js` | One room: players, screens, saving, and everything phones can ask for |
| `games/*.js` | One file per game. `lib.js` and `setup.js` are shared helpers |
| `packs/cards/` | Points Poker: `games/poker.js` has the poker kinds, and `lib/` blackjack, the chips they share (`table.js`), what cards are worth and the bots |
| `games/quick.js`, `public/clock.js` | Who pressed first, whatever their connection (see Who was quickest) |
| `games/items.js` | Which question comes next: never twice in a game, and rarely one that people here have seen |
| `games/cast.js` | Who `{P}`, `{O}` and `{A}` are in a question. How to use them: [PACKS.md](PACKS.md#people-in-a-question). A game that wants them: `people: true` in `POOLS`, `works` before it picks and `draw` after |
| `games/pools.js` | The kinds of questions: where they are, how a line is read, and adding those of packs |
| `games/say.js`, `games/lang/` | Putting every text in the reader's language, and the translations |
| `games/people.js`, `labels.js` | Where players are from and what they read, and which questions that rules out |
| `seen.js` | What each player has seen, in `rooms/CODE.seen.json` |
| `games/screens.js` | What each TV and phone should see right now, as plain data |
| `games/splash.js`, `public/tv-splash.js`, `signs.js` | The rules before a game (see The rules screen) |
| `games/look.js`, `public/tv-look.js` | How a game looks on the TV: what `exports.look` can say, and doing it |
| `public/tv-shots.js` | Pictures of this room's own games, for its rules |
| `games/points.js` | How much each player can bet and spend right now |
| `games/menu.js`, `bets.js`, `shop.js`, `settings.js` | Voting and hearts, bets, power-ups and sabotage, host switches |
| `games/options.js`, `types.js`, `setup.js`, `options.json` | What every option of a game and every setting is right now, and why: see [Options](#options) |
| `geo/` | Pin Drop's maps and photos, cached for 24h in `geo-cache/` and shared by rooms playing the same area. `country.js` guesses countries |
| `diary.js` | Which screens lost the connection, and what this device did just then (see Running it) |
| `problems.js`, `watchdog.js` | Logging each problem once, and stopping the server when nothing moves (see When a game is broken) |
| `files.js`, `tell.js`, `limits.js` | Writing state files safely, sending to a socket, and "at most n of these per window" |
| `moves.js` | "Move my player": holds a player under a code until another phone types it |
| `keys.js`, `ledger.js` | Which id belongs to a key, and which room gave a player which points |
| `loader.js`, `drafts.js` | Loading a game from a file of its own while the server runs, and keeping a bad one from doing harm. Drafts are in `games/drafts/` and the folder in `DRAFTS` |
| `packs/`, `packs.js`, `games/packs.js` | Games and questions that are switched on and off together: what's in each pack, loading them, and which are on in a room. See [Packs](#packs) |
| `pack-pages.js` | Scripts and pictures of packs, at `/p/PACK/VERSION/file` |
| `needs.js`, `check-packs.js` | Whether what a pack needs is here, in the right version, and `npm run packs` |
| `config.js` | What `config.json` can set, and the defaults |
| `net.js` | Picking an address, and spotting phones on the TV's network |
| `public/tv*.js`, `public/play*.js` | Draw whatever `screens.js` describes. `common.*`, `icons.js` and `avatars.js` are used by both |
| `public/vars.css`, `css.js` | Shared colors and sizes, and filling them in (see Styles) |
| `public/play-lock.js` | The child lock |
| `public/play-settings.js`, `play-list.js`, `play-options.js` | Settings and their sections, choosing from a long list, and the form of every type of option |
| `public/play-taps.js` | Holds a new page back while a button is being pressed, so the tap goes to the button that was pressed |
| `public/play-menu.js`, `play-fit.js`, `play-tv.js` | The menu under your name, what fits above the bar and the keyboard, and the TV on top of the page |
| `public/fullscreen.js` | Full screen: the TV's button, the switch on phones, and going back after a reload |
| `public/keep.js`, `public/history.js` | What the phone remembers, and working out how you've done against people |

A room's state is plain JSON in `rooms/CODE.json`, so code can be swapped and the server restarted mid-round. A room pauses itself when everyone has
gone and picks up where it was; unused ones are dropped from memory after a minute (later if they have bots) and deleted after 30 days.

- **Every state file goes through `writeSafely` in `files.js`:** to `.tmp` first, then renamed. If that fails (a full disk), it's logged, the game goes on, and it's tried
  again every 5 seconds. Read them with `readJson`: a file that's there but can't be used is kept beside it as `.damaged`, with a `!!` in the log.
- **Screens are updated at once after a tap, but not for every tap** when many come in: `flushSoon` in `room.js` leaves 16 ms between two updates, and more for a room that's a
  lot of work. A message type we don't know does nothing. Send through `tell.js`, which lets go of a screen that has stopped reading.

## When a game is broken

It only costs its own room that game, whatever it does. `test/broken.js` has one of every kind we could think of.

- **In `room.js`, everything that runs something of a game's goes through `guard(what, fn)`.** It catches what fails, and counts it. A game that has kept failing for 5 seconds (`FAILING`) ends: back to
  the menu, which says so. A `start` that fails ends it at once. Once in a while is fine, and `attempt` is for our own code, which doesn't count. What a game returns from an async function goes through `mayFail`.
- **It ends as when the host ends it** (`callOff`): points stay, bets go back. A game with its own bank whose `abort` fails can't say what's whose, so everybody gets what they came with.
- **If its `tv` or `phone` fails,** `screens.js` is asked again with `broken`: a page that asks the game nothing, with the host's buttons.
- **What it leaves in the state:** `mend()` puts back a score or bank that isn't a number, and what every game has in `S.g`. `dropUnsaveable()` takes out what can't be JSON when it ends.
- **A game that's gone** (removed or renamed) while a room is in it: back to the menu, in `reloaded()`, which also runs when a saved room is opened.
- **An error in a timer or a promise** is logged by `server.js`, and that's all. We can't tell whose it was.
- **The log** has each kind of error once per game, with the room and the game, and how often it failed when it's over.
- **A game that never returns** stops everything, for all rooms. `watchdog.js` is a thread that notices after 10 seconds, writes which game it was to `stuck.json` in the rooms folder, and kills
  the server, so whatever started it (systemd, `termux.sh`) starts it again. With `npm start` nothing does. That room is then on the menu, and the others are where they were. If it hung in a timer, we only know which games
  were on, so all of those end. The thread counts its own looks rather than time, and the server has to have used the processor for half of it. So it doesn't mind a laptop that
  slept, an app that Android froze, a debugger, or a slow disk. `WATCHDOG` sets the seconds; 0 is off.
- **Not survived:** `process.exit()`, using up all memory (the server starts again, in the same game), a game that changes other players or our own code, and one that sends the pages something they can't draw: the
  host's buttons do work then, as those are drawn first.

## Rooms and people

- **A TV has a room.** It remembers the code in localStorage. `/tv?c=CODE` shows an existing room on another screen, and `/tv?new` starts another.
- **A person belongs to their phone.** localStorage holds an id, a private key, name, icon, points, hearts, settings and finished games (`keep.js`), and brings
  them to any room on the same site. `rev` says which copy is newer. Points are different: only what changed elsewhere is added, as a bet or a win may have changed them here meanwhile. The player's **ledger** (`ledger.js`) says which room added what, so nothing counts twice, also with the same player on two phones. Without one (an older page) it's what changed since that room last told the phone (`told` in `keep.js`). The server only accepts an id with its key, but believes the points a phone brings: fine
  among friends, and the thing accounts would fix. Another address (laptop, phone, public site) is a separate localStorage, so a separate you.
- **Move my player** (Settings, and on the join page) copies all of that to another phone or browser at the same address: `moves.js`, `public/play-move.js`. A code works once, for 10 minutes. It's worth as much as the key, so never log it or what's under it, or write
  them to a file. Its limits and the odds of guessing one belong together: [the design](plans/2026-12-26-webapp-design.md).
- **Something new that a phone keeps about a player** has to go into `pack` and `unpack` in `keep.js`, and `clean` in `moves.js`, or it stays behind when they move.
- **An id follows from its key** (`idOf` in `keys.js`), so nobody can use somebody else's. Players from before that have a shorter one, which is only checked against the key the room knows.
- **Whoever the host removes** can't come back to that room for half an hour, by key and by network. Unless they're at home, on the network of the host or the TV, or weren't
  connected: then it's family, or tidying up. A restart of the server forgets it. People can only be removed between games.
- **Only the host's phone** (known by its key) can send what's in `forHost` in `room.js`, whatever the page shows.
- **People who leave** are dimmed for 5 minutes (`SHOWN` in `room.js`), then no longer listed between games: use `c.around` for lists of people, `c.near` for who's connected, and
  `c.all` for everybody with a seat. They keep the seat, and stay in the scores of a game they were in. The room remembers when they left (`p.left`), so reopening one days later starts empty.
- **Too few people left** to play (`min`) ends a game, whatever game it is: `tooFew()` in `room.js`. It waits 10 seconds when they left it, as that may be a mistake,
  and 30 more than the 15 of being away when a phone dropped out. A reveal is shown to its end, and then the next round waits for whoever dropped out, unless the host
  skips. If no round was to come, the game ends as always. It never ends while paused, or with no phone here at all: a room with nobody in it sleeps and resumes. People
  waiting to jump in count, and so do bots. What it does to points is under Points.
- `games/settings.js` lists settings for the room and for each person. Distances become text only in `games/units.js`, always in one unit. *Automatic* goes by
  the first of these that's known: the player's own "Where I'm from" (somebody from the US thinks in miles in Manila too), the place on the map, the country the
  host picked for them or our guess, then miles.

## The phone's page

- **A page never changes under a finger that's tapping.** `taps.wait` in `play-taps.js` keeps the newest page until the tap is over, at most 0.6 s. Otherwise a tap is lost when its button moves or goes, or lands on the button that took its place. It works for every `<button>` that acts on a click, so make tappable things buttons. `test/lost-tap.js` taps through screens of several games while they change.
- **The bar is the end of the page,** and `position: sticky` keeps it in view. So it never covers the end. While the keyboard is up, `html` has the class `typing` and the bar is at the top (`play-fit.js`).
- **A control that's held or swiped on has to be in view as a whole,** as swiping on it doesn't scroll. Its form calls `fitted(fn)`, and `fn` gives it the room that's left above the bar: `fitHeight`, `fitWidth` for what's
  square, or `fitDrawing`. `fn` runs again when the screen changes, so it mustn't start anything over.
- **The menu under your name** gets what the server knows from `v.you`; the rest is what the phone does by itself. It closes when its words change.
- **The TV on top** (Settings, This phone) is `/tv?c=CODE&peek` in an iframe. On the server it's a TV with `peek: true`, and `counts` in `room.js` leaves it out: a room with only a peek has no TV, falls asleep and goes
  out of memory. It has the phone's localStorage, so a peek never writes there. A proxy that sends `X-Frame-Options: DENY` breaks it; `SAMEORIGIN` is fine.
- `test/bar-fits.js` measures every screen of every game in six sizes, with and without the TV on top.
- **Every sheet is in the middle of what can be seen** (`centerSheet` in `play-fit.js`): between the top or the TV, and the bar or the keyboard. A tall one starts at the top and scrolls. One that grows while
  it's open stays where it is if it can, as somebody may be tapping on it. `test/modal-center.js` measures it.

## When children play

Why it is the way it is, and what isn't built: [the design](plans/2026-12-29-kids-design.md).

- **"Suitable for"** (`level`, the host's) is how grown-up it may get: G, PG, PG-13, R or NC-17. A room starts at PG (`STANDARD` in `labels.js`). At G, for small children, a rule at the end of `games/settings.js` switches betting and mean tricks off, over what the host has chosen: read `c.settings`, never `S.settings`.
- **Only questions up to that level come up**, and that never gives way. The ratings are labels in the pools, such as `[PG-13]`; what belongs where is in `labels.js`. In a game, always pick through `games/items.js`, or it isn't checked. A game with questions needs `showing(c, p)`: with it, one that's on is skipped when the level goes down.
- **What people type** goes through `games/censor.js` on its way to a screen, never in what's kept. That's done in `say.render`, for every plain string: so send our own texts with `say()`, and give a field that isn't for reading a name in `UNREAD` there. The words are in `games/censor/*.txt`. Whoever runs the server can add or allow some in `censor.txt`, next to `config.json`: how is at the top of `censor.js`. What's also a real name (`names.txt`: Dick, Titi) passes where people type a name, and that name is shown as it is. For that it has to be a text of its own: `namesOf(players)` in `lib.js` for "Ann & Bob", `say.join('  ', name, points)`, never `name + '...'`. Why all this is as it is: [the design](plans/2026-12-30-maturity-design.md).
- **The child lock** (`public/play-lock.js`) is kept on the phone, and the server knows it as `p.little`. While it's on, `net.send` only lets the messages in `FINE` through. A new
  message that belongs to a game has to go in there. A button in `v.buttons` stays only if it sends an `act`.
- **Nobody waits for a locked phone.** In a game, ask `allDone(c, p => ...)` from `lib.js` instead of `c.here.every(...)`: with `grace` they get a few seconds more to finish a drawing. Use `waitFor(c)`
  when you pick somebody for something that has to be read. `test/little.js` checks how long each phase waits: add a new game's there.
- **When there's nothing on it for them,** `forLittle` in `screens.js` shows the big button instead (`silly`). It goes by what a view has, so a new control works by itself.

## Installed as an app

Over https (or on localhost) phones can put Couchbox on their home screen. At home on plain http nothing changes. Why it is the way it is, and what iPhones and Android do: [the design](plans/2026-12-26-webapp-design.md).

- **On Android** an installed app shares the storage of the browser it was installed from. Same player, no code needed.
- **On an iPhone or iPad** the app has its own storage and starts empty, so the first time it offers to bring the player over with a code (`iphoneModal` in `play-move.js`). Codes on a TV that are scanned always open in Safari, so people there have the same player twice.
- **The service worker** (`public/sw.js`) keeps only the page that says the server can't be reached. Don't make it keep the game's pages: an old one would meet a newer server. The server puts its version in it, so each update replaces it.
- **To switch it off:** `"webapp": false` in `config.json` and a restart. Phones that have it lose it the next time they open the page. Don't just delete `sw.js`.
- **The icons** are drawn by `node test/draw-icons.js`, with our own ghost. Chrome on Android looks for a changed icon or manifest about once a day ([how](https://web.dev/articles/manifest-updates)). Don’t count on that on an iPhone.
- Chrome's "Application" panel shows all of it, at `http://localhost:PORT`.

## Not seeing the same question again

- **In a game, never twice.** `S.g.asked` holds the ids of everything asked. If a pool is too small, the one asked longest ago comes back.
- **After that, by chance.** `weight()` in `games/items.js` makes an item much less likely for each person present who has seen it, and a little less if that was
  recent. Nothing is ever removed, so once everyone has seen everything the oldest come back by themselves. To tune or reverse it, change that function.
- An item is known by a hash of its text (`itemId`), so pools can grow and be reordered, but rewording a question makes it new. Doodle Bluff and Doodle
  Telephone share a pool, and so what's been seen.
- It travels with the phone like points do, except that copies are merged (the latest time wins) rather than one replacing the other. Only news is sent.
- Pin Drop's places are remembered by the room instead (`S.used`): there's no end to them, and they only matter in that town.

## Languages

Every phone has a language, and so does the TV. The server writes plain English wrapped in `say()`, keeps that in the room's state, and turns it into
each screen's language when it sends it (`send` and `flush` in `room.js`). So one room speaks several at once, and a switch works mid-question.

- **On the server:** `say('{name} picks the category', { name })`. **In `public/`:** `T('Your name')`. The English is the key; without a translation it's what people see.
- **Whole sentences, never pieces**, because word order differs. For plurals and "yourself", write two sentences and choose. `say.join('  ·  ', a, b)` is only for
  separate things side by side.
- **Plain strings are never touched:** names, whatever people type, names of games, numbers, places on the map. If a word is in the wrong language, it lacks its `say()`.
- **Questions:** keep the English from the pool in the state, and show it with `say.from('trivia', question, text)`. A question is translated whole, or shown in English whole.
- One English text that needs two translations gets a note nobody sees: `say('Check##poker')`.
- **Bots always get English**, on their phones and their extra TV screen, so they and most tests can match on it. Tests that call a game directly use `english(view)`.
- `frame()` isn't translated: put no text in it.

`node test/say.js` finds texts without a translation, translations nothing uses, and different `{values}`; `node test/say.js list` prints what's missing.
`npm test -- pretend` plays every game in a made-up language that puts brackets around everything, to find text that isn't wrapped at all.

**Taglish** (`tl`) is how people talk, not textbook Tagalog: "Hinihintay pa ang iba…", "I-lock mo na!". *ka* and *mo* to one person, *kayo* to everybody, *si*, *ni*
and *kay* with names. Points, score, round, vote, host, category, game, bot and the games' names stay English.

**Simplified Chinese** (`zh`) is casual and spoken too. *你* to one person, and *TA* for somebody whose gender we don't know. The games' names stay English.
Full-width punctuation, no spaces around names, and a space between Chinese and numbers. The odd one out is *卧底*, bets are *押* or *下注*.

**To add a language:** a line in `LANGUAGES` in both `games/say.js` and `public/common.js`, the browser's codes for it in `public/play-forms.js` and `public/offline.js`, the page's file in `public/offline.html` and `public/sw.js`, then `games/lang/xx.js`,
`public/lang-xx.js` with a script tag in both pages, and `games/lang/xx/<pool file>.js` for as many pools as you like. `node test/say.js` checks the rest.

The TV's language is the host's unless they pick one. Pages from before this, and players who never chose, get English.

### Which questions fit the people here

Labels at the end of a line in a pool, read by `games/labels.js`: `[US PH]` for people from those countries, `[only tl]` for wordplay in one language, `[not tl]`, `[PG-13]` for how grown-up it is (see When children play). A label nobody can read leaves its question out, and the log says so.
Most questions need none. A question's id and translation go by its text without the label. `fitting()` in `games/items.js` applies them each time something is picked:

- **Places:** fine if somebody playing is from one of them, or everybody is, as the host chooses. People whose country we don't know, and bots, don't count.
- **Languages:** everybody playing has to pass, and the TV.
- If nothing is left, places give way first, then languages. Before that, a category without anything that fits isn't offered.
- On top of that, a question that isn't translated for somebody here is 100 times less likely, but still beats one that's been seen.

A player's countries come from the first of these that's known: what the host picked for them in this room, their own "Where I'm from" (it travels with their phone),
a guess from their internet address, their browser's region (`en-US`). A guess is never saved to the phone. All countries can be picked. A guess is on top of the list and says so, but isn't ticked. Their names come with Node (`say.region('PH')`), in every language.

**The guess** (`geo/country.js`) asks get.geojs.io, or ipwho.is when that fails, which country a network is in. They get the player's address with the end cut off
(`203.0.113.0`, or the first 48 bits of an IPv6 one), and nothing else. For phones on the server's own network they get one question, from the server itself. The answers are kept in
`countries.json` in `GEO_DIR`: per network, for 180 days (a day for the server's own), 5,000 at most. Nobody waits for it, and after failures it backs off.
We only ask when a player hasn't said and the host hasn't either. `IP_LOOKUP` set to nothing turns it off, along with Pin Drop's guess at the town; the tests do that.

## Working on it

- `npm test` runs everything (about 3 minutes, up to 20 at once and 7 of them in a browser); `npm test -- quick` skips the real browsers; `npm test -- sling poker` runs matches.
  Browser tests need a Chromium: Playwright's is found by itself, or set `CHROME`.
- **A test that fails now and then:** `npm test -- repeat 20 tv-menu "touch stick"` runs each 20 times and says how often it failed, and with what. It makes the going rough on purpose (`test/rough.js`): our servers stand still for
  0.2 to 0.8 s now and then, and pages get a quarter of the processor. `STALLS= SLOW=` in front of it leaves that out, for a test that only draws by chance. A failure there is a question, not yet an answer: some tests measure time, and can't pass like that.
  Find out which it is: the game, the test or the computer. A longer limit or another try isn't a cause. Every test that fails prints its `SEED`: `SEED=123 npm test -- battle` draws the same numbers again, though what comes over the network can still arrive in another order.
- **Writing one that doesn't:** wait for the thing itself (`until(() => ..., 'what')`) and not for some milliseconds, and then look once: a phase, a dash or a winner may be over by then, so remember what was there. A test that draws by chance says in a comment how likely it is to fail, and has
  enough tries for that to be never. Pages without a server get `pretendServer(page)`, folders come from `tempDir()` (`test/temp.js`), which takes them away again.
- `npm run lint` and `npm run format`.
- A test of one game's rules without a room: `fakeGame({ n: 3, game: 'maze' })` in `test/fake.js` gives a `c` with everything a real one has, and a clock and people to play with. `npm test -- fake` compares the two, so add to it whatever you add to `ctx()`. With a room, but without a server: `test/pretend-room.js`.
- Saving a file in `games/`, or a folder in it, swaps the rules in place, and `public/` reloads every screen without losing drafts or scores. Other files need a
  restart, and so does a new player icon in `public/avatars.js`: phones offer it at once, but `room.js` reads the list when it starts and ignores a choice it doesn't know. If a save doesn't load, the old code keeps running and the log shows `!!`.
- **An update under a running server** (`updated.js`): when one of those other files is another, nothing new is taken in any more, not even from `games/`, `packs/` and `public/`, as the new ones there may need it. Everything stays as it was until a restart, and the log and the host's menu say so. Where something starts the server again, it ends by itself (code 75) as soon as nobody is in a game: `termux.sh` says that with `RESTARTS=1`, and a systemd service is recognized, so it needs `Restart=always` or `on-failure`. `RESTARTS=0` switches it off. While git changes files (`.git/index.lock`) the server waits.
- While people are playing, work in a second copy and move it over between games.
- **Full screen** works on plain http too, but not on an iPhone (only videos can), so it isn't offered there. Nor on an iPad as a controller: swiping down ends it.
  Installed as an app there's no browser around it on an iPhone either: see Installed as an app.
- **The TV browser may be ancient** (built for a 2017 Samsung: Chrome 47). Everything in `public/*.js`, `tv.css` and `common.css` is ES5 with no CSS grid,
  gap, variables or clamp. The linter and `test/content.js` check. (You can write `var(--name)`: see Styles.)

## Styles

Shared colors, spacings, letter sizes and corners are variables in `public/vars.css`. Chrome 47 doesn't know those (they came in 49), so `css.js` puts the
values in as the server sends a stylesheet, or a script: `x.fillStyle = 'var(--accent)'` works too. So a variable can't change in the browser, can't be set
in a rule, and has no fallback. It can use the ones above it. A name that doesn't exist fails `test/content.js` and shows up as `!!` in the log.

- **Colors** go by meaning, not looks: `--page`, `--panel`, `--raised`, `--muted`, `--accent`, `--danger`...
- **Sizes** go in steps, and which set to use depends on where it is: `--tv-` (rem) inside `#main` on the TV, which `fit()` shrinks; `--frame-` (vw) around and on top
  of it, which never shrinks, with the same numbers; `--phone-` (px). Take the nearest step rather than a new number.
- **The TV's menu:** games are `--menu-gap` apart, the row with players and the QR code sits halfway between them and the bottom bar, and everything ends
  `--frame-edge` from the sides.
- **More games than fit** (`turnPage` in `tv.js`): the menu turns its page every 9 seconds, with a dot for each. Only the cards that change are swapped. Votes and hearts
  keep a card where it is on every page (hearts at most half of the places), a vote for a game that isn't there brings it, and after a vote nothing turns for 20 seconds.
  One row of drafts comes first, those nobody has played in this room before the others; the rest is after the finished games. Phones have them under *New games*.
- **The QR code** is large at the start and on the menu. While a game's options are chosen and with its results a small one stands in the corner (`.scan-small`), because the
  bar is too low for squares of 4 pixels on a TV with 720 lines. A view with `qr` and `foot` gets it. `test/qr-corner.js` reads it from pictures of every such screen.
- **A number with a reason of its own** (measured, or drawn by eye) stays a number, with the reason in a comment on the same line. The test lets that through, and
  also em, % and vh. Without a comment it refuses a color, or a margin, padding, corner or letter size in px, rem or vw.
- If two numbers have to match, or something is used in several places for the same reason, make a variable.

## The rules screen, and looks

What a game can say about both is in [NEW-GAME.md](NEW-GAME.md), and it's the same for games that aren't drafts: `exports.rules`, `scoring`, `thumb`, `shot`, `look`.

- **A new sign** for a rule is a line in `public/signs.js`; **a new pattern** one in `PATTERNS` in `tv-look.js`, and its name in `KEYS` in `games/look.js`; **a new way for round, clock or answers** a class in `tv-look.css`, named after key and value.
- **`node test/shots.js [game]`** makes the pictures that come with us, from pretend rooms. Do it again when a game looks different. Phones never load them.
- **Pictures of real games** (`tv-shots.js`): after 9 seconds of a game on a canvas, and then every 25, the TV keeps a small copy: 3 per game, 24 in all. They have names and drawings on them, so they stay in the TV's
  browser tab (sessionStorage). The server never sees them, so there's nothing to limit there. They go when the TV shows another room, the tab closes, or the host switches off *Pictures of your games*. `v.snap` says which game may be kept.
- **The handwriting** is a font we bring along (`hand.woff`, Patrick Hand, Latin letters only), as no TV has one. Its license has to stay beside it.
- `test/looks.js` shows every game's rules and field with 2 and 12 people on a real TV page, and measures that nothing covers anything.

## Adding a game

**A small new game, or one that has to be there in a few minutes:** [NEW-GAME.md](NEW-GAME.md). It's one file, made of parts (`games/rounds.js`, `games/arena.js`), and can be played as a **draft** before anything else is done.
What follows is for a game that's written by hand, and for what a draft still needs to become a real one.

Copy a small one, such as `oddone.js`, and list it in `games/index.js`, and in the `pack.json` of [the pack](#packs) it belongs to. It needs `name, min, color, blurb, rules`, an `icon` (what goes in a 48 x 48 svg drawn in lines, as in `public/icons.js`), and:

- `start(c)`, `tick(c)` (5 times a second), `action(c, player, message)`, `tv(c)`, `phone(c, player)`
- `frame(c, seconds)` and `input(c, player, stick)` if things move: `frame` runs about 30 times a second and returns what the TV should draw, or null for no news
- `join(c, player)` if a newcomer needs setting up, including a fair starting score if 0 isn't one; `busy(c)` while nobody can join
- `leave(c, player)` if walking out needs handling; `abort(c)` if ending early does, and `endNote(c)` if the host should know what that does
- `ctl(c, player)` for quiet buttons at the end of the page, below the host's, such as Give up in Paper Army: `[{ label, send, confirm: { title, note, yes } }]`
- `needs(c)` if how many people it needs depends on something (without it, that's `min`), and `playsOut(c)` while it mustn't be ended for having too few, such as in the middle of a hand
- `rulesNow(c)` if the rules depend on what was chosen before the game and a `when` on each (see The rules screen) isn't enough; `nobodyWon(c)` for the title if everybody can lose

All that a game may have, and what goes for one that leaves it out, is in `games/every-game.js`. The rest of the code just asks `c.game`, without looking whether it's there.

`c` is described in `ctx()` in `room.js`. Wait for `c.here`, not `c.players`, or people who left hold everyone up, and put only them on a field. Never use anything from `action` as a key or
number unchecked: see `valid` and `stick` in `lib.js`. `award` gives points and `note` records how two players did with each other, for their history.
`npm test` picks the new game up by itself, also when it lies in a pack, and fails until it's in README's table and in the glossary's, and has its icon and its texts in every language.
The tests themselves need no change if it does the usual. The lists in them are for games that don't, and for those we had before:

| Test | What's usual | If it isn't |
|---|---|---|
| `breathers` | `reveal`, `scores` and `done` are breathers, any other phase has a clock, and the game ends with a breather | `PHASES` |
| `bets` | without `round(c)`, no bets on rounds. With it: open in those breathers when a round follows, and at most in the first phase after them. If it has `frame`, not even there | `ROUNDS` |
| `sim` | with `frame`, things moved. With `round(c)`, the TV's kicker said "Round 1 of 3" (or "Pin 1 of 8") for every round, while it was on and in the breather after it | `SPECIAL` |

`sim` doesn't mind if bots at random score nothing in a new game. If they always should, say `scores: true` in `SPECIAL`.

Wrap every text in `say()` (see Languages), and add its Taglish and Chinese to `games/lang/tl.js` and `zh.js`, or to the `lang/` of its pack: `test/say.js` wants both.

If it has questions, add the pool to `POOLS` in `games/pools.js`, with how long they may be, and choose them with `pick(c, list, key)` from `items.js` (`key` gives the text that identifies one;
`topics` and `fromTopic` if players choose a category each round, `fromTopics` if they tick some before the game), and export `showing(c, player)`: the pool's
texts that player can see right now, on the TV or their phone. The room records who saw what from that, so newcomers, people who left and secret prompts work
out by themselves. `test/items.js` plays every game that has `showing`.

### New questions

Add lines to the pool (its header says how), or to the pack they belong to (`packs/philippines/questions/`, see [Packs](#packs)), a label if it only makes sense in some places or one language, and its Taglish in `games/lang/tl/`, or right below it in a pack. Whoever or whatever writes them should see the ones that exist.
Facts in Brain Freeze and Fib Factory need checking by somebody who didn't write them. `test/content.js` finds duplicates, bad formats, missing translations and thin categories.

### Breathers and bets in a new game

- **A phase starts with `enter(c, phase, secs)` when somebody has something to do, or with `breathe(c, phase, secs, last)` when there's only something to
  look at,** such as a reveal or the scores. Screens hide the clock then. `last` is true when no round follows: that one takes `lastBreather` seconds at
  most, so say it wherever the winner comes next. Call it `reveal`, `scores` or `done`, or add it to `PHASES` in `test/breathers.js`.
- **Bets on rounds are opt-in:** export `round(c)`, which returns `{n, open}` (which round can be bet on, and whether it can be now) or null. `betRound` in
  `lib.js` does that for most games. A round is open from the breather before it until everybody has locked in, or until it starts if things move. The points
  have to be given when the breather begins, because that's when `bets.js` pays out.
- **Not everybody may bet on everything:** export `mayBet(c, player, target)` too. Ask of every phase: can this player decide who wins the round, or do they know
  something others don't? If refusing would give a secret away (the odd one out isn't told they are), close that phase for everybody instead.
- `test/bets.js` plays every game and checks when bets are open and for whom. It takes the game's own word for who may, so if `mayBet` keeps a secret, or bets stay
  open for longer than the first phase, add the answer to `ROUNDS` there as a second opinion.

### Controls to reuse

Return these from `phone(c, player)`; each is drawn by the matching form in `public/play-*.js`.

| Field | What the player gets |
|---|---|
| `input` | A text box. `key` must be unique to the question, so drafts aren't mixed up |
| `draw` | A drawing pad. Unsent text and drawings are sent automatically at zero: use `pastGrace` to wait for them. Options, all in `drawForm`: `start` (somebody else's lines underneath, which stay), `turns` (a button that turns the page; the answer has `turn`, in quarter turns), `plain` (one pen), and `save` (every so many seconds what's there arrives with `part: 1`, so nothing is lost when a phone goes off or the host skips) |
| `pictures` | Drawings, as large as they can be with all of them in view. A tap picks one. With `hearts`, every tap sends a heart, and three quick ones a super heart: `{heart: which, k, taps: how many in a row}` |
| `options`, `buttons` | Big buttons. Include something like `q: g.n` and check it, or a double tap can answer the next question. An option may have a `picture` (a name from `public/pictures*.js`) or an `svg` (100 x 100): then they're large, two beside each other, and fill the screen. `flash: { n, text, good }` shows on the button what came of pressing it, in place of its label: `n` is another number for each press, `good` makes it green, with a pop. `dim: true` makes one look off that still sends |
| `show` | Not a control: one picture above them, `{ picture }` or `{ svg }` |
| `stick` | A joystick. Each game sets its feel with `travel`, `follow` and `full` (see `stickForm`): long and graded in Bumper Brawl, short and crisp in the maze. The center stays where the thumb came down until it's lifted, unless `follow` is on: then it trails behind the thumb. No game has that on now. With `button: { label }` there's **a button beside it** for the other thumb, and the two share the width: below |
| `paper` | Paper Army's sheet. It stays on the page for the whole game, and what changes comes in `sheet`, which is in `APART` |
| `swipe` | A pad that sends one direction per swipe, as `input(c, player, {x, y})` with one of them 1 or -1 |
| `tap` | One big button that fills everything above the bar, with a picture instead of words: `tap: { ...who(player), picture: 'turn' }`, with a name from `public/pictures.js`. It sends `input(c, player, {tap: 1})` the moment it's touched. A flat hand counts once, and a finger next to a resting hand counts too. The phone answers by itself, with a movement of the picture, a pop and a buzz, as the server may be a quarter of a second away; so leave room for late presses too (`LATE` and `RESCUE` in `packs/farm/games/hop.js`). Also check `m.tap`, as a phone that disconnects sends `{x: 0, y: 0}` |
| `sling` | The Blast Radius slingshot |
| `silly` | A small child's big button. `screens.js` adds it by itself |

**A joystick with a button beside it:** `stick: { ..., button: { label: say('DASH!') } }`, and `press: pressed(b, wait, off)` next to it in the phone's view. A press comes in as `{d: 1}`; `press(b, t, wait)` says whether it works
(all in `games/lib.js`; `arena({ button })` does all of it). The finger that came down on the joystick steers until it's lifted, wherever it goes, also if the page is drawn again meanwhile; the button works with any other finger, the moment
it comes down. What changes is only in `press`, which is in `APART`, so a joystick is never drawn again for it: `n` goes up each time it worked, `secs` is the wait. The phone starts the wait when it's pressed and doesn't ask
first; if `n` doesn't go up within a second it takes that back. With a mouse the space bar is the button. Which side is which: Swap sides below the two boxes, if there's room, or the switch under Settings, This phone; it's one value. `test/two-thumbs.js`

**A new control** is two things. `test/content.js` fails when one of them is missing:

1. **Its form with its row**, in a `public/play-*.js`: `CONTROLS.shake = { form: shakeForm };`, with `form(m, value, v)` putting it on the page. The page and the bet sheet go by that. `asks: function (v) { ... }` if it's only sometimes something to do, or `asks: never`. It's drawn below the ones in `ORDER` in `play.js`, unless you add it there. One without a row is left out, not an error.
2. **Its answer** in `bots/random.js`: in `THUMBS` if it's used all the time, such as a joystick, or else in `ANSWERS`. Every test that plays, and bots in a game without a brain, get it from there.

By hand: a size that fits (see The phone's page) with its worst case in `test/bar-fits.js`, and what may not interrupt it in `test/redraw.js`; in `test/ui.js` what a finger does with it; its line in the table above; and `FINE` in `play-lock.js` if it sends a new kind of message.

Any change to what a phone gets redraws its main
area, except the fields in `APART` in `play.js`, which are shown elsewhere. So don't send something that changes all the time (a clock, a count) next to a joystick or a drawing: `test/redraw.js` plays every
game and fails if a control is drawn again while it's still the same.

**For more games on paper**, these know nothing about Paper Army:

- `public/play-flick.js`: `flicks(element, {down, move, up})` turns a finger into flicks, `{a, v}`: a direction, and a speed in px per ms. It says why something wasn't one, so a tap needn't cost anybody
  their turn. Send only those two and let the server decide what comes of it. `HANDS` in `test/battle-bench.js` are thumbs that flick like people do, for tuning.
- `public/ink.js`: a sheet of paper on which lines draw themselves, wobbly, one after another, with the scratch of the pen. Finished ink is never drawn again.
- `games/paper.js`: what lines on a sheet enclose (small gaps are closed), how much room there is anywhere, strokes that fill something in, and following a line until something is in its way.
- `games/dash.js`: a short line somebody drew with a finger, made to fit: where it has to start, no longer than it may be, around what's in its way, and otherwise as they drew it. It also says how far that is
  from what they drew, in one number, and can suggest a line when it's too far.

Paper Army's `g.ink` is a list of everything that was ever drawn, and screens draw what they don't have yet. So a TV that joins or reloads needs nothing special. Keep it that way: only add to the end, or raise `g.e`
to have screens start over. `node test/battle-bench.js` shows how often people hit at which distance, whether going first helps, and how long battles are. `test/battle-fair.js` and, in many processes, `test/battle-order.js` do it with bots that use cover: who wins, by place in the order.

**Placing: all at once or one after the other** (`together` in `battle.js`): all at once is the default since 2026-12-31, as whoever places last does worst when they take turns: `test/battle-order.js` with `{"together": "all"}` or `"turns"`. What people have picked is in
`g.spots` and not in `g.ink`, and only its owner's phone gets it (`hide` in the sheet), until everybody is done or the time is up. Then all pieces come in one go: pieces of several people right after each other in `g.ink` drop on the paper together (`togetherFrom` in `battle-sheet.js`).
Two armies closer than `g.near`: whoever was done later picks again. **Never let a phone or the TV know more than that**, or where the others are can be found by trying: a pick is only checked with Done, and only once. After that, or when time runs out, an army moves to the nearest free
place, which its owner sees when everybody does. With "Place each piece", only the pieces that were too close can be moved after Done. Somebody who brings an army alone, later in the battle, places it with one tap as before. `node test/battle-fair.js 200 clash` counts how often this happens.

**Moving: Flick or Draw** (`moving` in `battle.js`; [the design](plans/2026-12-30-draw-move-design.md)): with Draw, each dash is drawn by hand. The phone sends the finger's line as it is (`{draw: {m, p}}`), the server fits it (what fits stays exactly as drawn), and
every screen that saw it being drawn lets it glide into what came of it (`S.easing` in `battle-sheet.js`). So a `d` in `g.ink` can have more than two points: it begins somewhere on the piece and ends where that goes, its last two numbers. A line that would
have to change by more than `battle.differs` percent (35) isn't made and costs nothing; after `battle.tries` (3) of those in a row the phone shows a dash they may have meant. Both are in `games/options.json`, not on the host's phone.
Bots go on flicking. `node test/dash.js 3000` shows for many kinds of strokes how often they're made and how much they change: look at that when you change something in `dash.js`.

**Coffee and health** (`drown`, `settle` and `g.flow` in `battle.js`; [the design](plans/2026-12-30-coffee-design.md)): a piece in coffee loses 19% of its health per second, whoever's turn it is, so it lasts a bit more than 5 seconds, and gets 3% back per second when it's dry.
`battle.drain` and `battle.dries` in `games/options.json` change that. The clock runs during turns, and from the moment people see a new spill get to a piece (`arrives` in `coffee.js`): a shot that flies, a pause or a sleeping room cost nothing. Screens get `health` in the sheet, since when and how fast, and
count by themselves. The coffee isn't ink: all stains are drawn as one puddle, on a canvas of its own, so there's one border and nothing left of older ones.
The host chooses when it starts (`first`, 0 is automatic), how often it comes (`every`) and how much (`amount`: `AMOUNTS` in `coffee.js`). A plan for where it goes next is thrown away when an army couldn't get out in one turn (`hard` in `battle.js`) or
when it would cut the dry part in pieces (`islands` in `coffee.js`), as people on two islands can't fight each other. A dozen tries, then the best of them.

Paper sizes: the sheet has the same units on every size, and what's on it is larger or smaller. `dims(g)` in `battle.js` says how large (`R`, `DASH`, `SHOT`...), screens and bots get that as `paper.r`, `paper.dash` and `paper.shot`. A cup of coffee goes less far on
large paper, and starts later there.

When it comes: the outline appears after a random player's turn, and fills in when everybody who is still there has had one turn since (`plan` and `hadTurn` in `battle.js`). Never after the same player twice in a row, as whoever is next can save their pieces
first. `coffee.after` in the sheet says after whose turn, and the TV's title and the phones' line say it.

In Drip each stain has a sixth number: the moment from which it grows by itself, on the clock `g.brew`, which runs whenever health does. `at()` in `coffee.js` and `stainsNow()` in `battle-sheet.js` say how large it is now, so nothing is sent
while it grows; when it will get to a piece is worked out ahead (`flow`). Screens draw it as often as they can afford.

On the phone nothing but a tap changes between Move and Fire: whoever thinks there's one more move left mustn't fire with it. `usedUp()` in `play-battle.js` says why a flick does nothing.

In Snake Pit whoever's head is right beside a body goes faster (`slipstream` in `packs/arcade/games/snake.js`, `snake.slipstream` in `options.json`, in percent; 0 is off). So each snake has its own time until its next move (`wait`), and two hardly ever move at the
same moment. `ranInto()` decides whose fault a crash is so that it comes to the same as when all move together. With it off they do.

**Jeepney Crew** (`packs/philippines/games/jeepney.js`): all its numbers are in `TWEAK` at the top, and its `lib/` has the words, the drawings, the group things and the bot. Good to know:

- To add something to yell, add a line to `THINGS` in `lib/jeepney-words.js`, and its translations. An order needs the noun of its button in every language, and one line of a phone. `test/jeepney.js` checks the length.
- The rooster (`lib/jeepney-rooster.js`) gets on in some rounds and crows at the worst moment. Its button is dealt when it does and gone when it's off, so nothing else may deal or ask for it (`ROOSTER`).
- Two clocks: `played(c)` is the round's, and `time(c)` stands still during a group thing. Orders go by the second.
- Drawings come with the view as svg. Only the large words on the TV are drawn by a script (`public/tv-jeepney.js`), as those need the TV's language.
- Whose phone seems to have been put down (`sleeps`) is hardly asked, and costs nothing. Pressing anything, or an order of theirs that somebody pressed, says they're there.
- A bot's phone says which of its buttons are `wanted`, as it can't hear anybody. What bots and small children need is over their heads on the TV.

For options before a game (speed, edges, theme), use `games/setup.js` (`setup` in the kit), for the screens around them too: see [Options](#options). `packs/arcade/games/snake.js` is the shortest example, and
`mindreader.js` has a list where any number can be on. Power-ups and sabotage: a game's own list, `exports.sells`, with what most need from `games/shop.js` (`flip` turns the controls around, `mono` leaves one color, `fx` keeps who has what).
Anything moving on the TV that needs a drawing of its own gets a `public/tv-*.js`, which adds itself to `PAINTERS` (described at the top of `tv-arena.js`).

### Who was quickest

People watch the TV, and messages take 20 ms to one screen and 300 to another. So every page works out what time it is on the server (`net.clock()`, in `public/clock.js`: it asks five times when it connects and then every 4 seconds, and the quickest
way there and back count). The TV says when something was really on the screen (`{t: 'shown'}`, for a view with a `mark`), phones say when the big button was pressed (`at`), and `games/quick.js` compares the two. "Too early!" goes by that too, not by
what a phone had heard. Good to know:

- Phones aren't told that it's there. Only without a TV do they show it, and measure from there. The TV on top of a phone doesn't count as one.
- A press waits for the TV's word, 2 seconds at most. After that it counts from when the server sent it, the same for everybody. With several TVs the first one counts.
- What a screen says is believed as far as it can be true (`believed` in `lib.js`): not in the future, and not much longer ago than that phone's messages take.
- What a TV does after its page is done with it (the panel's own delay, often 20 to 100 ms) can't be seen from here. It's in everybody's time alike.

`node test/timing.js` measures it, with made-up delays and a slow TV.

### Pictures, sounds and moving parts to reuse

None of these know about a game, and none need files or emoji.

- **Pictures** (`public/pictures.js`, TV and phone): `PICTURES.name(x, o)` draws one around 0,0, about 100 across. Tractors, a scarecrow, a hat, a bale, a chicken, a hand, and `turn`, `toot` and `jump` for buttons.
  `paintPicture(x, name, X, Y, size, o)` draws it once; in every frame use `stamp(x, name, X, Y, size, key, o, turn)` and `stampFace`, which keep a copy. That's what makes many things move on an old TV: turning, stretching, and
  drawing an SVG again each time are slow, so also work out places yourself rather than with `scale()`.
- **Sounds** (`public/tv-sounds.js`): `sound('boing')`, and `silly()` for a slapstick one that's never the same twice in a row. A new one is a line of notes in `SOUNDS`.
- **Moving** (`public/tv-moving.js`): `between` and `glide` between two frames from the server, `burst` and `floatNote` for flying bits and numbers, `springy` for what pops up, `outlined` text.
- **Rules for who can't read:** `exports.demo = 'name'`, and a `DEMOS.name` in the game's own file: a small moving picture above the rules.

**Drawings on the TV:** `cardTable` in `packs/sketchbook/public/tv-scribble.js` lays out cards with any picture on them, with whose they are, and can flip, shuffle and deal them off the bottom edge, or give one to somebody.
The same file uses it for a view's `deal`; with `plays` the drawings draw themselves, all at once, from their start. Put a drawing's numbers in a field called `drawing`, or `say.js` goes through all of them, and
ask `drawing(d, most)` in `lib.js` for a smaller copy when many are on screen at once. While drawings are up, neither the TV's view nor a phone's may change, or all of them are sent again: Scribble Swap sends
hearts to the TV through `frame()`, and a phone remembers by itself what it gave.


### Things that have bitten us

- **Look at it.** Rule tests passed while the snake's tail floated apart from its body. Tests save pictures in `couchbox-shots` in the temp folder.
- Everybody's TV page is muted after a reload until it's clicked, so sounds can seem broken after an update. The page says so.
- Use `c.lead`, not `c.host`, for in-game choices: the host may be sitting out.
- Phones drop out for a moment all the time, and rooms pause when empty. Never treat a missing player as gone for good.

## Bots

The host adds them under Settings on their phone, or anybody with `node bots CODE` (see `--help`), or both. Either way they join as ordinary
phones, except for `bot: true`.

A join with `bot: true` makes a player that's a bot for good. A game with a bot in it is practice: it isn't in anyone's history, and wins and points end up as they
were before it. Bots don't count for what's been seen, never push a person out of a full room, and only host when nobody else can. Once they've left, their
seats are cleared as soon as no game is on. A person who joins a full room gets a bot's seat, even in the middle of a game. Bots don't keep a room awake.

| Where | What |
|---|---|
| `bots/bots.js` | A group of bots, sharing one extra TV socket to see the board. That socket doesn't count as a TV being on |
| `bots/player.js` | One bot: when to answer. **What a brain has to provide is described at the top** |
| `bots/brains/*.js` | How to play each game, recognized by what the phone shows. `room.js` votes, bets and shops |
| `bots/keeper.js`, `bots/crew.js` | The host's bots: the server's side, and the program that plays them |
| `games/bots.js` | What the host sees about bots |
| `bots/claude.js` | Asking Claude through the installed `claude` program: opt-in, no tools, with a limit, and the ordinary brain takes over if it's late |
| `bots/client.js`, `bots/random.js` | The socket, and pressing things at random: the only place that knows how to answer each control. `test/sim.js` uses both |

The command line's wait until a person is in the room, and leave alone a game that several people started without them (`--jump-in` overrides). The server only lets a bot into a game that counts if it's from its own network or the host's. Run them on the server's
own machine: Pin Drop's bots look targets up in its map cache, and guess near the middle without it.

A brain is asked only in the games it lists in `games`; a game in a pack brings its own, as `brain` ([Packs](#packs)). A game without one is played by `brains/anything.js`: at random, at a person's pace. `node test/bots-bench.js snake easy,easy,hard,hard` shows
how often each skill wins. On a test server with `SPEED` set, give the bots the same `SPEED`.

**The host's bots** are players with `run` (their skill) in the room's state. `rooms.js` tells `keeper.js` which there should be, five times a second,
and `crew.js` makes that so: nothing else starts or stops one. So a restart, an update or a crash means they reconnect to their seats by themselves.

- They're all played by one separate program that connects like the command line's. A bot that crashes, gets stuck or eats memory can't hurt the server: the
  program is started again (after 4 failures in 5 minutes it stays off for a while), it runs at a low priority and may use 64 MB of heap. It stops after a
  minute without bots.
- A bot that has a seat belongs in it, whatever made it leave: `crew.js` looks every second and brings it back. When the server has missed one for 15 seconds it asks
  for a fresh one (`again` in `callBots()`), and once more after 30.
- They go home when removed, after 10 minutes without a person's phone, and when they're still gone after those 45 seconds. The host's settings say why, and
  the log says `a bot left: ...`, or `a bot left and comes back: ...`. In a room that's asleep they only disconnect.
- Until 2026-12-27 they left by themselves every few minutes: `bots.js` compared two looks at the clock, a moment apart, with an idle time of 0. A busy or slow
  computer made that more likely. `test/bots-stay.js` has a clock that always moves on.
- One that's added during a game that counts waits for the next: `sit` in `room.js` refuses it.
- The limits are at the top of `rooms.js`: 33 in all, 12 of them for strangers, 5 per network of strangers, and 40 new ones per 10 minutes.
- Claude can't be used by them: only `index.js` opens `claude.js` with a model.
- Saving in `games/` starts the program again, so it never keeps old questions. After changing `bots/`, restart the server: `room.js` uses the names, and
  `keeper.js` is part of it.

## Points

Each score goes to `player.bank` (2,000 to start) when the game is over, also when the host ends it early. A game with `ownBank` settles the bank itself.

**How much somebody can use now** has one answer: `usable(c, player)` in `games/points.js`. The bar on the phone shows it, and bets and the shop go by it. Every case, with the reasons, is in
[the design](plans/2026-12-27-points-design.md).

- It's the bank and the score so far. When the bank is empty, spending moves a part of the score there early (`S.g.purse[id].early`), and only the rest is added at the end. The score itself is never touched.
- The host can limit it to points from this game (`settings.spend`): 500, the score, and what bets paid. `purse[id].used` counts what went out and came in, whatever the setting, so changing it halfway works.
- Never change `player.bank` during a game yourself: use `spend` and `earn`. The bank is never below 0, and nobody spends more of their score than they have.
- **A game that can take points away again** exports `atRisk(c, player)`: how many could go. Those can't be used meanwhile, and it may never take more than `kept(c, player)`. Only Brain Freeze does, with its wager.
- A game with its own bank exports `has(c, player)` for the bar: in Points Poker the chips, and what's left in the bank.
- `npm test -- points` follows the points through every game while people do anything at all. When it fails it prints a `SEED` to play the same again.

A game that ends because too few people are left (`finish(few)`) goes by the same rule as one the host ends: everybody keeps their points, also whoever left, but nobody has
won. So there's no win, nothing in the history (which would work out a winner), and bets on it go back. Otherwise a win or a bet could be had by everybody else leaving.
Rounds that were over have paid their bets already. Poker's hand is played out first, or leaving would save a bad one.

**Bets** (`games/bets.js`, `public/play-bets.js`) are on who wins the game, open while the rules are up, or on who gets the most points in a round.

- They go from the bank and back to it, never through the score (when the bank is empty: see above). A stake is only taken when betting closes, so before that there's nothing to give back. After that it's
  in the room's state (`S.stakes`, `S.g.side.stakes`) until it's paid out, or returned when nobody scored or the game was ended.
- The draft is only on the phone. It sends `{t: 'bet', id, who, amt}`, and `id` says which bet it's for, so one that's too late can't end up in the next round.
- The open sheet isn't redrawn when views arrive: its `live()` (see `modal.js`) changes only what has to. It closes by itself when something to do turns up.
- **Secret bets** (a host's setting, on by default): until a round is over the TV gets only the number of bets, and a phone only its own. Keep it that way in what's
  *sent*, not just in what's drawn. `test/bets.js` checks.

**Points Poker** (`packs/cards/lib/table.js`): `g.stack` is what somebody has at the table, `g.bought` what of it came from their bank, `g.gift` what the house added. All of the bank can be
brought and bet, so blinds go by the smallest stack too.

- **Blackjack** (`packs/cards/lib/blackjack.js`) is a kind of it (`KINDS` in `poker.js`): setup and rules are shared, and from the first hand on `poker.js` passes everything on. It's the one kind that works alone.
- What's won from the dealer is new points, so every rule there also has to keep it from being farmed: a hand counts once there are cards, also when the game is ended, and the house's 500 is a loan. The numbers are in
  [the design](plans/2026-12-26-blackjack-design.md), and `test/blackjack.js` plays enough hands to check them.
- The dealer's second card is in the room's state from the start. Only what `shown` returns may be sent.

## Options

What a game can be set to before it starts, and the room's settings. Both work the same. Why it's like this: [the design](plans/2026-12-30-options-design.md), and [Settings in sections](plans/2026-12-30-settings-sections-design.md).

### For whoever runs the server: `games/options.json`

Saving it is enough, no restart. A mistake in it is in the log (`!! options.json`), and the rest of it still counts.

```json
{
  "snake": { "speed": { "default": "chill", "show": false } },
  "battle": { "shapes": { "show": "players.count < 7" } },
  "room": { "tvUnits": { "default": "metric" } },
  "rules": [
    { "when": "players.count > 6", "set": { "battle.pieces": 2, "room.roundBets": false }, "why": "Or it takes all night" },
    { "when": "players.locked > 0", "default": { "snake.speed": "chill" } }
  ]
}
```

- **`default`** is what it is until somebody chooses. A room remembers what somebody chose.
- **`show`**: `false` takes it off the phone, and then it's always the default, also in a room that remembers something else. A condition works too. With nothing left to choose, a game starts with its rules.
  A few are only for whoever runs the server and never on a phone (`show: false` in the game itself, such as `battle.drain`): `"show": true` here puts them there.
- **A rule** counts while its `when` holds (without one: always). If several say something about the same option, the last one that holds counts.
  - **`set`**: it is that, and nobody can change it. The phone shows it greyed out, with `why` if there is one. What somebody chose is back when the rule no longer holds.
  - **`default`**: it starts as that, and people can change it.
- So, from strong to weak: `set`, what somebody chose, a rule's `default`, the option's `default`, ours.
- Once the rules of a game are up, its options stay as they are. The room's settings always follow the rules.

**`npm run options`** lists every option with its type, what it can be, what it is and why, and ends with what's wrong in the file. `npm run options -- battle players.count=8` shows what would happen with eight people,
and `npm run options -- ABCD` how it is in that room.

### Packs

A pack is a folder in `packs/` with a `pack.json`. **How to make one is in [PACKS.md](PACKS.md)**; this is how they work. Everything is installed, and a pack's switch says whether its games are on the menu. Games in no pack are the core and always there. The design is [here](plans/2026-12-30-packs-design.md).

```json
{ "name": "Farm", "about": "For small children", "version": "1.0", "on": "room.level == 'G'" }
```

- **Another name, or a game in another pack:** change `name` or `games` in these files. That's the only place. `games` (`["snake", "maze"]`) is for those that still lie in our `games/`; one in the pack's own folder needs no line. A new `about` needs its translations in the `lang/` of the pack. Don't rename the folder: that's the id, and what hosts chose goes by it.
- **`npm run packs`** lists them and says what's wrong. `npm run packs -- NAME` or `-- FOLDER` looks at one.
- **`needs`** (`needs.js`): packs, or `couchbox`, and versions. If one isn't met the pack is *set aside*: off, not to be switched on, with the reason in Settings and in the log. Its games aren't loaded, but one that's loaded already stays until the server restarts, only off the menu, as somebody may be playing it.
  To be needed is to be installed, not switched on, so packs may need each other. Questions for a game that isn't here are no error: they wait (`waiting` in `games/pools.js`).
- **Our own version**, in `package.json`, is what packs go by. Raise it when `games/kit.js` gets something new, or something changes that they'd notice: the second number, while the first is 0. `test/packs-needs.js` reminds you.
- **`on`** is what it is at first: `true`, `false` or a condition. New rooms get what suits everybody; the Farm comes by itself when the host says that small children are playing.
- **The host** has a switch for each in Settings, Packs, and a button for those that are off on top of the menu. It counts for that room. A game that's on when its pack goes off is played to the end, and the host reads that it's off the menu after that (`tellIfHidden` in `room.js`).
- **What a room has played stays on its menu** (`keep`), whatever is usual, until its host switches it off. So a game can move into a pack that's off, and nobody loses it.
- **In `options.json`** packs are a scope like `room`: `"packs": { "cards": { "default": false } }` has it off at first, with `"show": false` too it's off for good, and rules can say `packs.cards`. From strong to weak: `set`, the host, a rule's `default`, played here, the file's `default`, `pack.json`.
  `npm run options -- packs` lists them.
- **Games that lie in the pack** (`packs/playground/games/tag.js`) are written as drafts are, `module.exports = kit => ({ ... })`, and are loaded while the server runs. The id is the file's name. Those that `games` names are still in `games/`, with their scripts in `public/`.
- **Scripts and pictures** lie in the pack's `public/` (`pack-pages.js`, [how to write them](PACKS.md#what-else-a-pack-can-bring)). A game's views have `scripts`, the addresses it needs; `bring()` in `public/common.js` loads those that aren't here yet, and tries again every second for as long as they're wanted.
  Nothing waits for them: the TV shows the rules meanwhile, and "One moment…" in place of the field if they're later than that, and phones go on. The version in the address is a hash of all that's in the folder (and of `vars.css`), so it may be kept for a year; a new version is loaded over the old one, and no page starts again.
  In a script of ours, don't name things that only a pack's script defines, and remember that `PAINTERS`, `SCREENS`, `DEMOS` and `CONTROLS` may still lack them.
- **Their texts** in other languages are in the pack's `lang/` and in `public/lang-xx.js`, for its scripts. `test/say.js` wants each text once: in the pack, or in ours if we say it too.
- **How bots play it** is the game's `brain`, and what several games of a pack share is in its `lib/`: both are loaded again with it.
- **Questions** are text in the pack's `questions/`, a file for each pool of `games/pools.js`: `packs/usa/questions/trivia.txt`. A line is a question in the same shape as in our own file, with its label, and its translations are below it, indented (`  tl: ...`). They take effect a second after they're saved. A line that can't be used is left out, and the log says which and why.
  All of them are in the pools with ours (`filled`), so bots, translations and tests know them; `items.js` leaves out those of a pack that's off in this room. What somebody has seen stays seen when a question moves, as its id is made from its text.
- **How often:** a pack with questions can be off, on, lots or only. In conditions, `options.json` and `c.packs` that's `false`, `true`, `"lots"` and `"only"`.
  - *On:* `share` in `pack.json` is how much of what's asked comes from it at least (0.2 without it), as long as there's one that nobody here has seen, or nobody would notice a pack with ten questions. The Philippines, USA and Christmas have 0: they're as frequent as before they were packs.
    All About Us (`packs/people`: Mind Reader with the people here as the answers) keeps the 0.2, as nobody would notice 22 among 550.
  - *Lots:* about half. All packs together leave room for our own: `shared()` in `items.js`.
  - *Only:* nothing else, as long as it has one that suits everybody here and is new to at least half of them. After that the usual ones come too, for that kind of question, so no game stops and nobody hears the same ten all evening (`only()` in `items.js`). Several on *Only* share, and packs that are merely on wait. Settings say how many are left for each game.
- **More packs from elsewhere:** `PACKS=/some/folder:/another`, folders with packs in them. Their games are programs, so only from people you'd give the server to.

### Tonight

The option `room.evening` sets several things with one tap: how grown-up it may get, and which packs are on. It's on the host's menu until the first game, and first in Settings. What there is and what each does is the table in `games/evenings.js`. `options.json` can add more, change ours, or take one away:

```json
"evenings": {
  "office": { "name": "Office party", "about": "No poker", "default": { "packs.cards": false, "room.horns": false } },
  "party": false
}
```

- `default` is what options are then, unless something stronger says otherwise: a rule in the file, or what the host taps afterwards. A pack that isn't installed doesn't matter. `when` says when it's offered.
- Choosing one forgets what was chosen by hand for anything that any evening decides, or a tap on "Small children too" would leave the level for grown-ups as it was.
- One with the level `R` asks first whether only grown-ups are here.
- It's over when somebody comes back after everybody has been gone for six hours, like the level for grown-ups (`backToAll` in `room.js`).

### Conditions

`==  !=  <  <=  >  >=`, `&&  ||  !`, `in` with a list or a range (`players.count in 3..6`, `"tl" in players.languages`), and `=~` for a pattern. `!` goes over a whole comparison: `!players.count == 5` is "not five". All of it is in
[expr.md](expr.md): the language is deckwall's, and `games/when/` is a copy that has to stay the same. A name that doesn't exist is `null`, never an error.

| Name | What it is right now |
|---|---|
| `room.bets`, `room.level`... | The room's settings, as they really are. Their names are in `npm run options` |
| `packs.farm`... | Whether that pack is on in this room |
| `options.speed`... | The options of the game that's being chosen or played, or null for one that isn't there now. A choice that's called "2" is the number 2 |
| `game.id` | The game that's on, such as `"snake"`, also while its results are up, or null in between |
| `players.count` | Who is playing, or would be if a game began now. Bots too, but nobody who is sitting out |
| `players.people`, `players.bots` | The same, separately |
| `players.locked` | How many people have the child lock on |
| `players.languages`, `players.countries` | Lists of what they read and where they're from, also as a guess: `["en", "tl"]`, `["PH", "US"]` |
| `tv.on`, `tv.lang` | Whether a TV is showing this room, and its language |
| `questions.ratings` | Which ratings there are questions for: `["G", "PG", "PG-13"]` |
| `time.hour`, `time.day`, `time.month` | On the server's clock: 0 to 23, `"mon"` to `"sun"`, and 1 to 12 |

There are no names of people in it. To add something, put it in `look` and `ABOUT` in `games/options.js`: it has to be true at that moment and cost nothing, as it's asked all the time.

### For a game

```js
const before = setup('brew', {
  coffee: { type: 'switch', label: say('Coffee Royale') },
  spill: { type: 'number', min: 1, max: 9, unit: n => say('Every {n} rounds', { n }), when: 'options.coffee' },
  speed: { type: 'choice', values: { slow: say('Slow'), fast: say('Fast') }, default: 'fast' },
});
exports.options = before.options;
exports.start = c => before.open(c);
```

Then `before.action(c, p, a)` and `before.tick(c)` while the phase is `setup`, and `picks: before.picks(c)` on the lead's phone. The game reads `c.g.opt.speed`.

- The types are `switch`, `choice`, `many` and `number`. What each can have is at the top of `games/types.js`, and how a phone draws them in `public/play-options.js`. A setting in `games/settings.js` is the same, with an `id`.
- **`when`**: it's only on the phone, and only counts, while that holds. **Otherwise it's `null`**, so look at what it depends on first. A value can have a `when` too.
- **A setting of the room has a `section`**, one of `SECTIONS` in `games/settings.js`, and is listed there in that order. Without one, or with one that doesn't exist, it's under "Other". A new section is one line there, and is only on the phone when it has something in it. `packs` is filled by [the packs](#packs).
  The line that sums up a section is made from its options, with `short` as a shorter name for one (`''` for only its value). What isn't as usual comes first, in yellow. "Usual" is what it would be if nobody had chosen, so rules and `options.json` count. `{t: 'unset', section}` or `{t: 'unset', id}` goes back to that.
- An option whose `when` is just another one (`room.horns`, `options.coffee`) is drawn as belonging to that. So what a pack can be set to goes right below its switch, with `when: 'room.<the switch>'`.
- **A `many` with more than 12 values** is a dropdown on the phone: a button that says what's chosen, which opens a sheet with a search and checkboxes (`public/play-list.js`). It works by itself. The search looks at the label in all our languages; `also`, `likely` and `none` (`games/types.js`)
  add other words to find a value by, what belongs on top, and what it says with nothing chosen. The values aren't in the views, as a view goes out with every tap: the phone asks for them when it opens the list (`games/lists.js`).
- `label` can be left out when the values speak for themselves.
- A draft can have them too, under its whole id: `setup('draft-NAME', ...)`. With `rounds()`: call `before.open(c)` at the end of `start`, and `before.tick(c)` instead of its tick while the phase is `setup`.

## Settings

- `config.json`: `url` null means this machine's own address, for hosting at home. Hosted elsewhere, set the public one, e.g. `https://games.example.com`;
  on https, Pin Drop also offers phone GPS. `heartCount: true` shows how many hearts a game has next to the faces on the TV.
- Also in `config.json`: `webapp: false` takes the service worker off phones again (see Installed as an app), `breatherClock: true` shows the clock during breathers too, `lastBreather` (5) is how many seconds at most between the last round and the
  winner, with 0 for none, and `betsClosedSecs` (1.5) is how long an open sheet says that betting is closed. What's missing or makes no sense gets its default from
  `config.js`, and the log says so. **Changes need a restart.**
- Environment: `PORT` (port 80 needs root or `CAP_NET_BIND_SERVICE`), `ROOMS`, `GEO_DIR`, `CONFIG`, `DRAFTS` (a folder with draft games: programs, so only root should be able to write there); `WATCHDOG` (see When a game is broken); for tests, `NO_DRAFTS=1`, `SPEED`, `BETS=0`, `PRETEND=1` and `IP_LOOKUP`.
- Pin Drop uses OpenStreetMap, Wikimedia Commons and a free IP lookup, with no API keys. Locations are rounded to 0.01 degree first.
  The country guess uses the same lookup (see Languages), and both send the address with its end cut off.
- **Nominatim** (searching a place, and naming one) allows one request a second, so everything for it goes through `nominatim()` in `geo/index.js`: one line for the whole server, and
  no more than 20 waiting. Maps in memory: a few lines each, and the long lists of the ones used lately, up to 15 MB; the rest is read from `geo-cache/` when needed.
- On a phone: `bash termux.sh`, on wifi or as a hotspot. `bash termux.sh dev` switches to the newest `dev` branch and stays there, `bash termux.sh main` goes back. Both use the same rooms (a copy from just before
  the switch is in `rooms-before-switch/`). Without internet it uses what the phone has.
- **When screens drop out** (`diary.js`): `bash termux.sh diary`, or `node diary.js ROOMS` anywhere. `rooms/diary.json` has the latest 250 lines: who lost the connection (all that went silent within
  6 seconds are one line), how, and after how long they were back, as the page itself measured it (`p`, `n`, `why` and `away` in the address of its socket). Beside that: this device
  slept (the clock went on, `performance.now()` didn't), didn't let us run (neither slept nor computed), was busy, changed networks, or Couchbox started again, and why. It never stops a game: at its first mistake it ends itself.
- **Coming back** (`connect()` in `common.js`): a connection that hangs is given up when a small request to `/alive`, begun later, is answered much quicker. So a slow line isn't cut. `test/bad-line.js` is such a line: `TRIES=10 node test/line.js` measures it.
- A second site beside the real one, for trying things: set `SITE_LABEL=dev` in its environment. That word (up to 12 plain letters) is then at the top of the TV, in the phone's menu, and in the name of the page and the installed app.

## Before putting it on a public server

- Behind nginx etc. set `trustProxy: true` in config.json (the proxy must append `X-Forwarded-For` and pass WebSocket upgrades), and `url` to the https address.
- Strangers are limited, per network: 15 wrong codes, 10 searches for a place and 5 new maps per 10 minutes, 10 new rooms an hour, going into a room 60 times a minute, 5 MB sent per
  10 seconds, and 60 connections. In all: 2,000 rooms, and no new ones once the rooms folder is over 500 MB. Over 1 GB their rooms aren't saved any more. People on the server's
  own network have none of these.
- Moving a player is limited at home too: 10 wrong codes and 20 new ones per network per 10 minutes. By all strangers together 200 wrong codes. 100 codes can wait, with 40 MB at most, and for one network 10, with 8 MB.
- Everybody: 40 messages a second per connection, or 200 with the joystick, which sends 60. More, and the connection ends; the page comes back by itself.
- With `trustProxy`, a stranger's room where no game was ever started is deleted after a day. At home that never happens.
- Only pages from the server itself (by whatever address, on any port) or from `url` can connect. Programs, such as the bots, always can.
- The log has room codes but no names.
- For installing: https, and pass our `Cache-Control: no-store` on unchanged, above all for `/sw.js`. If you add a `Content-Security-Policy` for scripts, it needs `manifest-src 'self'; worker-src 'self'` too.
- Publish an IPv4 address only, or a TV on IPv4 and a phone on IPv6 won't look nearby. Mobile data, VPNs and iCloud Private Relay also hide it. Offices, dorms
  and some ISPs share one address between strangers, who would then see each other's room codes and player counts (nothing else).
- Pin Drop's sources are free public services meant for light use. With many rooms in many towns, host the map data or pay for it.
- Bots that hosts add take 25 to 75 MB beside the server's own memory, and up to a third of a processor for 12 of them in Bumper Brawl. Under systemd,
  set `OOMPolicy=continue`: when memory runs out, the bots are the first to go, and without that the whole service stops with them.
- Not done: accounts, and any moderation of drawings. Rude names are refused, and rude words in what people type are hidden (`games/censor.js`).
