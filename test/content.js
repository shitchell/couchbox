// Browser code the old TV can parse, every game wired up properly, and well-formed questions.
const { assert, ROOT } = require('./helpers'),
  acorn = require('acorn'),
  fs = require('fs'),
  path = require('path');
const { games } = require('../games'),
  { norm } = require('../games/lib');
const file = f => fs.readFileSync(path.join(ROOT, 'public', f), 'utf8');
for (const f of fs.readdirSync(path.join(ROOT, 'public')).filter(f => f.endsWith('.js')))
  acorn.parse(file(f), { ecmaVersion: 5 });
for (const f of ['tv.css', 'common.css'])
  assert(!/\bgap:|clamp\(|inset:|var\(|grid|aspect-ratio|min\(/.test(file(f)), f + ' is too modern for the TV');
for (const [id, g] of Object.entries(games)) {
  for (const part of ['name', 'min', 'color', 'blurb', 'rules', 'start', 'tick', 'action', 'tv', 'phone'])
    assert(g[part] != null, id + ' has no ' + part);
  assert(new RegExp('^\\s*' + id + ':', 'm').test(file('icons.js')), id + ' has no icon');
  // Or the room couldn't tell who has seen its questions.
  const code = fs.readFileSync(path.join(ROOT, 'games', id + '.js'), 'utf8');
  if (/\b(pick|fromTopic)\(/.test(code)) assert(g.showing, id + ' picks questions but has no showing(c, p)');
}
for (const f of require('../games/fib-facts')) {
  assert(f.q.includes('____'), f.q);
  for (const d of f.decoys) assert(![f.a, ...f.alts].some(x => norm(x) === norm(d)), f.q);
}
for (const q of require('../games/trivia-questions'))
  assert(q.wrong.length === 3 && new Set([q.a, ...q.wrong]).size === 4, q.q);
for (const x of require('../games/oddone-questions')) assert(x.length === 2 && x[0] !== x[1], x);
for (const q of require('../games/mindreader-questions'))
  assert(q.q.includes('{P}') && q.opts.length === 4 && new Set(q.opts).size === 4, q.q);
// No question twice, and enough in each category that a few evenings in a row don't repeat them.
const banks = {
  'trivia-questions': x => [x.q],
  'mindreader-questions': x => [x.q],
  'comeback-prompts': x => [x],
  'doodle-prompts': x => [x],
  'fib-facts': x => [x.q],
  'oddone-questions': x => x, // either of the two can be the one everybody gets
};
for (const [bank, questions] of Object.entries(banks)) {
  const seen = new Set(),
    depth = {};
  for (const x of require('../games/' + bank)) {
    for (const q of questions(x)) {
      assert(norm(q) && !seen.has(norm(q)), bank + ' has this twice: ' + q);
      seen.add(norm(q));
    }
    if (x.cat) depth[x.cat] = (depth[x.cat] || 0) + 1;
  }
  for (const cat in depth) assert(depth[cat] >= 25, bank + ' has only ' + depth[cat] + ' in ' + cat);
}
console.log('PASS');
