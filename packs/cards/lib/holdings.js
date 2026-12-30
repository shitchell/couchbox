// What a poker hand is worth: played out many times against hands the others might have. For poker-bot.js.
const { best, deck, score } = require('./cards');
const STRAIGHT = 4, // how score() ranks hands: v / 13 ** 5, rounded down
  RANKS = '23456789TJQKA';
const kindOf = v => Math.floor(v / 13 ** 5);

// Which cards of a five-card hand to swap, as positions (at most 3).
function swaps(hole) {
  if (kindOf(score(hole)) >= STRAIGHT) return [];
  const toss = keep => hole.flatMap((c, i) => (keep(c) ? [] : [i])),
    paired = c => hole.filter(x => x[0] === c[0]).length > 1,
    rank = c => RANKS.indexOf(c[0]);
  if (hole.some(paired)) return toss(paired);
  for (const suit of 'shdc') {
    const flush = toss(c => c[1] === suit);
    if (flush.length === 1) return flush;
  }
  const sorted = hole.slice().sort((a, b) => rank(b) - rank(a));
  // Four in a row that can grow at both ends.
  for (const run of [sorted.slice(0, 4), sorted.slice(1)])
    if (rank(run[0]) - rank(run[3]) === 3 && rank(run[0]) < 12 && rank(run[3]) > 0) return toss(c => run.includes(c));
  return toss(c => sorted.slice(0, 2).includes(c));
}
// The share of the pot this hand should win against so many others with any cards at all.
// kind: {hole: how many cards of their own everybody has, board: are there shared ones?}. drew: it's a draw game and we've swapped already.
function strength(hole, board, kind, others, { drew = false, trials = 120, random = Math.random } = {}) {
  const rest = deck().filter(c => !hole.includes(c) && !board.includes(c)),
    missing = kind.board ? 5 - board.length : 0,
    value = (cards, table) => (kind.board ? best(cards, table) : score(cards));
  const swapped = (cards, draw) => {
    const out = swaps(cards);
    return cards.map((c, i) => (out.includes(i) && draw()) || c); // at a full table the deck can run out
  };
  const fixed = kind.board ? missing === 0 : drew,
    known = fixed ? value(hole, board) : 0;
  let won = 0;
  for (let t = 0; t < trials; t++) {
    // Deal from the top of a deck that is only shuffled as far as it's used.
    let dealt = 0;
    const draw = () => {
      if (dealt === rest.length) return null;
      const i = dealt + Math.floor(random() * (rest.length - dealt));
      [rest[dealt], rest[i]] = [rest[i], rest[dealt]];
      return rest[dealt++];
    };
    const deal = n => Array.from({ length: n }, draw),
      table = board.concat(deal(missing)),
      hands = Array.from({ length: others }, () => deal(kind.hole)),
      mine = fixed ? known : value(kind.board ? hole : swapped(hole, draw), table);
    let share = 1;
    for (const cards of hands) {
      const theirs = value(kind.board ? cards : swapped(cards, draw), table);
      if (theirs > mine) {
        share = 0;
        break;
      }
      if (theirs === mine) share = 1 / (1 / share + 1);
    }
    won += share;
  }
  return won / trials;
}
module.exports = { strength, swaps };
