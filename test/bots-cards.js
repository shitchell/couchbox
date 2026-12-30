// The bots' decisions in Points Poker, Brain Freeze, Pin Drop and Mind Reader, without a server.
const { assert, run } = require('./helpers'),
  { games } = require('../games'),
  { KINDS } = games.poker._,
  bank = require('../games/trivia-questions'),
  { score } = require('../packs/cards/lib/cards'),
  { strength, swaps } = require('../packs/cards/lib/holdings'),
  trivia = require('../bots/brains/trivia'),
  kit = require('../bots/kit'),
  poker = games.poker.brain(kit),
  blackjack = require('../packs/cards/lib/blackjack-moves'),
  pin = games.pin.brain(kit),
  mind = require('../bots/brains/mindreader');
const H = s => s.split(' ').filter(Boolean);
// Always the same "random" numbers.
function dice(seed = 1) {
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
}
const share = (n, fn) => Array.from({ length: n }, fn).filter(Boolean).length / n;
const near = (x, want, by, what) => assert(Math.abs(x - want) <= by, `${what}: ${x} instead of ${want}`);

function pokerTest() {
  const random = dice(),
    win = (hole, board, kind, others, more) =>
      strength(H(hole), H(board), KINDS[kind], others, { trials: 600, random, ...more });
  near(win('Ah As', '', 'holdem', 1), 0.85, 0.05, 'aces against one');
  near(win('Ah As', '', 'holdem', 3), 0.64, 0.07, 'aces against three');
  assert(win('7h 2s', '', 'holdem', 3) < 0.2);
  assert.equal(win('Th Jh', 'Qh Kh Ah 2s 3d', 'holdem', 3), 1, 'a royal flush');
  assert.equal(win('2c 3d', 'Th Jh Qh Kh Ah', 'holdem', 3), 0.25, 'everybody has the board: a split');
  assert(win('2h 2s Ah 7d 9c', '', 'draw', 3) < 0.45);
  assert(win('Ah As 3h 7d 9c', '', 'draw', 7) > 0, 'a full table can use up the deck');

  const kept = hole => H(hole).filter((_, i) => !swaps(H(hole)).includes(i));
  assert.deepEqual(kept('Ah As 3h 7d 9c'), H('Ah As'));
  assert.deepEqual(kept('Ks Kd 3h 3d 9c'), H('Ks Kd 3h 3d'));
  assert.deepEqual(kept('Ah Kh 3h 7h 9c'), H('Ah Kh 3h 7h'), 'one short of a flush');
  assert.deepEqual(kept('5h 6s 7h 8d Kc'), H('5h 6s 7h 8d'), 'one short of a straight');
  assert.deepEqual(kept('5h 6s 7h 8d 9c'), H('5h 6s 7h 8d 9c'), 'a straight');
  const cards = H('Ah Ks 3h 7d 9c 2s 2d Tc');
  for (let i = 0; i < 200; i++) {
    const hole = cards
      .map(c => [random(), c])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 5)
      .map(x => x[1]);
    assert(swaps(hole).length <= 3);
    if (score(hole) >= 4 * 13 ** 5) assert(!swaps(hole).length);
  }

  const turn = { owes: 1000, high: 1000, min: 2000, max: 3000, bb: 50, raise: true },
    does = (what, situation, skill) =>
      share(300, () => poker._.decide({ turn, others: 2, pot: 1150, ...situation }, skill, random).do === what);
  for (const skill of [0.25, 0.6, 0.95]) {
    assert(does('fold', { win: 0.1 }, skill) > 0.95, 'trash against a big bet');
    assert.equal(does('fold', { win: 1 }, skill), 0, 'never fold the nuts');
    assert(does('raise', { win: 1 }, skill) > 0.6);
    const free = { turn: { ...turn, owes: 0, high: 0, min: 50 }, pot: 150 };
    assert.equal(does('fold', { ...free, win: 0 }, skill), 0, 'folding when checking is free');
    const bluffs = does('raise', { ...free, win: 0.1 }, skill);
    assert(bluffs > 0.01 && bluffs < 0.25, 'bluffs now and then: ' + bluffs);
    // All in: no raise on offer. A pot others keep betting past us is worth less.
    assert.equal(does('raise', { turn: { ...turn, raise: false }, win: 1 }, skill), 0);
  }
  for (let i = 0; i < 2000; i++) {
    const high = Math.floor(random() * 500),
      max = high + 1 + Math.floor(random() * 3000),
      min = Math.min(max, high + 50),
      t = { owes: Math.floor(random() * (high + 1)), high, min, max, bb: 50, raise: true },
      a = poker._.decide({ turn: t, win: random(), others: 3, pot: 75 + high }, random(), random);
    if (a.do === 'raise') assert(Number.isInteger(a.to) && a.to >= min && a.to <= max, JSON.stringify([t, a]));
  }
  // 50,000 against somebody with 2,000: no more than they could call.
  for (let i = 0; i < 300; i++) {
    const t = { owes: 0, high: 100, min: 200, max: 50000, bb: 100, raise: true },
      a = poker._.decide({ turn: t, win: 1, others: 1, pot: 40000, most: 2000 }, 0.9, random);
    if (a.do === 'raise') assert(a.to >= 200 && a.to <= 2000, 'bet ' + a.to);
  }
  // The whole turn: 300 left against somebody who bet 3,000. Only 300 of that can be won, so 7-2 folds.
  const seats = [
      { name: 'Bot Ada', bet: '' },
      { name: 'Ann', bet: '3,000' },
    ],
    b = {
      v: {
        poker: {
          hole: H('7h 2s'),
          board: H('Ah Kd Qs'),
          turn: { k: '1.4', owes: 300, high: 3000, pot: 3100, min: 300, max: 300, bb: 50, raise: false },
        },
      },
      board: { v: { kicker: 'Texas Hold’em  ·  Hand 1 of 6', poker: { board: H('Ah Kd Qs'), seats } } },
      me: { name: 'Bot Ada' },
      mem: {},
      skill: 0.95,
    };
  assert(share(20, () => poker.answer(b).a.do === 'fold') > 0.9, 'counted chips it can’t win');
  const button = { send: { t: 'act', a: { rebuy: 1 } } };
  assert.equal(poker.answer({ v: { buttons: [button] } }), button.send);
}

