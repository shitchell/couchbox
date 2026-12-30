// Browser code the old TV can parse, every game wired up properly, and well-formed questions.
const { assert, homeOf, ROOT } = require('./helpers'),
  acorn = require('acorn'),
  fs = require('fs'),
  path = require('path');
const css = require('../css'),
  { games } = require('../games'),
  { DEFAULTS } = require('../games/every-game'),
  { norm } = require('../games/lib'),
  { POOLS, choices, misfit, questions } = require('../games/pools'),
  { gamesIn } = require('../loader'),
  brains = require('../bots/brains');
const publicFiles = fs.readdirSync(path.join(ROOT, 'public'));
const file = f => fs.readFileSync(path.join(ROOT, 'public', f), 'utf8');
for (const f of publicFiles.filter(f => f.endsWith('.js'))) acorn.parse(file(f), { ecmaVersion: 5 });
// The same for scripts in packs. What they do on a page is up to test/ui.js and looks.js.
const packs = fs.readdirSync(path.join(ROOT, 'packs')),
  packFiles = packs.flatMap(p => gamesIn(path.join(ROOT, 'packs', p, 'public'))),
  packStyles = packs
    .map(p => path.join(ROOT, 'packs', p, 'public'))
    .filter(d => fs.existsSync(d))
    .flatMap(d => fs.readdirSync(d).map(f => path.join(d, f)))
    .filter(f => f.endsWith('.css'));
for (const f of packFiles) acorn.parse(fs.readFileSync(f, 'utf8'), { ecmaVersion: 5 });
// What the browsers get: css.js has put in the values of the variables.
const unknown = [],
  vars = css.read(file('vars.css'), name => unknown.push('vars.css: ' + name)),
  sent = f => css.fill(file(f), vars, name => unknown.push(f + ': ' + name));
