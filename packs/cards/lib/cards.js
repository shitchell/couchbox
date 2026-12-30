// Cards are strings like "Th" (rank 2-9 T J Q K A, suit s h d c). Hands compare by value: bigger wins, equal splits.
const RANKS = '23456789TJQKA';
exports.deck = () => {
  const d = [];
  for (const r of RANKS) for (const s of 'shdc') d.push(r + s);
  return d;
};
const rank = c => RANKS.indexOf(c[0]);
// The value of five ranks (0-12) that are, or aren't, all one suit.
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
  if (flush && top >= 0) return v(8, [top]);
  if (c[0] === 4) return v(7, [a, b]);
  if (c[0] === 3 && c[1] === 2) return v(6, [a, b]);
  if (flush) return v(5, g);
  if (top >= 0) return v(4, [top]);
  if (c[0] === 3) return v(3, g);
  if (c[0] === 2 && c[1] === 2) return v(2, g);
  if (c[0] === 2) return v(1, g);
  return v(0, g);
}
// The value of five cards.
const score = cards => five(cards.map(rank), new Set(cards.map(c => c[1])).size === 1);
const choose = (a, k) =>
  k === 0
    ? [[]]
    : a.length < k
      ? []
      : choose(a.slice(1), k - 1)
          .map(x => [a[0], ...x])
          .concat(choose(a.slice(1), k));
exports.score = score; // what it's called: called.js
// The value of the best five out of your own cards and the shared ones.
exports.best = (hole, board) => Math.max(...choose(hole.concat(board), 5).map(score));
