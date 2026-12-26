// Cards are strings like "Th" (rank 2-9 T J Q K A, suit s h d c). Hands compare by value: bigger wins, equal splits.
const say = require('./say');
const RANKS = '23456789TJQKA',
  ONE = [...'23456789', '10', say('Jack'), say('Queen'), say('King'), say('Ace')],
  FACES = { 9: say('Jacks'), 10: say('Queens'), 11: say('Kings'), 12: say('Aces') },
  many = r => FACES[r] || say('{n}s', { n: ONE[r] });
exports.deck = () => {
  const d = [];
  for (const r of RANKS) for (const s of 'shdc') d.push(r + s);
  return d;
};
const rank = c => RANKS.indexOf(c[0]);
// What a hand is called, from its value: on its own, and where it differs, inside "Ann wins 500 with …".
function called(v) {
  const digit = i => Math.floor(v / 13 ** i) % 13,
    a = digit(4),
    b = digit(3),
    card = ONE[a],
    cards = many(a),
    pair = many(b);
  return [
    [say('{card} high', { card })],
    [say('Pair of {cards}', { cards }), say('a pair of {cards}', { cards })],
    [say('Two pair, {cards} and {pair}', { cards, pair })],
    [say('Three {cards}', { cards })],
    [say('Straight, {card} high', { card }), say('a straight, {card} high', { card })],
    [say('Flush, {card} high', { card }), say('a flush, {card} high', { card })],
    [
      say('Full house, {cards} over {pair}', { cards, pair }),
      say('a full house, {cards} over {pair}', { cards, pair }),
    ],
    [say('Four {cards}', { cards })],
    a === 12
      ? [say('Royal flush')]
      : [say('Straight flush, {card} high', { card }), say('a straight flush, {card} high', { card })],
    [say('Five {cards}', { cards })],
  ][Math.floor(v / 13 ** 5)];
}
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
  if (c[0] === 5) return v(9, [a]);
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
// v: the value, wild: it needed a wild card. wild (in): a rank character whose cards stand in for anything.
function score(cards, wild) {
  const real = cards.filter(c => c[0] !== wild),
    w = 5 - real.length,
    rs = real.map(rank),
    flush = new Set(real.map(c => c[1])).size <= 1;
  let v = -1;
  (function fill(list, from) {
    if (list.length === 5) {
      v = Math.max(v, five(list, flush));
      return;
    }
    for (let r = from; r >= 0; r--) fill(list.concat(r), r);
  })(rs, 12);
  return { v, wild: w > 0 };
}
const choose = (a, k) =>
  k === 0
    ? [[]]
    : a.length < k
      ? []
      : choose(a.slice(1), k - 1)
          .map(x => [a[0], ...x])
          .concat(choose(a.slice(1), k));
// {name, as} of what score() or best() returned. Both are texts to show.
exports.called = hand => {
  const [name, as = name] = called(hand.v),
    text = hand => say('{hand} (wild)', { hand });
  return hand.wild ? { name: text(name), as: text(as) } : { name, as };
};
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
