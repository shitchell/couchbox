// Where a question makes sense, written after it in the pool: "Which mall is the biggest in Manila?|... [PH]".
//   [US PH]    for people from any of these countries (two capitals each). No label: anywhere
//   [only en]  only when everybody has one of these languages    [not tl]  not when anybody has one of these
//   [PH; only tl]  both
// Pools keep their shape: labels are looked up by the question's text, of(text).
const known = new Map(),
  NONE = { where: [], only: [], not: [] };
function parse(text) {
  const label = { where: [], only: [], not: [] };
  for (const part of text.split(';').map(s => s.trim().split(/\s+/))) {
    const kind = part[0] === 'only' || part[0] === 'not' ? part.shift() : 'where';
    if (!part.length || !part.every(x => (kind === 'where' ? /^[A-Z]{2}$/ : /^[a-z]{2}$/).test(x)))
      throw Error('Not a label: [' + text + ']');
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
