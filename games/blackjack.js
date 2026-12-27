// Blackjack, one of the kinds of Points Poker (poker.js hands over to this file). Everybody plays the dealer, at the same time.
// Why it's like this, and what a game can win or lose: docs/plans/2026-12-26-blackjack-design.md
// Phases: stake (bets) -> play (hit, stand or double) -> dealer (one card at a time) -> show -> the next hand.
const say = require('./say'),
  table = require('./table');
const { enter, breathe, late, shuffle, num, who } = require('./lib'),
  { deck } = require('./cards');
const DECKS = 6, // new ones for every hand
  LEAST = 50, // the smallest bet, or the whole stack if that's less
  BET = 25, // seconds
  DECIDE = 35,
  TURN_OVER = 1.8, // before the dealer shows the second card
  NEXT_CARD = 1.6,
  TWICE = 0.3; // a second tap within this many seconds is part of the first

// ---- the rules
// What cards add up to: {n, soft}. soft: with an ace that counts as 11 for now.
function total(cards) {
  const low = cards.reduce((sum, c) => sum + (c[0] === 'A' ? 1 : +c[0] || 10), 0), // T, J, Q and K aren't numbers
    soft = low <= 11 && cards.some(c => c[0] === 'A');
  return { n: soft ? low + 10 : low, soft };
}
const natural = cards => cards.length === 2 && total(cards).n === 21,
  bust = cards => total(cards).n > 21,
  dealerDraws = cards => total(cards).n < 17; // stands on every 17
// What a hand gets back for its bet: 0 when it lost.
function payback(bet, cards, dealer) {
  if (bust(cards)) return 0;
  if (natural(cards)) return natural(dealer) ? bet : bet + Math.round(bet * 1.5);
  if (natural(dealer)) return 0;
  const mine = total(cards).n,
    theirs = total(dealer).n;
  return theirs > 21 || mine > theirs ? 2 * bet : mine === theirs ? bet : 0;
}

// ---- one hand: g.h = {bet, pass, lent} while people bet, and then also
// {order: who's in it, shoe, hole: their cards, done: who has finished, dealer: cards, open: how many of those show, net: won or lost}
const hands = c => table.LENS[c.g.opt.len].n,
  // They could still bet: with chips, points in the bank, or a loan.
  canPlay = (c, p) => c.g.stack[p.id] > 0 || table.canBring(c, p) > 0 || !c.g.gift[p.id],
  over = c => c.g.n >= hands(c) || !c.here.some(p => canPlay(c, p));
exports.begin = c => {
  c.g.seats = c.g.ids.slice();
  table.open(c);
  for (const p of c.players) table.buyIn(c, p);
  next(c);
};
function next(c) {
  const g = c.g;
  if (over(c)) {
    table.settle(c, true);
    return c.finish();
  }
  g.n++;
  g.h = { bet: {}, pass: {}, lent: {} };
  for (const { id } of c.here) if (g.n === 1 && g.gift[id]) g.h.lent[id] = true;
  for (const p of c.here)
    if (!g.stack[p.id] && !table.canBring(c, p) && !g.gift[p.id]) {
      table.buyIn(c, p);
      g.h.lent[p.id] = true;
    }
  enter(c, 'stake', BET);
}
function deal(c) {
  const g = c.g,
    h = g.h,
    order = g.seats.filter(id => h.bet[id]);
  if (!order.length) return next(c); // everybody skipped this one
  Object.assign(h, { order, hole: {}, done: {}, doubled: {}, tapped: {}, dealer: [], open: 1, net: {} });
  h.shoe = shuffle(Array.from({ length: DECKS }, deck).flat());
  for (const id of order) h.hole[id] = [];
  for (let i = 0; i < 2; i++) for (const cards of [...order.map(id => h.hole[id]), h.dealer]) cards.push(h.shoe.pop());
  for (const id of order) if (natural(h.hole[id])) h.done[id] = true;
  if (natural(h.dealer) || order.every(id => h.done[id])) breathe(c, 'dealer', TURN_OVER);
  else enter(c, 'play', DECIDE);
}
// Is there a hand the dealer still has to beat?
const inPlay = h => !natural(h.dealer) && h.order.some(id => !bust(h.hole[id]) && !natural(h.hole[id]));
function pay(c) {
  const g = c.g,
    h = g.h;
  for (const id of h.order) {
    const back = payback(h.bet[id], h.hole[id], h.dealer);
    g.stack[id] += back;
    h.net[id] = back - h.bet[id];
  }
  h.open = h.dealer.length;
  breathe(c, 'show', 7, over(c));
}
// Ended by the host. Once there are cards the hand counts, or somebody alone could end the game whenever theirs are bad.
exports.abort = c => {
  const { stack, h, phase } = c.g;
  if (phase === 'stake') for (const id of Object.keys(h.bet)) stack[id] += h.bet[id];
  if (counts(c)) {
    while (inPlay(h) && dealerDraws(h.dealer)) h.dealer.push(h.shoe.pop());
    pay(c);
  }
  table.settle(c, true);
};
const counts = c => ['play', 'dealer'].includes(c.g.phase);
exports.endNote = c => (counts(c) ? say('The hand on the table still counts: everybody stands.') : null);

