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
console.log('PASS');
