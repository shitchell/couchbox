// How to play blackjack well with the rules in games/blackjack.js (the dealer stands on every 17, no splitting), for brains/poker.js.
const { total } = require('../games/blackjack')._;
// What to do against each open card of the dealer, from 2 to 10 and then the ace. H: hit, S: stand, D: double if you can, or
// else hit, d: double if you can, or else stand. Worked out exactly for endless decks.
const AGAINST = '23456789TA',
  HARD = {
    9: 'HDDDDHHHHH',
    10: 'DDDDDDDDHH',
    11: 'DDDDDDDDDH',
    12: 'HHSSSHHHHH',
    13: 'SSSSSHHHHH',
    14: 'SSSSSHHHHH',
    15: 'SSSSSHHHHH',
    16: 'SSSSSHHHHH',
  }, // below: hit, above: stand
  SOFT = {
    13: 'HHHHDHHHHH',
    14: 'HHHDDHHHHH',
    15: 'HHHDDHHHHH',
    16: 'HHDDDHHHHH',
    17: 'HDDDDHHHHH',
    18: 'SddddSSHHH',
  };
// 'hit', 'stand' or 'double'
function basic(cards, open, canDouble) {
  const { n, soft } = total(cards),
    row = (soft ? SOFT : HARD)[n],
    against = 'JQK'.includes(open[0]) ? 'T' : open[0],
    best = row ? row[AGAINST.indexOf(against)] : n < 13 ? 'H' : 'S';
  if (best === 'S' || (best === 'd' && !canDouble)) return 'stand';
  return best === 'H' || !canDouble ? 'hit' : 'double';
}
// What people do who don't know better: careful with 12 and up, or hitting whatever the dealer has.
const naive = (cards, brave) => (total(cards).n < (brave ? 17 : 13) ? 'hit' : 'stand');
// The size of a bet: a part of the stack, and rounded. Careful players stay in the game; weak ones now and then bet a lot.
function size({ min, max, step }, skill, random = Math.random) {
  const part = random() < 0.12 * (1 - skill) ? 0.5 : 0.05 + 0.1 * random() + 0.1 * (1 - skill) * random(),
    amount = Math.round((max * part) / step) * step;
  return Math.max(min, Math.min(max, amount));
}
module.exports = { basic, naive, size };
