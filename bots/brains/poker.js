// Points Poker: weighs how often its cards win against the price of staying in, with some bluffs and slow play.
// Skill means judging both well; a weaker player misreads its cards and calls too much.
// In blackjack: the best move there is, which a weaker player often doesn't know.
const { KINDS } = require('../../games/poker')._,
  say = require('../../games/say'),
  { strength, swaps } = require('../holdings'),
  { basic, naive, size } = require('../blackjack');
const points = text => +String(text || 0).replace(/[^\d]/g, ''),
  clamp = (x, min, max) => Math.max(min, Math.min(max, x));

// turn: what the phone offers. win: our share of the pot against `others` ordinary hands (see strength).
// pot: what we can really win, so without what others bet beyond our last chip. most: what anybody else could still call.
function decide({ turn, win, others, pot, most = Infinity }, skill, random = Math.random) {
  const { owes, high, min, max, bb } = turn,
    chance = p => random() < p,
    sees = clamp(win + (random() - 0.5) * 0.6 * (1 - skill), 0, 1),
    // Whoever bets big rarely has an ordinary hand. Good players know, weak ones pay to find out.
    pressure = Math.min(1, owes / Math.max(1, pot - owes)),
    price = owes / (pot + owes),
    enough = price + 0.18 * skill * pressure - 0.18 * (1 - skill),
    even = 1 / (others + 1),
    edge = (sees - even) / (1 - even); // 0: as good as anybody's, 1: can't lose
  const raise = size => {
    let to = high + Math.round((size * (0.8 + 0.4 * random())) / (bb / 2)) * (bb / 2);
    if (to > max * 0.6) to = max; // no point in keeping a few chips back
    to = Math.min(to, most);
    return { do: 'raise', to: clamp(to, min, max) };
  };
  const full = pot + owes;
  if (turn.raise) {
    if (edge > 0.25 - 0.1 * skill + 0.35 * pressure && !chance(0.2)) return raise(full * (0.35 + 0.6 * edge));
    // Bluffing more loses chips to people who call too much. It has to be affordable, and is hopeless against a crowd or
    // somebody who already bet big.
    const bluff = full * 0.6;
    if (edge < 0.05 && others < 3 && pressure < 0.4 && bluff < max / 4 && chance(0.05)) return raise(bluff);
  }
  return { do: owes && sees < enough ? 'fold' : 'call' };
}

// Blackjack's buttons: {hit, stand, double}, those there are.
const moves = v =>
  Object.fromEntries((v.buttons || []).filter(x => x.send && x.send.a && x.send.a.do).map(x => [x.send.a.do, x.send]));
function blackjack({ v, chance, skill }) {
  const { hole, board } = v.poker,
    can = moves(v);
  return can[chance((1 - skill) * 0.4) ? naive(hole, chance(0.5)) : basic(hole, board[0], !!can.double)];
}

const button = (v, key) => (v.buttons || []).find(x => x.send && x.send.a && x.send.a[key]),
  setup = v => v.picks && v.picks[0].key === 'kind' && button(v, 'go'),
  hand = b => (/Hand \d+/.exec((b.board.v && b.board.v.kicker) || '') || [])[0];
module.exports = {
  games: ['poker'],
  asks(b) {
    const { v } = b;
    if (setup(v)) return 'poker setup';
    if (button(v, 'rebuy')) return 'poker rebuy';
    if (v.poker && v.poker.stake) return 'blackjack bet ' + v.poker.stake.k;
    if (v.poker && moves(v).stand) return 'blackjack ' + moves(v).stand.a.k;
    // The seats and which kind of poker it is are on the TV.
    if (!v.poker || !b.board.v || !b.board.v.poker) return;
    if (v.poker.draw) return 'poker draw ' + hand(b);
    if (v.poker.turn) return 'poker ' + v.poker.turn.k;
  },
  delay: ({ v }) => (setup(v) ? [4, 8] : [1.5, 5]),
  answer(b) {
    const { v, board, me, mem, skill } = b,
      act = a => ({ t: 'act', a });
    if (setup(v)) return setup(v).send;
    if (button(v, 'rebuy')) return button(v, 'rebuy').send;
    if (v.poker.stake) return act({ k: v.poker.stake.k, bet: size(v.poker.stake, skill) });
    if (moves(v).stand) return blackjack(b);
    const { hole, board: table, turn } = v.poker,
      kind = Object.values(KINDS).find(k => board.v.kicker.startsWith(say.render('en', k.label)));
    if (v.poker.draw) {
      mem.drew = hand(b);
      const swap = swaps(hole);
      // Now and then a weak player hangs on to a card for no good reason.
      return act({ swap: b.chance((1 - skill) * 0.3) ? swap.slice(1) : swap });
    }
    if (b.refused) return act({ k: turn.k, do: 'call' });
    const rivals = board.v.poker.seats.filter(x => !x.out && x.name !== me.name),
      covered = Math.min(turn.high, turn.max),
      pot = rivals.reduce((n, x) => n - Math.max(0, points(x.bet) - covered), turn.pot),
      others = Math.max(1, rivals.length),
      most = Math.max(...rivals.map(x => points(x.stack) + points(x.bet))),
      win = strength(hole, table, kind, others, { drew: !kind.board && mem.drew === hand(b) });
    return act({ k: turn.k, ...decide({ turn, win, others, pot, most }, skill) });
  },
  _: { decide, points },
};