exports.join = (c, p) => {
  c.g.seats.push(p.id);
  table.buyIn(c, p);
};
exports.leave = (c, { id }) => {
  const { stack, h, phase } = c.g;
  if (phase === 'stake' && h.bet[id]) {
    stack[id] += h.bet[id];
    delete h.bet[id];
  }
  if (phase === 'play' && h.hole[id]) h.done[id] = true; // stands
};
exports.action = (c, p, a) => {
  const g = c.g,
    h = g.h,
    { id } = p;
  if (g.phase === 'stake' && a.k === g.n && !h.bet[id] && !h.pass[id]) {
    const max = g.stack[id];
    if (a.pass) h.pass[id] = true;
    else if (a.rebuy && !max && table.canBring(c, p)) {
      const before = g.gift[id];
      table.buyIn(c, p);
      if (g.gift[id] > before) h.lent[id] = true;
    } else if (Number.isInteger(a.bet) && max > 0) {
      const bet = Math.max(Math.min(LEAST, max), Math.min(max, a.bet));
      g.stack[id] -= bet;
      h.bet[id] = bet;
      (g.usual = g.usual || {})[id] = bet;
    }
  }
  if (g.phase !== 'play' || !h.hole[id] || h.done[id] || a.k !== turnKey(c, id) || c.now < (h.tapped[id] || 0)) return;
  const cards = h.hole[id];
  if (a.do === 'stand') h.done[id] = true;
  else if (a.do === 'hit' || (a.do === 'double' && canDouble(c, id))) {
    if (a.do === 'double') {
      g.stack[id] -= h.bet[id];
      h.bet[id] *= 2;
      h.doubled[id] = true;
    }
    cards.push(h.shoe.pop());
    h.tapped[id] = c.now + (TWICE * 1000) / c.speed;
    if (h.doubled[id] || total(cards).n >= 21) h.done[id] = true;
  }
};
const turnKey = (c, id) => c.g.n + '.' + c.g.h.hole[id].length,
  canDouble = ({ g }, id) => g.h.hole[id].length === 2 && g.stack[id] >= g.h.bet[id];
const hasBet = (c, p) => !!(c.g.h.bet[p.id] || c.g.h.pass[p.id] || !canPlay(c, p)),
  hasPlayed = (c, p) => !c.g.h.hole[p.id] || !!c.g.h.done[p.id];
// Nobody waits for a phone that's gone. But with none of them there the clock runs, or a locked phone would race through the game.
function ready(c, done) {
  const on = c.here.filter(c.isOn);
  return late(c) || !c.here.length || (on.length > 0 && on.every(p => done(c, p)));
}
exports.tick = c => {
  const g = c.g,
    h = g.h;
  if (g.phase === 'stake' && ready(c, hasBet)) deal(c);
  else if (g.phase === 'play' && ready(c, hasPlayed)) {
    for (const id of h.order) h.done[id] = true;
    breathe(c, 'dealer', TURN_OVER);
  } else if (g.phase === 'dealer' && late(c)) {
    if (h.open < 2) h.open = 2;
    else if (inPlay(h) && dealerDraws(h.dealer)) h.open = h.dealer.push(h.shoe.pop());
    else return pay(c);
    breathe(c, 'dealer', NEXT_CARD);
  } else if (g.phase === 'show' && late(c)) next(c);
};

