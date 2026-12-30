// Tractor Time's rules on known fields: driving, turning, edges, harvesting, scarecrows, help for whoever is behind, and that a small
// child pressing at random, or not at all, has a good time.
const { assert, english } = require('./helpers'),
  { games } = require('../games'),
  farm = games.farm,
  { W, H, CELL, COLS, ROWS, ROUNDS, SECS, HIDING, UP, FLOPPED, LAUGHING, POINTS, BALE, step, width } = farm._;
const DT = 1 / 30;
function world(n = 1) {
  const players = Array.from({ length: n }, (_, i) => ({
      id: 'p' + i,
      name: 'N' + i,
      color: '#000000',
      icon: 'cat',
      score: 0,
    })),
    c = {
      S: {},
      g: { ids: players.map(p => p.id), phase: 'intro', deadline: 0 },
      now: 1,
      players,
      here: players.slice(),
      speed: 1,
      settings: {},
      isOn: () => true,
      over: false,
    };
  c.byId = id => players.find(p => p.id === id);
  c.finish = () => (c.over = true);
  farm.start(c);
  farm.tick(c);
  return c;
}
// In the middle of a round, with nothing on the field but crops. at: [x, y, quarter turns] for each player.
function playing(...at) {
  const c = world(at.length),
    g = c.g;
  c.now = g.deadline;
  farm.tick(c);
  assert.equal(g.phase, 'play');
  Object.assign(g, { puddles: [], hens: [], crows: [], nextCrow: 1e9 });
  g.rows = g.rows.map(r => r.replace(/./g, '0'));
  g.left = g.all = COLS * ROWS;
  at.forEach(([x, y, q], i) =>
    Object.assign(g.v['p' + i], { x, y, q, a: (q * Math.PI) / 2, w: width(at.length), pressed: 0 })
  );
  return c;
}
const go = (c, secs) => {
  for (let t = 0; t < secs - 1e-6; t += DT) step(c, DT);
};
const press = (c, i = 0) => farm.input(c, c.players[i], { tap: 1 }),
  me = (c, i = 0) => c.g.v['p' + i],
  busy = c => (c.g.v.p0.pressed = c.g.t), // so it doesn't start thinking for itself
  near = (a, b, d, what) => assert(Math.abs(a - b) <= d, what + ': ' + a + ', expected ' + b);

// ---- driving, and turning right at once
{
  const c = playing([300, 270, 0]);
  go(c, 1);
  assert(me(c).x > 400 && me(c).y === 270);
  press(c);
  go(c, 0.1);
  assert(me(c).a > 0.3, 'it doesn’t turn at once');
  go(c, 0.4);
  near(me(c).a, Math.PI / 2, 1e-9, 'a quarter turn');
  const { x, y } = me(c);
  go(c, 0.5);
  near(me(c).x, x, 1e-6, 'down');
  assert(me(c).y > y + 50);
}
// ---- hammering: only one turn waits, and it becomes a growing spiral
{
  const c = playing([480, 270, 0]);
  for (let i = 0; i < 9; i++) press(c);
  assert(me(c).q <= 2, 'turns pile up');
  const across = secs => {
    let least = 1e9,
      most = 0;
    for (let i = 0; i < secs / DT; i++) {
      if (i % 4 === 0) press(c);
      step(c, DT);
      least = Math.min(least, me(c).x);
      most = Math.max(most, me(c).x);
    }
    return most - least;
  };
  const first = across(1.5);
  across(3);
  assert(across(4) > first * 1.7, 'it keeps going around on one spot');
}
// ---- what else a phone can send
{
  const c = playing([300, 270, 0]);
  for (const m of [{}, null, { x: 0, y: 0 }, { d: 1 }]) farm.input(c, c.players[0], m);
  assert.equal(me(c).q, 0);
  farm.input(c, { id: 'nobody' }, { tap: 1 });
}
// ---- at the fence it turns right by itself, wherever and however it gets there, and a press at that moment isn't a second turn
for (let q = 0; q < 4; q++) {
  const c = playing([480, 270, q]);
  for (let i = 0; i < 200 && me(c).q === q; i++) step(c, DT);
  assert.equal(me(c).q, q + 1);
  press(c);
  assert.equal(me(c).q, q + 1, 'turned twice');
}
// ---- never stuck, never out of the field: whatever anybody does
{
  const c = playing(...Array.from({ length: 12 }, (_, i) => [200 + i * 40, 270, i % 4]));
  let was = null;
  for (let i = 0; i < 40 / DT; i++) {
    c.players.forEach((p, k) => k && Math.random() < 0.012 * k && press(c, k));
    step(c, DT);
    for (const b of Object.values(c.g.v))
      assert(b.x > 10 && b.y > 10 && b.x < W - 10 && b.y < H - 10, 'left the field');
    if (i % 60 || i < 1) continue;
    const now = c.players.map((_, k) => [me(c, k).x, me(c, k).y]);
    // In two seconds everybody has been somewhere, unless they're going around in circles.
    if (was) now.forEach(([x, y], k) => k < 3 && assert(Math.hypot(x - was[k][0], y - was[k][1]) > 12, 'stuck'));
    was = now;
  }
}
// ---- two that meet head-on get past each other
{
  const c = playing([300, 270, 0], [660, 270, 2]);
  c.g.v.p0.pressed = c.g.v.p1.pressed = 0;
  let bumps = 0;
  for (let i = 0; i < 3 / DT; i++) {
    c.g.v.p0.pressed = c.g.v.p1.pressed = c.g.t;
    step(c, DT);
    bumps += c.g.happened.filter(e => e[0] === 'bump').length;
    c.g.happened = [];
  }
  assert(me(c, 0).x > me(c, 1).x + 100, 'they’re still pushing');
  assert.equal(bumps, 1);
}

