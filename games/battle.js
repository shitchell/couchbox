// Paper Army: the battlefield people play with pen and paper. Everybody draws shapes, places an army, and takes turns to move with
// dashes and fire with a flick of the pen. paper.js knows what's on the sheet; public/battle-sheet.js draws it.
//
// g.ink is everything that was ever drawn, in order, and nothing is taken out of it: screens draw what's new since last time, and one
// that joins or reloads gets the whole battle. Every item starts with [kind, whose (a place in g.who), ...]:
//   l x y x y...     a line of a shape          h [x y...] [x y...]   strokes that fill in what became enclosed
//   c man x y        a piece is placed          m man x y             it leaves this place, which is crossed out
//   d man x y ... X Y  one dash of a move. Two points: flicked. More: as somebody drew it, from anywhere on the piece. It ends at X Y
//   s x y x y...     a shot
//   x man            a piece goes poof          b man                 a box around it: frozen
//   t [before] [after]  coffee spreads (coffee.js)  p x y x y...          a doodle in pencil, by somebody who's out
const { enter, breathe, late, shuffle, allDone, chips, who, award, namesOf, note } = require('./lib');
const { fx, has } = require('./shop'),
  coffee = require('./coffee'),
  sketch = require('./dash'),
  paper = require('./paper'),
  say = require('./say'),
  setup = require('./setup');
const { W, H, cellAt, dist } = paper;
// Feel: tweak these live. test/battle-bench.js shows what they do to people's aim, and to who wins.
// On a medium sheet. The sheet has the same units on every size, so on a large one everything else is smaller: see dims().
const MEDIUM = {
    R: 28, // a piece
    DASH: 64, // how long each of its steps is
    SHOT: [150, 820], // the shortest and the longest
    LOOSE: 135, // from one piece of a base to the next
    NEAR: 250, // nobody places a piece closer to an enemy than this, if there's room for that
  },
  SIZES = { small: 1.3, medium: 1, large: 0.75 }, // how large those are on it
  DASHES = 5,
  FLICK = [0.3, 2.6], // how fast the finger has to go for those, in px per ms
  UNSTEADY = 0.045, // how far off the pen goes by itself (radians), for a shot of middling speed
  BEND = 0.07, // and how much the line curves
  DEAD = 0.8, // of R: through the piece, with some white showing. Beyond that only its outline is touched
  TOUCH = 3, // half as thick as the pen
  LINE = 1900, // how much ink there is for a shape
  DRAW = 50, // seconds
  PLACE = [12, 6, 4], // the first time, after they let one pass without touching their phone, after two or more
  HIDE = [15, 5], // seconds to place an army when everybody does at once: this, and so much more for each tap it takes
  RETHINK = 10, // seconds that whoever has to pick again, or comes only now, has at least
  TURN = [25, 10, 6], // the same
  CROWD = 7, // with this many people a round takes long, so the coffee comes sooner, after 3
  CALM = 5, // rounds before the first coffee if the host hasn't set that, or two more than the pieces in an army if that's more
  BETWEEN = 1.4, // rounds from one spill to the next when it comes in every round: see plan(). So much more comes each time
  FARTHER = 2, // and so many more on large paper, where it takes longer to meet
  LULL = 6, // without coffee: after this many rounds in a row in which nobody lost a piece, the most pieces win
  WARNED = 2, // and it's said this many rounds before
  // Health, which only coffee takes, in percent per second. In options.json as battle.drain and battle.dries.
  DRAIN = 19, // of a piece in coffee, whoever's turn it is: gone after a bit more than 5 seconds
  DRIES = 3, // what a dry one gets back: a dip costs something for the next few turns
  SPLASH = 1, // seconds a new spill has for itself. It grows a bit longer than that, but whoever is next has pieces to save
  // Drawing dashes instead of flicking them. In options.json as battle.differs and battle.tries.
  DIFFERS = 35, // percent: a dash that fits and is further than this from what somebody drew isn't made. See difference() in dash.js
  TRIES = 3, // after so many of those in a row we ask whether they mean this one
  LATE = 3, // the last round somebody new can still bring an army
  DOODLES = 5,
  DRIP = 180, // how many px a stain that never stops grows in a usual round, with as much coffee as there can be
  POINTS = { hit: 250, box: 100, outlast: 200, win: 750 };
const scaled = Object.fromEntries(
  Object.entries(SIZES).map(([size, by]) => [
    size,
    Object.fromEntries(
      Object.entries(MEDIUM).map(([k, v]) => [
        k,
        Array.isArray(v) ? v.map(x => Math.round(x * by)) : Math.round(v * by),
      ])
    ),
  ])
);
// How large things are in this battle, in the sheet's units: { R, DASH, SHOT, LOOSE, NEAR }
const dims = g => scaled[g.opt.size] || scaled.medium;
const SHAPES = { 1: say('1 shape each'), 2: say('2 shapes each'), 3: say('3 shapes each') },
  PAPERS = {
    small: say('Small'),
    medium: say('Medium'),
    large: say('Large'),
  },
  PLACING = { base: say('One tap for a base'), each: say('Place each piece') },
  // Shaun said yes to this on 2026-12-31, after test/battle-order.js had shown that whoever places last has the worst chances
  TOGETHER = { all: say('All at once'), turns: say('One after the other') },
  MOVING = { flick: say('Flick'), draw: say('Draw') },
  // Each is called what it does: a ristretto is a "restricted" one, and a macchiato is "stained".
  FLAVORS = {
    wander: { label: say('Regular'), sub: say('The dry part moves') },
    edges: { label: say('Ristretto'), sub: say('In from the edges') },
    spills: { label: say('Macchiato'), sub: say('Spills here and there') },
    drip: { label: say('Drip'), sub: say('It never stops growing') },
  },
  // Going first is worth something, but not much: a whole turn is as fair (test/battle-order.js). Only about round 1, and only whoever starts.
  OPENINGS = { half: say('Move or fire'), full: say('A whole turn') },
  AMOUNTS = { little: say('A little'), normal: say('Normal'), lots: say('A lot') }; // coffee.js knows how much that is
// Shaun: "if gameplay goes P1 > P2 > P3, then the initial placement of pieces on the map goes P3 > P2 > P1". Built and measured on
// 2026-12-31 with test/battle-order.js, and off, as it doesn't make it fair: whoever places a base last has the worst chances (the good
// places are taken), and this makes that the first player instead of the last. With 4 on the sheets our bots draw, by the order of play:
// 34 / 31 / 25 / 10% without it, 10 / 30 / 29 / 30% with it. true: screens also say that whoever places first plays last.
const REVERSE = false,
  reverse = g => (g.opt.reverse === undefined ? REVERSE : g.opt.reverse); // an option for test/battle-fair.js only
const before = setup('battle', {
  pieces: { type: 'number', min: 2, max: 5, unit: n => say('{n} pieces each', { n }), default: 3 },
  shapes: { type: 'choice', values: SHAPES, default: '2' },
  size: { type: 'choice', label: say('Paper'), values: PAPERS, default: 'medium' },
  placing: { type: 'choice', values: PLACING, default: 'base' },
  together: { type: 'choice', label: say('Placing'), values: TOGETHER, default: 'all' },
  moving: { type: 'choice', label: say('Moving'), values: MOVING, default: 'flick' },
  opening: {
    type: 'choice',
    label: say('The first player’s very first turn'),
    values: OPENINGS,
    default: 'full',
    was: 'half',
  },
  map: {
    type: 'switch',
    label: say('Whole map on phones'),
    sub: say('Otherwise it’s only on the TV'),
    default: false,
    was: true,
  },
  coffee: { type: 'switch', label: say('Coffee Royale'), sub: say('Don’t get wet') },
  flavor: { type: 'choice', values: FLAVORS, default: 'spills', when: 'options.coffee' },
  // Three questions about it, in the order in which it happens
  first: {
    type: 'number',
    label: say('First coffee'),
    min: 0,
    max: 10,
    unit: n => (n > 1 ? say('After {n} rounds', { n }) : n ? say('After 1 round') : say('Automatic')),
    when: 'options.coffee',
  },
  every: {
    type: 'number',
    label: say('More coffee'),
    min: 1,
    max: 5,
    unit: n => (n > 1 ? say('Every {n} rounds', { n }) : say('Every round')),
    when: 'options.coffee',
  },
  amount: {
    type: 'choice',
    label: say('How much each time'),
    values: AMOUNTS,
    default: 'normal',
    when: 'options.coffee',
  },
  // For whoever runs the server, to tweak: not on the host's phone unless options.json says so.
  drain: {
    type: 'number',
    label: say('In coffee, pieces lose'),
    min: 5,
    max: 100,
    unit: n => say('{n}% per second', { n }),
    default: DRAIN,
    show: false,
    when: 'options.coffee',
  },
  dries: {
    type: 'number',
    label: say('Dry again, they get back'),
    min: 0,
    max: 100,
    unit: n => say('{n}% per second', { n }),
    default: DRIES,
    show: false,
    when: 'options.coffee',
  },
  differs: {
    type: 'number',
    label: say('A drawn dash can differ by'),
    min: 5,
    max: 100,
    unit: n => say('{n}%', { n }),
    default: DIFFERS,
    show: false,
    when: "options.moving == 'draw'",
  },
  tries: {
    type: 'number',
    label: say('Misses before we suggest a dash'),
    min: 1,
    max: 10,
    default: TRIES,
    show: false,
    when: "options.moving == 'draw'",
  },
});
exports.options = before.options;
exports.name = 'Paper Army';
exports.min = 2;
exports.color = '#3d6b8f';
exports.blurb = say('Draw a battlefield, then flick your pen');
// In a battle that was saved on 2026-12-30 they're 'on' and 'off', or not there at all.
const isOn = v => v !== false && v !== 'off',
  comes = flavor => o => isOn(o.coffee) && o.flavor === flavor;