const filled = f => css.fill(fs.readFileSync(f, 'utf8'), vars, name => unknown.push(f + ': ' + name));
[...packFiles, ...packStyles].forEach(filled);
for (const f of publicFiles.filter(f => /\.(css|js)$/.test(f)))
  assert(f === 'vars.css' || !/var\(\s*--/.test(sent(f)), f + ' has a variable css.js can’t fill in: ' + unknown);
assert(!unknown.length, 'no such variable: ' + unknown);
for (const f of ['tv.css', 'tv-splash.css', 'tv-look.css', 'common.css'])
  assert(!css.MODERN.test(sent(f)), f + ' is too modern for the TV');
for (const f of packStyles.filter(f => !path.basename(f).startsWith('play')))
  assert(!css.MODERN.test(filled(f)), f + ' is too modern for the TV');
const written = [
  ...publicFiles.filter(f => /\.css$/.test(f) && f !== 'vars.css').map(file),
  ...packStyles.map(f => fs.readFileSync(f, 'utf8')),
];
for (const name of vars.keys())
  assert(
    [
      ...written,
      file('vars.css'),
      ...publicFiles.filter(f => /\.js$/.test(f)).map(file),
      ...packFiles.map(f => fs.readFileSync(f, 'utf8')),
    ].some(t => t.includes('var(' + name + ')')),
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
const missing = []; // what a new game still needs, all of it at once
for (const [id, g] of Object.entries(games)) {
  for (const part of ['name', 'color', 'blurb', 'rules', 'start', 'tick', 'action', 'tv', 'phone'])
    assert(g[part] != null && g[part] !== DEFAULTS[part], id + ' has no ' + part);
  if (!g.icon && !new RegExp('^\\s*' + id + ':', 'm').test(file('icons.js'))) missing.push(id + ' has no icon');
  // Or the room couldn't tell who has seen its questions.
  const code = fs.readFileSync(path.join(homeOf(id), 'games', id + '.js'), 'utf8');
  if (/\b(pick|fromTopics?)\(/.test(code))
    assert(g.showing !== DEFAULTS.showing, id + ' picks questions but has no showing(c, p)');
}
for (const id of brains.flatMap(b => b.games)) assert(games[id], 'a brain for a game that doesn’t exist: ' + id);
// The tables that list every game, by the names in their first column.
for (const [doc, heading] of [
  ['README.md', '| Game | Players |'],
  ['docs/GLOSSARY.md', '| Game type | A round is |'],
]) {
  const text = fs.readFileSync(path.join(ROOT, doc), 'utf8'),
    [table] = text.slice(text.indexOf(heading)).split('\n\n'),
    listed = table
      .split('\n')
      .slice(2)
      .flatMap(row => row.split('|')[1].split(','))
      .map(s => s.trim());
  const names = Object.values(games).map(g => g.name);
  for (const x of names) if (!listed.includes(x)) missing.push(x + ' isn’t in the table of games in ' + doc);
  for (const x of listed) if (!names.includes(x)) missing.push(doc + ' lists a game that isn’t there: ' + x);
  assert(new Set(listed).size === listed.length, doc + ' lists one twice');
}
assert.deepEqual(missing, []);
for (const f of require('../games/fib-facts')) {
  assert(f.q.includes('____'), f.q);
  for (const d of f.decoys) assert(![f.a, ...f.alts].some(x => norm(x) === norm(d)), f.q);
}
for (const q of require('../games/trivia-questions'))
  assert(q.wrong.length === 3 && new Set([q.a, ...q.wrong]).size === 4, q.q);
for (const x of require('../games/oddone-questions')) assert(x.length === 2 && x[0] !== x[1], x);
for (const q of require('../games/mindreader-questions'))
  assert(q.q.includes('{P}') && q.opts.length === 4 && new Set(q.opts).size === 4, q.q);
// The scripts of a page share their names. If two have the same one, the later wins, and the other quietly does something else.
for (const page of ['tv.html', 'play.html']) {
  const owner = {},
    html = fs.readFileSync(path.join(ROOT, 'public', page), 'utf8');
  for (const [, file] of html.matchAll(/<script src="\/([^"]+)"/g)) {
    const { body } = acorn.parse(fs.readFileSync(path.join(ROOT, 'public', file), 'utf8'), { ecmaVersion: 'latest' });
    for (const n of body)
      for (const { id } of n.type === 'FunctionDeclaration' ? [n] : n.declarations || []) {
        assert(!owner[id.name], page + ': ' + id.name + ' is in both ' + owner[id.name] + ' and ' + file);
        owner[id.name] = file;
      }
  }
}

// Everything a phone can show, also what comes with a pack, has somebody who can answer it, or no bot and no test would ever get past it.
{
  const NOBODY = {
      art: 'only to look at',
      cards: 'the menu: bots/brains/room.js votes',
      more: 'opens something on the phone itself',
      picks: 'before a game: the host chooses, or leaves it as it is',
      locate: 'where in the world: tests say TOWN',
      silly: 'for small children, and nothing waits for it',
    },
    rows = [];
  const scripts = [...publicFiles.map(f => path.join(ROOT, 'public', f)), ...packFiles];
  for (const f of scripts.filter(f => /^play.*\.js$/.test(path.basename(f))))
    for (const { expression: e } of acorn.parse(fs.readFileSync(f, 'utf8'), { ecmaVersion: 5 }).body)
      if (e && e.type === 'AssignmentExpression' && e.left.object && e.left.object.name === 'CONTROLS')
        rows.push(e.left.property.name);
  for (const { answers } of Object.values(games))
    for (const k in answers) if (!answers[k]) NOBODY[k] = 'its game says so';
  assert.deepEqual(
    rows.sort(),
    [...require('../bots/random').CONTROLS, ...Object.keys(NOBODY)].sort(),
    'CONTROLS in public/play*.js, and ANSWERS and THUMBS in bots/random.js, or answers in a game of the pack'
  );
}

// No question twice, in any language, and enough in each category that a few evenings in a row don't repeat them.
const labels = require('../games/labels'),
  LANGS = fs.readdirSync(path.join(ROOT, 'games/lang')).filter(l => /^[a-z]{2}$/.test(l));
const blanks = s => (s.match(/____/g) || []).length,
  names = s => (s.match(/\{\w+\}/g) || []).join();
const local = (where, country) => !where.length || where.includes(country),
  spoken = ({ only, not }, lang) => (!only.length || only.includes(lang)) && !not.includes(lang);
assert.deepEqual(labels.wrong, [], 'labels nobody can read');
for (const [name, { file: pool, key }] of Object.entries(POOLS)) {
  const texts = x => questions(name, x), // what may be asked, none of it twice
    options = x => choices(name, x), // the same number in every language, and all different
    items = require('../games/' + pool),
    byKey = new Map(items.map(x => [key(x), x]));
  const fits = (x, q) => assert.equal(misfit(name, x), null, pool + ': ' + q);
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
    const file = path.join(ROOT, 'games/lang', lang, pool + '.js');
    // A new language can start with some of the pools. Taglish has them all.
    if (lang !== 'tl' && !fs.existsSync(file)) continue;
    const theirs = require(file),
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
  // The rating never gives way (fitting() in games/items.js), so it may only ever take a few from children. And nothing above PG-13
  // belongs in this repository.
  const total = {},
    left = {}, // at PG, which is where every room starts
    tiny = {}; // for small ones
  for (const x of items) {
    const cat = x.cat || 'all';
    total[cat] = (total[cat] || 0) + 1;
    left[cat] = (left[cat] || 0) + labels.within(labels.of(key(x)), 'PG');
    tiny[cat] = (tiny[cat] || 0) + labels.within(labels.of(key(x)), 'G');
  }
  for (const x of items) assert(labels.within(labels.of(key(x)), 'PG-13'), pool + ' has one for adults: ' + key(x));
  for (const cat in total)
    assert(tiny[cat] >= total[cat] * 0.85, pool + ' has only ' + tiny[cat] + ' for small children in ' + cat);
  for (const cat in total)
    assert(left[cat] >= total[cat] * 0.9, pool + ' has only ' + left[cat] + ' for kids in ' + cat);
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
