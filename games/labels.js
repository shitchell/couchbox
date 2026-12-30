// Where a question makes sense, written after it in the pool: "Which mall is the biggest in Manila?|... [PH]".
//   [US PH]    for people from any of these countries (two capitals each). No label: anywhere
//   [only en]  only when everybody has one of these languages    [not tl]  not when anybody has one of these
//   [not kids]  not while the host's "Kids are playing" is on. Never for anything else that isn't a language
//   [PH; only tl]  both
// When to use one: ask whether a family from Manila would have fun with it, and one from Ohio.
//   US      an American just knows and a Filipino guesses blindly, or has nothing honest to say: US brands, TV, school life, states,
//           football, Thanksgiving, snow days. PH: the same the other way round. Odd One Out: if either twin is like that
//   none    nearly everything: known worldwide even if American (Star Wars, McDonald's, NBA), obscure for everybody alike, or silly
//   not kids  alcohol, smoking, dating and crushes, somebody in the bath, murder, somebody's funeral. Also when it's only a wrong
//           answer. Not for ghosts, monsters and poop, or for what's merely hard
//   only en, only tl   the answer or the joke is lost in translation. Not for a saying that can be quoted and asked about
// Pools keep their shape: labels are looked up by the question's text, of(text).
const known = new Map(),
  NONE = { where: [], only: [], not: [] };
function parse(text) {
  const label = { where: [], only: [], not: [] };
  for (const part of text.split(';').map(s => s.trim().split(/\s+/))) {
    const kind = part[0] === 'only' || part[0] === 'not' ? part.shift() : 'where';
    const fine = { where: /^[A-Z]{2}$/, only: /^[a-z]{2}$/, not: /^([a-z]{2}|kids)$/ }[kind];
    if (!part.length || !part.every(x => fine.test(x))) throw Error('Not a label: [' + text + ']');
    label[kind].push(...part);
  }
  return label;
}
exports.mark = (text, label) => {
  if (label) known.set(text, parse(label));
};
exports.of = text => known.get(text) || NONE;
// A pool written as lines. read: one line without its label to an item. key: an item to its question's text.
exports.lines = (text, read = x => x, key = x => x) =>
  text.split('\n').map(line => {
    const [, rest, label] = /^(.*?)(?:\s*\[([^[\]]+)\])?$/.exec(line),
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