exports.rules = [
  { text: say('Draw the battlefield together. Lines are walls'), pic: 'field' },
  {
    text: say('Place your army in secret. Then, each turn: move, fire, or both'),
    pic: 'army',
    when: o => o.together === 'all',
  },
  {
    text: say('Place your army. Then, each turn: move, fire, or both'),
    pic: 'army',
    when: o => o.together !== 'all',
  },
  { text: say('To move, draw up to 5 short dashes, one at a time'), pic: 'dashes', when: o => o.moving === 'draw' },
  { text: say('Hit a piece: poof! Only its edge: boxed in'), pic: 'flick' },
  {
    text: say('Coffee! It comes in from the edges and drains your pieces. Get out!'),
    pic: 'coffeeEdges',
    when: comes('edges'),
  },
  {
    text: say('Coffee! Only one part stays dry, and it moves. The rest drains your pieces'),
    pic: 'coffeeMoves',
    when: comes('wander'),
  },
  {
    text: say('Coffee! It spills here and there and drains your pieces. Get out!'),
    pic: 'coffeeSpills',
    when: comes('spills'),
  },
  {
    text: say('Coffee! Every spill keeps growing and drains your pieces. Get out!'),
    pic: 'coffeeDrip',
    when: comes('drip'),
  },
  { text: say('The last army standing wins'), pic: 'trophy', when: o => !isOn(o.coffee) },
];
exports.scoring = [
  { n: '+250', what: say('a hit') },
  { n: '+100', what: say('boxing one in') },
  { n: '+200', what: say('everyone you outlast') },
  { n: '+750', what: say('winning') },
];
exports.thumb = 'flick';
// A desk with a sheet of paper on it: see look.js
exports.look = {
  page: ['#a06c40', '#6d4526'],
  pattern: 'wood',
  font: 'hand',
  round: 'label',
  clock: 'label',
  field: 'wide',
  players: 'sides',
  phone: '#45301d',
};
exports.shot = true;
const royale = g => isOn(g.opt.coffee),
  every = g => +g.opt.every || 1,
  calm = g =>
    +g.opt.first ||
    Math.max(g.who.length < CROWD ? Math.max(CALM, g.size + 2) : 3, every(g)) + (g.opt.size === 'large' ? FARTHER : 0),
  // A rarer spill is a bigger one, or battles would take forever. And a cup goes less far on larger paper, where it takes longer to meet.
  muchOf = g =>
    (coffee.AMOUNTS[g.opt.amount] || coffee.AMOUNTS.normal) *
    (every(g) > 1 ? 1 + (every(g) - 1) * 0.35 : BETWEEN) *
    (SIZES[g.opt.size] || 1);
// Drip: how fast it grows, in px per second. The same in each round of a battle, but slower with more armies, whose rounds take longer.
const USUAL = 9, // seconds of a turn
  drip = g => (g.opt.flavor === 'drip' ? (DRIP * muchOf(g)) / (USUAL * Math.max(2, g.who.length)) : 0);
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.random() * 6.283);

exports.start = c => before.open(c);
// With many people everybody gets fewer, or nobody's turn would ever come.
const armySize = (g, n) => Math.min(+g.opt.pieces, n < 5 ? 5 : n < 7 ? 3 : 2),
  shapesEach = (g, n) => Math.min(+g.opt.shapes, n < 5 ? 3 : n < 7 ? 2 : 1),
  // One tap places everybody of an army
  bases = g => g.opt.placing === 'base';

// ---- the sheet. What the lines make of it follows from them, so it isn't saved.
const known = new WeakMap(); // g -> {lines, sheet}
const linesOf = g => g.ink.filter(x => x[0] === 'l').map(x => x.slice(2));
function sheetOf(g) {
  const old = known.get(g),
    n = g.e + ' ' + g.ink.filter(x => x[0] === 'l').length;
  if (old && old.n === n) return old;
  const sheet = paper.build(linesOf(g)),
    now = { n, ...sheet, free: paper.largest(sheet, dims(g).R + 4) };
  known.set(g, now);
  return now;
}
const men = (g, id) => g.men.filter(m => g.who[m.w] === id && m.s < 2),
  armies = g => g.who.filter(id => men(g, id).length),
  blocked = (sheet, x, y) => {
    const i = cellAt(x, y);
    return i < 0 || sheet.ink[i] > 0;
  };

function begin(c) {
  const g = c.g;
  Object.assign(g, { who: [], ink: [], men: [], left: {}, doodles: {}, gain: {}, ev: [], late: [] });
  Object.assign(g, {
    e: 0,
    n: 1,
    round: 0,
    turns: [],
    t: null,
    coffee: { stains: [], times: 0, next: null }, // what's wet, how often it came, and what it does next
    lull: 0, // rounds in a row in which nobody has lost a piece
    winners: null,
    said: null,
    owed: [],
    idle: {},
    quits: [], // who has given up and still has pieces: they go before the next turn
  });
  g.size = armySize(g, c.here.length);
  g.shapes = shapesEach(g, c.here.length);
  c.here.forEach(p => enlist(g, p.id));
  enter(c, 'draw', DRAW + (g.shapes - 1) * 15);
}
function enlist(g, id) {
  if (g.who.includes(id)) return;
  g.who.push(id);
  g.left[id] = g.shapes;
}
exports.join = (c, p) => {
  const g = c.g;
  if (!g.who) return;
  const { phase } = g;
  if (phase === 'reveal' || (phase !== 'draw' && phase !== 'place' && g.round > LATE)) return;
  enlist(g, p.id);
  if (phase === 'place') {
    if (!g.order.includes(p.id)) g.order.push(p.id);
    if (g.spots) {
      g.spots[p.id] = hidden(c);
      return moreTime(c);
    }
    // They play last, so they place as soon as whoever is at it is done.
    if (g.back) g.turns = [g.turns[0], ...turnsToPlace(g, [...new Set([...g.turns, p.id])]).filter(first(g.turns[0]))];
    else for (let i = 0; i < (bases(g) ? 1 : g.size); i++) g.turns.push(p.id);
  } else if (phase !== 'draw') g.late.push(p.id); // their army comes with the next round
};

// ---- drawing
// A line from a phone: whole numbers on the sheet, not too many, and no longer than the ink lasts. null if it's nothing.
function readLine(p, most) {
  if (!Array.isArray(p) || p.length < 4 || p.length > 4000) return null;
  const all = p.map((v, i) => Math.max(4, Math.min((i % 2 ? H : W) - 4, Math.round(+v) || 0)));
  if (all.length % 2) all.pop();
  const line = paper.simplify(paper.cut(all, most), 2.5);
  return line.length <= 400 && paper.lengthOf(line) > 40 ? line : null;
}
function drawLine(c, p, given) {
  const g = c.g,
    w = g.who.indexOf(p.id);
  if (!(g.left[p.id] > 0)) return;
  let line = readLine(given, LINE);
  if (!line) return say('That’s too small. Draw something bigger!');
  line = paper.close(line);
  const before = sheetOf(g),
    lines = linesOf(g),
    after = paper.build([...lines, line]),
    free = paper.largest(after, dims(g).R + 4);
  // The sheet has to stay one battlefield, with room for everybody. A line that spoils that is rubbed out again.
  if (before.free.share - free.share > 0.2 || free.share < 0.4)
    return say('That’s too big. Leave room for the armies!');
  if (free.of < 0.93) return say('That would wall off a part of the sheet. Try it somewhere else!');
  g.ink.push(['l', w, ...line]);
  known.set(g, { n: g.e + ' ' + (lines.length + 1), ...after, free });
  const filled = paper.hatch(i => after.ink[i] === 2 && before.ink[i] !== 2);
  if (filled.length) g.ink.push(['h', w, ...filled]);
  g.left[p.id]--;
}
// Only your own latest line, with what it filled in, while everybody is still drawing.
function rubOut(g, p) {
  const w = g.who.indexOf(p.id),
    i = g.ink.findLastIndex(x => x[0] === 'l' && x[1] === w);
  if (i < 0) return;
  g.ink.splice(i, (g.ink[i + 1] || [])[0] === 'h' ? 2 : 1);
  // Somebody else's line may have closed a shape with it: work out again what's filled in.
  const lines = g.ink.filter(x => x[0] === 'l');
  g.ink = [];
  let ink = paper.build([]).ink;
  lines.forEach((l, k) => {
    const next = paper.build(lines.slice(0, k + 1).map(x => x.slice(2))).ink,
      filled = paper.hatch(j => next[j] === 2 && ink[j] !== 2);
    g.ink.push(l);
    if (filled.length) g.ink.push(['h', l[1], ...filled]);
    ink = next;
  });
  g.e++; // screens start over
  g.left[p.id]++;
}

