// Hay Hop's rules: jumping in time, too early, too late and much too late, tumbling, getting faster and slower again, hammering, and
// that whoever presses at random, or never, or from far away, has fun too.
const { assert, english } = require('./helpers'),
  { games } = require('../games'),
  hop = games.hop,
  { ROUNDS, SECS, SPEED, EARLY, LATE, WIDE, TUMBLE, POINTS, LEVELS, step, next, height } = hop._;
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
      g: { ids: [], phase: 'intro', deadline: 0 },
      now: 1,
      players,
      here: players.slice(),
      speed: 1,
      settings: {},
      isOn: () => true,
    };
  c.byId = id => players.find(p => p.id === id);
  c.finish = () => (c.over = true);
  hop.start(c);
  hop.tick(c);
  c.now = c.g.deadline;
  hop.tick(c);
  assert.equal(c.g.phase, 'play');
  return c;
}
const me = (c, i = 0) => c.g.v['p' + i],
  press = (c, i = 0) => hop.input(c, c.players[i], { tap: 1 }),
  heard = c => c.g.happened.splice(0).map(e => e[0]),
  go = (c, secs) => {
    for (let t = 0; t < secs - 1e-6; t += DT) step(c, DT);
  };
// One bale, touched in so many seconds, and nothing else near.
function bale(secs, gold = false, level = 0) {
  const c = world(),
    b = me(c);
  b.level = level;
  b.v = SPEED[0] + ((SPEED[1] - SPEED[0]) * level) / LEVELS;
  b.bales = [
    { n: 100, x: b.at + WIDE / 2 + b.v * secs, gold },
    { n: 101, x: b.at + 6000, gold: false },
  ];
  return c;
}

// ---- in time, a good bit early, and just too late: all of them clear it, and the tractor is above it when it gets there
for (const level of [0, LEVELS])
  for (const when of [0.2, EARLY[level ? 1 : 0] - 0.05, 0.02, -(LATE[level ? 1 : 0] - 0.05)]) {
    const c = bale(Math.max(when, 0), false, level);
    if (when < 0) go(c, -when);
    press(c);
    assert(me(c).bales[0].ok, 'level ' + level + ', pressed ' + when + ' before it');
    let lowest = 1e9;
    for (let t = 0; t < 2.2; t += DT) {
      step(c, DT);
      const b = me(c),
        x = b.bales.find(x => x.n === 100);
      if (when > 0.1 && x && Math.abs(x.x - b.at) < WIDE * 0.42) lowest = Math.min(lowest, height(c.g, b));
    }
    if (when > 0.1) assert(lowest > 14, 'goes through the bale, at ' + lowest);
    assert.equal(c.players[0].score, POINTS.clear);
    assert.deepEqual(heard(c), ['hop', 'clear']);
  }
