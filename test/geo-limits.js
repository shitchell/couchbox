// How we treat the free services behind Pin Drop, with a stand-in for all of them: never too fast, never too much for one network,
// no whole addresses, and only so much kept in memory.
const { assert, english, run } = require('./helpers'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const dir = (process.env.GEO_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-geo-limits-')));
delete process.env.IP_LOOKUP; // the addresses of the real services, but nothing gets there
const DAY = 864e5,
  BIG = 8,
  // Areas from an earlier run, 4 MB each, the last one from before yesterday.
  area = i => ({
    version: 4,
    id: 'big' + i,
    key: i + ' 0 4',
    at: Date.now() - (i === BIG - 1 ? 2 * DAY : 1000 * i),
    name: 'Town ' + i,
    metric: true,
    miles: 4,
    unit: 1,
    streets: [{ name: 'Street ' + i, cls: 0, lines: [Array(2e6).fill(1)] }],
    pois: [],
    photos: [],
    photosDone: true,
  });
for (let i = 0; i < BIG; i++) fs.writeFileSync(path.join(dir, 'area-big' + i + '.json'), JSON.stringify(area(i)));
fs.writeFileSync(path.join(dir, 'area-bad.json'), '{"version":4,');

// A connection to the other side of the world, or from a slow line, takes longer than the 250 ms Node gives each address.
require('../geo/web');
const patience = require('net').getDefaultAutoSelectFamilyAttemptTimeout();
assert(patience >= 2000 && patience <= 3000, 'each address gets ' + patience + ' ms to connect'); // see geo/web.js

const asked = [];
let answer = () => ({});
global.fetch = async (url, { headers, body }) => {
  const u = new URL(url);
  asked.push({
    at: performance.now(),
    host: u.host,
    path: u.pathname,
    agent: headers['User-Agent'],
    q: u.searchParams.get('q'),
  });
  return new Response(JSON.stringify(answer(u, body)));
};
const real = console.log;
console.log = () => {}; // it tells what it fetches
const maps = require('../geo');
console.log = real;
const nominatim = () => asked.filter(a => a.host === 'nominatim.openstreetmap.org');
// Enough of a town to play in, in the middle of what's asked for.
const town = body => {
  const [south, west, north, east] = body
    .get('data')
    .match(/bbox:([^\]]+)/)[1]
    .split(',')
    .map(Number);
  return Array.from({ length: 30 }, (_, i) => ({
    type: 'node',
    lat: (south + north) / 2 + 0.001 * i,
    lon: (west + east) / 2,
    tags: { amenity: 'cafe', name: 'Cafe number ' + 'abcdefghijklmnopqrstuvwxyzABCD'[i] },
  }));
};

run(async cleanup => {
  cleanup.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  console.log = () => {};
  cleanup.push(() => (console.log = real));

  // ---- memory: a few lines about every area of today, and the lists of the ones used lately
  assert(fs.existsSync(path.join(dir, 'area-bad.json.damaged')), 'a damaged one is gone');
  assert(!fs.existsSync(path.join(dir, 'area-big7.json')) && maps.open({ key: '7 0 4' }).data === null);
  const all = Array.from({ length: BIG - 1 }, (_, i) => maps.open({ key: i + ' 0 4' }));
  for (const g of all) assert(g.fresh() && g.data.streets.length === 1);
  all[3].data.streets; // used again, so it's not the next to go
  for (let i = 0; i < BIG - 1; i++) fs.rmSync(path.join(dir, 'area-big' + i + '.json'));
  const kept = all.map((g, i) => (g.data.streets.length ? i : null)).filter(i => i !== null);
  assert.deepEqual(kept, [3, 5, 6], 'in memory');
  assert(all.every((g, i) => g.data.name === 'Town ' + i));

  // ---- Nominatim: everybody in one line, at least a second apart, and it's told who we are
  const places = [];
  answer = u => (u.pathname === '/search' ? [] : {});
  const at = net => {
    const g = maps.open({});
    places.push(g);
    return g.search('Nowhere ' + places.length, 4, net);
  };
  await Promise.all(['203.0.113.1', '203.0.113.2', 'lan'].map(at));
  assert.equal(nominatim().length, 3);
  nominatim().forEach((a, i, l) => assert(!i || a.at - l[i - 1].at > 1000, 'too fast for Nominatim'));
  assert.match(nominatim()[0].agent, /^Couchbox\/[\d.]+ \(\+https:\/\/github\.com\/[\w-]+\/couchbox\)$/);
  // Too many in line: the rest hear that at once.
  const line = Array.from({ length: 30 }, () => at('lan')),
    BUSY = 'The map service is busy right now. Try again in a minute.';
  await Promise.all(line.slice(20));
  assert.deepEqual(new Set(places.slice(23).map(g => english(g.msg))), new Set([BUSY]));
  assert.equal(places[3].state, 'loading');

  // ---- one network of strangers: 10 searches and 5 new maps in 10 minutes, whichever of its IPv6 networks it uses
  const LOTS = 'That’s a lot of places! Wait a few minutes and try again.',
    told = [];
  for (let i = 0; i < 11; i++) {
    await at('2001:db8:7:' + i + '::/64');
    told.push(english(places.at(-1).msg));
  }
  assert.deepEqual(told, [...Array(10).fill(BUSY), LOTS]);
  await at('2001:db8:8:1::/64');
  assert.equal(english(places.at(-1).msg), BUSY, 'somebody else is limited too');

  answer = (u, body) => (u.pathname === '/api/interpreter' ? { elements: town(body) } : {});
  const go = async (lat, net) => {
    const g = maps.open({});
    await g.set(async () => [lat, 0], 4, net);
    return g.state === 'ready' ? 'ready' : english(g.msg);
  };
  // A service that's down isn't their fault.
  const works = answer;
  answer = () => ({ remark: 'too busy' });
  for (let i = 0; i < 6; i++) assert.equal(await go(20 + i, '203.0.113.9'), BUSY);
  answer = works;
  const got = [];
  for (let i = 0; i < 6; i++) got.push(await go(20 + i, '203.0.113.9'));
  assert.deepEqual(got, [...Array(5).fill('ready'), LOTS]);
  assert.equal(await go(20, '203.0.113.9'), 'ready', 'a map that’s here costs nothing');
  assert.equal(await go(25, '203.0.113.10'), 'ready');
  for (let i = 6; i < 14; i++) assert.equal(await go(20 + i, 'lan'), 'ready', 'at home there’s no limit');

  // ---- the guess at the town: asked about the block around a network, once, and never about somebody's own address
  answer = () => ({ city: 'Testville', region: 'Nowhere', latitude: 1, longitude: 2 });
  asked.length = 0;
  for (const net of ['203.0.113.77', '203.0.113.78', '2001:db8:1:6a0::/64', 'lan', '100.64.0.1']) {
    const g = maps.open({}, () => net);
    await g.guessNow();
    assert.equal(g.guess && g.guess.name, net === '100.64.0.1' ? null : 'Testville, Nowhere', net);
  }
  assert.deepEqual(
    asked.filter(a => /geojs/.test(a.host)).map(a => a.path),
    ['/v1/ip/geo/203.0.113.0.json', '/v1/ip/geo/2001:db8:1::.json', '/v1/ip/geo.json']
  );
}, 50);
