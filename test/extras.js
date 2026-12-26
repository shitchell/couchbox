// Bets, shop, wagers and leaving, against the real modules.
const { games, bets, shop } = require('../games'),
  assert = require('assert');
function world(n, id, on = {}) {
  let now = 1000;
  const all = Array.from({ length: n }, (_, i) => ({
      id: 'p' + i,
      name: 'N' + i,
      color: '#' + i,
      score: 0,
      bank: 1000 * (i + 1),
    })),
    S = {
      screen: 'game',
      players: all,
      used: {},
      gameId: id,
      g: { ids: all.map(p => p.id), phase: 'intro', deadline: 0 },
      prefs: {},
    },
    w = { S, all, over: false },
    away = (w.away = new Set());
  w.c = {
    S,
    all,
    games,
    speed: 1,
    geo: { fresh: () => false },
    settings: { bets: true, sabotage: true, powerups: true, wagers: true, ...on },
    get g() {
      return S.g;
    },
    get now() {
      return now;
    },
    get players() {
      return all.filter(p => S.g.ids.includes(p.id));
    },
    get here() {
      return this.players.filter(p => !p.sit);
    },
    get near() {
      return all.filter(p => !away.has(p.id));
    },
    isOn: p => !away.has(p.id) && !p.sit,
    host: all[0],
    lead: all[0],
    byId: i => all.find(p => p.id === i) || { name: '?' },
    finish: () => {
      w.over = true;
    },
  };
  w.go = s => {
    now += s * 1000;
    if (!w.over) {
      games[id].tick(w.c);
      if (!w.over && games[id].frame) games[id].frame(w.c, 0.033);
    }
  };
  return w;
}
const sum = w => w.all.reduce((t, p) => t + p.bank, 0) + (w.S.stakes || []).reduce((t, s) => t + s.amt, 0);
{
  // bets: a spectator and players; payouts, ties, refunds, no double dipping
  const mk = () => {
    const w = world(4, 'fib');
    w.all[3].sit = true;
    w.S.g.ids = ['p0', 'p1', 'p2'];
    bets.open(w.c);
    assert(bets.isOpen(w.c));
    const A = (i, a) => bets.action(w.c, w.all[i], a);
    assert(/Pick/.test(A(0, { place: 1 })));
    A(0, { set: 'who', v: 'p3' });
    assert.equal(w.S.bet.draft.p0.who, null, 'cannot back a spectator');
    A(0, { set: 'who', v: 'p1' });
    A(0, { set: 'amt', v: 3 });
    A(0, { place: 1 });
    A(0, { set: 'who', v: 'p2' });
    A(0, { place: 1 });
    assert.deepEqual(w.S.bet.done.p0, { who: 'p1', amt: 500 });
    A(1, { pass: 1 });
    w.S.g.deadline = w.c.now + 14000;
    bets.tick(w.c);
    assert.equal(w.S.g.deadline, w.c.now + 14000, 'hurried while someone was choosing');
    A(3, { set: 'who', v: 'p2' });
    A(3, { place: 1 });
    A(2, { pass: 1 });
    bets.tick(w.c);
    assert.equal(w.S.g.deadline, w.c.now + 3000, 'everyone answered');
    assert.equal(w.all[0].bank, 1000, 'charged too early');
    const t = sum(w);
    w.S.g.phase = 'lie';
    bets.tick(w.c);
    bets.tick(w.c);
    assert.equal(sum(w), t);
    assert.equal(w.all[0].bank, 500);
    return [w, t];
  };
  let [w] = mk(),
    t;
  w.all[1].score = 900;
  w.all[2].score = 100;
  bets.settle(w.c);
  assert.equal(w.all[0].bank, 500 + 1500, 'pays 3x');
  assert.equal(w.all[3].bank, 3800);
  assert.equal(w.S.stakes.length, 0);
  assert.equal(w.S.results.length, 2);
  bets.settle(w.c);
  assert.equal(w.all[0].bank, 2000, 'paid twice');
  [w] = mk();
  w.all[1].score = w.all[2].score = 100;
  bets.settle(w.c);
  assert.equal(w.all[0].bank, 500 + 750, 'tie splits');
  [w, t] = mk();
  bets.settle(w.c);
  assert.equal(sum(w), t, 'nobody scored: refund');
  [w, t] = mk();
  bets.refund(w.c);
  bets.refund(w.c);
  assert.equal(sum(w), t, 'ended early: refund once');
}
{
  // shop: price, one each, switches, effects
  const w = world(3, 'brawl');
  games.brawl.start(w.c);
  w.go(20);
  w.go(5);
  assert.equal(w.S.g.phase, 'fight');
  const [a, b] = w.all,
    B = w.S.g.b;
  w.all.forEach((p, i) => Object.assign(B[p.id], { x: i * 300 - 300, y: 0 }));
  assert.equal(shop.list(w.c, a).length, 2);
  w.c.settings.sabotage = false;
  assert(shop.list(w.c, a).every(i => !i.bad));
  assert.equal(typeof shop.buy(w.c, a, { item: 'flip', who: 'p1' }), 'string', 'disabled sabotage still sold');
  w.c.settings.sabotage = true;
  assert.equal(typeof shop.buy(w.c, a, { item: 'flip', who: 'p0' }), 'string', 'sabotaged self');
  const r = shop.buy(w.c, a, { item: 'flip', who: 'p1' });
  assert(/N0 flipped.*N1/.test(r.tv) && r.to === 'p1');
  assert.equal(a.bank, 950);
  assert.equal(typeof shop.buy(w.c, a, { item: 'flip', who: 'p2' }), 'string', 'second sabotage');
  assert.equal(a.bank, 950);
  games.brawl.input(w.c, b, { x: 0, y: 1 });
  const y0 = B.p1.y;
  for (let i = 0; i < 10; i++) games.brawl.frame(w.c, 0.033);
  assert(B.p1.y < y0 - 1, 'flip did nothing');
  w.go(7);
  B.p1.vy = 0;
  const y1 = B.p1.y;
  for (let i = 0; i < 10; i++) games.brawl.frame(w.c, 0.033);
  assert(B.p1.y > y1 + 1, 'flip never wore off');
  b.sit = true;
  games.brawl.leave(w.c, b);
  assert(B.p1.out);
  assert(shop.list(w.c, b).some(i => i.bad) && !shop.list(w.c, b).some(i => !i.bad), 'spectators sabotage only');
  const poor = w.all[2];
  poor.bank = 0;
  assert.equal(shop.list(w.c, poor)[0].cost, 'free');
  shop.buy(w.c, poor, { item: 'turbo' });
  assert.equal(poor.bank, 0);
}
{
  // wager: right adds, wrong takes, never below zero; 50/50 never hides the answer; freeze blocks
  for (let k = 0; k < 30; k++) {
    const w = world(3, 'trivia'),
      T = games.trivia,
      g = w.S.g;
    T.start(w.c);
    w.all.forEach((p, i) => {
      p.score = [4000, 300, 0][i];
    });
    g.n = 9;
    w.go(20);
    g.phase = 'choose';
    g.n = 10;
    g.cats = ['Food', 'Music', 'Science'];
    g.choice = 1;
    w.go(0.1);
    assert.equal(g.phase, 'wager');
    const risk = pick => ({ q: 'wager', pick });
    T.action(w.c, w.all[0], risk(2));
    T.action(w.c, w.all[1], risk(3));
    T.action(w.c, w.all[2], risk(3));
    w.go(0.1);
    assert.equal(g.phase, 'ask');
    assert.deepEqual(g.wager, { p0: 2000, p1: 1000, p2: 1000 });
    shop.buy(w.c, w.all[2], { item: 'half' });
    const o = T.phone(w.c, w.all[2]).options.filter(x => !x.mine);
    assert(o.length === 2 && o.some(x => x.pick === g.right));
    shop.buy(w.c, w.all[0], { item: 'ice', who: 'p1' });
    assert(/frozen/.test(T.action(w.c, w.all[1], { q: 10, pick: 0 })));
    const bad = (g.right + 1) % 4;
    T.action(w.c, w.all[0], { q: 10, pick: bad });
    T.action(w.c, w.all[2], { q: 10, pick: g.right });
    w.go(7);
    T.action(w.c, w.all[1], { q: 10, pick: bad });
    w.go(0.1);
    assert.equal(g.phase, 'reveal');
    assert.deepEqual(
      w.all.map(p => p.score),
      [2000, 0, 1000]
    );
    w.all.forEach(p => {
      T.phone(w.c, p);
    });
    T.tv(w.c);
  }
  const w = world(3, 'trivia', { wagers: false }),
    g = w.S.g;
  games.trivia.start(w.c);
  g.phase = 'choose';
  g.n = 10;
  g.cats = ['Food', 'Music', 'Science'];
  g.choice = 0;
  w.go(0.1);
  assert.equal(g.phase, 'ask', 'wagers off');
  assert(/DOUBLE/.test(games.trivia.tv(w.c).kicker));
}
console.log('PASS');
process.exit(0);
