// Snake rules one at a time: turning, edges, eating, crashing, coming back, and the longest snake.
const { assert, english } = require('./helpers'),
  { fakeGame } = require('./fake'),
  { games } = require('../games'),
  snake = games.snake,
  { W, H, move, cell, SPEEDS, SLIP, BUILD } = snake._;
function world(n = 2, opt = {}) {
  const { c, g } = fakeGame({ n, game: 'snake', now: 1, over: false, finish: () => (c.over = true) });
  snake.start(c);
  Object.assign(g.opt, { speed: 'normal', edges: 'wrap', ...opt });
  g.phase = 'intro';
  g.deadline = 0;
  snake.tick(c);
  g.phase = 'play';
  g.deadline = 1e9;
  g.t = 10; // past the safe start
  g.food = [];
  return c;
}
// Lay a snake out by its cells, head first.
const lay = (c, id, dir, ...cells) =>
  Object.assign(c.g.s[id], { body: cells.map(([x, y]) => cell(x, y)), dir, turns: [], grow: 0, safe: 0, back: 0 });
const head = (c, id) => [c.g.s[id].body[0] % W, Math.floor(c.g.s[id].body[0] / W)];
const away = c => lay(c, 'p1', [1, 0], [3, 20], [2, 20]);
const go = c => {
  move(c);
  c.g.food = [];
};

let c = world(3);
for (const s of Object.values(c.g.s)) assert.equal(s.body.length, 4);
assert.equal(new Set(Object.values(c.g.s).flatMap(s => s.body)).size, 12, 'started on top of each other');

const swipe2 = (c, x, y) => snake.input(c, c.players[0], { x, y });
// Turns: queued two deep, never straight back.
c = world();
away(c);
lay(c, 'p0', [1, 0], [10, 10], [9, 10], [8, 10]);
const [p0, p1] = c.players,
  swipe = (x, y) => swipe2(c, x, y);
swipe(-1, 0);
swipe(1, 0);
for (const bad of [{}, { x: 1, y: 1 }, { x: 'a' }, { x: NaN, y: 0 }, { x: 0, y: 0 }]) snake.input(c, p0, bad);
go(c);
assert.deepEqual(head(c, 'p0'), [11, 10], 'turned back on itself');
swipe(0, -1);
swipe(-1, 0);
swipe(0, 1); // a third has to wait
go(c);
assert.deepEqual(head(c, 'p0'), [11, 9]);
go(c);
assert.deepEqual(head(c, 'p0'), [10, 9], 'a quick double swipe should make a U-turn');
go(c);
assert.deepEqual(head(c, 'p0'), [9, 9]);

// In the countdown, the last swipe wins.
c.g.phase = 'ready';
lay(c, 'p0', [1, 0], [10, 10], [9, 10]);
swipe2(c, 0, -1);
swipe2(c, 1, 0);
swipe2(c, 0, 1);
c.g.phase = 'play';
go(c);
go(c);
assert.deepEqual(head(c, 'p0'), [10, 12]);

// Edges.
lay(c, 'p0', [1, 0], [W - 1, 5], [W - 2, 5]);
go(c);
assert.deepEqual(head(c, 'p0'), [0, 5]);
lay(c, 'p0', [0, -1], [7, 0], [7, 1]);
go(c);
assert.deepEqual(head(c, 'p0'), [7, H - 1]);
c = world(2, { edges: 'walls' });
away(c);
lay(c, 'p0', [1, 0], [W - 1, 5], [W - 2, 5], [W - 3, 5]);
move(c);
assert.equal(c.g.s.p0.body.length, 0, 'went through a wall');
assert(
  c.players.every(p => p.score === 0),
  'nobody earns a wall crash'
);

// Eating.
c = world();
away(c);
lay(c, 'p0', [1, 0], [10, 10], [9, 10]);
c.g.food = [{ i: cell(11, 10), kind: 'food', till: 0 }];
move(c);
c.g.food = [];
go(c);
go(c);
assert.equal(c.g.s.p0.body.length, 4);
assert.equal(c.players[0].score, 50);
c.g.food = [{ i: cell(14, 10), kind: 'gold', till: 99 }];
move(c);
assert.equal(c.players[0].score, 250);

// Crashing into somebody: they get the credit, you leave food behind and come back.
c = world();
lay(c, 'p1', [1, 0], [14, 10], [13, 10], [12, 10], [11, 10]);
lay(c, 'p0', [0, 1], [13, 9], [13, 8], [13, 7], [13, 6]);
move(c);
assert.equal(c.g.s.p0.body.length, 0);
assert(c.g.s.p1.body.length, 'the one who was hit should be fine');
assert.deepEqual(
  c.players.map(p => p.score),
  [0, 250]
);
assert.deepEqual(c.g.pairs, { ko: { p1: { p0: [1, 0] } } });
assert(
  c.g.food.some(f => f.i === cell(13, 8)),
  'left nothing behind'
);
assert.equal(english(snake.phone(c, c.players[0])).title, 'Crunch!');
c.g.t += 3.1;
move(c);
assert.equal(c.g.s.p0.body.length, 4, 'never came back');
assert(snake.phone(c, c.players[0]).swipe);

