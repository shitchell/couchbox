// What the bots decide in the moving games, without a server: the way through a maze, snakes and walls, shoving, aiming.
const { assert, run } = require('./helpers'),
  { games } = require('../games'),
  { imagine } = require('../bots/moving'),
  kit = require('../bots/kit'),
  maze = games.maze.brain(kit),
  snake = games.snake.brain(kit),
  brawl = require('../bots/brains/brawl'),
  blast = require('../bots/brains/blast');

// The same "random" numbers and clock every time.
let seed = 7,
  now = 1e6;
Math.random = () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};
Date.now = () => now;
const bot = (id, skill) => ({
  me: { id },
  skill,
  speed: 1,
  mem: {},
  board: {},
  chance: p => Math.random() < p,
  pick: list => list[Math.floor(Math.random() * list.length)],
});

function mazes() {
  const { make, distances } = games.maze._,
    { readMaze, readLit, route } = maze._;
  for (let i = 0; i < 20; i++) {
    const m = make(15, 9, 1),
      from = m.starts[0],
      lit = m.open.map(() => true);
    const known = readMaze({ w: 15, h: 9, open: m.open.join(''), exit: m.exit });
    assert.equal(route(known, lit, from, m.exit).length, distances(m, m.exit)[from], 'not the shortest way');
    const dark = route(known, [], from, m.exit),
      apart = Math.abs((from % 15) - (m.exit % 15)) + Math.abs(Math.floor(from / 15) - Math.floor(m.exit / 15));
    assert.equal(dark.length, apart, 'knew about walls it can’t see');
  }
  assert.deepEqual(readLit('5'), [true, false, true, false]);
}
// Whole mazes with the real physics. flipped: for good, which a bot has to notice by itself.
function mazeRuns(skill, flipped) {
  const c = imagine(['me'], { n: 0, phase: 'intro', deadline: 0 }),
    b = bot('me', skill);
  if (flipped) c.g.fx = { flip: { me: Infinity } };
  for (let n = 1; n <= 3; n++) {
    c.g.n = n - 1;
    c.g.phase = 'intro';
    c.g.deadline = 0;
    games.maze.tick(c);
    c.g.phase = 'run';
    b.board.v = games.maze.tv(c);
    for (let i = 0; !c.g.b.me.out; i++) {
      assert(i < 105 * 30, 'lost in maze ' + n + ' at skill ' + skill + (flipped ? ', flipped' : ''));
      now += 33;
      b.board.f = games.maze.frame(c, 0.033);
      b.v = games.maze.phone(c, b.me);
      if (i % 2 || !maze.steers(b)) continue;
      const push = maze.steer(b);
      if (push) games.maze.input(c, b.me, push);
    }
  }
}

function snakes() {
  const { choose, cell } = snake._,
    p = { w: 40, h: 22, walls: true },
    cells = list => list.map(([x, y]) => cell(p, x, y)),
    go = (me, more = {}, pit = p) => choose(pit, { me: cells(me), others: [], food: [], gold: [], ...more }).dir.join();
  const right = [
    [39, 10],
    [38, 10],
    [37, 10],
  ];
  assert(['0,1', '0,-1'].includes(go(right)), 'ran into the wall');
  assert.equal(go(right, {}, { ...p, walls: false }), '1,0', 'feared an edge that wraps around');
  assert.equal(go([[39, 0], [38, 0], [37, 0]]), '0,1', 'ran out of the corner'); // prettier-ignore
  const head = [[10, 10], [9, 10], [8, 10]], // prettier-ignore
    wall = [8, 9, 10, 11, 12, 13].map(y => [11, y]);
  assert.notEqual(go(head, { others: [{ cells: cells(wall) }] }), '1,0', 'ran into somebody');
  assert.equal(go(head, { others: [{ cells: cells(wall), ghost: true }] }), '1,0', 'feared a ghost');
  assert.equal(go(head, { food: cells([[10, 7]]) }), '0,-1', 'missed the food');
  // Beside somebody's body it's faster: worth a turn, but not as much as food nearby. Not beside its own, or it would box itself in.
  const along = Array.from({ length: 10 }, (_, i) => [i + 1, 12]),
    others = [{ cells: cells(along) }],
    down = [[10, 11], [10, 10], [10, 9]], // prettier-ignore
    slip = (me, more, much) =>
      choose(p, { me: cells(me), others: [], food: [], gold: [], ...more }, 150, much).dir.join();
  assert.equal(slip(down, { others }, 0), '1,0');
  assert.equal(slip(down, { others }, 1), '-1,0', 'left the slipstream alone');
  assert.equal(slip(down, { others, food: cells([[14, 11]]) }, 1), '1,0', 'left food for it');
  assert.equal(slip(down, { others: [{ ...others[0], ghost: true }] }, 1), '0,1', 'a ghost has none');
  // Below is a pocket with food in it, inside a long snake.
  const pocket = [[6, 11], [7, 11], [8, 11], [9, 11], [9, 12], [9, 13], [9, 14], [10, 14], [11, 14], [11, 13], [11, 12], [11, 11]], // prettier-ignore
    rest = Array.from({ length: 24 }, (_, i) => [12 + i, 11]);
  const inside = [{ cells: cells([...pocket, ...rest]) }];
  assert.notEqual(go(head, { others: inside, food: cells([[10, 12]]) }), '0,1', 'went for food in a dead end');
}

