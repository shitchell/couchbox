// Blackjack: the rules on known cards, then whole games in real rooms: every point accounted for, and nothing shown too early.
// Then what good play is worth, by playing it a lot, and what can be won with the house's loan alone.
const { assert, english } = require('./helpers'),
  { logs, open } = require('./pretend-room'),
  bj = require('../games/blackjack'),
  table = require('../games/table'),
  { enter } = require('../games/lib'),
  { basic } = require('../bots/blackjack'),
  { total, natural, payback, dealerDraws } = bj._;
const H = s => s.split(' ');

// ---- what cards add up to
for (const [cards, n, soft] of [
  ['2s 3d', 5, false],
  ['Ts Jd', 20, false],
  ['Qs Kd', 20, false],
  ['As 6d', 17, true],
  ['As Ad', 12, true],
  ['As Ad Ah 8s', 21, true],
  ['As 6d Td', 17, false],
  ['As Kd', 21, true],
  ['As Ad Ts 9d', 21, false],
  ['As Ad Ts Td', 22, false],
  ['9s 8d 5h', 22, false],
])
  assert.deepEqual(total(H(cards)), { n, soft }, cards);
assert(natural(H('As Td')) && natural(H('Kd Ah')) && !natural(H('7s 7d 7h')) && !natural(H('Ts Kd')));
// The dealer stands on every 17, also with an ace that counts as 11.
for (const [cards, draws] of [
  ['Ts 6d', true],
  ['Ts 7d', false],
  ['As 6d', false],
  ['As 5d', true],
  ['As 5d Ts', true],
])
  assert.equal(dealerDraws(H(cards)), draws, cards);
// What a bet of 100 comes back as.
for (const [mine, dealer, back, why] of [
  ['Ts 9d', 'Ts 8d', 200, 'higher'],
  ['Ts 8d', 'Ts 9d', 0, 'lower'],
  ['Ts 8d', '9s 9d', 100, 'a tie'],
  ['As Td', 'Ts 9d', 250, 'blackjack pays 3 to 2'],
  ['As Td', '7s 7d 7h', 250, 'blackjack beats another 21'],
  ['As Td', 'Ah Kd', 100, 'two blackjacks'],
  ['7s 7d 7h', 'Ah Kd', 0, 'the dealer’s blackjack beats another 21'],
  ['7s 7d 7h', '9s 2d Th', 100, 'both 21'],
  ['2s 3d', 'Ts 6d Th', 200, 'the dealer went over'],
  ['Ts 6d Th', 'Ts 6d Tc', 0, 'both over: the player lost first'],
])
  assert.equal(payback(100, H(mine), H(dealer)), back, why);
assert.equal(payback(25, H('As Td'), H('Ts 9d')), 63, 'whole points');