// Just back, or a ghost: nothing hurts, and nobody can crash into you.
const cross = extra => {
  c = world();
  lay(c, 'p1', [1, 0], [14, 10], [13, 10], [12, 10], [11, 10]);
  lay(c, 'p0', [0, 1], [13, 9], [13, 8]);
  extra(c);
  move(c);
  return [c.g.s.p0.body.length > 0, c.g.s.p1.body.length > 0];
};
assert.deepEqual(
  cross(c => (c.g.s.p0.safe = 99)),
  [true, true]
);
assert.deepEqual(
  cross(c => (c.g.s.p1.safe = 99)),
  [true, true]
);
assert.deepEqual(
  cross(c => (c.g.fx = { ghost: { p0: 99 } })),
  [true, true]
);
// Head-on is nobody's win, whether they meet in one cell or swap places. Following a tail is fine.
c = world();
lay(c, 'p0', [1, 0], [10, 10], [9, 10]);
lay(c, 'p1', [-1, 0], [12, 10], [13, 10]);
move(c);
assert(!c.g.s.p0.body.length && !c.g.s.p1.body.length && c.players.every(p => !p.score));
c = world();
lay(c, 'p0', [1, 0], [10, 10], [9, 10], [8, 10]);
lay(c, 'p1', [-1, 0], [11, 10], [12, 10], [13, 10]);
move(c);
assert(!c.g.s.p0.body.length && !c.g.s.p1.body.length, 'passed through each other');
c = world();
lay(c, 'p1', [1, 0], [14, 10], [13, 10], [12, 10]);
lay(c, 'p0', [1, 0], [11, 10], [10, 10]);
go(c);
assert(c.g.s.p0.body.length, 'the tail had already moved on');
// Yourself.
lay(c, 'p0', [0, 1], [5, 5], [5, 4], [6, 4], [6, 5], [6, 6], [5, 6], [4, 6]);
go(c);
assert(!c.g.s.p0.body.length);

// Sabotage flips swipes; speed sets the pace.
c = world();
away(c);
lay(c, 'p0', [1, 0], [10, 10], [9, 10]);
c.g.fx = { flip: { p0: 99 } };
snake.input(c, c.players[0], { x: 0, y: 1 });
go(c);
assert.deepEqual(head(c, 'p0'), [10, 9]);
for (const speed of Object.keys(SPEEDS)) {
  c = world(1, { speed });
  const m = c.g.moves;
  for (let i = 0; i < 90; i++) snake.frame(c, 1 / 30);
  assert(Math.abs(c.g.moves - m - 3000 / SPEEDS[speed].ms) <= 1, speed);
}

// ---- the slipstream: right beside a body you go faster, more and more, and it fades.
const still = c => c.players.slice(2).forEach(p => lay(c, p.id, [1, 0], [3, 20], [2, 20])); // out of the way
const row = (x, y, n, dx = -1) => Array.from({ length: n }, (_, k) => [x + k * dx, y]);
const ride = (c, id = 'p0') => [c.g.s[id].ride, c.g.s[id].side];
// p0's head at 10, 10 going right, and p1 somewhere
const riding = (body, dir = [1, 0], opt = {}, extra = () => {}) => {
  const c = world(2, opt);
  lay(c, 'p1', dir, ...body);
  lay(c, 'p0', [1, 0], ...row(10, 10, 4));
  extra(c);
  go(c);
  return c;
};
assert.deepEqual(ride(riding(row(14, 9, 8))), [1, 1], 'a body on the left');
assert.deepEqual(ride(riding(row(14, 11, 8))), [1, 2], 'on the right');
assert.deepEqual(ride(riding(row(6, 11, 8, 1), [-1, 0])), [1, 2], 'it may go the other way');
assert.deepEqual(ride(riding(row(14, 12, 8))), [0, 0], 'one square away is too far');
assert.deepEqual(ride(riding(row(20, 10, 6))), [0, 0], 'not from behind');
assert.deepEqual(ride(riding(row(10, 9, 4))), [0, 0], 'a head beside a head is no body');
assert.deepEqual(ride(riding(row(4, 9, 3))), [0, 0], 'nor somebody further back');
assert.deepEqual(
  ride(riding(row(14, 9, 8), [1, 0], {}, c => (c.g.s.p1.safe = 99))),
  [0, 0],
  'not beside one who can’t hurt you'
);
assert.deepEqual(
  ride(riding(row(14, 9, 8), [1, 0], {}, c => (c.g.fx = { ghost: { p1: 99 } }))),
  [0, 0],
  'nor beside a ghost'
);
assert.deepEqual(
  ride(riding(row(14, 9, 8), [1, 0], {}, c => (c.g.fx = { ghost: { p0: 99 } }))),
  [0, 0],
  'a ghost has no slipstream'
);
assert.deepEqual(ride(riding(row(14, 9, 8), [1, 0], { slipstream: 0 })), [0, 0], 'switched off');
// Around the edge is beside, unless there are walls.
for (const [edges, want] of [
  ['wrap', [1, 1]],
  ['walls', [0, 0]],
]) {
  c = world(2, { edges });
  lay(c, 'p0', [1, 0], ...row(10, 0, 4));
  lay(c, 'p1', [1, 0], ...row(14, H - 1, 8));
  go(c);
  assert.deepEqual(ride(c), want, edges);
}
// My own body, but not the part right behind my head: also not around a corner.
c = world();
away(c);
lay(c, 'p0', [1, 0], ...row(10, 10, 8));
swipe2(c, 0, 1);
go(c);
assert.deepEqual(ride(c), [0, 0], 'its own neck');
swipe2(c, -1, 0);
go(c);
assert.deepEqual(ride(c), [1, 2], 'back along itself');
// It builds up to that much and no more, a gap in between only takes a bit off, and then it fades.
const period = c => snake.frame(c, 0) || snake.frame({ ...c, g: { ...c.g, phase: 'ready' } }, 0),
  took = (c, id = 'p0') => period(c).s.find(x => x[0] === id)[4],
  full = Math.round(SPEEDS.normal.ms / (1 + SLIP / 100));
