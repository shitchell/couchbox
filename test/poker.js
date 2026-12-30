// Hand ranking against known cases and a brute-force count, side pots, then thousands of random hands checking every chip.
const { best, called, score, deck, choose } = require('../games/cards'),
  { english } = require('./helpers'),
  say = require('../games/say'),
  { games } = require('../games'),
  G = games.poker,
  assert = require('assert'),
  H = s => s.split(' '),
  name = hand => english(called(hand).name);
const order = [
  '7h 5d 4s 3c 2h',
  'Ah Kd 9s 5c 3h',
  '2h 2d 9s 5c 3h',
  'Ah Ad 9s 5c 3h',
  'Ah Ad Ks 5c 3h',
  '3h 3d 2s 2c Ah',
  'Kh Kd 2s 2c 3h',
  'Kh Kd 3s 3c 2h',
  '2h 2d 2s 5c 3h',
  'Ah 2d 3s 4c 5h',
  '2h 3d 4s 5c 6h',
  'Th Jd Qs Kc Ah',
  '2h 3h 4h 5h 7h',
  'Ah 3h 4h 5h 7h',
  '2h 2d 2s 3c 3h',
  'Ah Ad As Kc Kh',
  '2h 2d 2s 2c 3h',
  'Ah 2h 3h 4h 5h',
  '9h Th Jh Qh Kh',
  'Th Jh Qh Kh Ah',
].map(x => score(H(x)));
order.forEach((v, i) => {
  if (i) assert(v > order[i - 1], 'order ' + i);
});
assert.equal(score(H('Ah Kd 9s 5c 3h')), score(H('As Kc 9d 5h 3d')), 'suits never matter');
assert(/Royal/.test(name(score(H('Th Jh Qh Kh Ah')))));
if (!process.env.FAST) {
  const n = {},
    d = deck();
  for (let a = 0; a < 48; a++)
    for (let b = a + 1; b < 49; b++)
      for (let c = b + 1; c < 50; c++)
        for (let e = c + 1; e < 51; e++)
          for (let f = e + 1; f < 52; f++) {
            const k = Math.floor(score([d[a], d[b], d[c], d[e], d[f]]) / 13 ** 5);
            n[k] = (n[k] || 0) + 1;
          }
  assert.deepEqual(Object.values(n), [1302540, 1098240, 123552, 54912, 10200, 5108, 3744, 624, 40]);
  console.log('all 2,598,960 hands ranked: counts match the textbook exactly');
}
assert(/^Flush/.test(name(best(H('Ah 2h'), H('3h 9h Kh 4d 5s')))));
const P = (p, f = {}) => G.pots(p, f).map(x => x.n + ':' + x.who.join(''));
assert.deepEqual(P({ a: 100, b: 300, c: 300 }), ['300:abc', '400:bc']);
assert.deepEqual(P({ a: 50, b: 200, c: 500 }), ['150:abc', '300:bc', '300:c']);
assert.deepEqual(P({ a: 100, b: 100, c: 40 }, { c: 1 }), ['240:ab']);
// What a hand is called, on its own and in "Ann wins 500 with …".
for (const [cards, alone, inside = alone] of [
  ['Ah Kd 9s 5c 3h', 'Ace high'],
  ['Th Td 9s 5c 3h', 'Pair of 10s', 'a pair of 10s'],
  ['Kh Kd 3s 3c 2h', 'Two pair, Kings and 3s'],
  ['Jh Jd Js 5c 3h', 'Three Jacks'],
  ['Ah 2d 3s 4c 5h', 'Straight, 5 high', 'a straight, 5 high'],
  ['Ah 3h 4h 5h 7h', 'Flush, Ace high', 'a flush, Ace high'],
  ['2h 2d 2s Qc Qh', 'Full house, 2s over Queens', 'a full house, 2s over Queens'],
  ['2h 2d 2s 2c 3h', 'Four 2s'],
  ['9h Th Jh Qh Kh', 'Straight flush, King high', 'a straight flush, King high'],
  ['Th Jh Qh Kh Ah', 'Royal flush'],
])
  assert.deepEqual(english(called(score(H(cards)))), { name: alone, as: inside });
