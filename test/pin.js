// Pin Drop's scoring: knowing the town has to beat any trick, and obscure chain locations have to pay.
process.env.GEO_DIR = process.env.GEO_DIR || require('./helpers').MAP_DIR;
const { assert, english } = require('./helpers'),
  fs = require('fs'),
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
const { data } = geo,
  total = { middle: 0, local: 0 },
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
// Days later the map can be gone, in the middle of a game: then the first new choice counts, also if they had chosen before.
{
  const g = { ids: [], phase: 'reveal', deadline: 0, n: 2, opt: { theme: 'all', level: 'normal' }, oldPicks: 1 },
    c = {
      S,
      g,
      players: [],
      here: [],
      now: 1,
      speed: 1,
      geo: { data: null, picks: 0, fresh: () => false, guessNow() {} },
    };
  pin.tick(c);
  assert.equal(g.phase, 'locate');
  c.geo = { data, picks: 1, fresh: () => true, guessNow() {} };
  c.settings = {};
  pin.tick(c);
  assert(g.phase === 'ask' && g.n === 3, 'ignored the choice');
}
// Every kind of place has a text for the TV.
for (const kind of [...require('../geo/map').KINDS, 'street'])
  assert.equal(english(pin._.KINDS[kind]), '(' + kind + ')', 'no text for ' + kind);

// Whole sentences for sharing a branch of a chain.
const ann = { id: 'ann', prefs: { units: 'metric' } },
  told = r =>
    english(
      pin.phone({ g: { phase: 'reveal', res: r ? { ann: { m: 100, pts: 500, ...r } } : {} }, geo, settings: {} }, ann)
    ).note;
assert.deepEqual(
  [told({}), told({ with: 0 }), told({ with: 1 }), told({ with: 2 }), told(null)],
  [
    'You were 100 m away',
    'You were 100 m away',
    'You were 100 m away, but someone else picked that one too',
    'You were 100 m away, but 2 others picked that one too',
    'Look at the TV!',
  ]
);

// What goes wrong with the map services is for the log. The host's phone only gets sentences.
(async () => {
  const BUSY = 'The map service is busy right now. Try again in a minute.',
    json = x => new Response(JSON.stringify(x)),
    realFetch = global.fetch,
    before = fs.readdirSync(maps.dir).length;
  // place, map: what the services answer.
  async function search(place, map) {
    global.fetch = async url => {
      const answer = String(url).includes('interpreter') ? map : place;
      if (answer instanceof Error) throw answer;
      return answer.clone();
    };
    const g = maps.open({});
    await g.search('Somewhere', 4);
    assert.equal(g.state, 'error');
    const message = english(pin.phone({ g: { phase: 'locate' }, geo: g, lead: ann, settings: {} }, ann)).note;
    assert.equal(message, english(g.msg));
    return message;
  }
  const found = json([{ lat: '1.5', lon: '2.5' }]),
    refused = () => new Response('', { status: 429 });
  assert.equal(await search(refused()), BUSY);
  assert.equal(await search(new DOMException('The operation was aborted due to timeout', 'TimeoutError')), BUSY);
  assert.equal(await search(new Response('<html>')), BUSY);
  assert.equal(await search(found, refused()), BUSY);
  assert.equal(await search(found, json({ elements: [], remark: 'runtime error: Query timed out' })), BUSY);
  assert.equal(
    await search(found, json({ elements: [] })),
    'Not enough mapped around there. Try a bigger area.',
    'the sea'
  );
  assert.equal(await search(json([])), 'Couldn’t find that place. Try adding the province, state or country.');
  assert.equal(await search(json([{ lat: 'x', lon: 'y' }])), 'That location made no sense');
  global.fetch = realFetch;
  assert.equal(fs.readdirSync(maps.dir).length, before);
  assert(geo.data === data && geo.fresh(), 'the good map should still be there');
  console.log('PASS');
  process.exit(0);
})().catch(e => {
  console.error(e);
  process.exit(1);
});