function blackjackTest() {
  const random = dice(5),
    play = (cards, open, double = true) => blackjack.basic(H(cards), open, double);
  for (const [cards, open, want, without = want] of [
    ['8s 8d', 'Td', 'hit'], // no splitting here
    ['Ts 6d', '6d', 'stand'],
    ['Ts 2d', '3d', 'hit'],
    ['Ts 2d', '4d', 'stand'],
    ['Ts 7d', 'Ad', 'stand'],
    ['6s 5d', 'Kd', 'double', 'hit'],
    ['6s 5d', 'Ad', 'hit'],
    ['6s 3d', '2d', 'hit'],
    ['As 7d', 'Qd', 'hit'],
    ['As 7d', '5d', 'double', 'stand'],
    ['As 6d', '5d', 'double', 'hit'],
    ['As 8d', '6d', 'stand'],
    ['As 5d Ts', '7d', 'hit'], // a hard 16
    ['2s 3d', '6d', 'hit'],
  ]) {
    assert.equal(play(cards, open), want, cards + ' against ' + open);
    assert.equal(play(cards, open, false), without, cards + ' against ' + open + ' without doubling');
  }
  for (const [min, max, step] of [
    [50, 50000, 100],
    [50, 500, 10],
    [30, 30, 10],
  ])
    for (let i = 0; i < 500; i++) {
      const n = blackjack.size({ min, max, step }, random(), random);
      assert(Number.isInteger(n) && n >= min && n <= max && n <= Math.max(min, max / 2), 'bet ' + n + ' of ' + max);
    }
  // The buttons on the phone, with and without Double.
  const button = (what, k) => ({ send: { t: 'act', a: { do: what, k } } }),
    phone = buttons => ({
      v: { poker: { hole: H('6s 5d'), board: ['6d', ''], open: true }, buttons },
      board: {},
      chance: () => false,
      skill: 0.95,
    }),
    [hit, stand, double] = ['hit', 'stand', 'double'].map(x => button(x, '2.2'));
  assert.equal(poker.asks(phone([hit, stand, double])), 'blackjack 2.2');
  assert.equal(poker.answer(phone([hit, stand, double])), double.send);
  assert.equal(poker.answer(phone([hit, stand])), hit.send);
  const bet = phone([]);
  bet.v = { poker: { stake: { k: 3, min: 50, max: 2000, step: 10, start: 200 } } };
  assert.equal(poker.asks(bet), 'blackjack bet 3');
  assert.equal(poker.answer(bet).a.k, 3);
}

function triviaTest() {
  const random = dice(2),
    { accuracy, choose, wager } = trivia._;
  const right = (skill, crossed = 0) => {
    let expected = 0;
    const got = share(4000, () => {
      const q = bank[Math.floor(random() * bank.length)],
        options = [...q.wrong, q.a].map((label, pick) => ({ label, pick, mine: pick < crossed }));
      expected += accuracy(skill, 'Bot Ada', q.cat) / 4000;
      const x = choose(q.q, options, skill, 'Bot Ada', random);
      assert(!x.mine, 'pressed an answer the 50/50 crossed out');
      return x.label === q.a;
    });
    return { got, expected };
  };
  for (const [skill, want] of [
    [0.25, 0.5],
    [0.6, 0.7],
    [0.95, 0.9],
  ]) {
    const { got, expected } = right(skill);
    near(got, expected, 0.03, 'right answers at skill ' + skill);
    near(got, want, 0.1, 'right answers at skill ' + skill);
    assert(right(skill, 2).got > got, 'a 50/50 helps');
  }
  const four = [1, 2, 3, 4].map(label => ({ label, pick: label }));
  near(
    share(2000, () => choose('Not in the bank?', four, 1, 'Bot Ada', random).label === 1),
    0.25,
    0.05,
    'an unknown question'
  );
  const risk = skill =>
    Array.from({ length: 300 }, () => wager('Food', skill, 'Bot Ada', random)).reduce((a, b) => a + b);
  assert(risk(0.95) > risk(0.6) && risk(0.6) > risk(0.25), 'the surer, the bigger the wager');
}

