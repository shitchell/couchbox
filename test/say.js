// Every text people read goes through say() on the server or T() in the pages, and each language has all of them.
// "node test/say.js list" shows what's missing, as JSON, for whoever translates.
const { assert, ROOT } = require('./helpers'),
  acorn = require('acorn'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const say = require('../games/say'),
  { games } = require('../games'),
  problems = [];
const there = f => fs.existsSync(path.join(ROOT, f)),
  js = dir =>
    (there(dir) ? fs.readdirSync(path.join(ROOT, dir)) : []).filter(f => f.endsWith('.js')).map(f => path.join(dir, f));

// ---- collect the texts: {English: where}. name: 'say' or 'T'. They have to be written out, or nobody could find them.
function collect(files, name) {
  const found = {};
  for (const file of files) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8'),
      at = n => file + ':' + src.slice(0, n.start).split('\n').length;
    const read = n => {
      if (n && n.type === 'ConditionalExpression') return [...read(n.consequent), ...read(n.alternate)];
      if (n && n.type === 'Literal' && typeof n.value === 'string') return [n.value];
      problems.push(at(n || { start: 0 }) + ': ' + name + '() needs plain text, not ' + src.slice(n.start, n.end));
      return [];
    };
    (function walk(n) {
      if (!n || typeof n !== 'object') return;
      if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === name) {
        const keys = n.arguments[1] && n.arguments[1].type === 'ObjectExpression' ? n.arguments[1].properties : [],
          given = keys.map(p => p.key && (p.key.name || p.key.value)).sort();
        for (const text of read(n.arguments[0])) {
          found[text] = found[text] || at(n);
          const needs = values(text);
          if (n.arguments.length < 2 ? needs.length : keys.length && needs.some(v => !given.includes(v)))
            problems.push(at(n) + ': no value for one of ' + needs + ' in "' + text + '"');
        }
      }
      for (const k in n) if (k !== 'type') [].concat(n[k]).forEach(walk);
    })(acorn.parse(src, { ecmaVersion: 'latest', allowHashBang: true }));
  }
  return found;
}
const values = text => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]))].sort();
const packs = fs.readdirSync(path.join(ROOT, 'packs')).map(p => 'packs/' + p);
const pools = Object.values(say.POOLS).map(p => p.file),
  server = collect(
    ['room.js', 'rooms.js', ...js('games'), ...js('geo')].filter(
      f => f !== 'games/say.js' && !pools.some(p => f.endsWith(p + '.js'))
    ),
    'say'
  );
for (const p of pools)
  for (const { cat } of require('../games/' + p))
    if (cat) server[cat] = server[cat] || 'a category in games/' + p + '.js';
const pages = collect(
  js('public').filter(f => !/lang-/.test(f)),
  'T'
);

// ---- compare with the translations
function compare(lang, texts, words, file) {
  const missing = {};
  for (const text in texts)
    if (!Object.hasOwn(words, text)) missing[text] = texts[text];
    else if (String(values(words[text])) !== String(values(text)))
      problems.push(file + ': different {values} in "' + text + '" and "' + words[text] + '"');
  for (const text in words)
    if (!Object.hasOwn(texts, text)) problems.push(file + ': nothing says "' + text + '" any more');
  if (Object.keys(missing).length) problems.push(file + ' lacks ' + JSON.stringify(missing, null, 1));
  return missing;
}
// What the lang- files of a page's folder add to WORDS
function wordsOf(dir) {
  const WORDS = Object.fromEntries(Object.keys(say.words).map(l => [l, {}])),
    page = vm.createContext({ WORDS, addWords: (l, words) => Object.assign(WORDS[l], words) });
  for (const f of js(dir).filter(f => /lang-/.test(f)))
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), page);
  return WORDS;
}
const missing = {},
  ourPages = wordsOf('public'),
  ours = lang => require('../games/lang/' + lang);
for (const lang of Object.keys(say.words))
  missing[lang] = {
    server: compare(lang, server, ours(lang), 'games/lang/' + lang + '.js'),
    pages: compare(lang, pages, ourPages[lang], 'public/lang-' + lang + '.js'),
  };
// A pack has the texts of its own games and scripts, but for those that we say too: it shares those translations.
const without = (texts, words) =>
  Object.fromEntries(Object.entries(texts).filter(([text]) => !Object.hasOwn(words, text)));
