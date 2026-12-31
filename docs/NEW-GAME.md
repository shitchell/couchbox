# Make a game in five minutes

For turning an idea ("ducks steal your sandwich") into a game that people can play while they wait. A **draft** is one file. Nothing else has to change, no page reloads, and it can't hurt the real games or anybody's points.

1. Copy the example that's closest from below to `games/drafts/NAME.js`, and change it.
2. `node test/run.js draft NAME` (10 to 40 seconds). It says everything that's wrong at once. Fix all of it, and run it again until it says READY.
3. Look at it: `node test/crowd.js NAME 12` saves pictures of the TV and a phone in every phase, with 12 made-up players (it says where: each `...-tv.png` has a `...-phone.png` beside it). No bots needed. To feel how it plays, start a server of your own and add 1 or 2 bots under Settings.
4. Put the file in the `games/drafts/` of the running server, or in the folder that its `DRAFTS` names. About two seconds later it's first on the TV's menu, marked New, and on phones that have the menu open. Later it's under *New games* there, after the others.

**Write it to another name first and rename it** (`cp x.js .x.tmp && mv .x.tmp NAME.js`), so that it's there whole. **To undo it,** take the file away: a room that's in it goes back to the menu. A new version that doesn't load leaves the old one in place, with `!!` in the log.

**Names and jokes about real people stay in the draft.** Git ignores that folder, and this repo is public.

## What makes a good one

- One rule you can say in a sentence, and see on the TV without reading. Children of 6 play along.
- Nobody is ever out: at most 3 seconds, and then they're back.
- 2 to 4 rounds of 20 to 40 seconds. The winner is often another one than last time.
- Everybody plays at the same time.
- **The server can be a quarter of a second away.** People can't react faster than that, and see themselves move a bit late. So: people at 450 to 600 a second, a warning of a second for anything dangerous, touching that's generous, and nothing that depends on a single moment (the big button measures that by itself: see Tap).
- Something silly happens when it goes wrong: `field.sound(c, 'silly')`.

## The whole thing: a game on a field

```js
// Pick flowers for points, and stay away from the bees. More of them every round.
module.exports = ({ rounds, arena, say }) => {
  const field = arena({
    back: 'grass',
    kinds: {
      flower: { picture: 'flower', r: 34, good: true },
      bee: { picture: 'bee', r: 36, bad: true, walls: 'bounce' },
    },
    // 60 times a second, after everything has moved
    step(c) {
      if (field.every(c, 'flower', 0.7) && field.things(c, 'flower').length < 12) field.add(c, 'flower');
      for (const bee of field.things(c, 'bee')) {
        const near = field.nearest(field.people(c), bee);
        if (near && field.far(near, bee) < 350) field.chase(bee, near, 210);
        else field.wander(c, bee, 200);
        for (const b of field.touching(c, bee)) {
          field.score(c, b, -30);
          field.freeze(c, b, 1.5);
          field.push(b, bee);
          field.sound(c, 'silly');
        }
      }
      field.collect(c, 'flower', b => {
        field.score(c, b, 20);
        field.sound(c, 'pop');
      });
    },
  });
  return {
    ...rounds({
      total: 3,
      secs: 30,
      begin(c) {
        field.begin(c);
        for (let i = 0; i <= c.g.n; i++) field.add(c, 'bee', { y: 120 }); // 2, 3, 4
      },
      tv: field.tv,
      phone: field.phone,
    }),
    ...field.parts,
    name: 'Busy Bees',
    min: 1,
    blurb: say('Pick flowers, dodge the bees'),
    rules: [say('Run around and pick flowers.'), say('A bee stings! That costs you 30.')],
  };
};
```