// ---- placing
// Who still has to place something, one after the other, for each piece (or once for a base)
function turnsToPlace(g, ids) {
  const list = g.order.filter(id => ids.includes(id)),
    turns = [];
  if (reverse(g)) list.reverse();
  for (let i = 0; i < (bases(g) ? 1 : g.size); i++)
    // There and back, so whoever starts isn't always first.
    turns.push(...(i % 2 ? list.slice().reverse() : list).filter(id => men(g, id).length <= i));
  return turns;
}
// For filter(): everything but the first one that's x
const first = x => (y, i, all) => i !== all.indexOf(x);
function placing(c, ids) {
  const g = c.g,
    armed = ids.filter(id => c.here.some(p => p.id === id)),
    { free } = sheetOf(g),
    total = armed.length * g.size + g.men.filter(m => m.s < 2).length;
  g.turns = turnsToPlace(g, armed);
  // Whether whoever places first plays last. Not when somebody comes later, with everybody else's pieces already there.
  g.back = reverse(g) && !g.men.length;
  // Not so close to an enemy that the first shot can't miss, if there's room for that.
  g.near = Math.round(Math.min(dims(g).NEAR, 0.6 * Math.sqrt((free.share * W * H) / Math.max(1, total))));
  // Somebody who's alone has nobody to hide it from.
  if (g.opt.together === 'all' && armed.length > 1) return hide(c, armed);
  nextPlace(c);
}
function nextPlace(c) {
  const g = c.g;
  g.n++;
  if (!g.turns.length) return look(c, 1.5);
  enter(c, 'place', patience(g, PLACE, g.turns[0]));
}
// Why nothing can be placed there, or null.
function badSpot(g, w, x, y, near = g.near, all = g.men) {
  const { free } = sheetOf(g),
    { R } = dims(g),
    i = cellAt(x, y);
  if (i < 0 || !free.in[i] || isWet(g, x, y)) return say('Not enough room there');
  for (const m of all) {
    if (m.s === 2) continue;
    const d = dist(m.x, m.y, x, y);
    if (d < 2 * R + 8) return say('Not enough room there');
    if (m.w !== w && d < near) return say('That’s too close to somebody else');
  }
  return null;
}
function place(g, w, x, y) {
  g.men.push({ w, x, y, s: 0, h: 1 }); // h: its health, which only coffee takes
  g.ink.push(['c', w, g.men.length - 1, x, y]);
}
// A fingertip is wide: somewhere right next to it is fine too. Returns [x, y], or why not.
function spotAt(g, w, x, y, all) {
  let why;
  for (let far = 0; far <= 48; far += 8)
    for (let k = 0; k < (far ? 12 : 1); k++) {
      const X = Math.round(x + far * Math.cos(k / 1.91)),
        Y = Math.round(y + far * Math.sin(k / 1.91)),
        no = badSpot(g, w, X, Y, g.near, all);
      if (!no) return [X, Y];
      why = why || no;
    }
  return why;
}
function placeAt(g, w, x, y) {
  const at = spotAt(g, w, x, y);
  if (!Array.isArray(at)) return at;
  place(g, w, ...at);
}
// A whole army around (x, y), in a loose bunch: always all of it, on free paper, wherever that is. When it doesn't fit there (an edge,
// a corner, a shape, somebody else's army), it goes to the nearest place where it does. Pieces are far enough from each other that a
// shot has to come from just the right side to take two, and no three are in a line. Where it's too narrow for that they stand closer.
const NARROW = [1, 0.8, 0.65, 0.5]; // of LOOSE, down to pieces that nearly touch
// Returns [[x, y]...], or null if there's hardly any paper left.
function baseAt(g, w, x, y) {
  const { free } = sheetOf(g),
    { R, LOOSE } = dims(g),
    n = g.size;
  for (const near of [g.near, g.near / 2, 0]) {
    // Every cell where one of them could stand, if it was alone
    const others = g.men.filter(m => m.s < 2),
      looked = new Int8Array(paper.SIZE), // 1: open, -1: not
      isOpen = i => {
        if (!free.in[i]) return false;
        const [X, Y] = paper.middle(i);
        if (Math.min(X, Y, W - X, H - Y) < R + 3 || isWet(g, X, Y)) return false;
        return others.every(m => dist(m.x, m.y, X, Y) >= Math.max(2 * R + 12, m.w === w ? 0 : near));
      },
      open = i => (looked[i] = looked[i] || (isOpen(i) ? 1 : -1)) > 0;
    let start = null;
    for (let i = 0; i < paper.SIZE; i++) {
      const [X, Y] = paper.middle(i),
        d = dist(X, Y, x, y);
      if ((!start || d < start.d) && open(i)) start = { d, X, Y };
    }
    if (!start) continue;
    // Nearest on foot, so nobody ends up behind a wall.
    const cells = paper.around(start.X, start.Y, open).map(paper.middle);
    for (const [tight, most] of NARROW.flatMap(t => [
      [t, 3000],
      [t, cells.length],
    ])) {
      const found = bunch(cells.slice(0, most), n, Math.max(2 * R + 10, LOOSE * tight), tight > 0.6 && 1.7 * R);
      if (found) return found.map(p => p.map(Math.round));
    }
  }
  return null;
}
function placeBase(g, w, x, y) {
  const found = baseAt(g, w, x, y);
  if (found) found.forEach(p => place(g, w, ...p));
  // One by one, wherever there's room
  else for (let i = 0; i < g.size; i++) placeAnywhere(g, w);
}
// n of these places, the first ones being best, at least apart from each other. Tried from a few of the first, as the very nearest can
// be a bad beginning in a corner. strict: no three in a line.
// strict: how far one of them has to be from the line of two others, or false
function bunch(cells, n, apart, strict) {
  let best = null;
  for (let from = 0; from < Math.min(cells.length, 400); from += 40) {
    const list = [cells[from]];
    for (let i = 0; i < cells.length && list.length < n; i++) {
      const [x, y] = cells[i];
      if (list.some(([X, Y]) => dist(x, y, X, Y) < apart) || (strict && inLine(list, x, y, strict))) continue;
      list.push(cells[i]);
    }
    if (list.length < n) continue;
    const wide = Math.max(...list.flatMap(([x, y]) => list.map(([X, Y]) => dist(x, y, X, Y)))),
      off = dist(...cells[0], list.reduce((s, p) => s + p[0], 0) / n, list.reduce((s, p) => s + p[1], 0) / n);
    if (!best || wide + off < best.score) best = { list, score: wide + off };
  }
  return best && best.list;
}
// Could one shot take this place and two of these?
const inLine = (list, x, y, off) =>
  list.some(([ax, ay], i) =>
    list.slice(i + 1).some(([bx, by]) => {
      const long = Math.max(dist(ax, ay, bx, by), dist(ax, ay, x, y), dist(bx, by, x, y)),
        area = Math.abs((bx - ax) * (y - ay) - (x - ax) * (by - ay));
      return area / long < off;
    })
  );
function placeAnywhere(g, w) {
  const { R } = dims(g);
  for (let i = 0; i < 900; i++) {
    const x = Math.round(R + Math.random() * (W - 2 * R)),
      y = Math.round(R + Math.random() * (H - 2 * R));
    if (!badSpot(g, w, x, y, i < 400 ? g.near : i < 700 ? g.near / 2 : 0)) return place(g, w, x, y);
  }
}

