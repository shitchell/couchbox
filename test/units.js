// Every distance goes through games/units.js: each phone in its own units, and the TV in the host's or its own.
const { assert, ROOT } = require('./helpers'),
  fs = require('fs'),
  path = require('path'),
  { distance, radius } = require('../games/units'),
  settings = require('../games/settings');
const who = units => ({ prefs: { units } }),
  c = (metric, host = who('auto'), tvUnits = 'host') => ({ settings: { tvUnits }, host, geo: { data: { metric } } });
assert.equal(distance(c(false), who('auto'), 1609.344), '1.0 mi');
assert.equal(distance(c(true), who('auto'), 1609.344), '1.6 km');
assert.equal(distance(c(true), who('imperial'), 1609.344), '1.0 mi', 'miles in Manila');
assert.equal(distance(c(false), who('metric'), 100), '100 m');
assert.equal(distance(c(false), who('imperial'), 100), '330 ft');
assert.equal(distance(c(true, who('imperial')), 'tv', 5000), '3.1 mi', 'the TV follows the host');
assert.equal(distance(c(true, who('imperial'), 'metric'), 'tv', 5000), '5.0 km', 'unless told otherwise');
assert.equal(distance(c(true, null), 'tv', 5000), '5.0 km');
assert.equal(radius({ geo: {} }, who('auto'), 4), '4 mi / 6 km');
assert.equal(radius({ geo: {} }, who('metric'), 8), '13 km');
const { ROOM, MINE, check, defaults } = settings;
assert.deepEqual(defaults(MINE), { units: 'auto' });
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