`module.exports = kit => ({ ... })`: a draft gets everything as its argument and uses no `require`, so it works from any folder. What a game is: `name` (plain text, 16 letters at most), `min` players, `rules` (2 to 4 short ones), and if you like `legend: [{ picture: 'bee', word: '−30' }]` (pictures above the rules, for those who can't read them), `blurb`, `color: '#rrggbb'`, `icon` (what goes in a 48 x 48 svg, drawn with lines: `'<circle cx="24" cy="24" r="19"/>'`).

### The rules screen, and how the game looks

All of it is optional, and plain values, so it can be changed in a minute.

| Next to `rules` | |
|---|---|
| `rules` | Up to 4. A text, or `{ text: say('Eat to grow'), pic: 'apple', when }`. `pic`: a name in `public/signs.js` (`pencil`, `vote`, `fast`, `secret`, `crash`...) or any picture or player's icon. Without one it gets a number |
| `scoring` | What counts, up to 4: `[{ n: '+50', what: say('a bite'), when }]` |
| `thumb` | What your thumb does, shown on a small phone: `stick` `both` (a joystick and a button) `swipe` `tap` `type` `draw` `pick` `flick` `aim` `map` `cards` |
| `shot` | `true` if there's a `shot-ID.jpg` in its pack's `public/`. `node test/shots.js ID` makes it. Not for a draft: it shows its icon |
| `poster` | `{ svg }`, 160 x 90: a drawing that explains the game. It takes turns with its picture |
| `look` | How it looks on the TV: see below. What `tv(c)` returns as `look` goes over it, for another place in each round |

`when: (options, c) => true` leaves a rule out unless it's true. `options` is what was chosen before the game: `when: o => o.coffee` for a switch, `when: o => o.speed === 'fast'` for a choice.

`look: { page: ['#8fd3f5', '#4f9a35'], pattern: 'hills', field: 'full' }`. What you leave out stays as in every game. A key or value that doesn't exist is ignored, and the log says so.

| Key | Values |
|---|---|
| `page` | Behind everything: `'#rrggbb'`, or two from top to bottom. Light ones need `text: 'dark'` |
| `pattern` | Over that: `dots` `lines` `wood` `felt` `stars` `rays` `hills` `doodles` `floes` `meadow` `lawn` `dusk` |
| `accent` | `'#rrggbb'`: the color of the round |
| `text` | `light` or `dark` |
| `font` | `normal` `hand` `book` `typed` `poster` |
| `round` | `bar` (only words), `chip`, `label` (a yellow note), `hidden`. `roundAt`: `left` or `center` |
| `clock` | `chip` `round` `label` `bare` |
| `field` | `normal`; `full`: it fills the screen, with round and clock on its corners; `cover`: the same up to all four edges, but 3% of its top and bottom is cut off; `wide`: nearly, with those above it, for when something important can be in a corner |
| `players` | `bottom`; `sides`: only icons and points, left and right of the field; `hidden` |
| `phone` | `'#rrggbb'`, a dark one: the phone's page while this game is on |
| `answers` | `round` `square` `notes` `clouds` |

**The state is `c.g`, and only plain things go in there:** numbers, texts, lists, `{}`. It's saved all the time, and a restart goes on with it. No `let` at the top for what changes: all rooms share that. No timers.

**`c`** is what every function gets: `c.g`; `c.here` (who plays now), `c.players` (also those who left); each has `id`, `name`, `color`, `icon`, `score`; `c.byId(id)`.

**`say('...')`** goes around every text people read, with values as `say('{name} wins', { name })`. For a draft plain English is all it needs. Names, numbers and signs (`'+20'`, `'!'`) go without.

## The parts

### rounds({ ... }): rules, 3-2-1, play, reveal, winner

| Option | |
|---|---|
| `total` | How many rounds (3), or a function of `c` |
| `secs` | How long one lasts at most (30) |
| `ready` | Seconds of 3-2-1 (3), or 0 |
| `begin(c)` | A new round. `c.g.n` is its number, `c.g.gain` is empty. May return other seconds |
| `during(c)` | 5 times a second while it's on |
| `over(c)` | True: it ends early. When everybody has answered: `allDone(c, p => p.id in c.g.votes)`. That doesn't wait for a phone with the child lock on; `{ grace: 8 }` gives those 8 seconds more |
| `then(c)` | It's over, or time is up: return seconds for another step of the same round, or nothing. `c.g.step` counts them: 0, 1... |
| `end(c)` | Give the points: `award(c, c.g.gain, id, 500)` |
| `tv(c)`, `phone(c, p)` | The screens while it's on |
| `title(c)` | Above the scores afterwards. `after(c)`: more for the TV then, such as `{ lines: [say('...')] }` or `{ drawing }` |
| `show` | Seconds for that (6). `screens(c)`: how many screens there are, each for so long; `c.g.page` is 0, 1... |
| `told(c, p)` | What a phone says then, if it's something else than the points |
| `secret` | True hides the clock, when nobody may know the end |
| `grace` | True for typing and drawing: waits for what phones send at zero by themselves |

It also does "Round 2 of 3", "+500" on the phones, and bets on rounds. `played(c)` is how many seconds this step has been on, without pauses.

### arena({ ... }): a field with people and things

1600 wide and 900 high, `x: 0, y: 0` at the top left. Always four pieces: `field.begin(c)` in `begin`, `tv: field.tv`, `phone: field.phone`, and `...field.parts` next to `...rounds()`.

| Option | |
|---|---|
| `step(c, dt)` | The game: 60 times a second. `c.g.t` is the seconds since the round began |
| `back` | `grass water night sand snow ice floor road sky lava`, or a color. `page`: nothing of its own, so what the `look` has behind everything goes on under the game |
| `speed` | Of people, a second (550). `r`: how big they are (50) |
| `ways` | `'x'`: only left and right, along the bottom. `'y'`: only up and down |
| `slip` | 0.5 is like ice. `solid: true`: people bump into each other |
| `walls` | At the edge people `'stop'`, or `'wrap'`: they come out on the other side |
| `body` | A picture to be: `'basket'`, `'car'`. Otherwise a ball with their face |
| `names: 165` | How wide a name may be, where people are always close together: a longer one gets smaller, and then it's cut |
| `hint` | The words on the joystick: `say('Push to swim')` |
| `feel` | Of the joystick, if it should be another: `{ travel: 44, follow: true }`. Its center stays where the thumb came down until that's lifted; with `follow` it trails behind the thumb |
| `button` | Beside the joystick, for the other thumb: `{ label: say('THROW!'), wait: 1, press(c, b) {} }`. See the recipe below |
| `place(c, p, i, n)` | Where person `i` of `n` starts: `{ x, y }`. By itself in a ring |
| `kinds` | What else there is, by name. Below |

A kind: `{ r: 30, picture: 'apple' }`. Instead of `picture` also `word: 'A'` (or a number), `shape: 'ball' 'box' 'star' 'ring' 'cloud'` with a `color`, or `svg`: a drawing of your own, only what goes inside a 100 x 100 svg, as with `icon`: `'<circle cx="50" cy="50" r="40" fill="#f80"/>'`. Draw it facing right: it's mirrored when it moves left, and never turned. `good: true` and `bad: true` tell bots what to go for. `walls`: `'gone'` (once out of sight), `'bounce'`, `'stop'`, `'wrap'`. `falls: 500` pulls it down. `secs: 5`: gone after that. `solid: true`: people can't walk through it.

| Things | |
|---|---|
| `field.add(c, 'apple', { x, y, vx, vy })` | Somewhere without people, if you don't say where; other things may be there. Returns it. `word: 3` writes something on it, `size: 2` makes it bigger. You can keep your own values on it too, under other names than `id kind x y vx vy born gone size faint word turns` |
| `field.drop(c, 'apple', 300)` | From above, falling |
| `field.cross(c, 'car', 300)` | From one side to the other |
| `field.every(c, 'word', 1.5)` | True at the start of a round, and then about every 1.5 seconds. A different word for each use |
| `field.things(c, 'apple')`, `field.people(c)` | Lists. `o.gone = true` takes a thing away, at once. `o.kind = 'thief'` turns it into another kind |
| `field.on(c, o)` | Who stands on it, for places to be. Give that kind `under: true`, so it's drawn below the people |
| `field.collect(c, 'apple', (b, o) => ...)` | For each one that somebody touches, and then it's gone |
| `field.touching(c, o)` | The people who touch it, closest first. `field.touch(a, b)`: do these two? |
| `field.nearest(list, a)`, `field.far(a, b)` | The closest one (or undefined!), and how far |
| `field.chase(o, b, 200)`, `flee(o, b, 200)`, `wander(c, o, 150)` | In every step. `head(o, x, y, 200)` goes one way. What flees or wanders needs `walls: 'stop'` or `'bounce'`, or it runs off the field; at a wall it slides along, so it can be cornered |
| `field.bounce(o, b)` | Off somebody, like a ball |
| `field.somewhere(c)` | `{ x, y }` where nobody is |

A person `b` has `id` (for `c.byId(b.id)`), `x`, `y`, `vx`, `vy`, `look` (which way they pushed last: `{ x, y }`, 1 long), and anything you put on it, under other names than `ix iy kick stuck cd hits`. `field.begin` starts everybody afresh, so nothing of that lasts longer than a round.

| People | |
|---|---|
| `field.score(c, b, 20)` | Points, shown over their head. Also negative, but never below what this round gave: so to punish somebody, give points first, or reward the others |
| `field.freeze(c, b, 1.5)` | Can't move by themselves or be touched, and blinks. 3 seconds at most. They're still in `people()` and `nearest()`: `field.frozen(c, b)` tells. After that nothing `bad` can touch them for 2 seconds (they go on blinking), so they can get away |
| `field.push(b, from)` | A bump, also for who's frozen |
| `b.ring = true` or a color, `b.size = 1.5`, `b.speed = 700`, `b.faint = true` | How they look and move, until you change it back |
| `b.holds = 'apple'`, `b.tag = 3` | Carries one of a kind (`null`: nothing). A number under them |
| `c.g.b[id]` | Somebody by their id. **Undefined when they have left** |

`field.countdown(c, secs)` in every step warns with a large 3, 2, 1 before something happens. `field.backdrop(c, 'lava')` changes the background. `field.sound(c, 'pop')`, `field.burst(c, o, '#ffd23f')` for flying bits, and `field.float(c, o, '+1')` for a number or sign that floats up.

**Pictures:** apple banana cake sandwich pizzaSlice iceCream cookie cheese egg coin star heart gem gift balloon key ball snowball basket, duck fish shark mouse bee spider frog cat dog chicken, bomb ghost monster fire rock mud cactus stop, tree flower cloud car rocket, crown hat hand bale scarecrow. And the players' icons, white on a `color`: bunny bear paw owl robot alien skull ufo moon sun bolt flame leaf pizza cone note.
**Sounds:** pop ding boom zap tick crunch whistle quack sad, boing splat honk raspberry spring bonk slideDown slideUp whistleFall, giggle laugh cluck splash thud bump hop toot hooray, and `silly` for a random one.

### The TV without a field

`tv(c)` returns any of: `title`, `lines: []`, `note`, `options: [{ text }]`, `drawing`, `rows: rows(c)` (the scores), `chips: chips(c, c.players, p => p.id in c.g.votes)` (who is done), and `big`: one thing for the whole screen, `{ color, picture, word, sound }`, also with an `svg`. `wide: true` for one that's wider than it's high: nearly twice as large, but only from 24 to 88 of its 100 from top to bottom.

### The phone without a field

`phone(c, p)` returns `title`, `note`, and one of these:

| Control | What comes back |
|---|---|
| `options: choices(c, labels)` | `action(c, p, a)`: `picked(c, a, labels)` is which one, or -1 |
| The same with pictures: `choices(c, labels).map((o, i) => ({ ...o, picture: NAMES[i] }))`, or `svg` | The same. Large buttons, for who can't read. `dim: true` makes one look off, though a press still counts. `flash: { n, text: say('YES!'), good: true }` on one shows there what came of pressing it, with another `n` each time |
| `tap: { ...who(p), picture: 'hand' }` | `input(c, p, m)`: `m.tap` |
| `swipe: { color: p.color }` | `input(c, p, m)`: `m.x` or `m.y` is 1 or -1 |
| `buzz: 3` | Nothing: a light buzz whenever it's another number than before, up to a fifth of a second later. Count up for each |
| `stick` | Take it from `field.phone(c, p)` |
| `input: { key: asking(c), max: 40, placeholder: say('...') }` | `action`: `a.key === asking(c)`, and `text(a.text, 40)` |
| `draw: { key: asking(c) }` | `action`: `a.key === asking(c)`, and `drawing(a.drawing)`, or null |

`show: { picture: 'cat' }` (or `svg`) puts one picture above any of these. Without any of these it's just a title and a note. If `action` returns a text (`return say('Draw something first!')`), that phone shows it for a moment.

There's also `sling`, made for Blast Radius, so leave it. `map` and `poker` come with their games, in packs. For a game where nothing moves, `options` is the first choice, then `draw`, and `input` only when everybody can type. A control that doesn't exist yet can't be made in a draft: it's a form in `public/` and an answer in `bots/random.js` ([Controls to reuse](NOTES.md#controls-to-reuse)).

### More, for a game that has grown

| From the kit | |
|---|---|
| `setup(id, options)` | What the host can choose before the game, such as how fast it is: [Options](NOTES.md#options). `setup.choosing(c)` and `setup.go()` are the text on the TV meanwhile, and the button that ends it. `tooFew(3)` is what a choice's `refuse` says when more people are needed |
| `pool(kind)`, `items.pick(c, list)` | Questions that are there already, with their translations and those of packs, such as `pool('doodle')`: things to draw. `pick` takes one that suits everybody here, and that they haven't seen for longest. The kinds are in `games/pools.js`. Tell the room what's on the screens: `showing: (c, p) => [the question]`. In other languages: `say.from('doodle', text)` |
| `items.rotate(c, name, list, key)`, and `mark`, `unasked`, `oldest` | The same for what isn't questions, such as the streets of a town: the room remembers under that name what was last. See `games/items.js` |
| `units.distance(c, viewer, meters)`, `units.radius(c, viewer, miles)` | How far, as text, in what they're used to. The viewer is a player or `'tv'` |
| `shop` | For the game's own `sells`, power-ups and sabotage: `flip` and `mono` are two that exist, `fx` keeps who has one, `has`, `until` and `soon` ask and say for how long. See `games/shop.js` |

Examples: `packs/arcade/games/snake.js` for the first and the last, `packs/sketchbook/games/telephone.js` for questions, `packs/town/games/pin.js` for streets and distances.

## Recipes

### Tap: who is quickest, or just as often as you can

The TV says when it was there, the phones when they were pressed, and `quick` works out who was how quick, whatever their connection. Give it the four calls below and it does the rest: `c.g.ms` is who pressed and after how many ms. Whoever is too early has no button for a moment. Phones aren't told that it's there, so don't show that on them either, except with `q.tells(c)`: that's true when there's no TV and it's there. All of it: the top of `games/quick.js`.

For pressing as often as you can, or on a field, leave `quick` out: `tap: { ...who(p), picture: 'hand' }`, and `m.tap` in your own `input` (after `...field.parts`).

```js
// The cat sleeps... and when the mouse is there, everybody grabs.
module.exports = ({ rounds, say, allDone, award, who, quick, played }) => {
  const q = quick({ locked: 1.5 }); // seconds without a button after pressing too early
  return {
    ...rounds({
      total: 4,
      ready: 0,
      secs: 12,
      secret: true, // or the clock gives it away
      begin: c => {
        q.start(c);
        c.g.at = 2 + Math.random() * 5;
      },
      during: c => {
        if (played(c) > c.g.at) q.show(c);
        q.settle(c);
      },
      over: c => allDone(c, p => p.id in c.g.ms),
      end: c =>
        Object.keys(c.g.ms)
          .sort((a, b) => c.g.ms[a] - c.g.ms[b])
          .slice(0, 3)
          .forEach((id, i) => award(c, c.g.gain, id, [500, 300, 100][i])),
      tv: c =>
        q.isOut(c)
          ? { big: { picture: 'mouse', color: '#14a44d', sound: 'ding' }, ...q.mark(c) }
          : { big: { picture: 'cat' } },
      phone: (c, p) => {
        if (p.id in c.g.ms) return { title: say('Got it!') };
        if (q.isLocked(c, p)) return { title: say('Too early!') };
        return { tap: { ...who(p), picture: q.tells(c) ? 'mouse' : 'hand', ...q.button(c) } };
      },
    }),
    input: q.input,
    shown: q.shown,
    name: 'Grab the Mouse',
    min: 1,
    rules: [say('Wait for the mouse, and then grab it!')],
  };
};
```

### Answer: everybody picks one

```js
module.exports = ({ rounds, say, allDone, award, choices, picked, shuffle, chips }) => {
  const ALL = [
    [say('Which one is bigger?'), [say('An elephant'), say('A blue whale')], 1],
    [say('What do pandas eat?'), [say('Bamboo'), say('Pizza'), say('Mice')], 0],
    [say('How many legs has a spider?'), ['6', '8', '10'], 1],
    [say('Which one can fly?'), [say('A penguin'), say('A bat')], 1],
  ];
  const now = c => ALL[c.g.order[c.g.n - 1]];
  const game = rounds({
    total: 3,
    ready: 0,
    secs: 15,
    begin: c => {
      c.g.order = c.g.order || shuffle(ALL.map((_, i) => i)); // once: never the same one twice
      c.g.votes = {};
    },
    over: c => allDone(c, p => p.id in c.g.votes),
    end: c => Object.keys(c.g.votes).forEach(id => c.g.votes[id] === now(c)[2] && award(c, c.g.gain, id, 500)),
    title: c => now(c)[1][now(c)[2]],
    tv: c => ({
      title: now(c)[0],
      options: now(c)[1].map(text => ({ text })),
      chips: chips(c, c.players, p => p.id in c.g.votes),
    }),
    phone: (c, p) =>
      p.id in c.g.votes
        ? { title: say('Locked in!') }
        : { title: now(c)[0], options: choices(c, now(c)[1]) },
  });
  return {
    ...game,
    action(c, p, a) {
      const i = picked(c, a, now(c)[1]);
      if (i >= 0 && !(p.id in c.g.votes)) c.g.votes[p.id] = i;
    },
    name: 'Tiny Quiz',
    min: 1,
    rules: [say('Pick the right answer.')],
  };
};
```

`action` is only for what's on now, and anybody can send anything: `picked` checks that. Texts can't be put in `c.g` and compared; keep their numbers.

### Draw, and then vote

Two steps in one round: `then` gives the seconds for the second. This is also how to vote about anything else.

```js
module.exports = ({ rounds, say, allDone, award, choices, picked, drawing, asking, shuffle, chips }) => {
  const THINGS = [say('A monster that is nice'), say('The best sandwich'), say('A very silly hat')];
  const game = rounds({
    total: 2,
    ready: 0,
    secs: 60,
    grace: true, // unfinished drawings come in by themselves
    begin: c => {
      c.g.order = c.g.order || shuffle(THINGS.map((_, i) => i));
      Object.assign(c.g, { art: {}, votes: {}, list: [] });
    },
    over: c => allDone(c, p => p.id in (c.g.step ? c.g.votes : c.g.art), { grace: c.g.step ? 0 : 10 }),
    then: c => {
      c.g.list = c.g.list.length ? c.g.list : Object.keys(c.g.art);
      return !c.g.step && c.g.list.length > 1 ? 25 : 0;
    },
    end: c => Object.values(c.g.votes).forEach(i => award(c, c.g.gain, c.g.list[i], 300)),
    tv: c => ({
      title: c.g.step ? say('Whose is the best?') : THINGS[c.g.order[c.g.n - 1]],
      options: c.g.step ? c.g.list.map(id => ({ text: c.byId(id).name })) : null,
      drawing: c.g.step ? c.g.art[c.g.list[Math.floor(c.now / 3000) % c.g.list.length]] : null, // one by one
      chips: chips(c, c.players, p => p.id in (c.g.step ? c.g.votes : c.g.art)),
    }),
    phone(c, p) {
      if (p.id in (c.g.step ? c.g.votes : c.g.art)) return { title: say('Look at the TV!') };
      if (!c.g.step) return { title: THINGS[c.g.order[c.g.n - 1]], draw: { key: asking(c) } };
      const names = c.g.list.map(id => c.byId(id).name);
      return { title: say('Whose is the best?'), options: choices(c, names, i => c.g.list[i] === p.id) }; // not yourself
    },
  });
  return {
    ...game,
    action(c, p, a) {
      const g = c.g;
      if (g.phase !== 'play') return;
      if (!g.step && a.key === asking(c) && !g.art[p.id]) {
        const art = drawing(a.drawing);
        if (art) g.art[p.id] = art;
      }
      const i = g.step ? picked(c, a, g.list) : -1;
      if (i >= 0 && g.list[i] !== p.id && !(p.id in g.votes)) g.votes[p.id] = i;
    },
    name: 'Art Show',
    min: 3,
    rules: [say('Everybody draws the same thing.'), say('Then vote for the best one.')],
  };
};
```

### Secrets: everybody chooses, and then it all comes out

The same as Answer, but the TV says nothing until the round is over: `chips` only shows who is done. What everybody took goes in `after(c)`: `{ lines: [...] }`, or with faces: `{ rows: null, options: labels.map((text, i) => ({ text, voters: votersFor(c, c.g.votes, i) })) }`, where `rows: null` leaves out the scores for once. A big number or picture while people think: `big: { picture: 'cookie', word: 12 }`.

### Throw, jump, dash: a button beside the joystick

```js
// Throw snowballs the way you last ran. A hit is 50, and whoever is hit sits down for a second.
module.exports = ({ rounds, arena, say }) => {
  const field = arena({
    back: 'snow',
    kinds: { ball: { picture: 'snowball', r: 26, secs: 1.5 } },
    button: {
      label: say('THROW!'),
      wait: 1,
      press(c, b) {
        const { x, y } = b.look;
        field.add(c, 'ball', { x: b.x + x * 60, y: b.y + y * 60, vx: x * 1000, vy: y * 1000, from: b.id });
        field.sound(c, 'pop');
      },
    },
    step(c) {
      for (const ball of field.things(c, 'ball')) {
        const hit = field.touching(c, ball, 10).find(b => b.id !== ball.from && !(b.safe > c.g.t));
        if (!hit) continue;
        ball.gone = true;
        const by = c.g.b[ball.from];
        if (by) field.score(c, by, 50);
        field.freeze(c, hit, 1);
        field.push(hit, ball);
        field.sound(c, 'splat');
      }
    },
  });
  return {
    ...rounds({ total: 3, secs: 30, begin: field.begin, tv: field.tv, phone: field.phone }),
    ...field.parts,
    name: 'Snow Fight',
    min: 2,
    thumb: 'both',
    blurb: say('Throw snowballs at everybody'),
    rules: [say('One thumb runs, the other throws.'), say('A hit is 50 points.')],
  };
};
```

The phone then has two boxes side by side, one for each thumb. `press(c, b)` is called when the button works: not while somebody is frozen, not during 3-2-1, and at most every `wait` seconds (1). The phone shows
when it's ready again, buzzes, and sees to the thumbs. `label` is one short word, and stays the same all game. A dash: `b.kick = [b.look.x * 900, b.look.y * 900]`. Bots without a brain press it now and then, without aiming.

### Places to be, and a moment when it counts

Kinds with `under: true` to stand on, `field.on(c, o)` for who is there, and `field.countdown(c, c.g.next - c.g.t)` so that everybody sees it coming. Then look who's in the right place, and make new ones. That's musical chairs, islands and a tide, or "the floor is lava" (`field.backdrop(c, 'lava')`).

### Teams, by hand

Two colors are enough: a ring around everybody, and points for all of a team. Whoever jumps in has no team yet, so give one out when it's missing.

```js
// Two teams push a ball to the other side.
module.exports = ({ rounds, arena, say, award }) => {
  const TEAMS = ['#ff6b6b', '#4dc3ff'];
  const field = arena({
    back: 'grass',
    kinds: { ball: { picture: 'ball', r: 60, walls: 'bounce', good: true } },
    step(c, dt) {
      const [ball] = field.things(c, 'ball'),
        people = field.people(c);
      for (const b of people) {
        if (!b.ring) b.ring = TEAMS[people.filter(x => x.ring === TEAMS[0]).length * 2 > people.length ? 1 : 0];
        if (field.touch(ball, b)) {
          field.head(ball, ball.x - b.x, ball.y - b.y, 620);
          field.sound(c, 'thud');
        }
      }
      ball.vx *= 1 - 0.5 * dt; // it rolls to a stop
      ball.vy *= 1 - 0.5 * dt;
      const goal = ball.x < 75 ? 1 : ball.x > 1525 ? 0 : -1; // the left one is red's own
      if (goal < 0) return;
      for (const b of people) if (b.ring === TEAMS[goal]) field.score(c, b, 100);
      field.burst(c, ball, TEAMS[goal], 30);
      field.sound(c, 'hooray');
      Object.assign(ball, { x: 800, y: 450, vx: 0, vy: 0 });
    },
  });
  return {
    ...rounds({
      total: 2,
      secs: 45,
      begin(c) {
        field.begin(c);
        field.add(c, 'ball', { x: 800, y: 450 });
      },
      tv: field.tv,
      phone: field.phone,
    }),
    ...field.parts,
    name: 'Big Ball',
    min: 2,
    rules: [say('Two teams: look at the ring around you.'), say('Red pushes the ball right, blue pushes it left.')],
  };
};
```

## Traps

- **People leave at any moment.** `c.g.b[id]` and `field.nearest()` can be undefined. If the game is about one person, choose another when they're gone.
- **People come at any moment.** Whatever you keep per person starts with `|| 0`, or is given out when it's missing.
- **Somebody does nothing at all.** `over(c)` must not be the only end: `secs` always is one.
- `c.now` goes on during a pause. Use `c.g.t` on a field, `played(c)` elsewhere. If you have to count from a moment you noted, note `c.g.pausedFor || 0` with it (ms of all pauses so far): what it has grown by since isn't time that passed. Don't work it out from `deadline`, as *Skip ahead* makes that 0.
- Whole numbers for points: `Math.round`.
- These names in `c.g` are taken by the room: `uid waiting ids phase deadline began banks draft breather ending noClock held asked purse side shop pairs betNews practice few fx part ownBank pausedFor`; by `rounds`: `n total step secs gain page`; by a field: `t b o due made happened back left`.
- `begin(c)` runs for every round. What has to last the whole game: `c.g.x = c.g.x || ...`.
- `...field.parts` comes after `...rounds()`, and your own `input` or `action` after both.
- **From 1 to 12 people play.** Put out more for more people: `field.every(c, 'x', 2 / (1 + field.people(c).length * 0.3))`, or a limit such as `4 + field.people(c).length`.
- Bots only know that a kind is good or bad, not when.
- A field shows 70 things at most. `every()` with a limit is better: `field.things(c, 'x').length < 12`.
- An arrow function that should return an object needs `({ ... })`, and `begin` shouldn't return a number by accident: that's the seconds.
- A game with a countdown to a surprise needs `secret: true`.
- Don't touch `public/`: that reloads every screen, and the TV is mute until somebody clicks it.

## When it stays

A draft that people like becomes a real game: move it to the `games/` of the pack it belongs to, as it is, such as `packs/playground/games/tag.js` ([Packs](NOTES.md#packs)). A file in there needs no line in `pack.json`. If none of the packs suits it, make one: a folder with a `pack.json` like the others. Then it still needs, each explained in [NOTES.md](NOTES.md#adding-a-game):

- an `icon`, in the game's own file
- its row in the table of games in `README.md`, and in the one in `docs/GLOSSARY.md`
- its texts in Taglish and Chinese, in `lang/tl.js` and `zh.js` of the pack

A drawing or a control of its own, and how bots play it, go in the pack too: [What else a pack can bring](PACKS.md#what-else-a-pack-can-bring).

`npm test -- NAME content say breathers bets` says what's missing. The tests themselves need no change for a game made with `rounds()`, nor for most others.