// ---- placing, everybody at once and in secret
// g.spots: what isn't on the sheet yet, by whose it is: {men: [[x, y]...], tap: where a base was tapped, when: they last changed it, done:
// 1 for the first to say so, 2 for the second..., 0 before that, no: what they had to take back [[x, y]...], or null, kept: how many of men
// stay where they are}. Everybody's phone gets only their own, and the TV only who's ready.
// Two are too close to each other: whoever was done later picks again. They hear it once, only when they're done, and are done for good
// the second time. Otherwise somebody could find out where the others are by trying. If it's too close again, or time runs out, it moves
// as little as it has to, and only when everybody can see everything.
const hidden = c => ({ men: [], tap: null, when: c.now, done: 0, no: null, kept: 0 }),
  asMen = (g, id) => g.spots[id].men.map(([x, y]) => ({ w: g.who.indexOf(id), x, y, s: 0 })),
  toPlace = (g, id) => Math.max(0, g.size - g.spots[id].men.length);
function hide(c, ids) {
  const g = c.g;
  g.turns = [];
  g.spots = Object.fromEntries(ids.map(id => [id, hidden(c)]));
  g.n++;
  enter(c, 'place', HIDE[0] + HIDE[1] * (bases(g) ? 1 : g.size));
}
const moreTime = c => {
  const g = c.g;
  if (g.deadline) g.deadline = Math.max(g.deadline, c.now + (RETHINK * 1000) / c.speed);
};
// a: {at: [x, y], i: which piece it's about, if it was dragged} or {done: 1}
function hideAt(c, p, a) {
  const g = c.g,
    mine = g.spots[p.id];
  if (!mine || mine.done) return;
  if (a.done) return ready(c, p.id);
  const w = g.who.indexOf(p.id),
    [x, y] = Array.isArray(a.at) ? a.at : [];
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  if (bases(g)) {
    const men = baseAt(g, w, x, y); // it knows only what everybody can see
    if (!men) return say('Not enough room there');
    Object.assign(mine, { men, tap: [x, y], when: c.now });
    return;
  }
  // One more, or the one that was dragged. Once all are there: the nearest one of those that can still be changed.
  const { men, kept } = mine,
    far = men.map((m, i) => (i < kept ? Infinity : dist(...m, x, y)));
  let i = men.length;
  if (Number.isInteger(a.i) && a.i >= kept && a.i < men.length) i = a.i;
  else if (!toPlace(g, p.id)) i = far.indexOf(Math.min(...far));
  const at = spotAt(g, w, x, y, [...g.men, ...asMen(g, p.id).filter((m, k) => k !== i)]);
  if (!Array.isArray(at)) return at;
  men[i] = at;
  mine.when = c.now;
}
function ready(c, id) {
  const g = c.g,
    mine = g.spots[id];
  if (toPlace(g, id)) return;
  if (!mine.no) {
    const others = Object.keys(g.spots).filter(x => g.spots[x].done).flatMap(x => asMen(g, x)), // prettier-ignore
      close = mine.men.filter(m => tooClose(g, m, others));
    if (close.length) {
      // Of a base all of it, or which of its pieces it was would say from which side
      mine.no = bases(g) ? mine.men : close;
      mine.men = mine.men.filter(m => !mine.no.includes(m));
      mine.kept = mine.men.length;
      return moreTime(c);
    }
  }
  // Who was first, second... The time could be the same for two.
  mine.done = 1 + Math.max(...Object.values(g.spots).map(x => x.done));
}
const tooClose = (g, [x, y], men) => men.some(m => dist(m.x, m.y, x, y) < Math.max(g.near, 2 * dims(g).R + 8));
// Everything goes on the sheet: first what was done first, then what was only tapped, then those who did nothing.
function unhide(c) {
  const g = c.g,
    rank = ({ done, men }) => (done ? 0 : men.length ? 1 : 2),
    all = Object.entries(g.spots).sort(([, a], [, b]) => rank(a) - rank(b) || (a.done || a.when) - (b.done || b.when));
  g.moved = [];
  for (const [id, mine] of all) {
    const w = g.who.indexOf(id),
      others = g.men.filter(m => m.w !== w && m.s < 2),
      close = mine.men.filter(m => tooClose(g, m, others));
    if (!mine.men.length) passed(g, id);
    if (close.length) g.moved.push(id);
    if (bases(g) && (close.length || !mine.men.length))
      placeBase(g, w, ...(mine.tap || [Math.random() * W, Math.random() * H])); // prettier-ignore
    else {
      // The others first, or one that moves could end up on one of them.
      mine.men.filter(m => !close.includes(m)).forEach(m => place(g, w, ...m));
      close.forEach(m => placeNear(g, w, ...m));
      for (let i = toPlace(g, id); i > 0; i--) placeAnywhere(g, w);
    }
  }
  g.spots = null;
  g.n++;
  g.said = say('Ready or not, here they are!');
  look(c, 3.5);
}
// The nearest place that's free, however far that is
function placeNear(g, w, x, y) {
  for (const near of [g.near, g.near / 2, 0]) {
    let best = null;
    for (let i = 0; i < paper.SIZE; i++) {
      const [X, Y] = paper.middle(i).map(Math.round),
        d = dist(X, Y, x, y);
      if ((!best || d < best.d) && !badSpot(g, w, X, Y, near)) best = { d, X, Y };
    }
    if (best) return place(g, w, best.X, best.Y);
  }
}

// ---- turns
// Whoever seems to be asleep gets less time. Only they do, so nobody who's playing is hurried for it, and one touch gives it all back.
const patience = (g, secs, id) => secs[Math.min(secs.length - 1, g.idle[id] || 0)],
  passed = (g, id) => (g.idle[id] = (g.idle[id] || 0) + 1);
function awake(c, id) {
  const g = c.g,
    secs = g.phase === 'place' ? PLACE : TURN;
  if (!g.deadline) return void delete g.idle[id]; // the host skips ahead
  const more = ((secs[0] - patience(g, secs, id)) * 1000) / c.speed;
  g.deadline += more;
  delete g.idle[id];
}
const current = g => (g.phase === 'place' ? g.turns[0] || null : g.phase === 'turn' ? g.t.id : null);
function look(c, secs) {
  breathe(c, 'look', secs);
}
function nextTurn(c) {
  const g = c.g;
  settle(c, true);
  if (armies(g).length < 2 && !g.late.length) return over(c);
  g.n++;
  if (surrender(c)) return;
  g.said = g.moved = null;
  if (!g.order) g.order = g.who.slice();
  if (g.t && !g.t.over) {
    g.t.over = true;
    if (royale(g) && hadTurn(c)) return;
  }
  for (;;) {
    if (!g.round || g.at >= g.order.length - 1) {
      if (newRound(c)) return; // something else comes first
    } else g.at++;
    const id = g.order[g.at];
    if (id && men(g, id).length) {
      // Going first is worth something, so that turn is only half a one: a move or a shot. Unless the host wants a whole one.
      g.t = { id, left: DASHES, shot: false, moved: [], half: g.round === 1 && g.at === 0 && g.opt.opening !== 'full' };
      enter(c, 'turn', patience(g, TURN, id));
      return flow(c);
    }
  }
}
// "if you are in an impossible spot and can't get around the coffee or obstacles and are just waiting to die, it seems a mercy"
// One at a time, in the order in which they gave up: so when everybody does, the last one has outlasted the others. Nobody gets a hit for
// it. Returns whether somebody goes now.
function surrender(c) {
  const g = c.g,
    id = (g.quits || []).find(x => men(g, x).length);
  g.quits = (g.quits || []).filter(x => x !== id && men(g, x).length);
  if (!id) return false;
  const all = men(g, id);
  all.forEach(m => poof(c, m)); // screens show one after the other
  g.said = say('{name} gives up. Well fought!', { name: c.byId(id).name });
  look(c, 1.2 + all.length * 1.1);
  return true;
}
const mayGiveUp = (g, id) =>
  (['turn', 'look'].includes(g.phase) || (g.phase === 'place' && g.round > 0)) && men(g, id).length > 0;