// ---- one hand with chosen cards. World: people with these banks, sitting down.
let clock = 0;
function world(banks, opt = {}) {
  const ps = banks.map((bank, i) => ({ id: 'p' + i, name: 'N' + i, color: '#0' + i, icon: 'ghost', score: 0, bank })),
    w = { ps, over: false, away: new Set() };
  w.g = { ids: ps.map(p => p.id), opt: { kind: 'blackjack', buy: 'all', len: 'short', ...opt } };
  w.c = {
    g: w.g,
    get now() {
      return clock;
    },
    speed: 1,
    players: ps,
    get here() {
      return ps.filter(p => !p.sit);
    },
    isOn: p => !p.sit && !w.away.has(p.id),
    byId: id => ps.find(p => p.id === id),
    finish: () => (w.over = true),
  };
  w.wait = secs => {
    clock += secs * 1000;
    if (!w.over) bj.tick(w.c);
  };
  w.act = (i, a) => {
    clock += 1000; // not a double tap
    return bj.action(w.c, ps[i], a);
  };
  w.bet = (...list) => {
    list.forEach((bet, i) => w.act(i, bet ? { k: w.g.n, bet } : { k: w.g.n, pass: 1 }));
    w.wait(0.1);
  };
  // The cards everybody gets, then those that come next, in order.
  w.deals = (hands, dealer, next = '') => {
    const { h } = w.g;
    hands.forEach((cards, i) => (h.hole['p' + i] = H(cards)));
    h.dealer = H(dealer);
    h.done = Object.fromEntries(h.order.filter(id => natural(h.hole[id])).map(id => [id, true]));
    h.shoe = next ? H(next).reverse() : [];
    enter(w.c, 'play', 35); // the cards it really dealt may have been the dealer's blackjack, with a shorter clock
  };
  w.does = (i, what) => w.act(i, { do: what, k: w.g.n + '.' + w.g.h.hole['p' + i].length });
  w.finish = () => {
    for (let k = 0; w.g.phase !== 'show'; k++) {
      assert(k < 60, 'stuck in ' + w.g.phase);
      w.wait(w.g.phase === 'dealer' ? 3 : 0.1);
    }
  };
  w.nets = () => ps.map(p => w.g.h.net[p.id]);
  bj.begin(w.c);
  return w;
}
const phone = (w, i) => english(bj.phone(w.c, w.ps[i])),
  tv = w => english(bj.tv(w.c)),
  labels = v => (v.buttons || []).map(b => b.label);
{
  // Hit and stand, a bust, a tie, a double and a blackjack, all at once.
  const w = world([2000, 2000, 2000, 2000, 2000]);
  w.bet(100, 200, 300, 400, 100);
  if (w.g.phase !== 'play') w.g.phase = 'play'; // the real cards had a blackjack; these don't
  w.deals(['Ts 2d', 'Ts 6d', 'Ts 9d', '6s 5d', 'As Kd'], '9s 5d', '9h Kc 8h 5c');
  assert.deepEqual(labels(phone(w, 0)), ['Hit', 'Stand', 'Double']);
  assert.equal(phone(w, 0).poker.hint, 'You have 12');
  assert.deepEqual(labels(phone(w, 4)), [], 'nothing to decide with a blackjack');
  w.does(0, 'hit'); // 21: stands by itself
  assert(w.g.h.done.p0 && phone(w, 0).title === 'You’re done');
  w.does(1, 'hit'); // 26
  assert(w.g.h.done.p1 && /^Over 21: you lost 200/.test(phone(w, 1).title));
  w.does(2, 'stand');
  assert.equal(w.g.phase, 'play', 'somebody is still deciding');
  w.does(3, 'double'); // 19, for 800
  assert.deepEqual([w.g.stack.p3, w.g.h.bet.p3], [1200, 800]);
  w.does(3, 'hit');
  assert.equal(w.g.h.hole.p3.length, 3, 'one card only after doubling');
  w.finish(); // the dealer: 14, 19
  assert.deepEqual(w.g.h.dealer, H('9s 5d 5c'));
  assert.deepEqual(w.nets(), [100, -200, 0, 0, 150]);
  assert.deepEqual(Object.values(w.g.stack), [2100, 1800, 2000, 2000, 2150]);
  assert.deepEqual(
    tv(w).poker.seats.map(x => x.said),
    ['+100', '−200', 'a tie', 'a tie', '+150']
  );
}
{
  // Doubling wins or loses twice the bet, and isn't there without the chips or with more than two cards.
  for (const [next, net] of [
    ['Th 9c', 2000],
    ['2h 6c', -2000],
  ]) {
    const w = world([2000]);
    w.bet(1000);
    w.deals(['6s 5d'], 'Ts 4d', next);
    w.does(0, 'double');
    w.finish();
    assert.deepEqual(w.nets(), [net]);
  }
  const w = world([2000]);
  w.bet(1001);
  w.deals(['6s 5d'], 'Ts 4d', '2h 2c 2d');
  assert(!labels(phone(w, 0)).includes('Double'));
  w.does(0, 'double');
  assert.deepEqual([w.g.h.bet.p0, w.g.h.hole.p0.length], [1001, 2], 'doubled without the chips');
  const x = world([2000]);
  x.bet(100);
  x.deals(['2s 3d'], 'Ts 7d', '2h 2c');
  x.does(0, 'hit');
  x.does(0, 'double');
  assert.deepEqual([x.g.h.bet.p0, x.g.h.hole.p0.length], [100, 3], 'doubled with three cards');
}
{
  // Everybody over: the dealer turns over the second card and takes no more. The same when all have blackjack.
  const w = world([2000, 2000]);
  w.bet(100, 100);
  w.deals(['Ts 6d', 'Ts 5d'], '2s 3d', 'Th Tc Td');
  w.does(0, 'hit');
  w.does(1, 'hit');
  w.finish();
  assert.deepEqual([w.g.h.dealer.length, ...w.nets()], [2, -100, -100]);
  const x = world([2000]);
  x.bet(100);
  x.deals(['As Td'], '2s 3d', 'Th Tc Td');
  x.finish();
  assert.deepEqual([x.g.h.dealer.length, ...x.nets()], [2, 150]);
}
{
  // The dealer's own blackjack ends the hand before anybody decides, and a blackjack ties with it. Found among real cards.
  let seen = 0;
  for (let i = 0; seen < 5; i++) {
    assert(i < 2000);
    const w = world([2000, 2000]);
    w.bet(100, 100);
    if (!natural(w.g.h.dealer)) continue;
    seen++;
    assert.equal(w.g.phase, 'dealer');
    assert.equal(tv(w).poker.msg, 'The dealer turns over a card…', 'told too early');
    w.finish();
    assert.deepEqual(
      w.nets(),
      w.g.h.order.map(id => (natural(w.g.h.hole[id]) ? 0 : -100))
    );
    assert.equal(tv(w).poker.msg, 'The dealer has blackjack!');
  }
}
{
  // The clock runs out while betting: no bet, no loss. While deciding: they stand. Phones that are gone aren't waited for, unless all are.
  const w = world([2000, 2000, 2000]);
  w.act(0, { k: 1, bet: 100 });
  w.act(1, { k: 1, bet: 100 });
  w.wait(5);
  assert.equal(w.g.phase, 'stake');
  w.wait(25);
  assert.deepEqual(w.g.h.order, ['p0', 'p1']);
  assert.equal(phone(w, 2).title, 'Sit tight');
  w.deals(['Ts 2d', '2s 2d'], 'Ts 7d', '5h');
  w.does(0, 'hit');
  w.wait(5);
  assert.equal(w.g.phase, 'play');
  w.away.add('p0');
  w.wait(1);
  assert.equal(w.g.phase, 'play');
  w.away.add('p1');
  w.away.add('p2');
  w.wait(1);
  assert.equal(w.g.phase, 'play', 'with every phone gone the clock decides');
  w.wait(35);
  assert(w.g.phase === 'dealer' && w.g.h.done.p1);
  w.finish();
  assert.deepEqual(w.nets(), [0, -100, undefined]);
  assert.equal(w.g.stack.p2, 2000);
  // Nobody bets at all: it still ends.
  const x = world([2000]);
  for (let i = 0; !x.over; i++) {
    assert(i < 7);
    x.wait(26);
  }
  assert.deepEqual([x.ps[0].bank, x.ps[0].score], [2000, 0]);
}
{
  // Bets: everything you have, never more, and nothing that makes no sense.
  const w = world([50000, 30, 2000]);
  assert.equal(phone(w, 0).poker.stake.max, 50000);
  for (const a of [{ bet: 100 }, { k: 2, bet: 100 }, { k: 1, bet: 'x' }, { k: 1, bet: 1.5 }, { k: 1, bet: null }])
    w.act(0, a);
  assert.deepEqual(w.g.h.bet, {});
  w.act(0, { k: 1, bet: 50000 });
  w.act(0, { k: 1, bet: 100 });
  w.act(2, { k: 1, bet: -5 });
  assert.deepEqual([w.g.stack.p0, w.g.h.bet.p0, w.g.h.bet.p2], [0, 50000, 50]);
  w.act(1, { k: 1, bet: 1e9 });
  assert.equal(w.g.h.bet.p1, 500, 'brought 30 and got 470');
  // Two taps in a row are one card.
  w.wait(0.1);
  w.deals(['2s 3d', '2s 3d', '2s 3d'], 'Ts 7d', '2h 2c 2d 2s');
  w.does(0, 'hit');
  bj.action(w.c, w.ps[0], { do: 'hit', k: '1.3' });
  assert.equal(w.g.h.hole.p0.length, 3);
  bj.action(w.c, w.ps[1], { do: 'hit', k: '1.3' });
  assert.equal(w.g.h.hole.p1.length, 2, 'a button from another moment');
  w.does(0, 'hit');
  assert.equal(w.g.h.hole.p0.length, 4);
}
{
  // Leaving: before the cards the bet goes back, after that they stand. Alone, that ends the game.
  const w = world([2000, 2000]);
  w.act(0, { k: 1, bet: 100 });
  w.ps[0].sit = true;
  bj.leave(w.c, w.ps[0]);
  assert.deepEqual([w.g.stack.p0, w.g.h.bet], [2000, {}]);
  w.act(1, { k: 1, bet: 100 });
  w.wait(0.1);
  w.deals([], 'Ts 7d', '');
  w.g.h.hole = { p1: H('Ts 8d') };
  w.ps[1].sit = true;
  bj.leave(w.c, w.ps[1]);
  w.finish();
  w.wait(10);
  assert(w.over);
  assert.deepEqual(
    w.ps.map(p => p.bank),
    [2000, 2100]
  );
}
{
  // Ended by the host: bets go back before the cards, and count after that, or somebody alone could throw away bad cards.
  const bank = (hand, dealer, next, phase) => {
    const w = world([2000]);
    if (!hand) w.act(0, { k: 1, bet: 500 });
    else {
      w.bet(500);
      w.deals([hand], dealer, next);
      if (phase) w.g.phase = phase;
      assert(english(bj.endNote(w.c)));
    }
    bj.abort(w.c);
    bj.abort(w.c);
    return w.ps[0].bank;
  };
  assert.equal(bank(), 2000);
  assert.equal(bank('Ts 2d', 'Ts 7d'), 1500);
  assert.equal(bank('Ts 2d', 'Ts 6d', '9h'), 2500, 'the dealer still plays');
  assert.equal(bank('Ts 9d', 'Ts Td', '', 'dealer'), 1500, 'lost already, only not shown yet');
}
{
  // The loan: once, back out of what's left, and never owed.
  const play = (banks, hands, opt) => {
    const w = world(banks, opt);
    for (const [bet, cards, dealer, next] of hands) {
      if (w.over) break;
      w.bet(bet);
      w.deals([cards], dealer, next);
      w.does(0, 'stand');
      w.finish();
      w.wait(10);
    }
    return w;
  };
  const lose = [500, 'Ts 7d', 'Ts 8d'],
    win = [500, 'Ts 9d', 'Ts 8d'];
  let w = play([0], [lose]);
  assert(w.over, 'nothing left, and no second loan');
  assert.deepEqual([w.ps[0].bank, w.ps[0].score], [0, -500]);
  w = play([0], [win]);
  bj.abort(w.c);
  assert.deepEqual([w.ps[0].bank, w.ps[0].score], [500, 500], '1,000 on the table, 500 of it the house’s');
  w = play([0], []);
  bj.abort(w.c);
  assert.equal(w.ps[0].bank, 0, 'free points for sitting down');
  w = play([300], [[100, 'Ts 7d', 'Ts 8d']]);
  bj.abort(w.c);
  assert.deepEqual([w.ps[0].bank, w.ps[0].score], [200, -100]);
  // Losing it all: then the loan, and what they had is gone, but no more than that.
  w = play([2000], [[2000, 'Ts 7d', 'Ts 8d']]);
  assert(!w.over && w.g.stack.p0 === 500 && /lent you 500/.test(phone(w, 0).note));
  bj.abort(w.c);
  assert.deepEqual([w.ps[0].bank, w.ps[0].score], [0, -2000]);
  // Bringing 1,000 at a time: the rest of the bank first.
  w = play([1700], [[1000, 'Ts 7d', 'Ts 8d']], { buy: 'small' });
  assert.deepEqual(labels(phone(w, 0)), ['Buy back in for 700', 'Skip this hand']);
  w.act(0, { k: 2, rebuy: 1 });
  w.act(0, { k: 2, rebuy: 1 });
  assert.deepEqual([w.g.stack.p0, w.g.gift.p0], [700, 0]);
  w.bet(700);
  w.deals(['Ts 7d'], 'Ts 8d');
  w.does(0, 'stand');
  w.finish();
  w.wait(10);
  assert(w.g.stack.p0 === 500 && w.g.gift.p0 === 500);
  // A bank has a limit, or a phone couldn't bring it anywhere.
  w = play([9e8], [[9e8, 'Ts 9d', 'Ts 8d']]);
  bj.abort(w.c);
  assert.equal(w.ps[0].bank, 1e9);
}