function world(n, o, banks) {
  let now = 0;
  const ps = Array.from({ length: n }, (_, i) => ({
      id: 'p' + i,
      name: 'N' + i,
      color: '#0',
      score: 0,
      bank: banks ? banks[i] : 5000,
    })),
    g = { ids: ps.map(p => p.id) },
    w = { ps, g, over: false };
  w.c = {
    S: { prefs: { poker: o } },
    g,
    get now() {
      return now;
    },
    speed: 1,
    players: ps,
    here: ps,
    all: ps,
    host: ps[0],
    lead: ps[0],
    isOn: () => true,
    byId: id => ps.find(p => p.id === id),
    finish: () => {
      w.over = true;
    },
  };
  w.wait = s => {
    now += s * 1000;
    G.tick(w.c);
  };
  G.start(w.c);
  return w;
}
let hands = 0,
  shows = 0,
  folds = 0,
  sides = 0;
const total = w =>
  Object.values(w.g.stack).reduce((a, b) => a + b, 0) + Object.values(w.g.h.put).reduce((a, b) => a + b, 0);
const t0 = Date.now();
for (const kind of ['holdem', 'draw'])
  for (const n of [2, 3, 4, 8])
    for (const len of ['short', 'last'])
      for (let r = 0; r < (+process.env.R || 6); r++) {
        const banks = Array.from({ length: n }, (_, i) =>
            r % 3 ? Math.floor(Math.random() * 6000) * (r % 2 && !i ? 20 : 1) : 0
          ), // now and then one of them is rich
          w = world(n, { kind, buy: ['small', 'mid', 'all'][r % 3], len }, banks),
          g = w.g,
          before = banks.reduce((a, b) => a + b, 0);
        w.wait(61);
        w.wait(15);
        let sum = total(w),
          last = 1,
          steps = 0;
        const gift = Object.values(g.gift).reduce((a, b) => a + b, 0);
        while (!w.over) {
          assert(++steps < 60000, 'endless');
          const h = g.h;
          if (g.n !== last) {
            last = g.n;
            hands++;
          }
          const tv = JSON.stringify(G.tv(w.c));
          if (g.phase !== 'show')
            for (const id of h.order)
              for (const x of h.hole[id]) {
                assert(!tv.includes('"' + x + '"') || h.board.includes(x), 'TV leaks a card');
                for (const q of w.ps)
                  if (q.id !== id)
                    assert(!JSON.stringify(G.phone(w.c, q)).includes('"' + x + '"'), 'phone leaks a card');
              }
          const cards = [...h.deck, ...h.board, ...Object.values(h.hole).flat(), ...(h.discards || [])];
          assert.equal(cards.length, 52);
          assert.equal(new Set(cards).size, 52, 'duplicate card');
          assert(Object.values(g.stack).every(x => x >= 0 && Number.isInteger(x)));
          if (g.phase === 'bet') {
            const p = w.c.byId(h.cur),
              v = G.phone(w.c, p).poker.turn;
            assert(v && g.stack[p.id] > 0);
            const x = Math.random();
            G.action(w.c, w.c.byId(h.order.find(id => id !== h.cur)), { k: v.k, do: 'fold' });
            assert.equal(g.h.cur, p.id, 'acted out of turn');
            const e =
              x < 0.12 && v.owes
                ? { do: 'fold' }
                : x < 0.7 || !v.raise
                  ? { do: 'call' }
                  : {
                      do: 'raise',
                      to: Math.random() < 0.3 ? v.max : v.min + Math.floor(Math.random() * (v.max - v.min) * 0.3),
                    };
            assert.equal(G.action(w.c, p, { k: v.k, ...e }), undefined);
          } else if (g.phase === 'draw') {
            for (const id of h.order)
              if (!h.folded[id])
                G.action(w.c, w.c.byId(id), { swap: [0, 1, 2, 3, 4].filter(() => Math.random() < 0.35).slice(0, 3) });
            w.wait(0.1);
          } else {
            if (g.phase === 'show') {
              if (h.show) shows++;
              else folds++;
              if (Object.keys(h.won).length > 1) sides++;
              for (const p of w.ps) if (Math.random() < 0.5) G.action(w.c, p, { rebuy: 1 });
            }
            const add = g.phase === 'show' ? Object.values(g.rebuy).reduce((a, b) => a + b, 0) : 0;
            w.wait(12);
            sum += add;
          }
          if (!w.over) assert.equal(total(w), sum, 'chips changed in ' + g.phase);
        }
        assert.equal(
          w.ps.reduce((t, p) => t + p.bank, 0),
          before + gift,
          'bank total'
        );
        assert(w.ps.every(p => p.bank >= 0));
        assert.equal(
          w.ps.reduce((t, p) => t + p.score, 0),
          0,
          'profits must cancel out'
        );
        if (len === 'last') assert.equal(w.ps.filter(p => g.stack[p.id] > 0).length, 1);
      }
{
  const w = world(3, { kind: 'holdem', buy: 'mid', len: 'short' }, [5000, 5000, 100]);
  w.wait(61);
  w.wait(15);
  const v = G.phone(w.c, w.c.byId(w.g.h.cur)).poker.turn;
  G.action(w.c, w.c.byId(w.g.h.cur), { k: v.k, do: 'raise', to: 900 });
  G.abort(w.c);
  G.abort(w.c);
  assert.deepEqual(
    w.ps.map(p => p.bank),
    [5000, 5000, 500],
    'ending early must refund bets'
  );
}
// Very unequal stacks, which "Bring it all" makes possible: the blinds leave the small ones some hands to play, nobody can win more
// from anybody than they had, and what nobody could match goes back.
{
  const { opt } = world(2).g;
  assert.deepEqual([opt.kind, opt.buy], ['holdem', 'small'], 'the defaults');
  for (const buy of ['mid', 'all']) assert.equal(world(2, { buy }).g.opt.buy, buy, 'the room’s own choice');
  const start = banks => {
    const w = world(banks.length, { len: 'last', buy: 'all' }, banks);
    w.wait(61);
    w.wait(15);
    return w;
  };
  for (const [banks, bb] of [
    [[2000, 2000, 2000], 100],
    [[50000, 2000], 200],
    [[50000, 50000, 2000, 2000], 200],
    [[50000, 50000, 0], 50],
    [[0, 0], 20],
  ])
    assert.equal(start(banks).g.bb, bb, 'blinds for ' + banks);
  for (let i = 0; i < 40; i++) {
    const w = start([50000, 2000, 7000]),
      { h } = w.g;
    for (let k = 0; w.g.phase !== 'show'; k++) {
      assert(k < 50);
      const p = w.c.byId(h.cur);
      if (w.g.phase !== 'bet') w.wait(12);
      else {
        const { turn } = G.phone(w.c, p).poker;
        G.action(w.c, p, { k: turn.k, do: turn.raise ? 'raise' : 'call', to: turn.max });
      }
    }
    const { p0, p1, p2 } = w.g.stack;
    assert.equal(p0 + p1 + p2, 59000);
    assert(p0 >= 41000 && p1 <= 6000 && p2 <= 16000, [p0, p1, p2].join());
    assert(h.total <= 16000, 'chips nobody could match were won: ' + h.total);
    // Once the small ones are out, the blinds fit whoever is left.
    if (p1 || p0 < 52000) continue;
    w.g.stack = { p0: 30000, p1: 0, p2: 29000 };
    w.g.n = 4;
    w.wait(12);
    assert.equal(w.g.bb, 1000);
  }
  // Somebody with little joins: the blinds come down for the next hand, not in the middle of this one.
  const w = world(2, { buy: 'all' }, [50000, 50000]);
  w.wait(61);
  w.wait(15);
  assert.equal(w.g.bb, 2000);
  w.ps.push({ id: 'p9', name: 'N9', score: 0, bank: 2000 });
  G.join(w.c, w.ps[2]);
  assert.equal(w.g.bb, 2000);
  G.action(w.c, w.c.byId(w.g.h.cur), { k: '1.' + w.g.h.seq, do: 'fold' });
  w.wait(12);
  assert.equal(w.g.bb, 200);
}
// Twelve people, most of whom jumped in: nobody gets half a hand, whoever was playing keeps their seat, and the next in line gets
// the first one that's free. Hold'em has cards for all twelve.
for (const kind of ['draw', 'holdem']) {
  const w = world(3, { kind, len: 'long' }),
    { g } = w,
    max = kind === 'draw' ? 8 : 12,
    see = i => english(G.phone(w.c, w.ps[i])),
    // Everybody checks or calls, and swaps as many cards as they can.
    next = () => {
      const { n } = g;
      for (let i = 0; g.n === n && !w.over; i++) {
        assert(i < 200);
        const { h } = g,
          cards = [...h.deck, ...h.board, ...Object.values(h.hole).flat(), ...(h.discards || [])];
        assert(cards.length === 52 && new Set(cards).size === 52 && !cards.includes(undefined), 'the deck ran out');
        if (g.phase === 'bet') G.action(w.c, w.c.byId(h.cur), { k: g.n + '.' + h.seq, do: 'call' });
        else {
          if (g.phase === 'draw') for (const id of h.order) G.action(w.c, w.c.byId(id), { swap: [0, 1, 2] });
          w.wait(g.phase === 'draw' ? 0.1 : 12);
        }
      }
    };
  w.wait(61);
  const add = () => {
    const p = { id: 'p' + w.ps.length, name: 'N' + w.ps.length, color: '#0', score: 0, bank: 5000 };
    w.ps.push(p);
    if (!g.ids.includes(p.id)) g.ids.push(p.id);
    G.join(w.c, p);
  };
  w.wait(15);
  for (let i = 3; i < 12; i++) add();
  next();
  assert.equal(g.h.order.length, max);
  if (kind === 'holdem') continue;
  for (const id of ['p0', 'p1', 'p2', 'p3', 'p7']) assert(g.h.order.includes(id), id);
  assert.equal(see(8).title, 'The table is full');
  assert.equal(english(G.tv(w.c)).poker.seats.find(x => x.name === 'N8').said, 'waiting for a seat');
  w.ps[1].sit = true;
  next();
  assert(g.h.order.length === 8 && g.h.order.includes('p8') && !g.h.order.includes('p9'));
  // Coming back doesn't take the seat from whoever got it.
  w.ps[1].sit = false;
  next();
  assert(g.h.order.includes('p8') && !g.h.order.includes('p1'));
  assert.equal(see(1).title, 'The table is full');
  G.abort(w.c);
  assert.equal(
    w.ps.reduce((t, p) => t + p.bank, 0),
    60000
  );
}
{
  // Too many by the time the rules are over: still the game that was chosen, and some wait.
  const w = world(8, { kind: 'draw' });
  w.wait(61);
  w.ps.push({ id: 'p8', name: 'N8', color: '#0', score: 0, bank: 5000 });
  w.g.ids.push('p8');
  w.wait(15);
  assert(w.g.opt.kind === 'draw' && w.g.h.order.length === 8);
}
// Kinds we no longer have, from a room's memory and from a game saved in the middle.
for (const kind of ['omaha', 'wild']) {
  assert.equal(world(3, { kind, buy: 'mid', len: 'long' }).g.opt.kind, 'holdem');
  for (const phase of ['setup', 'intro', 'bet', 'draw', 'runout', 'show'])
    for (const left of [3, 1]) {
      const w = world(3, { kind: 'draw', buy: 'all', len: 'short' }, [9000, 2000, 0]),
        { g } = w;
      if (phase !== 'setup') w.wait(61);
      if (!['setup', 'intro'].includes(phase)) {
        w.wait(15);
        if (phase === 'show') {
          for (let i = 0; g.phase !== 'show'; i++) {
            assert(i < 99);
            G.action(w.c, w.c.byId(g.h.cur), { k: g.n + '.' + g.h.seq, do: 'fold' });
          }
        } else {
          g.phase = phase;
          g.h.hole = Object.fromEntries(g.h.order.map((id, i) => [id, deck().slice(i * 5, i * 5 + 4)]));
          g.h.board = phase === 'draw' ? [] : H('Ah 9d 8c');
        }
      }
      g.opt.kind = kind;
      const chips = g.stack && total(w);
      if (left === 1) w.c.here = w.ps.slice(0, 1);
      for (const p of w.ps) p.sit = !w.c.here.includes(p);
      if (phase !== 'intro')
        for (const v of [G.tv(w.c), ...w.ps.map(p => G.phone(w.c, p))]) assert(v, 'a screen before the first tick');
      w.wait(0.1);
      assert(G._.KINDS[g.opt.kind], phase);
      if (g.stack && !w.over) {
        assert.equal(g.opt.kind, 'holdem');
        assert.equal(total(w), chips, 'chips lost in ' + phase);
        assert(g.phase === 'bet' && g.h.order.every(id => g.h.hole[id].length === 2), 'a new hand of Hold’em');
      }
      for (let i = 0; !w.over && i < 999; i++) w.wait(61);
      assert(w.over, 'never ends');
      if (g.n)
        assert.equal(
          w.ps.reduce((t, p) => t + p.bank, 0),
          g.opt.kind === 'blackjack' ? 11000 : 11500 // blackjack only lends
        );
    }
}
// Who won, with what and how much: whole sentences in both languages, without looking at the English words.
{
  const w = world(2, { kind: 'holdem', buy: 'mid', len: 'short' }),
    { tl } = say.words,
    real = tl.ui;
  w.wait(61);
  w.wait(15);
  const { h } = w.g,
    msg = lang => say.render(lang, G.tv(w.c)).poker.msg;
  h.board = H('Ah 9d 8c 4s 3h');
  h.hole = { p0: H('As Kd'), p1: H('Qs Jd') };
  h.step = 3;
  tl.ui = {
    '{name} wins {points} with {hand}!': 'Panalo si {name} ng {points}, may {hand}!',
    'a pair of {cards}': 'pares na {cards}',
    Aces: 'Alas',
  };
  for (let i = 0; w.g.phase === 'bet' && i < 9; i++)
    G.action(w.c, w.c.byId(h.cur), { k: w.g.n + '.' + h.seq, do: 'call' });
  assert.equal(w.g.phase, 'show');
  assert.equal(msg('en'), `N0 wins ${h.total} with a pair of Aces!`);
  assert.equal(msg('tl'), `Panalo si N0 ng ${h.total}, may pares na Alas!`);
  // Saved by older code: the name is plain text, and there's no other form of it.
  const { as, name } = h;
  delete h.as;
  h.name = { p0: 'Pair of Aces', p1: 'Ace high' };
  assert.equal(msg('en'), `N0 wins ${h.total} with Pair of Aces!`);
  Object.assign(h, { as, name, show: false });
  assert.equal(msg('en'), `N0 wins ${h.total}!`);
  h.won = { p0: 50, p1: 50 };
  assert.equal(msg('en'), `N0 & N1 split ${h.total}!`);
  tl.ui = real;
}
console.log(
  hands,
  'random hands,',
  shows,
  'showdowns,',
  folds,
  'won by folding,',
  sides,
  'with several winners, in',
  ((Date.now() - t0) / 1000).toFixed(0) + 's\nPASS'
);