function giveUp(c, p) {
  const g = c.g;
  g.quits = g.quits || []; // a battle from before there was this
  if (!mayGiveUp(g, p.id) || g.quits.includes(p.id)) return;
  g.quits.push(p.id);
  // Somebody else's turn, or a shot that's still flying, isn't cut short.
  if (g.phase === 'turn' && g.t.id === p.id) endTurn(c, 0.3);
}
// ---- when coffee comes. "make sure the coffee outline is shown after a random player goes, and then fills in after everyone has had a turn":
// whoever is next after a spill can save their pieces first, so that has to be somebody else each time.
// g.coffee.plan: after whose turn the next outline appears, {id, round}. g.coffee.wait: once it's there, who still has their one turn before it
// fills in, the last of them being whoever it appeared after. g.coffee.last: who that was the time before.
// Everybody who still has pieces, in the order of their turns after this one's, who comes last
function turnsAfter(g, id) {
  const at = g.order.indexOf(id);
  return [...g.order.slice(at + 1), ...g.order.slice(0, at + 1)].filter(x => men(g, x).length);
}
const pickOne = list => list[Math.floor(Math.random() * list.length)];
// Every so many rounds, at another place in the round. With coffee in every round the last one has only just filled in, so the next outline
// takes a few more turns: at most half a round of them.
function plan(g, id) {
  const { last, times } = g.coffee,
    all = turnsAfter(g, id),
    others = all.filter(x => x !== last);
  if (times && every(g) === 1) {
    const to = pickOne(others.slice(0, Math.max(2, Math.floor(all.length / 2))));
    return { id: to, round: g.round + (g.order.indexOf(to) > g.at ? 0 : 1) };
  }
  return { id: pickOne(others), round: times ? g.round + every(g) - 1 : calm(g) };
}
// Somebody's turn is over. Does coffee come now? Returns whether the phase has changed.
function hadTurn(c) {
  const g = c.g,
    { id } = g.t,
    k = g.coffee;
  if (drip(g)) k.all = coffee.everywhere(stainsAt(g));
  if (k.all) return false; // there's nothing left to spill it on
  if (k.next) {
    // Those who are gone have no turn to wait for.
    k.wait = (k.wait || turnsAfter(g, id)).filter(x => x !== id && men(g, x).length);
    if (k.wait.length) return false;
    const caught = new Set(g.men.filter(m => inCoffee(g, m))),
      steps = pour(g);
    k.plan = k.all ? null : plan(g, id);
    look(c, SPLASH);
    splash(c, steps, caught);
    return true;
  }
  k.plan = k.plan || plan(g, id);
  // At their place or right after it, if they're gone by now. Not after the same one as last time.
  if (id !== k.last && (g.round > k.plan.round || (g.round === k.plan.round && g.at >= g.order.indexOf(k.plan.id)))) {
    ahead(g);
    k.wait = turnsAfter(g, id);
    k.last = id;
    k.plan = null;
  }
  return false;
}
// Who has the last turn before the coffee, as a place in g.who, or -1
const lastBefore = g => g.who.indexOf((g.coffee.wait || []).filter(x => men(g, x).length).at(-1));
// Returns whether the phase has changed.
function newRound(c) {
  const g = c.g;
  if (g.late.length) {
    const ids = g.late.splice(0);
    g.order.push(...ids.filter(id => !g.order.includes(id)));
    placing(c, ids);
    return true;
  }
  if (!g.round) g.idle = {}; // the first turn is new to everybody
  g.round++;
  g.at = -1;
  if (!royale(g) && g.round > 1 && lulled(c)) return true;
  g.at = 0;
  return false;
}
// ---- the coffee as it is now: some of it may be growing. Its clock is the one that health has, g.brew: the seconds that have passed in
// this battle while somebody could do something about it.
const stainsAt = g => coffee.at(g.coffee.stains, g.brew || 0, drip(g));
// Is this in the coffee, or too close to it for a piece?
const isWet = (g, x, y) =>
  coffee.wet(stainsAt(g), x, y) ||
  (g.coffee.stains.length > 0 && [0, 1, 2, 3, 4, 5].some(k => coffee.wet(stainsAt(g), x + dims(g).R * Math.cos(k * 1.047), y + dims(g).R * Math.sin(k * 1.047)))); // prettier-ignore
function ahead(g) {
  const { free } = sheetOf(g),
    { times } = g.coffee,
    stains = stainsAt(g);
  g.coffee.next = coffee.next(
    g.opt.flavor || 'edges',
    stains,
    times,
    muchOf(g),
    i => free.in[i],
    steps => hard(g, steps)
  );
}
// Everybody has a turn between the announcement and the coffee. By how many dashes is that too short for somebody to get all they have
// out of new coffee? It may be told later that a piece can't move any more, or that there's something in its way, but not from the start.
// One that's boxed in never gets out. The first few times nothing new comes down on it, but not for good, or two of them behind walls would
// wait for each other forever.
const SPARE = 1, // dashes they should have left
  SPARED = 4; // times
function hard(g, steps) {
  const { ink } = sheetOf(g),
    { DASH } = dims(g),
    stains = stainsAt(g),
    then = coffee.after(stains, steps),
    // The fewest dashes in a straight line to where it's dry, or one more than they have
    way = m => {
      if (m.s) return g.coffee.times < SPARED ? DASHES + 1 : 0;
      let best = DASHES + 1;
      for (let k = 0; k < 16; k++)
        for (let far = DASH / 4; far <= (best - 1) * DASH; far += DASH / 4) {
          const x = m.x + far * Math.cos((k * Math.PI) / 8),
            y = m.y + far * Math.sin((k * Math.PI) / 8),
            i = cellAt(x, y);
          if (i < 0 || ink[i] > 0) break;
          if (!coffee.wet(then, x, y)) best = Math.ceil(far / DASH);
        }
      return best;
    },
    need = g.who.map(() => 0);
  for (const m of g.men)
    if (m.s < 2 && coffee.wet(then, m.x, m.y) && !coffee.wet(stains, m.x, m.y)) need[m.w] += way(m);
  return Math.max(0, ...need.map(n => n - (DASHES - SPARE)));
}
// Nobody can wait forever: coffee soaks into the sheet, more of it each time.
function pour(g) {
  if (!g.coffee.next) ahead(g);
  const steps = g.coffee.next;
  if (drip(g))
    for (const step of steps) {
      // From when it has soaked in it goes on by itself. The rest of the cup comes from the largest one, however large that is by now.
      if (!step[0]) step[1].push(Math.round(((g.brew || 0) + coffee.SOAKS) * 1000) / 1000);
      else step[0] = g.coffee.stains.find(s => s[1] === step[0][1] && s[2] === step[0][2]);
    }
  for (const [before, after] of steps) {
    g.ink.push(['t', -1, before, after]);
    const i = g.coffee.stains.findIndex(s => JSON.stringify(s) === JSON.stringify(before));
    if (i < 0) g.coffee.stains.push(after);
    else g.coffee.stains[i] = after;
  }
  g.coffee.times++;
  g.coffee.all = coffee.everywhere(stainsAt(g));
  g.coffee.next = null;
  g.said = say('The coffee is spreading!');
  return steps;
}
// ---- health. A piece has h, 1 to 0. It changes while somebody has their turn, and from the moment a new spill gets
// to it: not while a shot flies or an army is placed, nor in a pause. g.flow is that clock: {at: since when h is what's in m.h, paused:
// what g.pausedFor was then}: how much more that is now is how long it was paused since. Screens get the same and count by themselves: see healthOf in public/battle-sheet.js.
// m.wet: in coffee, or it will be. m.safe: that starts in so many seconds. Until then it's as dry as any.
const inCoffee = (g, m) => coffee.wet(stainsAt(g), m.x, m.y),
  perSec = g => ({ down: (g.opt.drain || DRAIN) / 100, up: (g.opt.dries ?? DRIES) / 100 }),
  since = g => g.flow.at + (g.pausedFor || 0) - (g.flow.paused || 0),
  // Below 0, the further the longer it has been gone
  after = (g, m, secs) => {
    const { down, up } = perSec(g);
    if (!m.wet) return Math.min(1, m.h + up * secs);
    const dry = Math.min(secs, m.safe || 0);
    return Math.min(1, m.h + up * dry) - down * (secs - dry);
  };