// ---- harvesting: a stripe as wide as the machine, in their color, a bale for every 25, and each cell only once
{
  const c = playing([100, 270, 0]);
  go(c, 2);
  const cells = c.g.rows.join('').replace(/0/g, ''),
    down = c.g.rows.filter(r => r[14] !== '0').length;
  near(down * CELL, width(1), CELL, 'the width');
  assert.deepEqual([...new Set(cells)], ['1'], 'player 0, from left to right');
  assert.equal(me(c).hay, cells.length);
  assert.equal(c.g.left, COLS * ROWS - cells.length);
  assert.equal(c.players[0].score, Math.floor(cells.length / BALE) * POINTS.bale);
  assert.equal(c.g.bales, Math.floor(cells.length / BALE));
  // Again over the same: nothing new.
  const before = me(c).hay;
  Object.assign(me(c), { x: 100 });
  busy(c);
  go(c, 1);
  assert.equal(me(c).hay, before);
}
// ---- everything a TV gets adds up to the field: all of it from the changes, and all of it within a second from the rows alone
{
  const c = world(3);
  c.now = c.g.deadline;
  farm.tick(c);
  const changes = {},
    rows = [];
  let grown = 0;
  // For 25 seconds, and then until nothing big has happened for as long as a TV needs to get all rows.
  for (let i = 0, calm = 0; i < 25 / DT || calm < ROWS / 2; i++) {
    if (i % 40 === 0) press(c, i % 3);
    const f = farm.frame(c, DT);
    calm = f.n !== grown || c.g.sweep ? 0 : calm + 1;
    if (f.n !== grown) for (const k in changes) delete changes[k];
    grown = f.n;
    for (let k = 0; f.d && k < f.d.length; k += 2) changes[f.d[k]] = f.d[k + 1];
    [0, 1].forEach(k => (rows[f.r[0] + k] = f.r[k + 1]));
  }
  const real = c.g.rows.join('').split('');
  assert.deepEqual(
    real.map((v, i) => changes[i] || (v === 'y' ? 'y' : '0')),
    real
  );
  assert.equal(rows.length, ROWS);
  assert(
    rows
      .join('')
      .split('')
      .filter((v, i) => v !== real[i]).length < 150,
    'the rows are of another field'
  );
}
// ---- the last bits go by themselves, everybody gets the same for it, and new crops come up
{
  const c = playing([100, 100, 0], [100, 440, 0]);
  c.g.rows = c.g.rows.map((r, y) => (y < 30 ? r.replace(/./g, 'z') : r.replace(/^.{38}/, 'z'.repeat(38))));
  c.g.left = c.g.rows.join('').split('0').length - 1;
  c.g.all = c.g.left * 10;
  c.g.left = Math.floor(c.g.all * 0.069);
  const kind = c.g.crop;
  step(c, DT);
  assert.deepEqual(
    c.players.map(p => p.score),
    [POINTS.full, POINTS.full]
  );
  go(c, 1.4);
  assert.notEqual(c.g.crop, kind);
  assert(c.g.left > COLS * ROWS * 0.9, 'no new crops');
}