c = riding(row(30, 9, 28));
const times = [took(c)];
for (let i = 0; i < 4; i++) (go(c), times.push(took(c)));
assert(times[0] < SPEEDS.normal.ms && times[1] < times[0] && times[2] < times[1], times.join());
assert.deepEqual(times.slice(2), [full, full, full], times.join());
assert.equal(took(c, 'p1'), SPEEDS.normal.ms, 'only who is beside it');
lay(c, 'p1', [1, 0], [3, 20], [2, 20]);
go(c);
assert.deepEqual(ride(c), [BUILD - 1, 1], 'stopped with a jolt');
for (let i = 0; i < BUILD; i++) go(c);
assert.deepEqual(ride(c), [0, 0]);
// The phone buzzes once for each, and not for a body that's only passed.
const buzz = c => snake.phone(c, c.players[0]).buzz;
c = riding(row(30, 9, 28));
assert(!buzz(c), 'buzzed at once');
for (let i = 0; i < 5; i++) go(c);
assert.equal(buzz(c), 1);
lay(c, 'p1', [1, 0], [3, 20], [2, 20]);
for (let i = 0; i < 5; i++) go(c);
assert.equal(buzz(c), 1);
lay(c, 'p1', [1, 0], ...row(35, 9, 33));
for (let i = 0; i < 5; i++) go(c);
assert.equal(buzz(c), 2);

// In real time: whoever is beside a body all along gets that much further, the other isn't slowed down.
const far = opt => {
  const c = world(2, opt);
  lay(c, 'p0', [1, 0], ...row(5, 10, 4));
  lay(c, 'p1', [0, 1], ...row(5, 0, 2)); // up there, and out of its way
  c.g.s.p1.dir = [1, 0];
  c.g.s.p1.body = Array.from({ length: W }, (_, x) => cell(W - 1 - x, 9)); // a line all the way around
  const n = {};
  for (let i = 0; i < 90; i++) {
    snake.frame(c, 1 / 30);
    c.g.food = [];
  }
  for (const id of ['p0', 'p1']) n[id] = c.g.s[id].n;
  return n;
};
const fast = far({}),
  plain = far({ slipstream: 0 });
assert.equal(plain.p0, plain.p1);
assert.equal(fast.p1, plain.p1);
const gained = fast.p0 / plain.p0 - 1;
assert(gained > SLIP / 100 - 0.08 && gained <= SLIP / 100 + 0.02, 'got ' + gained + ' further');

// Two snakes that no longer move at the same moment. at(c, id): only that one moves, this long (ms) after what came before.
const at = (c, id, ms = 0) => {
  c.g.t += ms / 1000;
  for (const s of Object.values(c.g.s)) s.wait -= ms;
  move(
    c,
    c.players.filter(p => p.id === id).map(p => ({ p, s: c.g.s[p.id] }))
  );
  c.g.s[id].wait += SPEEDS.normal.ms;
  c.g.food = [];
};
const lives = c => ['p0', 'p1'].map(id => +!!c.g.s[id].body.length).join('');
const points = c => c.players.map(p => p.score).join();
const two = (a, da, b, db) => {
  const c = world();
  lay(c, 'p0', da, ...a);
  lay(c, 'p1', db, ...b);
  for (const s of Object.values(c.g.s)) Object.assign(s, { wait: SPEEDS.normal.ms, came: 0 });
  return c;
};
const up = [[12, 12], [12, 13], [12, 14]], // prettier-ignore
  right2 = [[11, 11], [10, 11], [9, 11]]; // prettier-ignore