function flow(c) {
  const g = c.g;
  for (const m of g.men) {
    if (m.s === 2) continue;
    if (inCoffee(g, m)) {
      if (m.grows) m.safe = 0; // it has walked into it
      m.wet = true;
      m.grows = false;
      continue;
    }
    // Growing coffee will get to it, if it stays where it is.
    const secs = drip(g) ? coffee.until(g.coffee.stains, g.brew || 0, drip(g), m.x, m.y) : Infinity;
    m.wet = m.grows = secs < 1e4;
    m.safe = m.wet ? Math.round(secs * 1000) / 1000 : 0;
  }
  g.flow = { at: c.now, paused: g.pausedFor || 0 };
}
const passedSecs = c => (Math.max(0, c.now - since(c.g)) * c.speed) / 1000;
// Everybody's health is what it is now.
function settle(c, stop) {
  const g = c.g;
  if (!g.flow) return;
  const secs = passedSecs(c);
  for (const m of g.men) {
    if (m.s === 2) continue;
    m.h = Math.max(0, Math.round(after(g, m, secs) * 1000) / 1000);
    m.safe = m.wet ? Math.max(0, (m.safe || 0) - secs) : 0;
  }
  g.brew = Math.round(((g.brew || 0) + secs) * 1000) / 1000;
  if (stop) g.flow = null;
  else flow(c);
}
// Whoever has no health left is gone, at any moment. Returns whether that ends the turn, or the battle.
function drown(c) {
  const g = c.g;
  if (!g.flow) return false;
  const secs = passedSecs(c),
    left = new Map(g.men.filter(m => m.s < 2).map(m => [m, after(g, m, secs)])),
    gone = [...left.keys()].filter(m => left.get(m) < 0.001);
  if (!gone.length) return false;
  // Pieces, and between as many of them whoever would have lasted longer
  const had = Object.fromEntries(armies(g).map(id => [id, men(g, id).length + Math.max(...men(g, id).map(m => left.get(m))) / 100])),
    whose = [...new Set(gone.map(m => m.w))]; // prettier-ignore
  settle(c);
  gone.forEach(m => poof(c, m));
  g.said =
    whose.length > 1
      ? say('The coffee got some!')
      : say('The coffee got one of {who}’s!', { who: c.byId(g.who[whose[0]]).name });
  if (!armies(g).length && !g.late.length) {
    // All at once: whoever had the most left.
    const top = Math.max(...Object.values(had));
    settle(c, true);
    over(
      c,
      Object.keys(had).filter(id => had[id] > top - 1e-6)
    );
    return true;
  }
  // While a spill is shown it's nobody's turn.
  if (g.phase === 'look' ? armies(g).length > 1 || g.late.length : !nothingLeft(g)) return false;
  endTurn(c, 2.5);
  return true;
}
// Coffee has just come. "it should probably be immediately after they're caught in the spill zone that they start taking on damage": as soon
// as people see it get to them.
function splash(c, steps, caught) {
  const g = c.g,
    seen = steps.map(([before, after]) => [before && coffee.at([before], g.brew || 0, drip(g))[0], after]);
  for (const m of g.men)
    if (m.s < 2 && !caught.has(m) && inCoffee(g, m))
      Object.assign(m, { grows: false, safe: Math.round(coffee.arrives(seen, m.x, m.y) * 1000) / 1000 });
  flow(c);
}
// Without coffee: when nobody gets anybody any more, it's over. Everybody hears so in time. Returns whether there's something to say.
function lulled(c) {
  const g = c.g,
    left = LULL - ++g.lull;
  if (left > WARNED) return false;
  if (left > 0) {
    g.said =
      left > 1
        ? say('Nobody hits anything! {n} more rounds, and the most pieces win', { n: left })
        : say('Last round! Then the most pieces win');
    look(c, 3.5);
    return true;
  }
  const most = Math.max(...armies(g).map(id => men(g, id).length));
  over(
    c,
    armies(g).filter(id => men(g, id).length === most)
  );
  return true;
}
// Points are given with the next tick: a tap by itself never changes a score (see test/points.js).
const owe = (g, id, n) => g.owed.push([id, n]);
function pay(c) {
  for (const [id, n] of c.g.owed.splice(0)) award(c, c.g.gain, id, n);
}
function poof(c, m, by) {
  const g = c.g,
    id = g.who[m.w];
  m.s = 2;
  g.lull = -1; // this round doesn't count
  g.ink.push(['x', m.w, g.men.indexOf(m)]);
  if (by) owe(g, by, POINTS.hit);
  if (men(g, id).length) return;
  if (by) note(c, 'ko', by, id);
  for (const other of armies(g)) owe(g, other, POINTS.outlast);
}
const endTurn = (c, secs) => {
  settle(c, true);
  c.g.n++;
  look(c, secs);
};
// Is there nothing left to do in this turn, or in this battle?
function nothingLeft(g) {
  const { t } = g,
    mine = men(g, t.id),
    canMove = t.left > 0 && mine.some(m => !m.s);
  return !mine.length || (armies(g).length < 2 && !g.late.length) || (t.shot && !canMove);
}
function goOn(c, secs) {
  if (nothingLeft(c.g)) endTurn(c, secs);
}

// How long and in which direction a flick goes: a is its angle, v the finger's speed in px per ms.
const reachOf = (v, { SHOT } = MEDIUM) => {
  const f = Math.max(0, Math.min(1, (v - FLICK[0]) / (FLICK[1] - FLICK[0])));
  return SHOT[0] + (SHOT[1] - SHOT[0]) * f;
};
// The line a pen makes from (x, y): not quite in that direction, and not quite straight. More so when it goes fast.
function stroke(x, y, a, v, shaky = 1, how = MEDIUM) {
  const long = reachOf(v, how),
    fast = 0.7 + 0.6 * Math.min(1, v / FLICK[1]),
    off = gauss() * UNSTEADY * fast * shaky,
    bend = gauss() * BEND * fast * shaky,
    p = [x, y],
    n = Math.ceil(long / 45);
  for (let k = 1; k <= n; k++) {
    const b = a + off + bend * (k / n - 0.4);
    p.push(p.at(-2) + (Math.cos(b) * long) / n, p.at(-1) + (Math.sin(b) * long) / n);
  }
  return p;
}
function shoot(c, m, a, v) {
  const g = c.g,
    id = g.who[m.w],
    sheet = sheetOf(g),
    { R } = dims(g),
    shaky = has(c, 'shaky', id) ? 3 : has(c, 'steady', id) ? 0 : 1;
  for (const k of ['shaky', 'steady']) if (has(c, k, id)) delete g.fx[k][id];
  const { p, cut } = paper.follow(stroke(m.x, m.y, a, v, shaky, dims(g)), (x, y) => blocked(sheet, x, y)),
    line = p.map(Math.round),
    hit = g.men
      .filter(q => q.w !== m.w && q.s < 2)
      .map(q => ({ q, ...paper.nearest(line, q.x, q.y) }))
      .filter(h => h.d < R + TOUCH)
      .sort((x, y) => x.at - y.at),
    names = [];
  g.ink.push(['s', m.w, ...line]);
  let boxed = 0;
  for (const { q, d } of hit) {
    const { name } = c.byId(g.who[q.w]);
    if (d < R * DEAD) {
      poof(c, q, id);
      names.push(name);
    } else if (!q.s) {
      q.s = 1;
      boxed++;
      g.ink.push(['b', q.w, g.men.indexOf(q)]);
      owe(g, id, POINTS.box);
    }
  }
  const me = c.byId(id).name;
  g.said = names.length
    ? names.length > 1
      ? say('{name} got {n} at once!', { name: me, n: names.length })
      : say('{name} got one of {who}’s!', { name: me, who: names[0] })
    : boxed
      ? say('Just the edge: boxed in!')
      : cut
        ? say('Stopped!')
        : say('Missed!');
  return 1 + names.length * 1.1 + boxed * 0.5;
}
// One dash. Returns why not, if it can't be drawn at all.
function dash(c, m, a) {
  const { DASH } = dims(c.g),
    long = DASH * (1 + Math.max(-0.12, Math.min(0.12, gauss() * 0.06))),
    b = a + gauss() * 0.05,
    line = [m.x, m.y, m.x + Math.cos(b) * long, m.y + Math.sin(b) * long],
    { p } = paper.follow(line, inWay(c.g, m));
  return walk(c, m, [m.x, m.y, ...p.slice(-2).map(Math.round)]);
}
// What a piece bumps into: (x, y) => is it in the way there?
function inWay(g, m) {
  const sheet = sheetOf(g),
    { R } = dims(g),
    room = sheet.room[cellAt(m.x, m.y)],
    others = g.men.filter(q => q !== m && q.s < 2).map(q => ({ q, d: dist(q.x, q.y, m.x, m.y) }));
  return (x, y) => {
    const i = cellAt(x, y);
    // Never into anything. Away from it is always fine, also when it's already too close.
    if (i < 0 || (sheet.room[i] < R + 3 && sheet.room[i] <= Math.min(room, R + 3))) return true;
    return others.some(({ q, d }) => {
      const now = dist(q.x, q.y, x, y);
      return now < 2 * R + 4 && now < d;
    });
  };
}
// A piece goes along a line, which starts at it. Returns why not, if that's no way at all.
function walk(c, m, line) {
  const g = c.g,
    [x, y] = line.slice(-2);
  if (dist(x, y, m.x, m.y) < 0.18 * dims(g).DASH) return say('Something’s in the way');
  const w = m.w,
    n = g.men.indexOf(m);
  if (!g.t.moved.includes(n)) g.ink.push(['o', w, n, m.x, m.y]);
  g.ink.push(['d', w, n, ...line]);
  settle(c); // up to here it was where it was
  Object.assign(m, { x, y });
  flow(c);
}
// One dash as somebody drew it, or as near to that as there's room for. If that's something else than what they drew, it isn't made and
// costs nothing. g.t.miss: {n: how many so far in this turn, row: how many in a row, m: which piece, say: why, offer: a dash they may mean}
const HINTS = {
  place: say('Start at your piece'),
  wall: say('Something’s in the way. Go around it'),
  long: say('One short dash at a time'),
  short: say('Draw it a bit longer'),
  back: say('Draw it away from your piece'),
};
function draw(c, m, given) {
  const g = c.g,
    { t } = g,
    { R, DASH } = dims(g),
    stop = inWay(g, m),
    ways = [
      given,
      { x: m.x, y: m.y, r: R * 1.2 }, // its edge is as thick as a pen, and so is a fingertip
      (x, y) => !stop(x, y),
      DASH,
    ],
    { line, off, why } = sketch.fit(...ways);
  g.ev = g.ev.filter(e => e[0] !== m.w); // TVs would get the rest of the finger's line after what came of it
  if (line && off * 100 <= (g.opt.differs || DIFFERS)) return walk(c, m, line);
  const { n = 0, row = 0 } = t.miss || {};
  t.miss = { n: n + 1, row: row + 1, m: g.men.indexOf(m), say: HINTS[why] };
  if (t.miss.row < (g.opt.tries || TRIES)) return MISSED;
  t.miss.offer = sketch.offer(...ways);
  t.miss.row = 0;
  if (!t.miss.offer) t.miss.say = say('No way through there. Try somewhere else');
  return MISSED;
}
const MISSED = 'missed',
  // The dash we've suggested, if the way is still free
  offered = (c, m) => {
    const { offer } = c.g.t.miss,
      stop = inWay(c.g, m);
    return offer[0] === m.x && offer[1] === m.y && sketch.clear(offer, (x, y) => !stop(x, y))
      ? walk(c, m, offer)
      : say('Something’s in the way');
  };

