// Pin Drop's scoring: knowing the town has to beat any trick, and obscure chain locations have to pay.
process.env.GEO_DIR = process.env.GEO_DIR || require('./helpers').MAP_DIR;
const { assert } = require('./helpers'),
  maps = require('../geo'),
  geo = maps.open({ key: maps.latest() }),
  { games } = require('../games'),
  pin = games.pin,
  { pointsFor, shareLocations } = pin._;
const MILE = 1609.34;
assert.equal(pointsFor(20, 4, 1), 1000);
assert.equal(pointsFor(2 * MILE, 4, 1), 0, 'far away still scores');
for (let m = 0, last = 1001; m < 3 * MILE; m += 50) {
  const p = pointsFor(m, 4, 1);
  assert(p <= last && p >= 0 && p % 10 === 0);
  last = p;
}
assert(pointsFor(0.5 * MILE, 4, 9) < pointsFor(0.5 * MILE, 4, 1), 'chains should fall off faster');

// two people at the busy location, one at the obscure one, and a wild guess nearest the obscure one
const res = {
  a: { pts: 1000, to: [1, 1] },
  b: { pts: 900, to: [1, 1] },
  c: { pts: 800, to: [9, 9] },
  d: { pts: 40, to: [9, 9] },
};
shareLocations(res);
assert.deepEqual([res.a.pts, res.b.pts, res.c.pts, res.d.pts], [710, 640, 800, 40]);
assert(res.a.with === 1 && !res.c.with);

// Whole games on a real map: somebody who always pins the middle, against somebody half a mile off every time.
assert(geo.fresh(), 'run geo-fetch.js first');
const total = { middle: 0, local: 0 },
  GAMES = 60;
let rounds = 0;
const S = { used: {}, prefs: {} };
for (let i = 0; i < GAMES; i++) {
  let now = 0,
    over = false;
  const players = ['middle', 'local'].map(id => ({ id, name: id, color: '#000', score: 0, prefs: { units: 'auto' } })),
    g = { ids: ['middle', 'local'] },
    c = {
      S,
      g,
      players,
      here: players,
      lead: players[0],
      host: players[0],
      geo,
      speed: 1,
      settings: {},
      isOn: () => true,
      byId: id => players.find(p => p.id === id),
      finish: () => (over = true),
    };
  Object.defineProperty(c, 'now', { get: () => now });
  pin.start(c);
  pin.action(c, players[0], { go: 1 });
  let asked = 0;
  while (!over) {
    now += 100000;
    pin.tick(c);
    if (over || g.phase !== 'ask' || asked === g.n) continue;
    asked = g.n;
    rounds++;
    const target = (g.t.pts || g.t.lines)[0],
      off = (0.5 * MILE) / g.unit;
    pin.action(c, players[0], { n: g.n, pin: [0, 0] });
    pin.action(c, players[1], { n: g.n, pin: [target[0] + off * 0.7, target[1] + off * 0.7] });
  }
  for (const p of players) total[p.id] += p.score;
}
const each = id => Math.round(total[id] / rounds);
console.log('points a round: always the middle', each('middle') + ', half a mile off', each('local'));
assert(each('middle') < 160 && each('local') > 2.5 * each('middle'), 'pinning the middle pays too well');
console.log('PASS');
process.exit(0);
