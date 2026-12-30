// The parts of new games: rounds.js, arena.js, and what's in lib.js for them.
const { assert } = require('./helpers'),
  { fakeGame } = require('./fake'),
  { logs, open, parts } = require('./pretend-room'),
  { complete } = require('../games/every-game'),
  { rounds, arena, played, reaction, choices, picked, award } = parts.kit;
const base = { name: 'X', min: 1, color: '#123456', blurb: '', rules: [], action() {} };
let made = 0;
// A room with this game on, past the rules. c: what the game last got.
function start(game, n = 2) {
  const box = {},
    tick = game.tick;
  parts.games.x = complete({ ...base, ...game, tick: c => tick((box.c = c)) });
  const r = open('PRT' + 'BCDFGHJKLMNPQRSTVWXZ'[made++]),
    all = ['Ann', 'Bob', 'Cy'].slice(0, n).map(name => r.join(name)),
    tv = r.tv();
  all[0].say({ t: 'start', game: 'x' });
  all[0].say({ t: 'skip' });
  r.wait();
  return Object.assign(box, { r, all, tv, id: i => all[i].me.id });
}
const screens = { tv: () => ({ title: 'on' }), phone: () => ({ title: 'on' }) };

// ---- rounds: the phases, the numbers, points and bets
{
  const said = [],
    game = rounds({
      total: 2,
      secs: 10,
      begin: c => (c.g.n === 2 ? 20 : 0),
      end: c => award(c, c.g.gain, c.here[0].id, 500),
      ...screens,
    }),
    w = start(game);
  let was;
  for (let i = 0; w.r.state().screen === 'game'; i++) {
    assert(i < 600);
    const g = w.r.g(),
      key = g.phase + g.n;
    if (key !== was) {
      said.push(key + ' ' + Math.round((g.deadline - Date.now()) / 1000) + (g.breather ? ' breather' : ''));
      if (g.phase === 'reveal') assert.equal(w.all[0].view.title, '+500');
      if (g.phase === 'reveal') assert.equal(w.all[1].view.title, 'No points this round');
      if (g.phase === 'reveal') assert.equal(!!w.all[0].view.bet, g.n === 1, 'bets on the next round, if there is one');
      assert.equal(w.tv.view.kicker, 'Round ' + g.n + ' of 2');
    }
    was = key;
    w.r.wait();
  }
  assert.deepEqual(said, ['ready1 3', 'play1 10', 'reveal1 6 breather', 'ready2 3', 'play2 20', 'reveal2 5 breather']);
  assert.equal(w.r.p('Ann').score, 1000);
}
// A reveal with more than one screen: the points come once, and only the last one is cut short.
{
  const w = start(
      rounds({
        total: 1,
        ready: 0,
        secs: 3,
        end: c => award(c, c.g.gain, c.here[0].id, 100),
        screens: () => 2,
        title: c => 'page ' + c.g.page,
        told: c => ({ title: 'told ' + c.g.page }),
        ...screens,
      })
    ),
    said = [];
  for (let i = 0; w.r.state().screen === 'game' && i < 200; i++) {
    const g = w.r.g(),
      what = w.tv.view.title + ', ' + w.all[0].view.title;
    if (g.phase === 'reveal' && !said.some(s => s.startsWith(what)))
      said.push(what + ' ' + Math.round((g.deadline - Date.now()) / 1000));
    w.r.wait();
  }
  assert.deepEqual(said, ['page 0, told 0 6', 'page 1, told 1 5']);
  assert.equal(w.r.p('Ann').score, 100);
}
// Over early, a second step, and a pause that doesn't count.
{
  const w = start(
    rounds({
      total: () => 1,
      ready: 0,
      secs: 30,
      over: c => c.g.done,
      then(c) {
        c.g.done = false;
        return c.g.step ? 0 : 15;
      },
      ...screens,
    })
  );
  w.r.wait(4000);
  assert.equal(Math.round(played(w.c)), 4);
  w.all[0].say({ t: 'pause' });
  w.r.wait(60000);
  w.all[0].say({ t: 'pause' });
  w.r.wait();
  assert.equal(Math.round(played(w.c)), 4, 'a pause counted');
  w.c.g.done = true;
  w.r.wait();
  assert.deepEqual([w.r.g().phase, w.r.g().step, w.r.g().secs], ['play', 1, 15]);
  w.r.wait(16000);
  assert.equal(w.r.g().phase, 'reveal');
}
// A secret end: no screen hears when, but all of them know about a pause.
{
  const w = start(rounds({ ready: 0, secret: true, secs: 9, ...screens })),
    last = () => w.tv.got.filter(m => m.t === 'view').at(-1);
  assert(w.r.g().deadline > 0);
  assert.equal(last().deadline, 0);
  w.all[0].say({ t: 'pause' });
  assert(last().paused && last().deadline === 1);
  w.all[0].say({ t: 'pause' });
  w.r.wait(9000);
  assert.equal(w.r.g().phase, 'reveal');
  assert(last().deadline > 1, 'only for that phase');
}
// Buttons: only this question's, only while it's on.
{
  const list = ['A', 'B'],
    game = rounds({ ready: 0, ...screens, phone: c => ({ options: choices(c, list) }) });
  const w = start({ ...game, action: (c, p, a) => ((c.g.got = c.g.got || []).push(picked(c, a, list)), undefined) });
  const [a, b] = w.all[0].view.options;
  for (const x of [b, { ...a, q: '0.0' }, { ...a, pick: 7 }, { ...a, pick: '0' }])
    w.all[0].act({ pick: x.pick, q: x.q });
  assert.deepEqual(w.r.g().got, [1, -1, -1, -1]);
}
// Who was quickest: the phone says how long it took, and is believed as far as it can be true.
{
  const { c } = fakeGame({ now: 1000, delay: p => p.delay });
  assert.equal(reaction(c, { delay: 300 }, { ms: 250 }, 400), 250, 'a slow connection costs nothing');
  assert.equal(reaction(c, { delay: 20 }, { ms: 240 }, 700), 240);
  assert.equal(reaction(c, { delay: 20 }, { ms: 1 }, 0), 730, 'too good to be true');
  assert.equal(reaction(c, { delay: 20 }, { ms: 5000 }, 700), 300, 'longer than we waited');
  assert.equal(reaction(c, { delay: 100 }, {}, 700), 200, 'an older page doesn’t say');
  assert.equal(reaction(c, { delay: 100 }, { ms: 'x' }, 950), 0);
}
// What time it is on the server (public/clock.js), with clocks that are far apart and messages that take long, more one way than the other
{
  const vm = require('vm'),
    page = { performance: { now: () => 0 } };
  vm.runInNewContext(require('fs').readFileSync(require.resolve('../public/clock.js'), 'utf8'), page);
  let now = 5000, // there
    ahead = -4000; // what's here is there, less this
  const asked = [],
    clock = page.serverClock(
      m => asked.push(m),
      () => now + ahead
    ),
    trip = (there, back) => {
      clock.ask();
      now += there;
      const m = { t: 'clock', at: asked.pop().at, now };
      now += back;
      clock.heard(m);
      return Math.abs(clock.now() - now);
    };
  assert.equal(clock.now(), null, 'not known yet');
  assert(trip(20, 20) <= 1);
  assert(trip(400, 30) <= 1, 'one that took long changes nothing');
  clock.forget();
  assert.equal(clock.now(), null);
  assert(trip(500, 20) > 200); // nobody can know
  assert(trip(25, 600) <= 5, 'the quickest way there and the quickest way back');
  ahead += 3000; // it slept
  assert(trip(30, 30) <= 1, 'the old answers can’t be true any more');
  for (let i = 0; i < 40; i++) {
    ahead += 0.3; // a clock that runs a bit fast
    assert(trip(20 + Math.random() * 50, 20 + Math.random() * 50) <= 28, 'drifting');
  }
  clock.heard({ t: 'clock', at: 'x', now });
  clock.heard({ t: 'clock' });
  assert(Math.abs(clock.now() - now) <= 28);
}