exports.action = (c, p, a) => {
  const g = c.g;
  if (g.phase === 'setup') return before.action(c, p, a);
  if (!g.who || !g.who.includes(p.id)) return;
  if (g.phase === 'draw') {
    if (a.line) return drawLine(c, p, a.line);
    if (a.undo && g.left[p.id] < g.shapes) rubOut(g, p);
    return;
  }
  if (a.pencil) return doodle(g, p, a.pencil);
  if (a.quit) return giveUp(c, p);
  if (g.spots) return a.k === g.n ? hideAt(c, p, a) : undefined;
  if (a.k !== g.n || current(g) !== p.id) return;
  if (drown(c)) return; // the coffee was quicker
  if (g.idle[p.id]) awake(c, p.id);
  const w = g.who.indexOf(p.id);
  if (g.phase === 'place') {
    const [x, y] = Array.isArray(a.at) ? a.at : [];
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const no = bases(g) ? placeBase(g, w, x, y) : placeAt(g, w, x, y);
    if (no) return no;
    g.turns.shift();
    return nextPlace(c);
  }
  const { t } = g;
  if (a.done) {
    if (t.shot || t.moved.length) return endTurn(c, 0.6);
    g.said = say('{name} waits', { name: p.name });
    return endTurn(c, 1);
  }
  const offer = t.miss && t.miss.offer;
  if (a.no) return void (offer && delete t.miss.offer);
  if (a.yes && !offer) return;
  // Bots flick in any case.
  const drawn = g.opt.moving === 'draw' && a.draw,
    f = a.yes ? { m: t.miss.m } : a.fire || a.dash || drawn;
  if (!f || (f !== drawn && !a.yes && !(Number.isFinite(f.a) && Number.isFinite(f.v)))) return;
  const m = Number.isInteger(f.m) ? g.men[f.m] : null;
  if (!m || m.w !== w || m.s === 2) return;
  if (f.v < FLICK[0]) return say('Flick a bit faster');
  if (a.fire) {
    if (t.shot) return;
    t.shot = true;
    if (t.half) t.left = 0;
    return goOn(c, shoot(c, m, f.a, f.v));
  }
  if (m.s) return say('It’s boxed in: it can only fire');
  if (!t.left) return;
  const no = a.yes ? offered(c, m) : f === drawn ? draw(c, m, f.p) : dash(c, m, f.a);
  if (no) return no === MISSED ? undefined : no;
  if (t.miss) Object.assign(t.miss, { row: 0, say: null, offer: null });
  if (!t.moved.includes(f.m)) t.moved.push(f.m); // the dashes can go to several pieces
  t.left--;
  if (t.half) t.shot = true;
  goOn(c, 1);
};
// What somebody is drawing right now, for the TVs only. It isn't kept: the finished line comes as an action.
exports.input = (c, p, m) => {
  const g = c.g;
  if (m.hi && g.who && current(g) === p.id && g.idle[p.id] && !late(c)) return awake(c, p.id);
  if (!g.who || !Array.isArray(m.p) || !Number.isInteger(m.n)) return;
  const w = g.who.indexOf(p.id);
  if (w < 0 || g.ev.length > 60 || !(g.phase === 'draw' ? g.left[p.id] > 0 : mayDoodle(g, p.id) || sketches(g, p.id)))
    return;
  const at = m.p.slice(0, 80).map((v, i) => Math.max(0, Math.min(i % 2 ? H : W, Math.round(+v) || 0)));
  if (at.length % 2 === 0) g.ev.push([w, m.n, g.phase === 'draw' ? 0 : sketches(g, p.id) ? 2 : 1, ...at]);
};
exports.frame = c => {
  const g = c.g;
  if (!g.ev || !g.ev.length) return null;
  return { live: g.ev.splice(0) };
};
const sketches = (g, id) => g.phase === 'turn' && g.t.id === id && g.t.left > 0 && g.opt.moving === 'draw';
// Out of the game, but not out of ink: small doodles in pencil, which are in nobody's way.
const mayDoodle = (g, id) =>
  ['turn', 'look'].includes(g.phase) && !men(g, id).length && !g.late.includes(id) && (g.doodles[id] || 0) < DOODLES;
function doodle(g, p, given) {
  if (!mayDoodle(g, p.id)) return;
  const line = readLine(given, 700);
  if (!line) return;
  g.doodles[p.id] = (g.doodles[p.id] || 0) + 1;
  g.ink.push(['p', g.who.indexOf(p.id), ...line]);
}

// A battle that was put to sleep before the coffee had flavors (2026-12-30) goes on with what it had.
function upgrade(c) {
  const g = c.g,
    box = m => m && ['b', m, m, W - m, H - m];
  if (typeof g.coffee !== 'object') {
    g.ink = g.ink.map(x => (x[0] === 't' ? ['t', -1, box(x[2]) || null, box(x[3])] : x));
    g.coffee = { stains: g.coffee ? [box(g.coffee)] : [], times: 0, next: null };
    g.opt = { pieces: 3, shapes: '2', placing: 'base', map: true, coffee: true, flavor: 'edges', every: 1, ...g.opt };
    if (g.t) g.t.moved = g.t.moved || [];
    g.e++; // screens start over
  }
  // And one from before pieces had health: everybody is well, and has a moment to get out of it.
  const old = g.men.filter(m => m.h == null);
  old.forEach(m => Object.assign(m, { h: 1, safe: 4 }));
}
exports.tick = c => {
  const g = c.g,
    on = id => c.isOn(c.byId(id));
  if (g.phase === 'setup') return before.tick(c);
  if (g.who) upgrade(c);
  if (g.owed) pay(c);
  if (g.phase === 'intro') {
    if (late(c)) begin(c);
  } else if (g.phase === 'draw') {
    // When everybody is done, a moment to look at it, or to rub something out after all.
    if (allDone(c, p => !g.left[p.id] || !c.isOn(p), { grace: 8 }))
      g.deadline = Math.min(g.deadline, c.now + 2500 / c.speed);
    if (late(c)) {
      g.order = shuffle(c.here.map(p => p.id).filter(id => g.who.includes(id)));
      placing(c, g.order);
    }
  } else if (g.spots) {
    if (late(c) || allDone(c, p => !g.spots[p.id] || g.spots[p.id].done || !c.isOn(p))) unhide(c);
  } else if (g.phase === 'place') {
    const id = g.turns[0];
    if (!late(c) && on(id)) return;
    passed(g, id);
    if (bases(g)) placeBase(g, g.who.indexOf(id), Math.random() * W, Math.random() * H);
    else placeAnywhere(g, g.who.indexOf(id));
    g.turns.shift();
    nextPlace(c);
  } else if (g.phase === 'turn') {
    if (!g.flow) flow(c);
    if (drown(c)) return;
    if (!late(c) && on(g.t.id)) return;
    if (!g.t.shot && !g.t.moved.length) passed(g, g.t.id);
    endTurn(c, 0.8);
  } else if (g.phase === 'look') {
    if (drown(c)) return;
    if (late(c)) nextTurn(c);
  } else if (g.phase === 'reveal' && late(c)) c.finish();
};
// The last army standing has won, so it gets the most points, however many pieces others hit on the way out.
function over(c, winners = armies(c.g)) {
  const g = c.g;
  g.winners = winners;
  pay(c);
  const best = Math.max(0, ...c.players.filter(p => !winners.includes(p.id)).map(p => p.score)),
    mine = Math.max(0, ...winners.map(id => c.byId(id).score)),
    to = Math.max(mine + POINTS.win, best + POINTS.hit);
  for (const id of winners) award(c, g.gain, id, to - c.byId(id).score);
  g.said =
    winners.length === 1
      ? say('{name} wins the battle!', { name: c.byId(winners[0]).name })
      : winners.length
        ? say('{names} tie!', { names: namesOf(winners.map(c.byId)) })
        : say('Nobody survived!');
  g.n++;
  breathe(c, 'reveal', 5, true);
}
exports.leave = (c, p) => {
  const g = c.g;
  if (!g.who || g.phase === 'reveal') return;
  g.late = g.late.filter(id => id !== p.id);
  g.quits = (g.quits || []).filter(id => id !== p.id);
  men(g, p.id).forEach(m => poof(c, m));
  if (g.spots) delete g.spots[p.id];
  else if (g.phase === 'place') {
    const theirs = g.turns[0] === p.id;
    g.turns = g.turns.filter(id => id !== p.id);
    if (theirs || !g.turns.length) nextPlace(c);
  } else if (g.phase === 'turn' && (g.t.id === p.id || armies(g).length < 2)) endTurn(c, 1.5);
};

