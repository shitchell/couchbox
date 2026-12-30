// Labels on questions: read from the pool, stripped from the text, and mistakes caught.
const { assert } = require('./helpers'),
  labels = require('../games/labels');
const pool = labels.lines(
  'cat|Plain?|a\ncat|Local?|a [US PH]\ncat|Pun?|a [only en]\ncat|Both?|a [PH; not en]',
  l => l.split('|'),
  x => x[1]
);
assert.deepEqual(
  pool.map(x => x[2]),
  ['a', 'a', 'a', 'a'],
  'the label stayed in the text'
);
assert.deepEqual(labels.of('Plain?'), { where: [], only: [], not: [], rating: 'G' });
assert.deepEqual(labels.of('Local?').where, ['US', 'PH']);
assert.deepEqual(labels.of('Pun?').only, ['en']);
assert.deepEqual(labels.of('Both?'), { where: ['PH'], only: [], not: ['en'], rating: 'G' });
labels.lines('Hush? [PG-13]\nBoth of them? [US; not tl; R]');
assert.deepEqual(labels.of('Hush?'), { where: [], only: [], not: [], rating: 'PG-13' });
assert.deepEqual(labels.of('Both of them?'), { where: ['US'], only: [], not: ['tl'], rating: 'R' });
for (const bad of [
  'USA',
  'us',
  'only EN',
  'only',
  'US,PH',
  'kids',
  'only kids',
  'not kids',
  'PG13',
  'pg',
  'PG-13 US',
  'only R',
  'PG; R',
])
  assert.throws(() => labels.lines('x [' + bad + ']'), /Not a label/, bad);
console.log('PASS');
