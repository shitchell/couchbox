// Where a question makes sense, written after it in the pool: "Which mall is the biggest in Manila?|... [PH]".
//   [US PH]    for people from any of these countries (two capitals each). No label: anywhere
//   [only en]  only when everybody has one of these languages    [not tl]  not when anybody has one of these
//   [PG-13]  how grown-up it is: G, PG, PG-13, R or NC-17, as for a film. No label: G
//   [PH; only tl; PG]  all of them
// When to use one: ask whether a family from Manila would have fun with it, and one from Ohio.
//   US      an American just knows and a Filipino guesses blindly, or has nothing honest to say: US brands, TV, school life, states,
//           football, Thanksgiving, snow days. PH: the same the other way round. Odd One Out: if either twin is like that
//   none    nearly everything: known worldwide even if American (Star Wars, McDonald's, NBA), obscure for everybody alike, or silly
//   PG      from about 8: something that could frighten a small child, mild rudeness or danger. Not for ghosts, monsters and poop in fun,
//           or for what's merely hard
//   PG-13   dating and crushes, alcohol, smoking, somebody naked or in the bath, murder, somebody's funeral. Also when it's only a wrong
//           answer.
//   R       sex, being drunk, drugs, strong words. NC-17: explicit. Neither is ever asked yet, and none belong in this repository:
//           see docs/plans/2026-12-30-maturity-design.md
//   only en, only tl   the answer or the joke is lost in translation. Not for a saying that can be quoted and asked about
// Pools keep their shape: labels are looked up by the question's text, of(text).
const RATINGS = ['G', 'PG', 'PG-13', 'R', 'NC-17'],
  STANDARD = 'PG', // how grown-up it may get, unless the host says otherwise
  fresh = () => ({ where: [], only: [], not: [], rating: 'G' });
const known = new Map(),
  NONE = fresh();
function parse(text) {
  const label = fresh();
  let rated = false;
  for (const part of text.split(';').map(s => s.trim().split(/\s+/))) {
    if (part.length === 1 && RATINGS.includes(part[0]) && !rated) {
      rated = true;
      label.rating = part[0];
      continue;
    }
    const kind = part[0] === 'only' || part[0] === 'not' ? part.shift() : 'where';
    const fine = { where: /^[A-Z]{2}$/, only: /^[a-z]{2}$/, not: /^[a-z]{2}$/ }[kind];
    if (!part.length || !part.every(x => fine.test(x))) throw Error('Not a label: [' + text + ']');
    label[kind].push(...part);
  }
  return label;
}
// A label nobody can read, from an older version or a typo, mustn't stop a server: the question is left out, as it may well be one that
// isn't for everybody here. The server's log and `npm run options` say so, and test/content.js doesn't let it through.
// from: the pack it's in, if it isn't ours.
exports.wrong = [];
exports.mark = (text, label, from = '') => {
  if (!label) return;
  try {
    known.set(text, parse(label));
  } catch (e) {
    known.set(text, { ...fresh(), broken: true });
    exports.wrong.push((from && 'questions of ' + from + ', ') + e.message + ', so this is left out: ' + text);
  }
};
exports.RATINGS = RATINGS;
exports.STANDARD = STANDARD;
// Is it all right where nothing above this rating may be shown?
exports.within = (label, highest) => !label.broken && RATINGS.indexOf(label.rating) <= RATINGS.indexOf(highest);
// The ratings there are questions for.
exports.ratings = () => {
  const there = new Set(['G']);
  for (const x of known.values()) if (!x.broken) there.add(x.rating);
  return RATINGS.filter(r => there.has(r));
};
exports.of = text => known.get(text) || NONE;
// Which pack a question came with (pools.js), or undefined: it's ours.
const packs = new Map();
exports.belongs = (text, pack) => packs.set(text, pack);
exports.packOf = text => packs.get(text);
// A line to [, what's before its label, the label]
exports.split = line => /^(.*?)(?:\s*\[([^[\]]+)\])?$/.exec(line);
// A pool written as lines. read: one line without its label to an item. key: an item to its question's text.
exports.lines = (text, read = x => x, key = x => x) =>
  text.split('\n').map(line => {
    const [, rest, label] = exports.split(line),
      item = read(rest);
    exports.mark(key(item), label);
    return item;
  });
// The countries that have questions of their own, the most first.
exports.countries = () => {
  const n = {};
  for (const { where } of known.values()) for (const x of where) n[x] = (n[x] || 0) + 1;
  return Object.keys(n).sort((a, b) => n[b] - n[a]);
};