// ---- what the screens get
const sizes = g => ({ w: W, h: H, r: dims(g).R, dash: dims(g).DASH, shot: dims(g).SHOT, flick: FLICK, line: LINE, doodle: 700 }); // prettier-ignore
exports.sizesOf = opt => sizes({ opt }); // for tests of the page
// Of the pieces that aren't well and dry: [which, health, 1 if in coffee or 2 if that's growing towards it, ms before that starts to count]. at: since when, on the server's
// clock, or 0 while it stands still. down and up: how much per ms.
function healthFor(c) {
  const g = c.g,
    { down, up } = perSec(g),
    ms = secs => Math.round((secs * 1000) / c.speed),
    men = g.men.flatMap((m, i) =>
      m.s < 2 && (m.h < 1 || m.wet) ? [[i, m.h, m.wet ? (m.grows ? 2 : 1) : 0, m.wet ? ms(m.safe || 0) : 0]] : []
    );
  if (!men.length) return null;
  return { at: g.flow ? since(g) : 0, down: (down * c.speed) / 1000, up: (up * c.speed) / 1000, men };
}
// Of an army that isn't on the sheet yet, for its owner's phone only. on: they can still change it
const secret = (g, id) => {
  const { men, done, no, when, kept } = g.spots[id];
  return { men, no, kept, when, on: !done, todo: toPlace(g, id) };
};
function sheetFor(c, p) {
  const g = c.g,
    id = current(g),
    w = p ? g.who.indexOf(p.id) : -1,
    v = {
      e: g.e,
      k: g.n,
      ink: g.ink,
      who: g.who.map(x => who(c.byId(x))),
      do: g.phase,
      turn: id ? g.who.indexOf(id) : -1,
      // Where it goes next, after whose turn (a place in who), and whether that's the one that's going on
      coffee: g.coffee.next && {
        next: g.coffee.next,
        after: lastBefore(g),
        soon: id !== null && g.who[lastBefore(g)] === id,
      },
      health: healthFor(c),
      // For stains that grow by themselves: how much time had passed for them at that moment, and how fast they are, per ms
      brew: drip(g) ? { at: g.flow ? since(g) : 0, t: g.brew || 0, speed: drip(g), per: c.speed / 1000 } : null,
      said: g.said,
      round: g.round,
      won: g.winners ? g.winners.map(x => g.who.indexOf(x)) : null,
    };
  if (g.phase === 'turn')
    Object.assign(v, { left: g.t.left, shot: g.t.shot, half: g.t.half, missed: (g.t.miss || {}).n || 0 });
  if (g.spots)
    Object.assign(v, { near: g.near, base: bases(g), hide: g.spots[p && p.id] ? secret(g, p.id) : {} }); // prettier-ignore
  else if (g.phase === 'place')
    Object.assign(v, {
      near: g.near,
      base: bases(g),
      todo: g.turns.filter(x => x === id).length,
      next: g.turns.length > 1 ? g.who.indexOf(g.turns[1]) : -1,
      back: !!g.back,
      // Whoever is placing now: the first to do it, who plays last, or the last one, who plays first
      end: !g.back ? 0 : !g.men.length && id === g.order.at(-1) ? 1 : g.turns.length === 1 && id === g.order[0] ? 2 : 0,
    });
  if (!p) return v;
  return {
    ...v,
    me: w,
    moved: (g.moved || []).includes(p.id),
    draws: g.phase === 'draw' ? g.left[p.id] || 0 : 0,
    drawn: g.phase === 'draw' && w >= 0 ? g.shapes - g.left[p.id] : 0,
    miss: (g.phase === 'turn' && g.t.id === p.id && g.t.miss) || null,
    waits: g.late.includes(p.id),
    doodles: mayDoodle(g, p.id) ? DOODLES - (g.doodles[p.id] || 0) : 0,
    gain: g.gain[p.id] || 0,
  };
}
const described = opt =>
  say.join(
    '  ·  ',
    say('{n} pieces each', { n: opt.pieces }),
    SHAPES[opt.shapes],
    PLACING[opt.placing],
    opt.moving === 'draw' ? say('Draw to move') : '',
    opt.coffee ? say('Coffee Royale') : say('No coffee'),
    opt.coffee ? FLAVORS[opt.flavor].label : ''
  );
exports.tv = c => {
  const g = c.g;
  if (g.phase === 'setup') return { kicker: exports.name, title: described(g.opt), note: setup.choosing(c) };
  const busy = current(g);
  return {
    kicker: exports.name,
    arena: true,
    paper: sizes(g),
    who: c.players.map(p => ({ id: p.id, ...who(p) })),
    sheet: sheetFor(c),
    chips: chips(c, c.players, p =>
      g.phase === 'draw' ? g.left[p.id] === 0 : g.spots ? (g.spots[p.id] || {}).done : busy ? busy === p.id : false
    ).map((chip, i) => {
      const { id } = c.players[i];
      return g.men.length
        ? { ...chip, off: chip.off || (!men(g, id).length && !g.turns.includes(id) && !(g.spots || {})[id]) }
        : chip;
    }),
  };
};
exports.phone = (c, p) => {
  const g = c.g;
  if (g.phase === 'setup')
    return c.lead !== p
      ? { title: exports.name, note: say('The host is choosing the armies') }
      : {
          title: say('How many pieces each?'),
          picks: before.picks(c),
          note: say('With many players everybody gets fewer.'),
          buttons: [setup.go()],
        };
  // map: whether the whole sheet is on the phone too while people play; base: how many pieces a tap places
  const more = { map: isOn(g.opt.map), draw: g.opt.moving === 'draw', most: sketch.MOST, base: bases(g) ? g.size : 0 };
  return { paper: { ...sizes(g), ...more }, sheet: sheetFor(c, p) };
};
// Below everything else on the page, well away from Move, Fire and Done
exports.ctl = (c, p) => {
  const g = c.g,
    send = { t: 'act', a: { quit: 1 } };
  if (!g.who || p.bot || !mayGiveUp(g, p.id)) return [];
  if ((g.quits || []).includes(p.id)) return [{ label: say('Giving up…'), send, off: true }];
  if (c.S.pausedAt) return [{ label: say('Give up'), send, off: true }]; // nothing gets through in a pause
  return [
    {
      label: say('Give up'),
      send,
      confirm: { title: say('Give up?'), note: say('All your pieces get crossed out.'), yes: say('Give up') },
    },
  ];
};
exports._ = { inWay, DIFFERS, TRIES, stainsAt, drip, ahead, hard, DRAIN, DRIES, SPLASH, ...MEDIUM, dims, DASHES, FLICK, calm, every, isWet, LULL, DEAD, TOUCH, stroke, shoot, reachOf, sheetOf, men, armies, badSpot, placeAnywhere, placeBase }; // prettier-ignore

// ---- the shop
// Has pieces left, and the battle is on
const fighting = (c, t) => ['turn', 'look'].includes(c.g.phase) && c.g.men.some(m => m.s < 2 && c.g.who[m.w] === t.id);
exports.sells = [
  {
    id: 'steady',
    icon: '📏',
    label: say('Ruler: a dead straight shot'),
    did: names => say('{name} fires with a ruler!', names),
    ok: (c, t) => fighting(c, t) && !has(c, 'steady', t.id),
    use: (c, t) => {
      fx(c.g, 'steady')[t.id] = 1;
    },
  },
  {
    id: 'shaky',
    bad: true,
    icon: '🥴',
    label: say('Bump their elbow'),
    did: names => say('{name} bumped {who}’s elbow!', names),
    to: say('Somebody bumped your elbow! Your next shot will wobble.'),
    ok: (c, t) => fighting(c, t) && !has(c, 'shaky', t.id),
    use: (c, t) => {
      fx(c.g, 'shaky')[t.id] = 1;
    },
  },
];
