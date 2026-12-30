// Every distance goes through games/units.js: each phone in its own units, and the TV in the host's or its own.
const { assert, english, ROOT } = require('./helpers'),
  fs = require('fs'),
  path = require('path'),
  { distance, radius } = require('../games/units'),
  settings = require('../games/settings');
const { isMetric } = require('../games/units'),
  pin = require('../games/pin');
const who = (units, more = {}) => ({ id: 'p', name: 'Nn', score: 0, ...more, prefs: { units, from: more.from || [] } }),
  c = (metric, host = who('auto'), tvUnits = 'host') => ({
    settings: { tvUnits },
    host,
    geo: { data: metric === null ? null : { metric } },
  });
assert.equal(distance(c(false), who('auto'), 1609.344), '1.0 mi');
assert.equal(distance(c(true), who('auto'), 1609.344), '1.6 km');
assert.equal(distance(c(true), who('imperial'), 1609.344), '1.0 mi', 'miles in Manila');
assert.equal(distance(c(false), who('metric'), 100), '100 m');
assert.equal(distance(c(false), who('imperial'), 100), '330 ft');
assert.equal(distance(c(true, who('imperial')), 'tv', 5000), '3.1 mi', 'the TV follows the host');
assert.equal(distance(c(true, who('imperial'), 'metric'), 'tv', 5000), '5.0 km', 'unless told otherwise');
assert.equal(distance(c(true, null), 'tv', 5000), '5.0 km');
assert.equal(radius(c(null), who('auto'), 4), '4 mi');
assert.equal(radius(c(null), who('auto', { guess: 'PH' }), 4), '6 km');
assert.equal(radius(c(null), who('metric'), 8), '13 km');

// Who gets kilometers: [their setting, what we know about them, is the map in a metric country (null: no map), kilometers?]
// Each group has what decides it, against everything that comes later.
const US = { guess: 'US', region: 'US', place: ['US'] },
  PH = { guess: 'PH', region: 'PH', place: ['PH'] };
for (const [units, person, map, metric] of [
  ['metric', { ...US, from: ['US'] }, false, true], // their choice
  ['imperial', { ...PH, from: ['PH'] }, true, false],
  ['auto', { ...US, from: ['PH'] }, false, true], // where they say they're from
  ['auto', { ...PH, from: ['US', 'GB'] }, true, false],
  ['auto', { ...US, from: ['PH', 'CA'] }, false, true],
  ['auto', { ...US, from: ['US', 'PH'] }, true, true], // ...if that settles it: otherwise the map
  ['auto', { ...PH, from: ['US', 'PH'] }, false, false],
  ['auto', US, true, true], // the map
  ['auto', PH, false, false],
  ['auto', { ...US, place: ['PH'] }, null, true], // where the host says they're from
  ['auto', { ...PH, place: ['US'] }, null, false],
  ['auto', { ...PH, place: ['US', 'CA'] }, null, true], // ...or the guess
  ['auto', { guess: 'PH', region: 'US' }, null, true],
  ['auto', { guess: 'US', region: 'PH' }, null, false],
  ['auto', { region: 'PH' }, null, true],
  ['auto', { from: ['US', 'PH'] }, null, false], // no idea
  ['auto', {}, null, false],
]) {
  const p = who(units, person),
    what = JSON.stringify([units, person, map]);
  assert.equal(isMetric(c(map), p), metric, 'phone ' + what);
  assert.equal(isMetric(c(map, p), 'tv'), metric, 'the TV, like the host ' + what);
  assert.equal(isMetric(c(map, p, 'metric'), 'tv'), true, 'TV set to km ' + what);
  assert.equal(isMetric(c(map, p, 'imperial'), 'tv'), false, 'TV set to miles ' + what);
}
assert.equal(isMetric(c(null, null), 'tv'), false);

// Every Pin Drop screen, in every phase, shows distances in one unit: the viewer's.
const MI = /\b(mi|ft|miles?|feet)\b/i,
  KM = /\b(km|m|kilometers?|meters?)\b/i,
  shown = { phone: 0, tv: 0 };
for (const units of ['auto', 'imperial', 'metric'])
  for (const tvUnits of ['host', 'imperial', 'metric'])
    for (const person of [{}, { from: ['US'] }, { from: ['PH'] }, { from: ['US', 'PH'] }, { guess: 'PH' }])
      for (const map of [null, true, false])
        for (const phase of ['setup', 'locate', 'loading', 'ask', 'reveal', 'scores'])
          for (const meters of [40, 5000]) {
            const p = who(units, person),
              world = c(map, p, tvUnits),
              data = world.geo.data && { ...world.geo.data, name: 'Town', photosDone: false };
            Object.assign(world, {
              S: { gameId: 'pin' },
              players: [p],
              here: [p],
              lead: p,
              isOn: () => true,
              geo: { data, state: 'none', msg: '', guess: { name: 'Town' }, fresh: () => !!data },
              g: {
                phase,
                n: 1,
                opt: { theme: 'all', level: 'normal' },
                t: { kind: 'park', name: 'Town Park', pts: [[0, 0]] },
                pins: phase === 'reveal' ? { p: [1, 1] } : {},
                res: { p: { m: meters, pts: 10, to: [0, 0], with: 0 } },
              },
            });
            for (const [screen, view, viewer] of [
              ['phone', pin.phone(world, p), p],
              ['tv', pin.tv(world), 'tv'],
            ]) {
              const text = JSON.stringify(english(view)).replace(/"\w+":/g, ''), // without the names of fields
                [right, wrong] = isMetric(world, viewer) ? [KM, MI] : [MI, KM];
              assert(!wrong.test(text), screen + ' in ' + phase + ' has the wrong unit: ' + text);
              if (phase === 'reveal' || (phase === 'locate' && screen === 'phone')) {
                assert(right.test(text), screen + ' in ' + phase + ' lacks a distance: ' + text);
                shown[screen]++;
              }
            }
          }
assert(shown.phone > 500 && shown.tv > 250);
const { ROOM, MINE, check, defaults } = settings;
assert.equal(defaults(MINE).units, 'auto');
assert.equal(defaults(ROOM).tvUnits, 'host');
for (const [id, v] of [
  ['units', '__proto__'],
  ['units', true],
  ['horns', true],
  ['nope', 1],
  [undefined, 1],
])
  assert.equal(check(MINE, id, v), undefined);
assert.equal(check(ROOM, 'horns', 'yes'), undefined);
assert.equal(check(ROOM, 'horns', false), false);
// nobody formats distances on the side
for (const dir of ['games', 'public'])
  for (const f of fs
    .readdirSync(path.join(ROOT, dir))
    .filter(f => f.endsWith('.js') && f !== 'units.js' && !/questions|facts|prompts/.test(f)))
    assert(
      !/['"`] ?(km|mi|ft|m)['"`]/.test(fs.readFileSync(path.join(ROOT, dir, f), 'utf8')),
      f + ' formats a distance itself'
    );
console.log('PASS');
