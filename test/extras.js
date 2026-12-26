// Bets, shop, wagers and leaving, against the real modules.
const { games, bets, shop, screens } = require('../games'),
  { assert, english } = require('./helpers'),
  { isText } = require('../games/say');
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
const offers = (c, p) => english(shop.list(c, p)); // as somebody using English sees them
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
    assert.equal(english(A(0, { place: 1 })), 'Pick who you think will win');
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
  assert.deepEqual(english(w.S.results), ['N0 bet 500 on N1 and won 1,000!', 'N3 bet 200 on N2 and lost it']);
  bets.settle(w.c);
  assert.equal(w.all[0].bank, 2000, 'paid twice');
  [w] = mk();
  w.all[1].score = w.all[2].score = 100;
  bets.settle(w.c);
  assert.equal(w.all[0].bank, 500 + 750, 'tie splits');
  [w, t] = mk();
  bets.settle(w.c);
  assert.equal(sum(w), t, 'nobody scored: refund');
  assert.deepEqual(english(w.S.results), ['Nobody won, so all bets are returned']);
  [w, t] = mk();
  bets.refund(w.c);
  bets.refund(w.c);
  assert.equal(sum(w), t, 'ended early: refund once');
}
{
  // what a bet says, about somebody else and about yourself
  const w = world(3, 'fib'),
    bet = (i, who) => [{ set: 'who', v: who }, { place: 1 }].forEach(a => bets.action(w.c, w.all[i], a)),
    title = i => english(bets.phone(w.c, w.all[i])).title;
  bets.open(w.c);
  bet(0, 'p0');
  bet(1, 'p1');
  bets.action(w.c, w.all[2], { pass: 1 });
  assert.deepEqual([title(0), title(2)], ['50 on yourself!', 'No bet this time']);
  assert.deepEqual(
    english(bets.tv(w.c)).chips.map(x => x.name),
    ['N0: 50 on N0', 'N1: 100 on N1', 'N2']
  );
  w.S.g.phase = 'lie';
  bets.tick(w.c);
  w.all[0].score = 10;
  bets.settle(w.c);
  assert.deepEqual(english(w.S.results), ['N0 bet 50 on themself and won 100!', 'N1 bet 100 on themself and lost it']);
}
{
  // the results screen, with bet results from a room saved before texts could be translated
  const w = world(3, 'fib'),
    tv = () => english(screens.tv({ ...w.c, g: w.S.g, players: w.c.players, url: 'http://x' }));
  Object.assign(w.S, { screen: 'final', code: 'ABCD', results: ['N0 bet 50 on N1 and lost it'] });
  w.all[0].score = 5;
  w.all[0].wins = 1;
  assert.equal(tv().title, 'N0 wins!');
  assert.deepEqual(tv().lines, ['N0 bet 50 on N1 and lost it']);
  assert.deepEqual(tv().foot, { url: 'x', code: 'ABCD' });
  w.all[1].score = 5;
  w.all[1].wins = 2;
  assert.equal(tv().title, 'N0 & N1 tie!');
  assert.deepEqual(
    tv().rows.map(x => x.tag),
    ['1 win  ·  bank 1,000', '2 wins  ·  bank 2,000', 'bank 3,000']
  );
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
  assert(isText(shop.buy(w.c, a, { item: 'flip', who: 'p1' })), 'disabled sabotage still sold');
  w.c.settings.sabotage = true;
  assert(isText(shop.buy(w.c, a, { item: 'flip', who: 'p0' })), 'sabotaged self');
  assert.equal(offers(w.c, a).find(i => i.bad).ask, 'Costs 50 points. Who’s getting it?');
  assert.equal(offers(w.c, a).find(i => !i.bad).ask, null);
  const r = english(shop.buy(w.c, a, { item: 'flip', who: 'p1' }));
  assert.deepEqual([r.tv, r.to, r.say], ['N0 flipped the controls on N1!', 'p1', 'Your controls are backwards!']);
  assert.equal(a.bank, 950);
  assert(isText(shop.buy(w.c, a, { item: 'flip', who: 'p2' })), 'second sabotage');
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
  assert.equal(offers(w.c, poor)[0].cost, 'free');
  assert.equal(offers(w.c, poor).find(i => i.bad).ask, 'It’s free. Who’s getting it?');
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
    assert(/frozen/.test(english(T.action(w.c, w.all[1], { q: 10, pick: 0 }))));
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
  assert(/DOUBLE/.test(english(games.trivia.tv(w.c)).kicker));
}
console.log('PASS');
process.exit(0);
