// Points Poker: Hold'em and Five-Card Draw, against each other. The third kind, blackjack, is in blackjack.js: from the first hand on,
// everything here passes to it.
const { deck, best } = require('../lib/cards');
module.exports = kit => {
  const { breathe, enter, excused, late, namesOf, num, say, setup, shuffle, tooFew, who } = kit,
    table = require('../lib/table')(kit),
    blackjack = require('../lib/blackjack')(kit, table),
    called = require('../lib/called')(kit),
    { BUYS, LENS } = table;
  const exports = {};
  const KINDS = {
    holdem: {
      label: say('Texas Hold’em'),
      hole: 2,
      board: true,
      min: 2,
      max: 12,
      about: say('2 cards each, 5 shared'),
    },
    draw: { label: say('Five-Card Draw'), hole: 5, min: 2, max: 8, about: say('5 cards each, swap up to 3') },
    blackjack: { label: say('Blackjack'), min: 1, max: 12, about: say('Everybody against the dealer, closest to 21') },
  };
  const TURN = 35;
  exports.name = 'Points Poker';
  exports.min = 1; // for blackjack: see KINDS
  exports.color = '#1b7f5c';
  exports.icon =
    '<path d="M24 5C17 14 7 19 7 28a8.5 8.5 0 0 0 15 5.5L19 43h10l-3-9.5A8.5 8.5 0 0 0 41 28c0-9-10-14-17-23z"/>';
  exports.needs = c => (c.g.h ? kind(c).min : 1);
  // A hand that has begun is played out, with whoever is gone folding: if bets went back, leaving would save a bad one.
  exports.playsOut = c => {
    const { h, phase } = c.g;
    return !!h && !isBlackjack(c) && !(phase === 'show' && late(c));
  };
  exports.blurb = say('Bet the points you’ve won');
  exports.ownBank = true; // settles the bank itself
  exports.has = table.has;
  exports.rules = [
    {
      text: say('2 cards on your phone, 5 on the TV'),
      pic: 'cards',
      when: o => o.kind === 'holdem',
    },
    { text: say('5 cards on your phone. Swap up to 3'), pic: 'swap', when: o => o.kind === 'draw' },
    { text: say('Check, call, raise or fold'), pic: 'raise' },
    { text: say('The best five cards win'), pic: 'best' },
    { text: say('Real points! Running low? You get 500'), pic: 'loan' },
  ];
  exports.scoring = [
    { n: '× 1½', what: say('an ace with a 10 or picture: blackjack!'), when: o => o.kind === 'blackjack' },
  ];
  exports.thumb = o => (o.kind === 'blackjack' ? 'tap' : 'cards');
  // A card table: see look.js
  exports.look = {
    page: ['#1f8a62', '#0b3f2d'],
    pattern: 'felt',
    accent: '#ffd98a',
    font: 'book',
    round: 'bar',
    clock: 'bare',
    phone: '#0b4230',
  };
  exports.shot = true;
  exports.brain = require('../lib/poker-bot');
  // For tests, and bots that play anything
  exports.answers = {
    poker({ turn, stake, draw }, { act }) {
      const x = Math.random();
      if (turn)
        act({
          k: turn.k,
          do: x < 0.1 && turn.owes ? 'fold' : x < 0.75 || !turn.raise ? 'call' : 'raise',
          to: turn.min,
        });
      if (stake) act({ k: stake.k, bet: stake.min + Math.floor((x * (stake.max - stake.min)) / 3) });
      if (draw) act({ swap: [0, 2] });
    },
  };
  const kind = c => KINDS[c.g.opt.kind] || KINDS.holdem,
    isBlackjack = c => c.g.opt.kind === 'blackjack',
    // While its hands are being played. The setup and the rules are the same for all kinds.
    dealt = c => isBlackjack(c) && !!c.g.h;
  exports.rulesNow = c => (isBlackjack(c) ? blackjack.rules : exports.rules);
  const refuse = (c, k) => {
    if (c.players.length > KINDS[k].max) return say('Too many players for that one');
    return c.here.length < KINDS[k].min ? tooFew(KINDS[k].min) : null;
  };
  // It's always something that can be played, whatever the room remembers and whoever comes or goes meanwhile.
  const before = setup('poker', {
    kind: { type: 'choice', values: KINDS, default: 'holdem', refuse },
    buy: { type: 'choice', values: BUYS, default: 'small' },
    // Against the dealer nobody is the last one standing.
    len: {
      type: 'choice',
      values: { ...LENS, last: { ...LENS.last, when: "options.kind != 'blackjack'" } },
      default: 'short',
    },
  });
  exports.options = before.options;
  exports.start = c => before.open(c);
  // The same later on, when what was chosen can't be played any more: people have left.
  function tidy(c) {
    const { opt } = c.g;
    if (!KINDS[opt.kind] || refuse(c, opt.kind)) opt.kind = c.here.length < KINDS.holdem.min ? 'blackjack' : 'holdem';
    if (isBlackjack(c) && opt.len === 'last') opt.len = 'short';
  }
  // A hand of a kind we no longer have (Omaha and 2s Wild, until 2026-12-26), saved in the middle: bets go back, and we play Hold'em.
  function mend(c) {
    const g = c.g;
    if (KINDS[g.opt.kind]) return false;
    tidy(c);
    if (!g.h) return false;
    refund(g);
    if (isBlackjack(c)) g.opt.kind = 'holdem'; // everybody else has left, so it ends here
    hand(c);
    return true;
  }
  const refund = ({ h, stack }) => {
    for (const id of Object.keys(h.put)) stack[id] += h.put[id];
    h.put = {};
  };
  const nice = x => {
    const p = 10 ** Math.floor(Math.log10(Math.max(x, 10))),
      m = x / p;
    return Math.max(10, (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p);
  };
  // The big blind: a 20th of an average stack, but nobody should lose theirs to the blinds in a few hands because others are rich.
  const blind = stacks =>
    nice(Math.min(stacks.reduce((a, b) => a + b, 0) / stacks.length / 20, Math.min(...stacks) / 10));
  // Newcomers sit down for the next hand, except in a last-one-standing game, where they would be a fresh stack.
  exports.join = (c, p) => {
    if (!c.g.seats) return;
    if (isBlackjack(c)) return blackjack.join(c, p);
    c.g.seats.push(p.id);
    if (c.g.opt.len !== 'last') {
      table.buyIn(c, p);
      c.g.most = Math.min(c.g.most || Infinity, nice(c.g.stack[p.id] / 10)); // from the next hand
      return;
    }
    Object.assign(c.g.stack, { [p.id]: 0 });
    c.g.bought[p.id] = c.g.gift[p.id] = 0;
  };
  exports.leave = (c, p) => {
    if (dealt(c)) blackjack.leave(c, p);
  };
  exports.endNote = c => (dealt(c) ? blackjack.endNote(c) : null);
  exports.nobodyWon = c => (isBlackjack(c) ? say('The house wins!') : null);
  function sitDown(c) {
    const g = c.g;
    g.seats = shuffle(g.ids);
    table.open(c);
    g.btn = -1;
    for (const p of c.players) table.buyIn(c, p);
    g.bb = blind(Object.values(g.stack));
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
      able = g.seats.filter(plays),
      // More can jump in than there are cards for. Whoever was playing stays, and the others wait for a seat, first come first served.
      were = g.h ? able.filter(id => g.h.order.includes(id)) : [],
      seated = [...were, ...able.filter(id => !were.includes(id))].slice(0, kind(c).max),
      live = able.filter(id => seated.includes(id));
    if (live.length < 2 || g.n >= LENS[g.opt.len].n) return end(c);
    g.n++;
    // Going up, they also catch up with the stacks that are left once the small ones are gone.
    if (g.opt.len === 'last' && g.n > 1 && g.n % 4 === 1)
      g.bb = Math.max(nice(g.bb * 1.8), blind(live.map(id => g.stack[id])));
    if (g.most) g.bb = Math.min(g.bb, g.most);
    do g.btn = (g.btn + 1) % g.seats.length;
    while (!live.includes(g.seats[g.btn]));
    const order = [...g.seats.slice(g.btn + 1), ...g.seats.slice(0, g.btn + 1)].filter(id => live.includes(id)); // the dealer is last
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
    h.said[sb] = say('small blind');
    h.said[bb] = say('big blind');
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
    for (const id of h.order) if (!h.folded[id]) h.said[id] = g.stack[id] ? '' : say('all in');
    if (k.board) {
      if (h.step > 3) return payout(c);
      for (let i = h.step === 1 ? 3 : 1; i--;) h.board.push(h.deck.pop());
    } else {
      if (h.step > 1) return payout(c);
      h.discards = [];
      return enter(c, 'draw', 40);
    }
    if (canBet(g).length < 2) return breathe(c, 'runout', 2.2);
    enter(c, 'bet', TURN);
    advance(c, h.order[h.order.length - 1]);
  }
  function swap(c, id, idx) {
    const h = c.g.h,
      keep = h.hole[id].filter((_, i) => !idx.includes(i)),
      toss = h.hole[id].filter((_, i) => idx.includes(i));
    for (let n = toss.length; n > 0; n--) {
      if (!h.deck.length) {
        h.deck = shuffle(h.discards);
        h.discards = [];
      }
      keep.push(h.deck.pop());
    } // discards come back only when the deck is empty
    h.discards.push(...toss);
    h.hole[id] = keep;
    h.drew[id] = toss.length;
    h.said[id] = toss.length ? say('swapped {n}', { n: toss.length }) : say('kept them all');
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
      if (last && (!who.length || (who.length === last.who.length && who.every(x => last.who.includes(x)))))
        last.n += n;
      else out.push({ n, who });
    }
  };
  function payout(c) {
    const g = c.g,
      h = g.h,
      left = inHand(g);
    h.cur = null;
    h.won = {};
    h.show = left.length > 1;
    h.name = {};
    h.as = {}; // the same, inside a sentence
    const val = {};
    if (h.show)
      for (const id of left) {
        const b = best(h.hole[id], h.board);
        val[id] = b;
        ({ name: h.name[id], as: h.as[id] } = called(b));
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
    const secs = h.show ? 11 : 5,
      over = g.n >= LENS[g.opt.len].n,
      goOn = g.seats.filter(id => (g.stack[id] > 0 || g.rebuy[id]) && !c.byId(id).sit);
    enter(c, 'show', secs); // canRebuy goes by the phase
    // Time to buy back in is a countdown, for whoever is out of chips.
    if (over || !c.players.some(p => !p.sit && canRebuy(c, p))) breathe(c, 'show', secs, over || goOn.length < 2);
  }
  function end(c) {
    table.settle(c);
    c.finish();
  }
  exports.abort = c => {
    if (dealt(c)) return blackjack.abort(c);
    if (c.g.h) refund(c.g);
    table.settle(c);
  }; // ended mid-hand: bets go back
  exports.action = (c, p, a) => {
    const g = c.g,
      h = g.h,
      id = p.id;
    if (g.phase === 'setup') return before.action(c, p, a);
    if (g.phase === 'intro' || mend(c)) return;
    if (isBlackjack(c)) return blackjack.action(c, p, a);
    if (a.rebuy && canRebuy(c, p)) {
      g.rebuy[id] = canRebuy(c, p);
      return;
    }
    if (g.phase === 'draw' && Array.isArray(a.swap) && h.hole[id] && !h.folded[id] && !(id in h.drew)) {
      const i = [...new Set(a.swap)].filter(x => Number.isInteger(x) && x >= 0 && x < 5);
      if (i.length > 3) return say('You can swap up to 3 cards');
      swap(c, id, i);
    }
    if (g.phase !== 'bet' || h.cur !== id || a.k !== g.n + '.' + h.seq) return;
    const bet = h.bet[id] || 0,
      owes = h.high - bet;
    if (a.do === 'fold') {
      h.folded[id] = true;
      h.said[id] = say('folded##poker');
    } else if (a.do === 'call') {
      pay(g, id, owes);
      h.said[id] = say(!g.stack[id] ? 'all in' : owes ? 'called##poker' : 'checked##poker');
    } else if (a.do === 'raise') {
      const max = bet + g.stack[id],
        to = Math.min(max, Math.round(+a.to) || 0);
      if (to <= h.high || (to < h.high + h.raise && to < max))
        return say('Raise to at least {points}##poker', { points: num(Math.min(max, h.high + h.raise)) });
      const was = h.high;
      pay(g, id, to - bet);
      h.raise = Math.max(h.raise, to - was);
      h.high = to;
      h.acted = {};
      h.said[id] = !g.stack[id]
        ? say('all in!')
        : say(was ? 'raised to {points}##poker' : 'bet {points}##poker', { points: num(to) });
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
    if (mend(c)) return;
    const g = c.g,
      h = g.h;
    if (g.phase === 'setup') {
      before.tick(c);
    } else if (g.phase === 'intro') {
      if (!late(c)) return;
      if (c.here.length < kind(c).min) tidy(c); // somebody left. If there are too many now, some wait for a seat
      if (isBlackjack(c)) return blackjack.begin(c);
      sitDown(c);
      hand(c);
    } else if (isBlackjack(c)) {
      blackjack.tick(c);
    } else if (g.phase === 'bet') {
      const p = c.byId(h.cur),
        gone = !c.isOn(p) || excused(c, p); // a small child can't play this, so their turn passes at once
      if (late(c) || gone)
        exports.action(c, p, { k: g.n + '.' + h.seq, do: h.high > (h.bet[h.cur] || 0) ? 'fold' : 'call' });
    } else if (g.phase === 'draw') {
      if (late(c) || inHand(g).every(id => id in h.drew || !c.isOn(c.byId(id)) || excused(c, c.byId(id)))) {
        for (const id of inHand(g)) if (!(id in h.drew)) swap(c, id, []);
        if (canBet(g).length < 2) breathe(c, 'runout', 2.5);
        else {
          enter(c, 'bet', TURN);
          advance(c, h.order[h.order.length - 1]);
        }
      }
    } else if (g.phase === 'runout') {
      if (late(c)) street(c);
    } else if (g.phase === 'show' && late(c)) hand(c);
  };
  // Has chips, but this kind has no cards for so many people.
  const waits = (c, id) => {
    const { h, stack } = c.g;
    return !h.hole[id] && stack[id] > 0 && !c.byId(id).sit && h.order.length >= kind(c).max;
  };
  // Who won how much, and with what.
  function result(c) {
    const { h } = c.g,
      ids = Object.keys(h.won),
      names = namesOf(ids.map(c.byId)),
      points = num(h.total);
    if (ids.length > 1) return say('{names} split {points}!', { names, points });
    if (!h.show) return say('{name} wins {points}!', { name: names, points });
    // A showdown saved by older code has only the name.
    return say('{name} wins {points} with {hand}!', { name: names, points, hand: (h.as || h.name)[ids[0]] });
  }
  exports.tv = c => {
    if (dealt(c)) return blackjack.tv(c);
    const g = c.g,
      h = g.h,
      k = kind(c);
    if (g.phase === 'setup')
      return {
        kicker: 'Points Poker',
        title: k.label,
        lines: [k.about, say.join('  ·  ', BUYS[g.opt.buy].label, LENS[g.opt.len].label)],
        rows: c.players
          .slice()
          .sort((a, b) => (b.bank || 0) - (a.bank || 0))
          .map(p => ({ ...who(p), score: num(p.bank) })),
        note: setup.choosing(c),
      };
    const show = g.phase === 'show',
      pot = show ? h.total : Object.values(h.put).reduce((a, b) => a + b, 0);
    const msg = show
      ? result(c)
      : g.phase === 'draw'
        ? say('Swap up to 3 cards on your phone')
        : g.phase === 'runout'
          ? say('All in! Here come the cards…')
          : say('{name}’s turn', { name: c.byId(h.cur).name });
    return {
      kicker: say.join(
        '  ·  ',
        k.label,
        g.opt.len === 'last'
          ? say('Hand {n}', { n: g.n })
          : say('Hand {n} of {total}', { n: g.n, total: LENS[g.opt.len].n }),
        say('Blinds {small}/{big}', { small: num(g.bb / 2), big: num(g.bb) })
      ),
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
                  : say(waits(c, id) ? 'waiting for a seat' : g.stack[id] ? 'sitting out' : 'out of chips'),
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
  // For small children. Their turn passes by itself, if others are playing.
  exports.onlyToSee = (c, p, { poker: { turn, draw, stake } = {} }) =>
    stake || ((turn || draw) && !excused(c, p)) ? [] : ['poker'];
  function hint(c, id) {
    const h = c.g.h,
      my = h.hole[id];
    if (my.length + h.board.length >= 5) return called(best(my, h.board)).name;
    const n = {};
    my.forEach(x => {
      n[x[0]] = (n[x[0]] || 0) + 1;
    });
    return Object.values(n).some(x => x > 1) ? say('You have a pair') : '';
  }
  exports.phone = (c, p) => {
    if (dealt(c)) return blackjack.phone(c, p);
    const g = c.g,
      h = g.h,
      id = p.id,
      k = kind(c);
    if (g.phase === 'setup')
      return c.lead !== p
        ? {
            title: 'Points Poker',
            note: say('You have {points} points in the bank. The host is setting up the table.', {
              points: num(p.bank),
            }),
          }
        : {
            title: say('Set up the table'),
            picks: before.picks(c),
            note: say('{about}. You have {points} points.', { about: k.about, points: num(p.bank) }),
            buttons: [setup.go(say('Deal the cards!'))],
          };
    const base = { note: table.chipsNote(c, p) },
      re = canRebuy(c, p),
      mine = h.hole[id];
    if (waits(c, id))
      return { ...base, title: say('The table is full'), note: say('You’ll get cards as soon as a seat is free.') };
    if (!mine || (!g.stack[id] && g.phase === 'show' && !h.won[id]))
      return {
        ...base,
        title: say(g.rebuy[id] ? 'You’re back in next hand!' : g.stack[id] ? 'Sit tight' : 'Out of chips!'),
        note: say(
          re ? 'You still have points in the bank.' : g.rebuy[id] ? 'Dealing you in shortly' : 'Watch and heckle.'
        ),
        buttons: re
          ? [{ label: say('Buy back in for {points}', { points: num(re) }), send: { t: 'act', a: { rebuy: 1 } } }]
          : [],
      };
    const cards = { hole: mine, board: h.board, hint: h.folded[id] ? '' : hint(c, id), folded: !!h.folded[id] };
    if (g.phase === 'show')
      return {
        ...base,
        title: h.won[id]
          ? say('You won {points}!', { points: num(h.won[id]) })
          : say(h.folded[id] ? 'Hand over##poker' : 'Not this time'),
        poker: cards,
      };
    if (h.folded[id]) return { ...base, title: say('You folded##poker'), note: say('Next hand soon'), poker: cards };
    if (g.phase === 'draw')
      return id in h.drew
        ? { ...base, title: say(h.drew[id] ? 'Here’s your new hand' : 'Sticking with it'), poker: cards }
        : {
            ...base,
            title: say('Tap the cards to swap'),
            note: say('Up to 3, or keep them all'),
            poker: { ...cards, draw: true },
          };
    if (h.cur !== id)
      return {
        ...base,
        title: h.cur ? say('{name}’s turn', { name: c.byId(h.cur).name }) : say('All in!'),
        poker: cards,
      };
    const bet = h.bet[id] || 0,
      max = bet + g.stack[id],
      owes = Math.min(h.high - bet, g.stack[id]),
      pot = Object.values(h.put).reduce((a, b) => a + b, 0),
      min = Math.min(max, h.high + h.raise);
    return {
      ...base,
      title: say('Your turn!'),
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
  exports._ = { KINDS, blackjack, called, table };
  return exports;
};