// ---- the field
const kinds = {
  bee: { r: 36, bad: true, walls: 'bounce' },
  ball: { r: 30, walls: 'bounce' },
  apple: { r: 30 },
  rock: { r: 40, solid: true, walls: 'stop' },
  leaf: { falls: 500 },
  short: { secs: 1 },
};
function field(options, begin = () => {}) {
  const f = arena({ kinds, ...options }),
    game = rounds({ ready: 0, secs: 999, begin: c => (f.begin(c), begin(c)), tv: f.tv, phone: f.phone }),
    w = start({ ...game, ...f.parts });
  w.f = f;
  w.run = secs => {
    for (let i = 0; i < secs * 30; i++) w.r.frame(1 / 30);
    return w.c.g;
  };
  w.b = i => w.c.g.b[w.id(i)];
  w.push = (i, x, y) => w.all[i].say({ t: 'j', x, y });
  w.r.wait();
  return w;
}
// Stung by a bee that hunts you and stays on top of you: you're stuck for a moment, and then you can get away. It used to sting again the
// moment you could move, for ever.
{
  let stings = 0;
  const w = field({
      feel: { follow: true },
      step(c) {
        const [bee] = w.f.things(c, 'bee'),
          [b] = w.f.people(c);
        if (!bee) return;
        w.f.chase(bee, b, 210);
        for (const hit of w.f.touching(c, bee)) {
          stings++;
          w.f.freeze(c, hit, 1.5);
          w.f.push(hit, bee);
        }
      },
    }),
    b = w.b(0);
  assert.equal(w.all[0].view.stick.follow, true, 'a game’s own feel');
  Object.assign(b, { x: 400, y: 450 });
  w.f.add(w.c, 'bee', { x: 400, y: 450 });
  w.run(0.2);
  assert.equal(stings, 1);
  w.push(0, 1, 0);
  const { x } = b;
  w.run(1);
  assert(Math.abs(b.x - x) < 300, 'only the bump');
  w.run(2);
  assert(b.x > 1000, 'couldn’t get away: ' + Math.round(b.x));
  assert.equal(stings, 1, 'stung again and again');
  w.push(0, 0, 0);
  w.run(8);
  assert(stings > 1, 'later it can sting again');
}
{
  const w = field({ speed: 600 }),
    { f } = w;
  Object.assign(w.b(0), { x: 300, y: 400 });
  w.push(0, 1, 0);
  w.run(1);
  assert.deepEqual([w.b(0).x, w.b(0).y].map(Math.round), [900, 400]);
  w.run(3);
  assert.equal(w.b(0).x, 1550, 'stops at the edge');
  w.push(0, 0, 0);
  // things: gone when out of sight, bounce, fall, only for a while
  const g = w.c.g,
    ball = f.add(w.c, 'ball', { x: 100, y: 450, vx: -400 }),
    leaf = f.add(w.c, 'leaf', { x: 800, y: 0 });
  f.add(w.c, 'apple', { x: 1590, y: 100, vx: 900 });
  f.add(w.c, 'short');
  w.run(1.1);
  assert(ball.vx > 0 && ball.x > 30, 'bounced');
  assert(leaf.vy > 500 && leaf.y > 250, 'fell');
  assert.deepEqual(g.o.map(o => o.kind).sort(), ['ball', 'leaf']);
  // touching: nearest first, not who's frozen, and collecting
  Object.assign(w.b(0), { x: 500, y: 500 });
  Object.assign(w.b(1), { x: 540, y: 500 });
  const apple = f.add(w.c, 'apple', { x: 545, y: 500 });
  assert.deepEqual(
    f.touching(w.c, apple).map(b => b.id),
    [w.id(1), w.id(0)]
  );
  f.freeze(w.c, w.b(1), 60);
  assert(w.b(1).stuck <= g.t + 3, 'nobody is out for long');
  assert.deepEqual(
    f.touching(w.c, apple).map(b => b.id),
    [w.id(0)]
  );
  f.collect(w.c, 'apple', b => f.score(w.c, b, 50));
  assert.equal(w.r.state().players.length, 2);
  assert.equal(w.c.byId(w.id(0)).score, 50);
  f.score(w.c, w.b(0), -80);
  assert.deepEqual([w.c.byId(w.id(0)).score, g.gain[w.id(0)]], [0, 0], 'never below what this round gave');
  // chasing, fleeing, pushing
  f.chase(ball, w.b(0), 100);
  assert(Math.abs(Math.hypot(ball.vx, ball.vy) - 100) < 1);
  const far = f.far(w.b(0), { x: 0, y: 500 });
  f.push(w.b(0), { x: 0, y: 500 });
  w.run(0.5);
  assert(f.far(w.b(0), { x: 0, y: 500 }) > far + 80, 'pushed away');
  // more than a TV can draw
  for (let i = 0; i < 200; i++) f.add(w.c, 'ball');
  assert(g.o.length <= 70);
  assert.throws(() => f.add(w.c, 'pear'), /no such kind: pear. There are: bee, ball, apple/);
}
{
  // walls that wrap, people and rocks that are solid, one direction, ice
  const w = field({ walls: 'wrap', solid: true, slip: 0.5 });
  Object.assign(w.b(0), { x: 1500, y: 450 });
  Object.assign(w.b(1), { x: 700, y: 100 });
  w.push(0, 1, 0);
  w.run(0.1);
  assert(w.b(0).vx > 50 && w.b(0).vx < 300, 'slides slowly at first');
  w.run(1);
  assert(w.b(0).x < 700, 'out on the other side');
  w.push(0, 0, 0);
  w.run(4);
  Object.assign(w.b(0), { x: 700, y: 110, vx: 0, vy: 0 });
  w.run(0.1);
  assert(w.f.far(w.b(0), w.b(1)) > 99, 'inside each other');
  w.f.add(w.c, 'rock', { x: w.b(0).x + 5, y: w.b(0).y });
  w.run(0.1);
  assert(w.f.far(w.b(0), w.c.g.o[0]) > 89, 'in a rock');
  const x = field({ ways: 'x' });
  x.push(0, 0.5, 1);
  const { y } = x.b(0);
  x.run(1);
  assert.equal(x.b(0).y, y);
  // Every so often: at once, and then about that often.
  let n = 0;
  for (let i = 0; i < 1000; i++) {
    x.c.g.t += 0.01;
    if (x.f.every(x.c, 'a', 1)) n++;
  }
  assert(n >= 8 && n <= 14, n + ' times in 10 seconds');
  // jumping in, leaving, and a restart in the middle
  const cy = x.r.join('Cy');
  cy.say({ t: 'sit' });
  x.r.wait();
  assert(x.c.g.b[cy.me.id]);
  cy.say({ t: 'sit' });
  assert(!x.c.g.b[cy.me.id]);
  assert.deepEqual(JSON.parse(JSON.stringify(x.c.g)), x.r.g(), 'plain');
}
// ---- a button beside the joystick
{
  const pressed = [],
    button = { label: 'THROW!', wait: 1, press: (c, b) => pressed.push([b.id, b.look.x, b.look.y]) },
    f = arena({ button, speed: 100 }),
    w = start({ ...rounds({ total: 1, begin: f.begin, tv: f.tv, phone: f.phone }), ...f.parts }),
    [ann, bob] = w.all,
    me = w.id(0);
  assert.deepEqual(ann.view.stick.button, { label: 'THROW!' });
  assert.deepEqual(ann.view.press, { n: 0, secs: 1, off: true }, '3-2-1');
  ann.say({ t: 'j', d: 1 });
  while (w.r.g().phase !== 'play') w.r.wait();
  assert.equal(pressed.length, 0, 'before the round');
  assert.deepEqual(ann.view.press, { n: 0, secs: 1, off: false });
  ann.say({ t: 'j', x: 0, y: -1 });
  ann.say({ t: 'j', x: 0, y: 0 });
  ann.say({ t: 'j', d: 1 });
  ann.say({ t: 'j', d: 1 });
  assert.deepEqual(pressed, [[me, 0, -1]], 'twice at once, or the wrong way');
  w.r.wait();
  assert.equal(ann.view.press.n, 1);
  assert.equal(bob.view.press.n, 0);
  w.c.g.t += 1;
  f.freeze(w.c, w.c.g.b[me], 1);
  ann.say({ t: 'j', d: 1 });
  assert.equal(pressed.length, 1, 'while frozen');
  w.c.g.t += 1;
  ann.say({ t: 'j', d: 1 });
  assert.equal(pressed.length, 2);
}
assert.deepEqual(
  logs.filter(l => l.startsWith('!!')),
  []
);
console.log('PASS');
process.exit();