// ---- whole games in real rooms. Every chip counted, and the dealer's second card stays secret until it's turned over.
const pickKind = (r, host, len) => {
  host.act({ set: 'kind', v: 'blackjack' });
  if (len) host.act({ set: 'len', v: len });
};
let rooms = 0;
const newCode = () => 'BJ' + 'BCDFGHJKLMNPQRSTVWXZ'[Math.floor(rooms / 20)] + 'BCDFGHJKLMNPQRSTVWXZ'[rooms++ % 20];
for (const n of [1, 1, 1, 2, 3, 5, 12, 12]) {
  const r = open(newCode()),
    all = Array.from({ length: n }, (_, i) => r.join('N' + i)),
    screen = r.tv();
  all[0].say({ t: 'start', game: 'poker' });
  assert.equal(r.g().opt.kind, n === 1 ? 'blackjack' : 'holdem', 'which kind it starts with');
  if (n === 1) {
    all[0].error = null;
    all[0].act({ set: 'kind', v: 'draw' });
    assert.equal(all[0].error, 'That one needs 2 players');
    assert.equal(r.g().opt.kind, 'blackjack');
  }
  pickKind(r, all[0], n % 2 ? 'long' : 'short');
  if (rooms % 2) all[0].act({ set: 'buy', v: 'all' });
  assert(!all[0].view.picks.find(x => x.key === 'len').options.some(o => o.v === 'last'), 'the last one standing?');
  let hands = 0,
    top = 0,
    before;
  for (let i = 0; r.state().screen === 'game'; i++) {
    assert(i < 9000, 'never ends');
    const g = r.g(),
      { h } = g;
    if (!g.stack || g.settled) {
      all[0].act({ go: 1 });
      all[0].say({ t: 'skip' });
      r.wait();
      continue;
    }
    const held = Object.values(g.stack).reduce((a, b) => a + b, 0),
      bets = g.phase === 'show' ? 0 : Object.values(h.bet).reduce((a, b) => a + b, 0),
      house = Object.values(g.gift).reduce((a, b) => a + b, 0) + Object.values(g.bought).reduce((a, b) => a + b, 0),
      won = g.phase === 'show' ? Object.values(h.net).reduce((a, b) => a + b, 0) : 0;
    assert(Object.values(g.stack).every(x => Number.isInteger(x) && x >= 0));
    if (g.phase !== 'stake') {
      // 6 decks: no card more than 6 times
      const count = {};
      for (const x of [...h.shoe, ...h.dealer, ...Object.values(h.hole).flat()]) count[x] = (count[x] || 0) + 1;
      assert(Object.keys(count).length === 52 && Object.values(count).every(x => x === 6), 'cards');
      const hidden = h.open < 2,
        faces = screen.view.poker.dealer.cards;
      assert.deepEqual(faces.filter(Boolean), h.dealer.slice(0, h.open));
      assert.equal(faces.includes(''), hidden);
      for (const c of all) if (c.view.poker) assert.deepEqual(c.view.poker.board, faces, 'a phone knows more');
      if (hidden) for (const c of [screen, ...all]) assert(!/shoe|"dealer":\["/.test(JSON.stringify(c.view)));
    }
    // Between hands the total only changes by what was won or lost, or brought.
    if (before && before.n === g.n && g.phase !== 'show')
      assert.equal(held + bets - house, before.sum, 'chips changed in ' + g.phase);
    if (g.phase === 'show' && before.phase !== 'show') {
      assert.equal(held - house, before.sum + won, 'paid out wrong');
      hands++;
    }
    before = { n: g.n, phase: g.phase, sum: held + bets - house };
    if (g.phase === 'show') before.sum = held - house;
    for (const c of all) {
      const v = c.view;
      if (v.poker && v.poker.stake && Math.random() < 0.3) {
        const { k, min, max } = v.poker.stake;
        top = Math.max(top, max);
        c.act({ k, bet: Math.random() < 0.1 ? max : min + Math.floor(Math.random() * (max - min) * 0.4) });
      } else if (v.buttons && v.buttons[0] && v.buttons[0].send.t === 'act' && Math.random() < 0.3)
        c.say(v.buttons[Math.floor(Math.random() * v.buttons.length)].send);
    }
    r.wait();
    if (Math.random() < 0.01) all[0].say({ t: 'skip' });
  }
  const s = r.state();
  assert(hands > 0 && s.players.every(p => p.bank >= 0));
  for (const p of s.players) assert.equal(p.bank, Math.max(0, 2000 + Math.max(-2000, p.score)), 'the bank');
  const best = Math.max(...s.players.map(p => p.score));
  if (best <= 0) assert.equal(screen.view.title, 'The house wins!');
  else assert(/wins|tie/.test(screen.view.title));
  console.log(n + ' playing: ' + hands + ' hands, ' + s.players.map(p => p.score).join(' '));
}
{
  // Joining and leaving in the middle, and a room that starts Hold'em with two and has one left when the rules are over.
  const r = open(newCode()),
    ann = r.join('Ann'),
    bob = r.join('Bob');
  ann.say({ t: 'start', game: 'poker' });
  pickKind(r, ann);
  r.skipTo(ann, S => S.g.phase === 'stake');
  ann.act({ k: 1, bet: 100 });
  bob.act({ k: 1, bet: 100 });
  r.wait();
  const cy = r.join('Cy');
  cy.say({ t: 'sit' });
  r.wait();
  assert.equal(r.g().seats.length, 3);
  assert(!cy.view.poker, 'dealt into the middle of a hand');
  bob.say({ t: 'sit' });
  r.skipTo(ann, S => S.g.n === 2 && S.g.phase === 'stake');
  assert(cy.view.poker.stake && cy.view.poker.stake.max === 1000);
  bob.say({ t: 'sit' });
  assert(bob.view.poker.stake, 'coming back');
  // The host's question before ending it says what happens to the bets.
  const ask = c => c.view.ctl.find(x => x.label === 'End game').confirm.note;
  assert.equal(ask(ann), 'Everybody keeps the points they have. Bets that aren’t decided yet are returned.');
  for (const c of [ann, bob, cy]) c.act({ k: 2, bet: 100 });
  r.wait();
  assert(/still counts/.test(ask(ann)));
  ann.say({ t: 'menu' });
  assert.equal(r.state().screen, 'menu');

  ann.say({ t: 'start', game: 'poker' });
  ann.act({ set: 'kind', v: 'holdem' });
  bob.say({ t: 'sit' });
  cy.say({ t: 'sit' });
  r.skipTo(ann, S => S.g.phase === 'stake');
  assert.equal(r.g().opt.kind, 'blackjack');
}
{
  // A restart in the middle of everything.
  const code = newCode(),
    r = open(code),
    ann = r.join('Ann');
  ann.say({ t: 'start', game: 'poker' });
  r.skipTo(ann, S => S.g.phase === 'stake');
  ann.act({ k: 1, bet: 100 });
  const again = open(code),
    back = again.join('', { me: ann.me });
  again.wait();
  assert(['play', 'dealer'].includes(again.g().phase) && again.g().h.bet[ann.me.id] === 100);
  again.skipTo(back, S => S.screen === 'final');
}

// ---- what it's worth, with the game's own cards: good play loses about 1% of its bets
{
  const N = process.env.FAST ? 40000 : 120000,
    w = world([1e9], { len: 'long' });
  let sum = 0,
    squares = 0;
  for (let i = 0; i < N; i++) {
    const { g } = w;
    g.n = 1;
    g.stack.p0 = 1e6;
    g.h = { bet: { p0: 100 }, pass: {}, lent: {} };
    g.phase = 'stake';
    bj._.deal(w.c);
    const { h } = g;
    while (g.phase === 'play' && !h.done.p0) {
      clock += 1000;
      const cards = h.hole.p0;
      bj.action(w.c, w.ps[0], { k: '1.' + cards.length, do: basic(cards, h.dealer[0], cards.length === 2) });
    }
    while (g.phase !== 'show') w.wait(40);
    const x = h.net.p0 / 100;
    sum += x;
    squares += x * x;
  }
  const mean = sum / N,
    error = Math.sqrt((squares / N - mean * mean) / N);
  console.log(
    `good play: ${(100 * mean).toFixed(2)}% of the bet per hand, give or take ${(200 * error).toFixed(2)}, deviation ${Math.sqrt(squares / N).toFixed(2)}`
  );
  assert(mean < 0 + 2 * error, 'good play makes points');
  assert(Math.abs(mean + 0.01) < 4 * error, 'not what the design says: ' + mean);
}
assert(table.LENS.long.n === 12 && table.LENS.short.n === 6);
assert.deepEqual(
  logs.filter(l => l.startsWith('!!')),
  []
);
console.log('PASS');
process.exit();