function pinTest() {
  const random = dice(3),
    { drop, find } = pin._,
    area = {
      streets: [{ name: 'Elm Street', cls: 1, lines: [[100, 200, 300, 400, 20000, 0]] }],
      pois: [
        { name: 'Elm Street', kind: 'cafe', pts: [[-5, -5]], big: false },
        {
          name: 'Moe’s',
          kind: 'restaurant',
          pts: [
            [1, 1],
            [2, 2],
          ],
          big: false,
        },
      ],
      photos: [{ f: 'p-1.jpg', p: [7, 8], tags: ['landmark'] }],
    };
  const spots = (title, tv) => (find(area, title, tv) || {}).spots;
  assert.deepEqual(spots('Where is Elm Street?', { note: '(street)' }), [
    [100, 200],
    [300, 400],
  ]);
  assert.deepEqual(spots('Where is Elm Street?', { note: '(cafe)' }), [[-5, -5]]);
  assert.deepEqual(spots('Find any Moe’s', { note: 'There are 2 around here.' }), [
    [1, 1],
    [2, 2],
  ]);
  assert.deepEqual(spots('Where was this photo taken?', { photo: '/geo/p-1.jpg' }), [[7, 8]]);
  assert.equal(find(area, 'Where is Nowhere?', { note: '(park)' }), null);
  assert.equal(find(null, 'Where is Elm Street?', {}), null);
  assert.equal(kit.area('../../package'), null);
  const target = { spots: [[8000, -8000]], famous: false },
    off = skill => {
      let sum = 0;
      for (let i = 0; i < 2000; i++) {
        const [x, y] = drop(target, skill, random);
        assert(Number.isInteger(x) && Math.abs(x) < 10000 && Math.abs(y) < 10000);
        sum += Math.hypot(x - 8000, y + 8000) / 2000;
      }
      return sum;
    };
  assert(off(0.95) < off(0.6) * 0.7 && off(0.6) < off(0.25) * 0.8, 'skill brings the pin closer');
  assert(off(0.95) > 300, 'nobody is perfect');
  // Asked for the location because the host sits out: wait for the server's guess, use it, and stop after a few failures.
  const b = { v: { locate: { guess: null } }, mem: {} };
  assert(pin.asks(b) && !pin.answer(b));
  b.v.locate.guess = 'Somewhere';
  for (let i = 0; i < 3; i++) {
    assert(pin.asks(b));
    assert.deepEqual(pin.answer(b), { t: 'geo', guess: 1, r: 4 });
  }
  assert(!pin.asks(b), 'would try to load a map forever');
}

function mindTest() {
  const random = dice(4),
    { favorite, guess } = mind._,
    options = ['Chips', 'Chocolate', 'Cheese', 'Gummy bears'].map((label, pick) => ({ label, pick, q: 3 })),
    names = 'Ada,Bolt,Chip,Dot,Echo,Fuzz,Gizmo,Hal'.split(',').map(x => 'Bot ' + x);
  for (const name of names)
    assert.equal(favorite(name, options).label, favorite(name, options.slice().reverse()).label, 'not consistent');
  assert(new Set(names.map(n => favorite(n, options).label)).size > 1, 'all bots are the same');
  const knows = (skill, about) =>
    share(4000, () => guess('Bot Ada', about, options, skill, random) === favorite(about, options));
  const [easy, normal, hard] = [0.25, 0.6, 0.95].map(skill => knows(skill, 'Bot Bolt'));
  assert(easy < normal && normal < hard && hard < 0.9, [easy, normal, hard].join());

  const v = { title: 'The snack Ann can’t resist', note: 'Guess what Ann will pick', options },
    b = { v, me: { name: 'Bot Ada' }, skill: 0.6 };
  assert.equal(mind.asks(b), 'mind 3');
  const { prompt, read } = mind.claude(b);
  assert(prompt.includes('<player>Ann</player>') && prompt.includes('2: <player>Chocolate</player>'));
  assert.deepEqual(read('2'), { t: 'act', a: { pick: 1, q: 3 } });
  assert.deepEqual(read(' **4.** Gummy bears\n').a.pick, 3);
  for (const bad of ['', '0', '5', '-', 'Cheese']) assert.equal(read(bad), null, bad);
  const mine = { ...b, v: { ...v, note: '⭐ This one’s about YOU. Be honest!' } };
  assert(/that is you/.test(mind.claude(mine).prompt));
  assert.equal(mind.answer(mine).a.pick, favorite('Bot Ada', options).pick);
}

run(async () => {
  pokerTest();
  blackjackTest();
  triviaTest();
  pinTest();
  mindTest();
}, 30);
