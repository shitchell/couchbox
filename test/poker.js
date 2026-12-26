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
].map(x => score(H(x)).v);
order.forEach((v, i) => {
  if (i) assert(v > order[i - 1], 'order ' + i);
});
assert.equal(score(H('Ah Kd 9s 5c 3h')).v, score(H('As Kc 9d 5h 3d')).v, 'suits never matter');
assert(/Royal/.test(name(score(H('Th Jh Qh Kh Ah')))));
if (!process.env.FAST) {
  const n = {},
    d = deck();
  for (let a = 0; a < 48; a++)
    for (let b = a + 1; b < 49; b++)
      for (let c = b + 1; c < 50; c++)
        for (let e = c + 1; e < 51; e++)
          for (let f = e + 1; f < 52; f++) {
            const k = Math.floor(score([d[a], d[b], d[c], d[e], d[f]]).v / 13 ** 5);
            n[k] = (n[k] || 0) + 1;
          }
  assert.deepEqual(Object.values(n), [1302540, 1098240, 123552, 54912, 10200, 5108, 3744, 624, 40]);
  console.log('all 2,598,960 hands ranked: counts match the textbook exactly');
}
{
  const d = deck().filter(x => x[0] !== '2');
  for (let t = 0; t < 60; t++) {
    const r = d.slice().sort(() => Math.random() - 0.5),
      w = 1 + (t % 2),
      real = r.slice(0, 5 - w),
      all = deck();
    let top = 0;
    const go = h => {
      if (h.length === 5) {
        top = Math.max(top, score(h).v);
        return;
      }
      all.forEach(x => go(h.concat(x)));
    };
    go(real);
    assert.equal(score([...real, ...['2h', '2s'].slice(0, w)], '2').v, top, 'wild ' + real);
  }
  assert(/Five Aces/.test(name(score(H('Ah Ad As 2c 2h'), '2'))));
  assert(/Five Aces/.test(name(score(H('Ah 2d 2s 2c 2h'), '2'))));
}
assert(/^Flush/.test(name(best(H('Ah 2h'), H('3h 9h Kh 4d 5s')))));
assert(
  !/^Flush/.test(name(best(H('Ah Kd Qd Js'), H('3h 9h Kh 4h 5s'), { use: 2 }))),
  'Omaha: one heart is not a flush'
);
assert(
  /^Pair of Aces/.test(name(best(H('As Ad Ah Ac'), H('3h 9s Kd 4c 7s'), { use: 2 }))),
  'Omaha: only two aces play'
);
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
assert.deepEqual(english(called(score(H('Ah 2d 9s 5c 3h'), '2'))), {
  name: 'Pair of Aces (wild)',
  as: 'a pair of Aces (wild)',
});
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
for (const kind of ['holdem', 'omaha', 'draw', 'wild'])
  for (const n of [2, 3, 4, 8])
    for (const len of ['short', 'last'])
      for (let r = 0; r < (+process.env.R || 6); r++) {
        const banks = Array.from({ length: n }, () => (r % 3 ? Math.floor(Math.random() * 6000) : 0)),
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
