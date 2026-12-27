// Browser code the old TV can parse, every game wired up properly, and well-formed questions.
const { assert, ROOT } = require('./helpers'),
  acorn = require('acorn'),
  fs = require('fs'),
  path = require('path');
const css = require('../css'),
  { games } = require('../games'),
  { norm } = require('../games/lib');
const publicFiles = fs.readdirSync(path.join(ROOT, 'public'));
const file = f => fs.readFileSync(path.join(ROOT, 'public', f), 'utf8');
for (const f of publicFiles.filter(f => f.endsWith('.js'))) acorn.parse(file(f), { ecmaVersion: 5 });
// What the browsers get: css.js has put in the values of the variables.
const unknown = [],
  vars = css.read(file('vars.css'), name => unknown.push('vars.css: ' + name)),
  sent = f => css.fill(file(f), vars, name => unknown.push(f + ': ' + name));
for (const f of publicFiles.filter(f => /\.(css|js)$/.test(f)))
  assert(f === 'vars.css' || !/var\(\s*--/.test(sent(f)), f + ' has a variable css.js can’t fill in: ' + unknown);
assert(!unknown.length, 'no such variable: ' + unknown);
for (const f of ['tv.css', 'common.css'])
  assert(
    !/\bgap:|clamp\(|inset:|var\(|grid|aspect-ratio|min\(|calc\((?:[^()]|\([^()]*\))*calc\(/.test(sent(f)),
    f + ' is too modern for the TV'
  );
const written = publicFiles.filter(f => /\.css$/.test(f) && f !== 'vars.css').map(file);
for (const name of vars.keys())
  assert(
    [...written, file('vars.css'), ...publicFiles.filter(f => /\.js$/.test(f)).map(file)].some(t =>
      t.includes('var(' + name + ')')
    ),
    'nothing uses ' + name
  );
// Colors, spacing, corners and letter sizes come from vars.css. A number with a reason of its own is fine: put the reason in a
// comment on the same line. So are em, % and vh, which follow something else.
const RAW_COLOR = /#[\da-f]{3,8}\b|\b(rgb|hsl)a?\(|\b(white|black|red|green|blue|yellow|orange|gr[ae]y|purple|pink)\b/i,
  RAW_SIZE = /[\d.](px|rem|vw)\b/,
  SIZED = /^(margin|padding|border(-\w+)*-radius|font-size|(row-|column-)?gap)/;
const raw = css =>
  css.split('\n').filter(line => {
    const [, name, value] = /^\s*([\w-]+):\s*(.*;.*)$/.exec(line) || [];
    return name && !value.includes('/*') && (RAW_COLOR.test(value) || (SIZED.test(name) && RAW_SIZE.test(value)));
  });
assert.equal(
  raw('a {\n  color: #fff;\n  margin: 0 3px;\n  margin: 3px; /* why */\n  padding: 0 1em;\n  width: 3px;\n}').length,
  2
);
written.forEach(text =>
  assert.deepEqual(raw(text), [], 'use a variable from public/vars.css, or say in a comment on that line why not')
);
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
// No question twice, in any language, and enough in each category that a few evenings in a row don't repeat them.
const labels = require('../games/labels'),
  LANGS = fs.readdirSync(path.join(ROOT, 'games/lang')).filter(l => /^[a-z]{2}$/.test(l));
const blanks = s => (s.match(/____/g) || []).length,
  names = s => (s.match(/\{\w+\}/g) || []).join();
// key: the text that identifies a question. texts: what may be asked, none of it twice. options: the same number in every
// language, all different, and short enough for a phone's button. long: the most letters in a question.
const pools = {
  'trivia-questions': { key: x => x.q, texts: x => [x.q], options: x => [x.a, ...x.wrong], long: 120, button: 32 },
  'mindreader-questions': { key: x => x.q, texts: x => [x.q], options: x => x.opts, long: 90, button: 44 },
  'fib-facts': { key: x => x.q, texts: x => [x.q], options: x => [x.a, ...x.decoys], long: 160, button: 30 },
  'oddone-questions': { key: x => x[0], texts: x => x, long: 90 }, // either of the two can be the one everybody gets
  'comeback-prompts': { key: x => x, texts: x => [x], long: 100 },
  'doodle-prompts': { key: x => x, texts: x => [x], options: x => [x], long: 55, button: 55 },
};
const local = (where, country) => !where.length || where.includes(country),
  spoken = ({ only, not }, lang) => (!only.length || only.includes(lang)) && !not.includes(lang);
for (const [pool, { key, texts, options = () => [], long, button }] of Object.entries(pools)) {
  const items = require('../games/' + pool),
    byKey = new Map(items.map(x => [key(x), x]));
  const fits = (x, q) => {
    for (const t of texts(x)) assert(t === t.trim() && t.length <= long, pool + ' has one too long: ' + t);
    for (const o of options(x)) assert(o && o === o.trim() && o.length <= button, pool + ' has a long answer: ' + o);
    assert(new Set(options(x).map(norm)).size === options(x).length, pool + ' has the same answer twice in ' + q);
  };
  const once = list => {
    const seen = new Set();
    for (const t of list.flatMap(texts)) {
      assert(norm(t) && !seen.has(norm(t)), pool + ' has this twice: ' + t);
      seen.add(norm(t));
    }
  };
  items.forEach(x => fits(x, key(x)));
  once(items);
  for (const lang of LANGS) {
    const theirs = require('../games/lang/' + lang + '/' + pool),
      written = items.filter(x => labels.of(key(x)).only.includes(lang));
    for (const q in theirs) assert(byKey.has(q), pool + ' in ' + lang + ' translates a question that is gone: ' + q);
    for (const [q, x] of byKey) {
      const mine = theirs[q],
        { only } = labels.of(q);
      if (only.length) {
        assert(!mine || only.includes(lang), pool + ' translates a question for one language: ' + q);
        continue;
      }
      assert(mine, pool + ' has no ' + lang + ' for: ' + q);
      assert(texts(mine).length === texts(x).length && options(mine).length === options(x).length, lang + ': ' + q);
      texts(x).forEach((t, i) => {
        assert(blanks(t) === blanks(texts(mine)[i]), 'A blank got lost in ' + lang + ': ' + q);
        assert(
          names(t).includes('{P}') === names(texts(mine)[i]).includes('{P}'),
          '{P} got lost in ' + lang + ': ' + q
        );
      });
      for (const t of [...texts(mine), ...options(mine)]) assert(/^(\{P\},?)*$/.test(names(t)), 'What is this? ' + t);
      fits(mine, q);
      // One phone can show the truth in one language while another shows a decoy in the other.
      if (x.decoys) {
        const truths = [x, mine].flatMap(f => [f.a, ...f.alts].map(norm));
        for (const d of [...x.decoys, ...mine.decoys])
          assert(!truths.includes(norm(d)), 'A true decoy: ' + d + ', ' + q);
      }
    }
    once([...Object.values(theirs), ...written]);
  }
  // A family from either country has plenty to play in every category, and about as much as the other.
  const depth = (country, lang) => {
    const n = {};
    for (const x of items) {
      const l = labels.of(key(x));
      n[x.cat || 'all'] = (n[x.cat || 'all'] || 0) + (local(l.where, country) && spoken(l, lang) ? 1 : 0);
    }
    return n;
  };
  const us = depth('US', 'en'),
    ph = depth('PH', 'tl');
  for (const cat in us) {
    assert(
      Math.min(us[cat], ph[cat]) >= 25,
      pool + ' has only ' + us[cat] + ' (US) and ' + ph[cat] + ' (PH) in ' + cat
    );
    assert(
      ph[cat] >= us[cat] * 0.9 && us[cat] >= ph[cat] * 0.8,
      pool + ' is lopsided: ' + us[cat] + ' (US), ' + ph[cat] + ' (PH) in ' + cat
    );
  }
}
console.log('PASS');
