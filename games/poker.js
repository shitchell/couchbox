const { enter, late, shuffle, who, rows } = require('./lib'),
  { deck, best } = require('./cards');
const KINDS = {
  holdem: { label: 'Texas Hold’em', hole: 2, board: true, max: 12, about: '2 cards each, 5 shared' },
  omaha: {
    label: 'Omaha',
    hole: 4,
    board: true,
    use: 2,
    max: 11,
    about: '4 cards each, and you must use exactly 2 of them',
  },
  draw: { label: 'Five-Card Draw', hole: 5, max: 8, about: '5 cards each, swap up to 3' },
  wild: { label: 'Draw, 2s Wild', hole: 5, max: 8, wild: '2', about: 'Five-card draw where every 2 can be any card' },
};
const BUYS = {
  small: { label: 'Bring 1,000', n: 1000 },
  mid: { label: 'Bring 3,000', n: 3000 },
  all: { label: 'Bring it all', n: Infinity },
};
const LENS = {
  short: { label: '6 hands', n: 6 },
  long: { label: '12 hands', n: 12 },
  last: { label: 'Last one standing', n: Infinity },
};
const HOUSE = 500,
  TURN = 35,
  num = n => Math.round(n).toLocaleString('en-US');
exports.name = 'Points Poker';
exports.min = 2;
exports.color = '#1b7f5c';
exports.blurb = 'Bet the points you’ve won';
exports.ownBank = true; // settles the bank itself
exports.rules = [
  'You’re betting real points: whatever you’ve won in the other games.',
  'Your cards are on your phone. Keep them hidden!',
  'Check, call, raise or fold when it’s your turn. The best five cards win.',
  'Running low? The house will spot you 500.',
];
const opt = c => c.g.opt,
  kind = c => KINDS[c.g.opt.kind],
  fits = (c, k) => c.players.length <= KINDS[k].max;
