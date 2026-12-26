// Hand ranking against known cases and a brute-force count, side pots, then thousands of random hands checking every chip.
const { best, score, deck, choose } = require('../games/cards'),
  { games } = require('../games'),
  G = games.poker,
  assert = require('assert'),
  H = s => s.split(' ');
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
assert(/Royal/.test(score(H('Th Jh Qh Kh Ah')).name));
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
  assert(/Five Aces/.test(score(H('Ah Ad As 2c 2h'), '2').name));
  assert(/Five Aces/.test(score(H('Ah 2d 2s 2c 2h'), '2').name));
}
assert(/^Flush/.test(best(H('Ah 2h'), H('3h 9h Kh 4d 5s')).name));
assert(!/^Flush/.test(best(H('Ah Kd Qd Js'), H('3h 9h Kh 4h 5s'), { use: 2 }).name), 'Omaha: one heart is not a flush');
assert(/^Pair of Aces/.test(best(H('As Ad Ah Ac'), H('3h 9s Kd 4c 7s'), { use: 2 }).name), 'Omaha: only two aces play');
const P = (p, f = {}) => G.pots(p, f).map(x => x.n + ':' + x.who.join(''));
assert.deepEqual(P({ a: 100, b: 300, c: 300 }), ['300:abc', '400:bc']);
assert.deepEqual(P({ a: 50, b: 200, c: 500 }), ['150:abc', '300:bc', '300:c']);
assert.deepEqual(P({ a: 100, b: 100, c: 40 }, { c: 1 }), ['240:ab']);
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
