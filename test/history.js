// Head-to-head records, tracked by id through name changes, and what each game notes about pairs.
global.T = (text, values) => text.replace(/\{(\w+)\}/g, (_, k) => values[k]); // as in public/common.js, in English
const { assert } = require('./helpers'),
  summarize = require('../public/history'),
  { note } = require('../games/lib');
const as = (id, name, score) => ({ id, name, icon: 'cat', color: '#123456', score }),
  c = { g: {} };
note(c, 'know', 'me', 'mom', true);
note(c, 'know', 'me', 'mom', false);
note(c, 'know', 'mom', 'me', true);
note(c, 'fool', 'me', 'mom');
note(c, 'know', 'me', 'me', true);
assert.deepEqual(c.g.pairs, { know: { me: { mom: [1, 1] }, mom: { me: [1, 0] } }, fool: { me: { mom: [1, 0] } } });
const fib = [as('me', 'Al', 500), as('mom', 'Mom', 300), as('tee', 'T', 500)],
  games = [
    { at: 1, game: 'fib', title: 'Fib Factory', players: fib, pairs: c.g.pairs },
    { at: 2, game: 'maze', title: 'Lights Out', players: [as('me', 'Al', 100), as('mom', 'Queen', 900)] },
    { at: 3, game: 'maze', title: 'Lights Out', players: [as('mom', 'Renamed later', 1), as('tee', 'T2', 2)] }, // without me
  ],
  mine = summarize(games, 'me'),
  rivals = mine.rivals.map(r => [r.name, r.ahead, r.behind, r.tied].join(' '));
assert.deepEqual([mine.played, mine.wins], [2, 1]);
assert.deepEqual(rivals, ['Queen 1 1 0', 'T 0 0 1'], 'names as I last saw them');
assert.deepEqual(
  mine.rivals[0].facts.map(f => f.label + ': ' + f.value),
  ['You read their mind: 1 of 2', 'They read yours: 1 of 1', 'You fell for their fakes: 1×']
);
assert.deepEqual(mine.byGame.map(g => g.title).sort(), ['Fib Factory', 'Lights Out']);
assert.deepEqual(summarize(games, 'stranger').rivals, []);
console.log('PASS');
