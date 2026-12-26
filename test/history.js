// Head-to-head records, tracked by id through name changes, and what each game notes about pairs.
const { assert } = require('./helpers'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  openHistory = require('../history'),
  { note } = require('../games/lib');
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-history-')), 'history.jsonl'),
  h = openHistory(file, assert.fail),
  as = (id, name, score) => ({ id, name, icon: 'cat', color: '#123456', score });
const c = { g: {} };
note(c, 'know', 'me', 'mom', true);
note(c, 'know', 'me', 'mom', false);
note(c, 'know', 'mom', 'me', true);
note(c, 'fool', 'me', 'mom');
note(c, 'know', 'me', 'me', true);
assert.deepEqual(c.g.pairs, { know: { me: { mom: [1, 1] }, mom: { me: [1, 0] } }, fool: { me: { mom: [1, 0] } } });
h.add('fib', [as('me', 'Al', 500), as('mom', 'Mom', 300), as('tee', 'T', 500)], c.g.pairs);
h.add('maze', [as('me', 'Al', 100), as('mom', 'Queen', 900)]);
h.add('maze', [as('mom', 'Renamed later', 1), as('tee', 'T2', 2)]); // without me
const check = h => {
  const mine = h.of('me');
  assert.deepEqual([mine.played, mine.wins], [2, 1]);
  assert.deepEqual(
    mine.rivals.map(r => [r.name, r.ahead, r.behind, r.tied]),
    [
      ['Queen', 1, 1, 0],
      ['T', 0, 0, 1],
    ],
    'names as I last saw them'
  );
  assert.deepEqual(mine.rivals[0].facts, [
    { label: 'You read their mind', value: '1 of 2' },
    { label: 'They read yours', value: '1 of 1' },
    { label: 'You fell for their fakes', value: '1×' },
  ]);
  assert.deepEqual(h.of('stranger').rivals, []);
};
check(h);
setTimeout(() => {
  fs.appendFileSync(file, '{"at":1,"game":"fi'); // the laptop died mid-write
  check(openHistory(file, assert.fail));
  console.log('PASS');
}, 200);