// ---- scarecrows
const crow = (c, x, y, is = UP, more) => {
  c.g.crows.push({ n: c.g.made++, x, y, is, till: 1e9, gold: false, ...more });
  return c.g.crows.at(-1);
};
{
  const c = playing([300, 270, 0]),
    s = crow(c, 420, 280);
  c.g.rows = c.g.rows.map(r => r.replace(/./g, 'z'));
  const pts = () => c.players[0].score;
  go(c, 1);
  assert.equal(s.is, FLOPPED);
  assert.equal(pts(), POINTS.crow);
  go(c, 0.5);
  assert.equal(pts(), POINTS.crow, 'counted twice');
  go(c, 1);
  assert.equal(s.is, LAUGHING, 'it gets up again');
  go(c, 1.6);
  assert(!c.g.crows.length);
  // A combo: soon after each other is worth more, up to three times. Not after a while.
  for (const times of [2, 3, 3]) {
    const before = pts();
    c.g.v.p0.comboTill = c.g.t + 1;
    crow(c, me(c).x, me(c).y);
    step(c, DT);
    assert.equal(pts() - before, POINTS.crow * times);
  }
  c.g.t += 8;
  let before = pts();
  crow(c, me(c).x, me(c).y);
  step(c, DT);
  assert.equal(pts() - before, POINTS.crow);
  // One that was still hiding, a golden one.
  c.g.t += 8;
  before = pts();
  crow(c, me(c).x, me(c).y, HIDING);
  step(c, DT);
  assert.equal(pts() - before, POINTS.crow * 2);
  c.g.t += 8;
  before = pts();
  crow(c, me(c).x, me(c).y, UP, { gold: true });
  step(c, DT);
  assert.equal(pts() - before, POINTS.gold);
}
// ---- whoever is behind harvests wider, after a while, and it goes away again. Nobody is told.
{
  const c = playing([300, 100, 0], [300, 440, 0]);
  c.g.gain = { p0: 500, p1: 0 };
  go(c, 5);
  assert(me(c, 1).w > width(2) * 1.4 && me(c, 0).w < width(2) * 1.01);
  c.g.gain = { p0: 500, p1: 500 };
  go(c, 8);
  assert(me(c, 1).w < width(2) * 1.05);
  assert(!/wide|help|behind/i.test(JSON.stringify([farm.tv(c), farm.phone(c, c.players[1])])));
}
// ---- the button toots before the start, and people come and go
{
  const c = world(2);
  press(c);
  assert.equal(c.g.happened[0][0], 'toot');
  assert.equal(me(c).q < 4, true);
  c.now = c.g.deadline;
  farm.tick(c);
  farm.leave(c, c.players[1]);
  c.here = [c.players[0]];
  go(c, 0.5);
  assert(!c.g.v.p1);
  c.here = c.players.slice(); // back: room.js doesn't call join() for that
  go(c, 0.5);
  assert(c.g.v.p1 && c.g.order.length === 2);
}
// ---- the end: everything is harvested, half a bale counts too, and everybody is praised before the scores
{
  const c = playing([300, 270, 0], [300, 400, 0]);
  go(c, 1.2);
  const { hay } = me(c),
    before = c.players[0].score;
  assert(hay % BALE);
  c.now = c.g.deadline;
  farm.tick(c);
  assert.equal(c.g.phase, 'done');
  assert.equal(c.players[0].score, before + Math.ceil(((hay % BALE) / BALE) * POINTS.bale));
  assert.equal(english(farm.tv(c)).farm.cheer, 'You harvested it all!');
  assert(farm.phone(c, c.players[0]).tap, 'the button goes on tooting');
  for (let i = 0; i < 3 / DT; i++) farm.frame(c, DT);
  assert(!c.g.rows.join('').includes('0'));
  c.now = c.g.deadline;
  farm.tick(c);
  const v = english(farm.tv(c));
  assert(/bales of hay and 0 silly/.test(v.title) && v.rows.length === 2);
  for (let i = 0; !c.over; i++) {
    assert(i < 20);
    c.now = c.g.deadline;
    farm.tick(c);
  }
  assert.equal(c.g.n, ROUNDS);
}

// ---- alone with one button. How much of the field, and how many scarecrows, by when they press: these are averages of many games,
// far enough below what they usually are.
const PRESS = { child: () => 1 + Math.random() * 2, never: () => 1e9, hammer: () => 0.15 };
for (const [who, field, found] of [
  ['child', 0.62, 8],
  ['never', 0.75, 8],
  ['hammer', 0.4, 3.5],
]) {
  let part = 0,
    crows = 0,
    big = 0;
  const N = 40;
  for (let k = 0; k < N; k++) {
    const c = world(1);
    c.now = c.g.deadline;
    farm.tick(c);
    let next = PRESS[who]();
    for (let t = 0; t < SECS; t += DT) {
      if (t > next) {
        press(c);
        next = t + PRESS[who]();
      }
      big = Math.max(big, JSON.stringify(farm.frame(c, DT)).length);
    }
    part += me(c).hay / (COLS * ROWS) / N;
    crows += me(c).found / N;
  }
  console.log(
    who.padEnd(7),
    'harvests',
    Math.round(part * 100) + '%, meets',
    crows.toFixed(1),
    'scarecrows a round, most bytes',
    big
  );
  assert(part > field, who + ' harvests too little');
  assert(crows > found, who + ' meets too few scarecrows');
}
console.log('PASS');