// ---- what people see. While an ace can still be either: "7 or 17" on a phone, and "7/17" on the TV, where many have to fit.
const either = (cards, done) => {
    const { n, soft } = total(cards);
    return soft && !done && n < 21 ? { low: n - 10, high: n } : null;
  },
  sum = (cards, done) => {
    const x = either(cards, done);
    return x ? x.low + '/' + x.high : String(total(cards).n);
  },
  told = (cards, done) => {
    const x = either(cards, done);
    return x ? say('{low} or {high}', x) : String(total(cards).n);
  };
const shown = h => [...h.dealer.slice(0, h.open), ...h.dealer.slice(h.open).map(() => '')]; // '': face down
function dealerSays(h, phase) {
  const cards = h.dealer.slice(0, h.open),
    { n } = total(cards);
  if (h.open < 2) return say('The dealer turns over a card…');
  if (natural(cards)) return say('The dealer has blackjack!');
  if (n > 21) return say('The dealer goes over, with {n}!', { n });
  if (phase === 'dealer' && inPlay(h) && dealerDraws(cards)) return say('The dealer has {n}, and takes a card…', { n });
  return say('The dealer has {n}', { n });
}
function tvSays(c) {
  const { phase, h } = c.g;
  if (phase === 'stake') return say('Place your bets on your phone!');
  if (phase !== 'play') return dealerSays(h, phase);
  const busy = h.order.filter(id => !h.done[id]);
  if (!busy.length) return say('The dealer’s turn');
  return busy.length === 1
    ? say('{name} is deciding', { name: c.byId(busy[0]).name })
    : say('Hit or stand? {n} are deciding', { n: busy.length });
}
const signed = n => (n > 0 ? '+' : '−') + num(Math.abs(n));
function seat(c, id) {
  const { phase, h, stack } = c.g,
    p = c.byId(id),
    look = { ...who(p), stack: num(stack[id]), bet: h.bet[id] ? num(h.bet[id]) : '', back: 0 };
  if (phase === 'stake') {
    const busy = !p.sit && !hasBet(c, p),
      out = !busy && !h.bet[id];
    return {
      ...look,
      turn: busy,
      out,
      said: busy ? say('betting…') : !out ? '' : say(canPlay(c, p) ? 'sitting out' : 'out of chips'),
    };
  }
  const cards = h.hole[id];
  if (!cards) return { ...look, out: true, said: say(stack[id] ? 'sitting out' : 'out of chips') };
  const done = !!h.done[id],
    net = h.net[id];
  return {
    ...look,
    cards,
    sum: sum(cards, done),
    turn: phase === 'play' && !done,
    out: bust(cards),
    win: net > 0,
    said:
      phase === 'show'
        ? net
          ? signed(net)
          : say('a tie')
        : natural(cards)
          ? say('Blackjack!')
          : bust(cards)
            ? say('over 21')
            : !done
              ? say('deciding…')
              : say(h.doubled[id] ? 'doubled##blackjack' : 'stands##blackjack'),
  };
}
exports.tv = c => {
  const { h, n, phase, seats } = c.g;
  return {
    kicker: say.join('  ·  ', say('Blackjack'), say('Hand {n} of {total}', { n, total: hands(c) })),
    poker: {
      dealer: {
        cards: phase === 'stake' ? [] : shown(h),
        sum:
          phase === 'stake' || h.open < 2
            ? ''
            : sum(h.dealer.slice(0, h.open), !dealerDraws(h.dealer.slice(0, h.open))),
      },
      msg: tvSays(c),
      seats: seats.map(id => seat(c, id)),
    },
  };
};
const act = a => ({ t: 'act', a });
function phoneStake(c, p) {
  const { h, n, stack, usual } = c.g,
    { id } = p,
    max = stack[id],
    more = table.canBring(c, p),
    skip = { label: say('Skip this hand'), quiet: true, send: act({ pass: 1, k: n }) };
  if (h.bet[id])
    return { title: say('You bet {points}', { points: num(h.bet[id]) }), note: say('Waiting for everyone else…') };
  if (h.pass[id]) return { title: say('Sit tight'), note: say('Next hand soon') };
  if (max) {
    const step = Math.max(10, 10 ** (Math.floor(Math.log10(max)) - 2)),
      start = (usual || {})[id] || Math.round(max / 10 / step) * step,
      min = Math.min(LEAST, max);
    return {
      title: say('How much do you bet?'),
      note: h.lent[id]
        ? say('The house lent you {points}. They go back at the end, if you have any left.', {
            points: num(c.g.gift[id]),
          })
        : '',
      poker: { stake: { k: n, min, max, step, start: Math.max(min, Math.min(max, start)) } },
      buttons: [skip],
    };
  }
  if (!more) return { title: say('Out of chips!'), note: say('Watch and heckle.') };
  return {
    title: say('Out of chips!'),
    note: say('You still have points in the bank.'),
    buttons: [{ label: say('Buy back in for {points}', { points: num(more) }), send: act({ rebuy: 1, k: n }) }, skip],
  };
}
function outcome(net, cards) {
  if (net > 0) return say(natural(cards) ? 'Blackjack! You won {points}!' : 'You won {points}!', { points: num(net) });
  return net ? say('You lost {points}', { points: num(-net) }) : say('A tie: you get your bet back');
}
exports.phone = (c, p) => {
  const { phase, h, stack } = c.g,
    { id } = p,
    base = { score: num(stack[id]) };
  if (phase === 'stake') return { ...base, ...phoneStake(c, p) };
  const cards = h.hole[id];
  if (!cards)
    return {
      ...base,
      title: say(canPlay(c, p) ? 'Sit tight' : 'Out of chips!'),
      note: say(canPlay(c, p) ? 'Next hand soon' : 'Watch and heckle.'),
    };
  const done = !!h.done[id],
    points = num(h.bet[id]),
    poker = {
      open: true, // everybody's cards are on the TV
      hole: cards,
      hint: natural(cards) ? say('Blackjack!') : say('You have {sum}', { sum: told(cards, done) }),
      board: shown(h),
      label: say('The dealer’s cards'),
    };
  if (phase === 'show') return { ...base, title: outcome(h.net[id], cards), note: dealerSays(h, phase), poker };
  if (done) {
    const title = bust(cards)
      ? say('Over 21: you lost {points}', { points })
      : phase === 'dealer'
        ? say('The dealer’s turn')
        : say(h.doubled[id] ? 'Doubled! That was your card' : 'You’re done');
    return { ...base, title, note: say(phase === 'dealer' ? 'Look at the TV!' : 'Waiting for everyone else…'), poker };
  }
  const k = turnKey(c, id),
    move = (label, sub, what) => ({ label, sub, send: act({ do: what, k }) });
  return {
    ...base,
    title: say('Hit or stand?'),
    note: say('You bet {points}', { points }),
    poker,
    buttons: [
      move(say('Hit'), say('Take another card'), 'hit'),
      move(say('Stand'), say('Stop here'), 'stand'),
      ...(canDouble(c, id)
        ? [move(say('Double'), say('Bet {points} more for exactly one card', { points }), 'double')]
        : []),
    ],
  };
};
exports.rules = [
  say('Everybody plays the dealer: get closer to 21, without going over.'),
  say('Picture cards count as 10, an ace as 1 or 11.'),
  say('On your phone: hit for another card, stand to stop, or double your bet for exactly one more.'),
  say('An ace with a 10 or a picture is blackjack, and pays one and a half times your bet.'),
  say('You’re betting real points. Out of them? The house lends you 500, once.'),
];
exports._ = { total, natural, bust, dealerDraws, payback, deal };
