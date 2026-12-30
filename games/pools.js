// The pools: every question there is, by kind. Ours are in games/*-questions.js and such, and packs bring more, as text (packs.js):
//   packs/NAME/questions/POOL.txt     a question a line, in the same shape as in our own file, with labels at the end (labels.js)
//     tl: ...                         below it, indented: the same in another language, without a category
//   # ...                             a remark
// file: where ours are. key: an item to the text that identifies it. texts: an item (or its translation) to all its texts, in one order.
// answers: every way to write the right answer, for refusing fakes that happen to be true. parts: how many a line has, and with cats the first is its category. read, translated:
// those parts to an item, and to its translation.
const fs = require('fs'),
  labels = require('./labels'),
  packs = require('../packs');
const itself = x => x,
  first = ([x]) => x,
  some = s => (s ? s.split(';').map(x => x.trim()) : []).filter(Boolean),
  fact = ([q, a, alts, decoys]) => ({ q, a, alts: some(alts), decoys: some(decoys) });
const POOLS = {
  trivia: {
    file: 'trivia-questions',
    key: x => x.q,
    texts: x => [x.q, x.a, ...x.wrong],
    parts: 6, // category | question | right answer | three wrong ones
    cats: true,
    read: ([cat, q, a, ...wrong]) => ({ cat, q, a, wrong }),
    translated: ([q, a, ...wrong]) => ({ q, a, wrong }),
  },
  mindreader: {
    file: 'mindreader-questions',
    key: x => x.q,
    texts: x => [x.q, ...x.opts],
    parts: 6, // category | question | four options
    cats: true,
    read: ([cat, q, ...opts]) => ({ cat, q, opts }),
    translated: ([q, ...opts]) => ({ q, opts }),
  },
  fib: {
    file: 'fib-facts',
    key: x => x.q,
    texts: x => [x.q, x.a, ...x.decoys],
    answers: x => [x.a, ...x.alts],
    parts: 4, // question | truth | other wordings; ... | filler; ...
    read: fact,
    translated: fact,
  },
  oddone: { file: 'oddone-questions', key: x => x[0], texts: itself, parts: 2, read: itself, translated: itself },
  comeback: { file: 'comeback-prompts', key: itself, texts: x => [x], parts: 1, read: first, translated: first },
  // Doodle Telephone's too
  doodle: { file: 'doodle-prompts', key: itself, texts: x => [x], answers: x => [x], parts: 1, read: first, translated: first }, // prettier-ignore
};
exports.POOLS = POOLS;

// ---- what packs bring. Read with everything else in games/. A line that can't be used is left out, with a line in the log.
const brought = Object.fromEntries(Object.keys(POOLS).map(name => [name, []])); // pool -> [{item, pack, label, in: {language: translation}}]
function add(pack, name, file) {
  const { parts, cats, read, translated, key } = POOLS[name],
    all = brought[name];
  let last = null, // the question that translations belong to
    bad = false; // ...or it was left out, and so are they
  fs.readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .forEach((line, i) => {
      const wrong = why => packs.complain(file + ', line ' + (i + 1) + ' is left out: ' + why);
      if (!line.trim() || line[0] === '#') return;
      const [, lang, text] = /^\s+([a-z]{2}):\s*(.*)$/.exec(line) || [];
      if (lang) {
        const its = text.split('|').map(s => s.trim()),
          many = parts - !!cats;
        if (bad) return;
        if (!last) wrong('it translates nothing');
        else if (its.length !== many) wrong('it has ' + its.length + ' parts, and should have ' + many);
        else last.in[lang] = translated(its);
        return;
      }
      last = null;
      bad = true;
      const [, rest, label] = labels.split(line.trim()),
        its = rest.split('|').map(s => s.trim());
      if (its.length !== parts) return wrong('it has ' + its.length + ' parts, and should have ' + parts);
      last = { item: read(its), pack, label, in: {} };
      if (all.some(x => key(x.item) === key(last.item))) {
        last = null;
        return wrong('it’s there already');
      }
      all.push(last);
      bad = false;
    });
}
// Files with questions for a game we don't have, or that takes none: {pack, pool, file}. That's no mistake: the game may be in a pack that
// isn't here. packs.js in this folder says so to whoever may wonder.
const waiting = [];
exports.waiting = waiting;
for (const { pack, pool, file } of packs.questions())
  if (!Object.hasOwn(POOLS, pool)) waiting.push({ pack, pool, file });
  else
    try {
      add(pack, pool, file);
    } catch (e) {
      packs.complain(file + ' can’t be read: ' + e.message);
    }
// Our own items and those of all packs, also of those that are off somewhere: that's up to each room (items.js).
exports.filled = (name, ours) => {
  const { key } = POOLS[name],
    there = new Set(ours.map(key));
  for (const x of brought[name]) {
    const { item, pack, label } = x,
      text = key(item);
    if (there.has(text)) {
      packs.complain('questions of ' + pack + ', left out as we have it: ' + text);
      continue;
    }
    labels.mark(text, label, pack);
    labels.belongs(text, pack);
    ours.push(item);
    x.used = !labels.of(text).broken;
  }
  return ours;
};
// A pool written as lines, as in a pack.
exports.lines = (name, text) => {
  const { key, read } = POOLS[name];
  return exports.filled(
    name,
    labels.lines(text, l => read(l.split('|')), key)
  );
};
// {question: its translation}, of what packs bring
exports.translations = (name, lang) =>
  Object.fromEntries(brought[name].filter(x => x.in[lang]).map(x => [POOLS[name].key(x.item), x.in[lang]]));
// The questions a pack has, as their texts: {pool: [text]}. Ask when the pools are loaded.
exports.of = pack => {
  const out = {};
  for (const [name, all] of Object.entries(brought)) {
    const its = all.filter(x => x.used && x.pack === pack).map(x => POOLS[name].key(x.item));
    if (its.length) out[name] = its;
  }
  return out;
};
// The categories of a pool, for an option with a value for each: one that only has questions of packs is there while one of those is on.
exports.categories = (items, key) => {
  const from = new Map();
  for (const x of items) from.set(x.cat, (from.get(x.cat) || new Set()).add(labels.packOf(key(x))));
  return [...from].map(([cat, of]) => ({
    cat,
    when: of.has(undefined) ? undefined : [...of].map(p => 'packs.' + p).join(' || '),
  }));
};
