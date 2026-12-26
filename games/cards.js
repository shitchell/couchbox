// Cards are strings like "Th" (rank 2-9 T J Q K A, suit s h d c). Hands compare by value: bigger wins, equal splits.
const RANKS = '23456789TJQKA',
  ONE = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King', 'Ace'],
  many = r => ONE[r] + 's';
exports.deck = () => {
  const d = [];
  for (const r of RANKS) for (const s of 'shdc') d.push(r + s);
  return d;
};
const rank = c => RANKS.indexOf(c[0]);
// Score five ranks (0-12) that are, or aren't, all one suit.
function five(rs, flush) {
  const n = {};
  rs.forEach(r => {
    n[r] = (n[r] || 0) + 1;
  });
  const g = Object.keys(n)
      .map(Number)
      .sort((a, b) => n[b] - n[a] || b - a),
    c = g.map(r => n[r]);
  let top = -1;
  if (g.length === 5) {
    if (g[0] - g[4] === 4) top = g[0];
    else if (g[0] === 12 && g[1] === 3) top = 3;
  } // ace can be low
  const v = (cat, k) => k.reduce((t, r) => t * 13 + r, cat) * 13 ** (5 - k.length),
    a = g[0],
    b = g[1];
  if (c[0] === 5) return { v: v(9, [a]), name: 'Five ' + many(a) };
  if (flush && top >= 0)
    return { v: v(8, [top]), name: top === 12 ? 'Royal flush' : 'Straight flush, ' + ONE[top] + ' high' };
  if (c[0] === 4) return { v: v(7, [a, b]), name: 'Four ' + many(a) };
  if (c[0] === 3 && c[1] === 2) return { v: v(6, [a, b]), name: 'Full house, ' + many(a) + ' over ' + many(b) };
  if (flush) return { v: v(5, g), name: 'Flush, ' + ONE[a] + ' high' };
  if (top >= 0) return { v: v(4, [top]), name: 'Straight, ' + ONE[top] + ' high' };
  if (c[0] === 3) return { v: v(3, g), name: 'Three ' + many(a) };
  if (c[0] === 2 && c[1] === 2) return { v: v(2, g), name: 'Two pair, ' + many(a) + ' and ' + many(b) };
  if (c[0] === 2) return { v: v(1, g), name: 'Pair of ' + many(a) };
  return { v: v(0, g), name: ONE[a] + ' high' };
}
// wild: a rank character whose cards stand in for anything.
function score(cards, wild) {
  const real = cards.filter(c => c[0] !== wild),
    w = 5 - real.length,
    rs = real.map(rank),
    flush = new Set(real.map(c => c[1])).size <= 1;
  let best = null;
  (function fill(list, from) {
    if (list.length === 5) {
      const h = five(list, flush);
      if (!best || h.v > best.v) best = h;
      return;
    }
    for (let r = from; r >= 0; r--) fill(list.concat(r), r);
  })(rs, 12);
  return w ? { v: best.v, name: best.name + ' (wild)' } : best;
}
const choose = (a, k) =>
  k === 0
    ? [[]]
    : a.length < k
      ? []
      : choose(a.slice(1), k - 1)
          .map(x => [a[0], ...x])
          .concat(choose(a.slice(1), k));
exports.score = score;
exports.choose = choose;
// use: how many of your own cards must play (Omaha: exactly 2). null = any.
exports.best = (hole, board, { use = null, wild = null } = {}) => {
  const sets =
    use === null
      ? choose(hole.concat(board), 5)
      : choose(hole, use).flatMap(h => choose(board, 5 - use).map(b => h.concat(b)));
  return sets.map(s => score(s, wild)).reduce((a, b) => (!a || b.v > a.v ? b : a), null);
};