// Both into 12, 11: at about the same moment it's nobody's fault, later it's the later one's.
for (const [ms, alive, score] of [
  [0, '00', '0,0'],
  [40, '00', '0,0'],
  [90, '01', '0,250'],
]) {
  c = two(right2, [1, 0], up, [0, -1]);
  at(c, 'p1');
  at(c, 'p0', ms);
  assert.deepEqual([lives(c), points(c)], [alive, score], 'into the same cell, ' + ms + ' ms later');
}
// Head to head is nobody's fault, however far apart in time, and whether there's a cell between them or not.
for (const gap of [1, 2]) {
  c = two(row(10, 10, 4), [1, 0], row(10 + gap, 10, 4, 1), [-1, 0]);
  at(c, 'p0');
  if (gap === 2) at(c, 'p1', 110);
  assert.deepEqual([lives(c), points(c)], ['00', '0,0'], 'head to head, ' + gap + ' apart');
}
c = two(row(10, 10, 4), [1, 0], row(11, 10, 4, 1), [-1, 0]);
move(c);
assert.deepEqual([lives(c), points(c)], ['00', '0,0'], 'they swapped places');
// Right behind a tail: it's out of there before the faster one arrives. Not if that snake is growing, or has only just moved.
for (const [ms, grow, alive] of [
  [60, 0, '11'],
  [60, 2, '01'],
  [0, 0, '01'],
]) {
  c = two(row(10, 10, 4), [1, 0], row(14, 10, 4), [1, 0]);
  at(c, 'p1');
  c.g.s.p1.grow = grow;
  at(c, 'p0', ms); // to 11, which it left
  assert.equal(lives(c), '11');
  c.g.s.p1.wait = ms ? SPEEDS.normal.ms - ms : SPEEDS.normal.ms;
  at(c, 'p0'); // to 12, where its tail is
  assert.equal(lives(c), alive, 'on the tail, ' + ms + ', ' + grow);
}

// A game that was saved before all this goes on, in step and without a slipstream.
c = world(3);
still(c);
Object.values(c.g.s).forEach(s => ['wait', 'n', 'came', 'ride', 'side', 'rides', 'told'].forEach(k => delete s[k]));
delete c.g.wait;
delete c.g.opt.slipstream;
c.g.since = 40;
for (let i = 0; i < 60; i++) snake.frame(c, 1 / 30);
assert(c.g.moves > 10 && c.g.t > 11.9);
assert(
  Object.values(c.g.s).every(s => s.wait === c.g.wait || !s.body.length),
  'out of step'
);
// Whoever comes later is in step with everybody.
snake.join(c, c.players[0]);
assert.equal(c.g.s.p0.wait, c.g.wait);

// Whole games with random swiping never break, and food never runs out or piles up.
for (const n of [1, 3, 12])
  for (const edges of ['wrap', 'walls']) {
    c = world(n, { edges });
    c.g.t = 0;
    for (let i = 0; i < 2500; i++) {
      for (const p of c.players)
        if (Math.random() < 0.15)
          snake.input(
            c,
            p,
            [
              { x: 1, y: 0 },
              { x: -1, y: 0 },
              { x: 0, y: 1 },
              { x: 0, y: -1 },
            ][Math.floor(Math.random() * 4)]
          );
      c.g.t += 0.125;
      move(c);
      const bodies = Object.values(c.g.s).flatMap(s => s.body);
      assert([...bodies, ...c.g.food.map(f => f.i)].every(i => Number.isInteger(i) && i >= 0 && i < W * H));
      assert.equal(new Set(c.g.food.map(f => f.i)).size, c.g.food.length);
      assert(c.g.food.length >= n + 3);
    }
    assert.equal(
      c.players.reduce((t, p) => t + p.score, 0),
      Object.values(c.g.gain).reduce((a, b) => a + b, 0)
    );
  }
// The end of a round.
c = world();
away(c);
lay(c, 'p0', [1, 0], [10, 10], [9, 10], [8, 10], [7, 10], [6, 10]);
c.g.deadline = 0;
snake.tick(c);
assert.equal(c.players[0].score, 500);
assert.equal(english(snake.tv(c)).title, 'N0, at 5 long!');
// Another round is only promised when there is one.
for (const [n, note] of [
  [1, 'One more round!'],
  [2, ''],
]) {
  c.g.n = n;
  assert.equal(english(snake.phone(c, c.players[0])).note, note);
}
void p1;
console.log('PASS');