// ---- much too early is only a hop, and there's time for another
{
  const c = bale(1.8);
  press(c);
  go(c, 1.3);
  press(c);
  go(c, 1.5);
  assert.deepEqual(heard(c), ['hop', 'hop', 'clear']);
}
// ---- a press just before landing jumps again on landing
{
  const c = bale(1.3);
  press(c);
  go(c, 0.7);
  press(c);
  go(c, 1.6);
  assert.deepEqual(heard(c), ['hop', 'hop', 'clear']);
}
// ---- into it: a tumble, a few points for the show, and on we go. A press right after it still saves the day: no tumble then
{
  const c = bale(0.1);
  go(c, 0.6);
  assert(me(c).down > c.g.t);
  assert.equal(c.players[0].score, POINTS.tumble);
  press(c);
  assert(me(c).down > c.g.t, 'too late to save');
  go(c, TUMBLE + 0.5);
  assert(me(c).v > SPEED[0] * 0.8, 'it doesn’t get going again');
  assert.deepEqual(heard(c), ['tumble']);
  const d = bale(0.1);
  go(d, 0.36);
  assert(me(d).down > d.g.t);
  press(d);
  go(d, 1.5);
  assert.deepEqual(heard(d), ['tumble', 'hop', 'clear']);
  assert.equal(d.players[0].score, POINTS.clear);
  assert.equal(d.g.tumbles, 0);
}
// ---- golden bales, more for several in a row, and faster only for who does well
{
  const c = bale(0.2, true);
  press(c);
  go(c, 1);
  assert.equal(c.players[0].score, POINTS.gold);
  for (let i = 0; i < 25; i++) {
    const b = me(c);
    b.bales = [{ n: 200 + i, x: b.at + WIDE / 2 + b.v * 0.2, gold: false }];
    press(c);
    go(c, 1);
  }
  assert.equal(me(c).level, LEVELS);
  const before = c.players[0].score;
  me(c).bales = [{ n: 300, x: me(c).at + WIDE / 2 + 20, gold: false }];
  press(c);
  go(c, 1);
  assert.equal(c.players[0].score - before, POINTS.clear + POINTS.more * POINTS.most);
  me(c).bales = [{ n: 301, x: me(c).at + 50, gold: false }];
  go(c, 0.5);
  assert(me(c).level < LEVELS && me(c).row === 0);
}
// ---- what else a phone can send
{
  const c = world();
  for (const m of [{}, null, { x: 0, y: 0 }, { d: 1 }]) hop.input(c, c.players[0], m);
  hop.input(c, { id: 'nobody' }, { tap: 1 });
  assert.deepEqual(heard(c), []);
}
// ---- whole games. far: seconds until what somebody sees has come back as a press
function ride(presses, far = 0) {
  const c = world(),
    late = [],
    n = { clear: 0, gold: 0, tumble: 0, hop: 0 };
  let t = 0;
  for (; c.g.phase === 'play'; t += DT) {
    if (presses(c, t)) late.push(t + far);
    if (late.length && late[0] <= t + 1e-9) {
      late.shift();
      press(c);
    }
    hop.frame(c, DT).e?.forEach(e => n[e[0]]++);
    if (t >= SECS) break;
  }
  return { cleared: n.clear + n.gold, tumbles: c.g.tumbles, score: c.players[0].score, level: me(c).level };
}
const average = (what, N = 30) => {
  const all = Array.from({ length: N }, what);
  return Object.fromEntries(Object.keys(all[0]).map(k => [k, all.reduce((s, x) => s + x[k], 0) / N]));
};
const atRandom = (least, most) => {
  let at = 0;
  return (c, t) => t > at && !!(at = t + least + Math.random() * (most - least));
};
const inTime = () => {
  let done;
  return c => {
    const b = me(c),
      x = next(b);
    if (!x || x.n === done || c.g.t < b.down || c.g.t < b.over) return false;
    if ((x.x - WIDE / 2 - b.at) / b.v > 0.2) return false;
    done = x.n;
    return true;
  };
};
const child = average(() => ride(atRandom(1, 3))),
  never = average(() => ride(() => false)),
  hammer = average(() => ride(atRandom(0.1, 0.2))),
  good = average(() => ride(inTime())),
  far = average(() => ride(inTime(), 0.28));
console.log({ child, never, hammer, good, far });
assert(child.cleared > 4 && child.level < 5, 'at random: ' + JSON.stringify(child));
assert(never.score > 100, 'who never presses gets points too');
assert(hammer.cleared > 8 && hammer.score < good.score / 2, 'hammering is as good as playing');
assert(good.cleared > 12 && good.tumbles < 1);
assert(far.cleared > good.cleared * 0.75, 'from far away: ' + JSON.stringify(far));

// ---- the end
{
  const c = world(2);
  c.now = c.g.deadline;
  hop.tick(c);
  assert.equal(english(hop.tv(c)).hop.cheer, 'What a ride!');
  assert(hop.phone(c, c.players[0]).tap);
  hop.frame(c, DT);
  c.now = c.g.deadline;
  hop.tick(c);
  assert.equal(english(hop.tv(c)).title, '0 jumps and 0 somersaults!');
  for (let i = 0; !c.over; i++) {
    assert(i < 20);
    c.now = c.g.deadline;
    hop.tick(c);
  }
  assert.equal(c.g.n, ROUNDS);
}
console.log('PASS');