for (const p of packs) {
  const texts = collect([...js(p + '/games'), ...js(p + '/lib')], 'say'),
    its = collect(js(p + '/public').filter(f => !/lang-/.test(f)), 'T'), // prettier-ignore
    itsPages = wordsOf(p + '/public');
  texts[JSON.parse(fs.readFileSync(path.join(ROOT, p, 'pack.json'), 'utf8')).about] = p + '/pack.json';
  for (const lang of Object.keys(say.words)) {
    const file = p + '/lang/' + lang + '.js';
    missing[lang][p] = {
      server: compare(lang, without(texts, ours(lang)), there(file) ? require('../' + file) : {}, file),
      pages: compare(lang, without(its, ourPages[lang]), itsPages[lang], p + '/public/lang-' + lang + '.js'),
    };
  }
}
if (process.argv[2] === 'list') {
  console.log(JSON.stringify(missing, null, 1));
  process.exit();
}

// ---- both sides offer the same languages, and both pages load them
const common = fs.readFileSync(path.join(ROOT, 'public/common.js'), 'utf8');
assert.deepEqual(vm.runInNewContext('(' + /LANGUAGES = (\{.*?\})/.exec(common)[1] + ')'), say.LANGUAGES);
for (const lang of Object.keys(say.words))
  for (const f of ['play.html', 'tv.html'])
    assert(
      fs.readFileSync(path.join(ROOT, 'public', f), 'utf8').includes('/lang-' + lang + '.js'),
      f + ' lacks ' + lang
    );

// ---- say itself, with a made-up language
const { tl } = say.words,
  real = { ui: tl.ui, pools: tl.pools };
tl.ui = { 'Hi {name}': 'Kumusta {name}', 'Check##poker': 'Tsek', Left: 'Natira' };
const [q] = require('../games/trivia-questions'),
  [mind] = require('../games/mindreader-questions'),
  [fact] = require('../games/fib-facts');
tl.pools = {
  trivia: { [q.q]: { q: 'Tanong', a: 'Tama', wrong: ['Mali 1', 'Mali 2', 'Mali 3'] } },
  mindreader: { [mind.q]: { q: 'Si {P} ba?', opts: ['A', 'B', 'C', 'D'] } },
  fib: { [fact.q]: { q: 'Ang ____', a: 'Totoo', alts: ['Talaga'], decoys: fact.decoys.map((_, i) => 'Palpak ' + i) } },
  oddone: {},
  comeback: {},
  doodle: {},
};
const both = v => ['en', 'tl'].map(lang => say.render(lang, v));
assert.deepEqual(both({ a: [say('Hi {name}', { name: 'Hi {name}' })], n: 3, typed: 'Left' }), [
  { a: ['Hi Hi {name}'], n: 3, typed: 'Left' }, // what people type is never translated or filled in
  { a: ['Kumusta Hi {name}'], n: 3, typed: 'Left' },
]);
assert.deepEqual(both(say('Check##poker')), ['Check', 'Tsek']);
assert.deepEqual(both(say('Check')), ['Check', 'Check'], 'no translation: English');
assert.deepEqual(both(say.join(' · ', say('Left'), '', 5)), ['Left · 5', 'Natira · 5']);
assert.deepEqual(both(say.upper(say('Left'))), ['LEFT', 'NATIRA']);
assert.deepEqual(both(say.join(' · ', say('Left'), say.in('tl', say('Left')))), ['Left · Natira', 'Natira · Natira']);
assert.deepEqual(both(say.in('en', say('Left'))), ['Left', 'Left']);
assert.deepEqual(both(say.from('trivia', q.q)), [q.q, 'Tanong']);
assert.deepEqual(both(say.from('trivia', q.q, q.wrong[1])), [q.wrong[1], 'Mali 2']);
assert.deepEqual(both(say.from('trivia', q.q, 'gone since')), ['gone since', 'gone since']);
assert.deepEqual(both(say.from('mindreader', mind.q, mind.q, { P: 'Ann' })), [
  mind.q.replace('{P}', 'Ann'),
  'Si Ann ba?',
]);
assert.deepEqual(both(say.from('comeback', 'constructor')), ['constructor', 'constructor']);
for (const odd of ['toString', '__proto__']) assert.deepEqual(both(say(odd)), [odd, odd]);
assert(['Totoo', 'Talaga', fact.a].every(x => say.answers('fib', fact.q).includes(x)));
assert(say.has('tl', q.q) && !say.has('tl', 'no such question') && say.has('en', 'no such question'));
assert(say.isText('x') && say.isText(say('x')) && !say.isText({ say: 'x', join: true }) && !say.isText(undefined));
Object.assign(tl, real);

assert(!problems.length, problems.length + ' problems:\n' + problems.join('\n'));
console.log('PASS');