exports.start = c => {
  const p = (c.S.prefs = c.S.prefs || {});
  p.poker = p.poker || { kind: 'holdem', buy: 'small', len: 'short' };
  c.g.opt = { ...p.poker };
  if (!fits(c, c.g.opt.kind)) c.g.opt.kind = 'holdem';
  enter(c, 'setup', 60);
};
const nice = x => {
  const p = 10 ** Math.floor(Math.log10(Math.max(x, 10))),
    m = x / p;
  return Math.max(10, (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p);
};
function sitDown(c) {
  const g = c.g;
  g.seats = shuffle(g.ids);
  g.stack = {};
  g.bought = {};
  g.gift = {};
  g.n = 0;
  g.btn = -1;
  for (const p of c.players) {
    const real = Math.min(p.bank || 0, BUYS[g.opt.buy].n),
      bring = Math.max(HOUSE, real);
    g.stack[p.id] = bring;
    g.bought[p.id] = real;
    g.gift[p.id] = bring - real;
  }
  const s = Object.values(g.stack);
  g.bb = nice(s.reduce((a, b) => a + b, 0) / s.length / 20);
}
// ---- one hand
const inHand = g => g.h.order.filter(id => !g.h.folded[id]),
  canBet = g => inHand(g).filter(id => g.stack[id] > 0);
function pay(g, id, n) {
  n = Math.min(n, g.stack[id]);
  g.stack[id] -= n;
  g.h.bet[id] = (g.h.bet[id] || 0) + n;
  g.h.put[id] = (g.h.put[id] || 0) + n;
}
function hand(c) {
  const g = c.g;
  for (const id of Object.keys(g.rebuy || {})) {
    g.stack[id] += g.rebuy[id];
    g.bought[id] += g.rebuy[id];
  }
  g.rebuy = {};
  const plays = id => g.stack[id] > 0 && !c.byId(id).sit,
    live = g.seats.filter(plays);
  if (live.length < 2 || g.n >= LENS[g.opt.len].n) return end(c);
  g.n++;
  if (g.opt.len === 'last' && g.n > 1 && g.n % 4 === 1) g.bb = nice(g.bb * 1.8);
  do g.btn = (g.btn + 1) % g.seats.length;
  while (!plays(g.seats[g.btn]));
  const order = [...g.seats.slice(g.btn + 1), ...g.seats.slice(0, g.btn + 1)].filter(plays); // the dealer is last
  const h = (g.h = {
    order,
    deck: shuffle(deck()),
    hole: {},
    board: [],
    folded: {},
    bet: {},
    put: {},
    acted: {},
    high: 0,
    step: 0,
    cur: null,
    said: {},
    drew: {},
  });
  for (let i = 0; i < kind(c).hole; i++) for (const id of order) (h.hole[id] = h.hole[id] || []).push(h.deck.pop());
  const [sb, bb] = order.length === 2 ? [order[1], order[0]] : order; // heads-up: the dealer posts the small blind
  pay(g, sb, g.bb / 2);
  pay(g, bb, g.bb);
  h.said[sb] = 'small blind';
  h.said[bb] = 'big blind';
  h.high = g.bb;
  h.raise = g.bb;
  advance(c, bb);
}
function advance(c, from) {
  // whose turn is it after this player?
  const g = c.g,
    h = g.h,
    o = h.order,
    at = o.indexOf(from);
  if (inHand(g).length === 1) return payout(c);
  for (let i = 1; i <= o.length; i++) {
    const id = o[(at + i) % o.length];
    if (h.folded[id] || !g.stack[id]) continue;
    const owes = (h.bet[id] || 0) < h.high;
    if (owes || (!h.acted[id] && canBet(g).length > 1)) {
      h.cur = id;
      h.seq = (h.seq || 0) + 1;
      return enter(c, 'bet', TURN);
    }
  }
  street(c);
}
function street(c) {
  // betting is square: next cards, the draw, or the showdown
  const g = c.g,
    h = g.h,
    k = kind(c);
  h.cur = null;
  h.bet = {};
  h.acted = {};
  h.high = 0;
  h.raise = g.bb;
  h.step++;
  for (const id of h.order) if (!h.folded[id]) h.said[id] = g.stack[id] ? '' : 'all in';
  if (k.board) {
    if (h.step > 3) return payout(c);
    for (let i = h.step === 1 ? 3 : 1; i--;) h.board.push(h.deck.pop());
  } else {
    if (h.step > 1) return payout(c);
    h.discards = [];
    return enter(c, 'draw', 40);
  }
  if (canBet(g).length < 2) return enter(c, 'runout', 2.2);
  enter(c, 'bet', TURN);
  advance(c, h.order[h.order.length - 1]);
}
function swap(c, id, idx) {
  const h = c.g.h,
    keep = h.hole[id].filter((_, i) => !idx.includes(i)),
    toss = h.hole[id].filter((_, i) => idx.includes(i));
  for (const _ of toss) {
    if (!h.deck.length) {
      h.deck = shuffle(h.discards);
      h.discards = [];
    }
    keep.push(h.deck.pop());
  } // discards come back only when the deck is empty
  h.discards.push(...toss);
  h.hole[id] = keep;
  h.drew[id] = toss.length;
  h.said[id] = toss.length ? 'swapped ' + toss.length : 'kept them all';
}
exports.pots = (put, folded) => {
  // side pots: [{n, who}], from what everyone put in
  const left = { ...put },
    out = [];
  for (;;) {
    const ids = Object.keys(left).filter(id => left[id] > 0);
    if (!ids.length) return out;
    const low = Math.min(...ids.map(id => left[id])),
      who = ids.filter(id => !folded[id]);
    ids.forEach(id => {
      left[id] -= low;
    });
    const n = low * ids.length,
      last = out[out.length - 1];
    if (last && (!who.length || (who.length === last.who.length && who.every(x => last.who.includes(x))))) last.n += n;
    else out.push({ n, who });
  }
};
function payout(c) {
  const g = c.g,
    h = g.h,
    k = kind(c),
    left = inHand(g);
  h.cur = null;
  h.won = {};
  h.show = left.length > 1;
  h.name = {};
  const val = {};
  if (h.show)
    for (const id of left) {
      const b = best(h.hole[id], h.board, { use: k.use == null ? null : k.use, wild: k.wild || null });
      val[id] = b.v;
      h.name[id] = b.name;
    }
  for (const pot of exports.pots(h.put, h.folded)) {
    const who = pot.who.length ? pot.who : left,
      top = Math.max(...who.map(id => val[id] || 0)),
      win = h.order.filter(id => who.includes(id) && (val[id] || 0) === top),
      each = Math.floor(pot.n / win.length);
    let odd = pot.n - each * win.length;
    for (const id of win) {
      const n = each + (odd-- > 0 ? 1 : 0);
      g.stack[id] += n;
      h.won[id] = (h.won[id] || 0) + n;
    }
  }
  // Getting back your own uncalled bet isn't winning.
  for (const id of Object.keys(h.won)) {
    const others = Math.max(0, ...h.order.filter(x => x !== id).map(x => h.put[x] || 0)),
      extra = Math.max(0, (h.put[id] || 0) - others);
    h.won[id] -= extra;
    if (h.won[id] <= 0) delete h.won[id];
  }
  h.total = Object.values(h.won).reduce((a, b) => a + b, 0);
  h.bet = {};
  h.put = {};
  enter(c, 'show', h.show ? 11 : 5);
}
function settle(c) {
  const g = c.g;
  if (!g.stack || g.settled) return;
  g.settled = true;
  for (const p of c.players) {
    p.score = g.stack[p.id] - g.bought[p.id] - g.gift[p.id];
    p.bank = Math.max(0, (p.bank || 0) - g.bought[p.id] + g.stack[p.id]);
  }
}
function end(c) {
  settle(c);
  c.finish();
}
exports.abort = c => {
  const g = c.g;
  if (g.h) for (const id of Object.keys(g.h.put)) g.stack[id] += g.h.put[id];
  settle(c);
}; // ended mid-hand: bets go back
exports.action = (c, p, a) => {
  const g = c.g,
    h = g.h,
    id = p.id;
  if (g.phase === 'setup') {
    if (c.host !== p) return;
    if (a.set === 'kind' && Object.hasOwn(KINDS, a.v)) {
      if (!fits(c, a.v)) return 'Too many players for that one';
      g.opt.kind = a.v;
    }
    if (a.set === 'buy' && Object.hasOwn(BUYS, a.v)) g.opt.buy = a.v;
    if (a.set === 'len' && Object.hasOwn(LENS, a.v)) g.opt.len = a.v;
    c.S.prefs.poker = { ...g.opt };
    if (a.go) enter(c, 'intro', 14);
    return;
  }
  if (a.rebuy && canRebuy(c, p)) {
    g.rebuy[id] = canRebuy(c, p);
    return;
  }
  if (g.phase === 'draw' && Array.isArray(a.swap) && h.hole[id] && !h.folded[id] && !(id in h.drew)) {
    const i = [...new Set(a.swap)].filter(x => Number.isInteger(x) && x >= 0 && x < 5);
    if (i.length > 3) return 'You can swap up to 3 cards';
    swap(c, id, i);
  }
  if (g.phase !== 'bet' || h.cur !== id || a.k !== g.n + '.' + h.seq) return;
  const bet = h.bet[id] || 0,
    owes = h.high - bet;
  if (a.do === 'fold') {
    h.folded[id] = true;
    h.said[id] = 'folded';
  } else if (a.do === 'call') {
    pay(g, id, owes);
    h.said[id] = !g.stack[id] ? 'all in' : owes ? 'called' : 'checked';
  } else if (a.do === 'raise') {
    const max = bet + g.stack[id],
      to = Math.min(max, Math.round(+a.to) || 0);
    if (to <= h.high || (to < h.high + h.raise && to < max))
      return 'Raise to at least ' + num(Math.min(max, h.high + h.raise));
    const was = h.high;
    pay(g, id, to - bet);
    h.raise = Math.max(h.raise, to - was);
    h.high = to;
    h.acted = {};
    h.said[id] = !g.stack[id] ? 'all in!' : (was ? 'raised to ' : 'bet ') + num(to);
  } else return;
  h.acted[id] = true;
  advance(c, id);
};
function canRebuy(c, p) {
  // how much a busted player can bring back to the table, or 0
  const g = c.g,
    h = g.h,
    id = p.id;
  if (!h || g.opt.len === 'last' || g.stack[id] > 0 || g.rebuy[id] || (h.hole[id] && g.phase !== 'show')) return 0;
  const n = Math.min((p.bank || 0) - g.bought[id], BUYS[g.opt.buy].n);
  return n >= g.bb * 4 ? n : 0;
}
exports.tick = c => {
  const g = c.g,
    h = g.h;
  if (g.phase === 'setup') {
    if (late(c)) enter(c, 'intro', 14);
  } else if (g.phase === 'intro') {
    if (late(c)) {
      sitDown(c);
      hand(c);
    }
  } else if (g.phase === 'bet') {
    const p = c.byId(h.cur),
      gone = !c.isOn(p);
    if (late(c) || gone)
      exports.action(c, p, { k: g.n + '.' + h.seq, do: h.high > (h.bet[h.cur] || 0) ? 'fold' : 'call' });
  } else if (g.phase === 'draw') {
    if (late(c) || inHand(g).every(id => id in h.drew || !c.isOn(c.byId(id)))) {
      for (const id of inHand(g)) if (!(id in h.drew)) swap(c, id, []);
      if (canBet(g).length < 2) enter(c, 'runout', 2.5);
      else {
        enter(c, 'bet', TURN);
        advance(c, h.order[h.order.length - 1]);
      }
    }
  } else if (g.phase === 'runout') {
    if (late(c)) street(c);
  } else if (g.phase === 'show' && late(c)) hand(c);
};
exports.tv = c => {
  const g = c.g,
    h = g.h,
    k = kind(c);
  if (g.phase === 'setup')
    return {
      kicker: 'Points Poker',
      title: k.label,
      lines: [k.about, BUYS[g.opt.buy].label + '  ·  ' + LENS[g.opt.len].label],
      rows: c.players
        .slice()
        .sort((a, b) => (b.bank || 0) - (a.bank || 0))
        .map(p => ({ ...who(p), score: num(p.bank || 0) })),
      note: (c.host ? c.host.name : 'The host') + ' is setting up the table',
    };
  const show = g.phase === 'show',
    w = show ? Object.keys(h.won) : [],
    pot = show ? h.total : Object.values(h.put).reduce((a, b) => a + b, 0);
  const msg = show
    ? w.map(id => c.byId(id).name).join(' & ') +
      (w.length > 1 ? ' split ' : ' wins ') +
      num(h.total) +
      (h.show && w.length === 1
        ? ' with ' + h.name[w[0]].replace(/^(Pair|Straight|Flush|Full)/, x => 'a ' + x.toLowerCase())
        : '') +
      '!'
    : g.phase === 'draw'
      ? 'Swap up to 3 cards on your phone'
      : g.phase === 'runout'
        ? 'All in! Here come the cards…'
        : c.byId(h.cur).name + '’s turn';
  return {
    kicker:
      k.label +
      '  ·  Hand ' +
      g.n +
      (g.opt.len === 'last' ? '' : ' of ' + LENS[g.opt.len].n) +
      '  ·  Blinds ' +
      num(g.bb / 2) +
      '/' +
      num(g.bb),
    poker: {
      board: k.board ? h.board : null,
      pot: num(pot),
      msg,
      seats: g.seats.map(id => ({
        ...who(c.byId(id)),
        stack: num(g.stack[id]),
        bet: h.bet[id] ? num(h.bet[id]) : '',
        said:
          show && h.won[id]
            ? '+' + num(h.won[id])
            : show && h.show && h.name[id]
              ? h.name[id]
              : h.hole[id]
                ? h.said[id] || ''
                : g.stack[id]
                  ? 'sitting out'
                  : 'out of chips',
        turn: h.cur === id,
        dealer: g.seats[g.btn] === id,
        out: !h.hole[id] || !!h.folded[id],
        win: show && !!h.won[id],
        back: h.hole[id] && !h.folded[id] ? h.hole[id].length : 0,
        cards: show && h.show && h.hole[id] && !h.folded[id] ? h.hole[id] : null,
      })),
    },
  };
};
function hint(c, id) {
  const h = c.g.h,
    k = kind(c),
    my = h.hole[id];
  if (my.length + h.board.length >= 5)
    return best(my, h.board, { use: k.use == null ? null : k.use, wild: k.wild || null }).name;
  const n = {};
  my.forEach(x => {
    n[x[0]] = (n[x[0]] || 0) + 1;
  });
  return Object.values(n).some(x => x > 1) ? 'You have a pair' : '';
}
exports.phone = (c, p) => {
  const g = c.g,
    h = g.h,
    id = p.id,
    k = kind(c);
  if (g.phase === 'setup')
    return c.host !== p
      ? {
          title: 'Points Poker',
          note: 'You have ' + num(p.bank || 0) + ' points in the bank. The host is setting up the table.',
          score: num(p.bank || 0),
        }
      : {
          title: 'Set up the table',
          score: num(p.bank || 0),
          picks: [
            ['kind', KINDS],
            ['buy', BUYS],
            ['len', LENS],
          ].map(([key, m]) => ({
            key,
            options: Object.keys(m).map(v => ({ v, label: m[v].label, on: g.opt[key] === v })),
          })),
          note: k.about + '. You have ' + num(p.bank || 0) + ' points.',
          buttons: [{ label: 'Deal the cards!', send: { t: 'act', a: { go: 1 } } }],
        };
  const base = { score: num(g.stack[id]) },
    re = canRebuy(c, p),
    mine = h.hole[id];
  if (!mine || (!g.stack[id] && g.phase === 'show' && !h.won[id]))
    return {
      ...base,
      title: g.rebuy[id] ? 'You’re back in next hand!' : g.stack[id] ? 'Sit tight' : 'Out of chips!',
      note: re ? 'You still have points in the bank.' : g.rebuy[id] ? 'Dealing you in shortly' : 'Watch and heckle.',
      buttons: re ? [{ label: 'Buy back in for ' + num(re), send: { t: 'act', a: { rebuy: 1 } } }] : [],
    };
  const cards = { hole: mine, board: h.board, hint: h.folded[id] ? '' : hint(c, id), folded: !!h.folded[id] };
  if (g.phase === 'show')
    return {
      ...base,
      title: h.won[id] ? 'You won ' + num(h.won[id]) + '!' : h.folded[id] ? 'Hand over' : 'Not this time',
      poker: cards,
    };
  if (h.folded[id]) return { ...base, title: 'You folded', note: 'Next hand soon', poker: cards };
  if (g.phase === 'draw')
    return id in h.drew
      ? { ...base, title: h.drew[id] ? 'Here’s your new hand' : 'Sticking with it', poker: cards }
      : { ...base, title: 'Tap the cards to swap', note: 'Up to 3, or keep them all', poker: { ...cards, draw: true } };
  if (h.cur !== id) return { ...base, title: h.cur ? c.byId(h.cur).name + '’s turn' : 'All in!', poker: cards };
  const bet = h.bet[id] || 0,
    max = bet + g.stack[id],
    owes = Math.min(h.high - bet, g.stack[id]),
    pot = Object.values(h.put).reduce((a, b) => a + b, 0),
    min = Math.min(max, h.high + h.raise);
  return {
    ...base,
    title: 'Your turn!',
    poker: {
      ...cards,
      turn: {
        k: g.n + '.' + h.seq,
        owes,
        high: h.high,
        pot,
        min,
        max,
        bb: g.bb,
        raise: max > h.high && inHand(g).some(x => x !== id && g.stack[x] > 0),
      },
    },
  };
};
exports._ = { KINDS };