function shoves() {
  const { decide } = brawl._,
    ball = (x, y, vx = 0, vy = 0) => ({ x, y, vx, vy }),
    s = balls => ({ me: 'me', R: 700, r: 100, balls });
  assert(decide(s({ me: ball(560, 0, 450), you: ball(-400, 0) }), false).x < -0.5, 'rolled off the edge');
  const hit = decide(s({ me: ball(330, 0), you: ball(590, 0) }), true);
  assert(hit.dash && hit.x > 0.7, 'didn’t shove somebody off who was asking for it');
}

function shots() {
  const { read, search, walkTo } = blast._,
    all = { cluster: 0, big: 0, dirt: 0, warp: 0 },
    land = Array.from({ length: 200 }, (_, i) => Math.round(600 + 60 * Math.sin(i / 15)));
  for (const wind of [-140, 0, 140]) {
    const f = {
      wind,
      y: 868,
      turn: 1,
      land: land.map(y => y.toString(36).padStart(2, '0')).join(''),
      b: [['me', 300], ['you', 1100], ['gone', 700]].map(([id, x]) => [id, x, Math.round(games.blast._.ground({ land }, x)), id === 'gone' ? 0 : 100]), // prettier-ignore
    };
    const { shot } = search(read(f, 'me', all), null, 200);
    // Now for real, through the game itself.
    const c = imagine(['me', 'you'], { n: 1, phase: 'ready', deadline: 0, turn: 0, water: 868, sid: 0, shots: [], ev: [], land: land.slice() }), // prettier-ignore
      { g } = c;
    g.b = Object.fromEntries(
      f.b.slice(0, 2).map(([id, x, y]) => [id, { x, y, vx: 0, vy: 0, hp: 100, w: 'rocket', ammo: {} }])
    );
    games.blast.tick(c);
    g.wind = wind;
    assert(!games.blast.action(c, { id: 'me' }, { k: '1.1', fire: 1, weapon: shot.weapon, x: shot.x, y: shot.y }));
    g.b.you.fired = true;
    games.blast.tick(c);
    for (let i = 0; i < 20; i++) games.blast.frame(c, 0.5);
    assert(g.b.you.hp < 90, 'missed with wind ' + wind);
    assert.equal(g.b.me.hp, 100, 'hit itself');
  }
  const slope = land.map((_, i) => 800 - i),
    y = games.blast._.ground({ land: slope }, 800),
    s = { me: 'me', water: 780, land: slope, who: [{ id: 'me', x: 800, y, hp: 100 }] };
  assert.equal(walkTo({ ...s, turn: 1 }), 800);
  assert(walkTo({ ...s, turn: 6 }) > 900, 'stayed low with the water coming');
}

run(async () => {
  mazes();
  for (let i = 0; i < 10; i++) for (const skill of [0.25, 0.95]) mazeRuns(skill, i > 6);
  snakes();
  shoves();
  shots();
});
