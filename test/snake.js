// Snake rules one at a time: turning, edges, eating, crashing, coming back, and the longest snake.
const { assert, english } = require('./helpers'),
  { games } = require('../games'),
  snake = games.snake,
  { W, H, move, cell, SPEEDS } = snake._;
function world(n = 2, opt = {}) {
  const players = Array.from({ length: n }, (_, i) => ({
      id: 'p' + i,
      name: 'N' + i,
      color: '#000000',
      score: 0,
      prefs: {},
    })),
    g = { ids: players.map(p => p.id), phase: 'intro', deadline: 0 },
    c = {
      S: {},
      g,
      now: 1,
      players,
      here: players,
      speed: 1,
      settings: {},
      isOn: () => true,
      lead: players[0],
      host: players[0],
      over: false,
    };
  c.byId = id => players.find(p => p.id === id);
  c.finish = () => (c.over = true);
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
