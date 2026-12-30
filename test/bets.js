// Bets on the game and on rounds: the money, when they're open and for whom in every game, and what others can find out.
const { assert, english } = require('./helpers'),
  { fakeGame } = require('./fake'),
  { TOWN: geo, dir, open, parts, logs } = require('./pretend-room'),
  { bets } = parts,
  { DEFAULTS } = require('../games/every-game'),
  fs = require('fs'),
  path = require('path');

// ---- the money, with a made-up game whose rounds we steer: w.round is what its round() returns
function world(n, more = {}) {
  const w = fakeGame({
      players: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'N' + i, bank: 1000 * (i + 1) })),
      game: { round: () => w.round, mayBet: (...a) => w.mayBet(...a), ...more },
      g: { uid: 'u' },
    }),
    { all } = w;
  Object.assign(w, { round: null, mayBet: () => true });
  w.bet = i => english(bets.phone(w.c, all[i]));
  w.place = (i, who, amt, id = (w.bet(i) || {}).id) => english(bets.place(w.c, all[i], { id, who: 'p' + who, amt }));
  w.banks = () => all.map(p => p.bank);
  w.play = (phase, round) => {
    w.S.g.phase = phase;
    w.round = round;
    bets.tick(w.c);
  };
  return w;
}
const stakes = S => [...(S.stakes || []), ...((S.g && S.g.side && S.g.side.stakes) || [])];
{
  // Ended early: rounds that are over stay won or lost, for good. Only the bet on the game and the round that's going on come back.
  for (const end of ['refund', 'cutShort']) {
    const w = world(3),
      [a, b, c] = w.all;
    bets.open(w.c);
    w.place(2, 0, 300); // on the game
    w.play('ask', { n: 1, open: true });
    w.place(1, 0, 100); // right
    w.place(2, 1, 200); // wrong
    w.play('ask', { n: 1, open: false });
    assert.deepEqual(w.banks(), [1000, 1900, 2500]);
    a.score = 500;
    w.play('reveal', { n: 2, open: true });
    const decided = w.banks();
    assert(decided[1] > 2000 && decided[2] === 2500, decided.join());
    w.place(1, 2, 150);
    w.play('ask', { n: 2, open: false });
    assert.equal(b.bank, decided[1] - 150);
    c.score = 900; // it would have won, but the round isn't over
    bets[end](w.c);
    assert.deepEqual(w.banks(), [1000, decided[1], 2800], end);
    if (end === 'cutShort')
      assert.deepEqual(w.S.results.all.map(x => x.amt).sort(), [150, 300], 'what it says came back');
  }
}
{
  // on the game: a spectator and players
  const mk = () => {
    const w = world(4);
    w.all[3].sit = true;
    bets.open(w.c);
    assert.deepEqual(
      w.bet(3).who.map(x => x.name),
      ['N0', 'N1', 'N2']
    );
    assert.deepEqual(
      w.bet(0).who.map(x => x.name),
      ['Me!', 'N1', 'N2']
    );
    assert.equal(w.place(0, 3, 100), 'You can’t bet on them now', 'cannot back a spectator');
    assert.equal(w.bet(0).mine, null);
    w.place(0, 2, 50);
    assert.equal(w.bet(0).mine.text, '50 on N2!');
    w.place(0, 1, 99999); // changed, and no more than half the bank
    assert.deepEqual([w.bet(0).mine.who, w.bet(0).mine.amt, w.bet(0).max], ['p1', 500, 500]);
    w.place(3, 2, 200);
    bets.tick(w.c);
    assert.deepEqual(w.banks(), [1000, 2000, 3000, 4000], 'charged too early');
    const { id } = w.bet(0);
    w.play('lie');
    bets.tick(w.c);
    assert.deepEqual(w.banks(), [500, 2000, 3000, 3800]);
    assert.equal(w.bet(0), null);
    assert.equal(w.place(0, 1, 100, id), 'late');
    assert.deepEqual(w.banks(), [500, 2000, 3000, 3800], 'a late bet cost something');
    return w;
  };
  const end = (scores, want, mine) => {
    const w = mk();
    scores.forEach((s, i) => (w.all[i].score = s));
    for (let i = 0; i < 2; i++) bets.settle(w.c); // the second time must do nothing
    assert.deepEqual(w.banks(), want);
    if (mine) assert.deepEqual(mine, w.said);
    return w;
  };
  end([0, 900, 100], [2000, 2000, 3000, 3800]); // three can win: 3 times the bet
  end([0, 100, 100], [500 + 750, 2000, 3000, 3800 + 300]); // a tie splits it
  end([0, 0, 0], [1000, 2000, 3000, 4000]); // nobody scored
  const w = mk();
  bets.refund(w.c);
  bets.refund(w.c);
  assert.deepEqual(w.banks(), [1000, 2000, 3000, 4000], 'ended early: back once');
}
{
  // what people read afterwards
  const w = world(3);
  bets.open(w.c);
  [
    [0, 0, 50],
    [1, 0, 100],
    [2, 2, 150],
  ].forEach(a => w.place(...a));
  assert.equal(w.bet(0).mine.text, '50 on yourself!');
  w.play('lie');
  w.all[0].score = 10;
  bets.settle(w.c);
  w.S.screen = 'final';
  assert.deepEqual(
    w.all.map(p => english(bets.news(w.c, p))),
    ['Your bet on yourself won 100!', 'Your bet on N0 won 200!', 'Your bet on yourself lost 150']
  );
  assert.deepEqual(
    english(bets.tv(w.c)).chips.map(x => [x.name, x.points, x.won]),
    [
      ['N1: 100 on N0', '+200', true],
      ['N0: 50 on N0', '+100', true],
      ['N2: 150 on N2', '−150', false],
    ]
  );
}
{
  // on rounds: only what was won in this one counts, and the scores are never touched
  const w = world(3);
  w.all[0].score = 9000;
  w.play('reveal', { n: 2, open: true });
  assert.equal(w.bet(1).id, 'u 2');
  assert.deepEqual([w.bet(1).min, w.bet(1).max], [50, 200], 'less than on the game');
  w.place(1, 2, 200);
  w.place(0, 0, 100);
  w.play('ask', { n: 2, open: true });
  assert.deepEqual(w.banks(), [1000, 2000, 3000]);
  w.play('ask', { n: 2, open: false });
  assert.deepEqual(w.banks(), [900, 1800, 3000]);
  w.all[2].score += 500;
  w.all[0].score += 100;
  w.play('reveal', { n: 3, open: true });
  assert.deepEqual(w.banks(), [900, 1800 + 600, 3000]);
  assert.deepEqual(
    w.all.map(p => p.score),
    [9100, 0, 500]
  );
  assert.equal(english(bets.news(w.c, w.all[1])), 'Your bet on N2 won 400!');
  assert.equal(w.bet(1).id, 'u 3');
  assert.equal(w.place(1, 2, 100, 'u 2'), 'late', 'a bet meant for the round before');
  w.play('scores', { n: 3, open: true });
  assert.equal(bets.news(w.c, w.all[1]), null, 'only for a moment');
  // A round that closes and ends in one tick, without points, and then the end of the game.
  w.place(1, 2, 100);
  w.play('reveal', { n: 4, open: true });
  assert.deepEqual(w.banks(), [900, 2400, 3000], 'nobody scored in it');
  assert.equal(english(bets.news(w.c, w.all[1])), 'Nobody scored, so you get your bet back');
  w.place(1, 2, 100);
  bets.settle(w.c);
  assert.deepEqual(w.banks(), [900, 2400, 3000], 'round 4 never came');
}
{
  // A closed round when the game stops, one way or the other.
  for (const stop of ['refund', 'settle']) {
    const w = world(3);
    w.play('reveal', { n: 2, open: true });
    w.place(1, 2, 200);
    w.play('ask', { n: 2, open: false });
    assert.equal(w.all[1].bank, 1800);
    bets[stop](w.c);
    bets[stop](w.c);
    assert.deepEqual(w.banks(), [1000, 2000, 3000], stop);
  }
  // The host switches round bets off: before it closes nobody pays, after that it's settled as usual.
  for (const closed of [false, true]) {
    const w = world(3);
    w.play('reveal', { n: 2, open: true });
    w.place(1, 2, 200);
    if (closed) w.play('ask', { n: 2, open: false });
    w.c.settings.roundBets = false;
    assert.equal(w.bet(1), null);
    bets.tick(w.c);
    w.all[2].score = 5;
    w.play('reveal', { n: 3, open: true });
    assert.deepEqual(w.banks(), [1000, closed ? 2400 : 2000, 3000]);
    assert(!w.S.g.side, 'still open');
  }
  // Whoever you bet on leaves before it closes: no charge. After that it counts.
  for (const closed of [false, true]) {
    const w = world(4);
    w.play('reveal', { n: 2, open: true });
    w.place(1, 2, 200);
    if (closed) w.play('ask', { n: 2, open: false });
    w.all[2].sit = true;
    w.play('ask', { n: 2, open: false });
    w.all[0].score = 5;
    w.play('reveal', null);
    assert.equal(w.all[1].bank, closed ? 1800 : 2000);
  }
  // With everybody else gone it would be free money.
  {
    const w = world(3);
    w.play('reveal', { n: 2, open: true });
    w.place(1, 2, 200);
    w.all[0].sit = w.all[1].sit = true;
    assert.equal(w.bet(1), null);
    w.play('ask', { n: 2, open: false });
    w.all[2].score = 5;
    w.play('reveal', null);
    assert.equal(w.all[1].bank, 2000);
  }
  // Somebody jumps in with a head start: that isn't winning the round.
  {
    const w = world(3);
    w.S.g.ids.pop();
    w.play('reveal', { n: 2, open: true });
    w.S.g.ids.push('p2');
    w.all[2].score = 700;
    bets.joined(w.c, w.all[2]);
    w.place(0, 1, 100);
    w.play('ask', { n: 2, open: false });
    w.all[1].score = 10;
    w.play('reveal', null);
    assert.equal(w.all[0].bank, 1100);
  }
}
{
  // who can't bet at all: an empty bank, a bot that isn't playing, somebody the game says no to
  const w = world(4);
  w.all[0].bank = 0;
  Object.assign(w.all[3], { bot: true, sit: true });
  bets.open(w.c);
  assert.equal(w.bet(0), null);
  assert.equal(w.bet(3), null);
  assert.equal(w.place(0, 1, 50, 'u game'), 'late');
  w.all[0].bank = 30; // all of it, and no less
  assert.deepEqual([w.bet(0).min, w.bet(0).max], [30, 30]);
  w.place(0, 1, 1);
  w.all[0].bank = 10; // spent some before the rules were over
  w.play('lie');
  assert.equal(w.all[0].bank, 0);
  bets.refund(w.c);
  assert.equal(w.all[0].bank, 10);
  // Odd amounts and targets
  w.play('reveal', { n: 2, open: true });
  for (const amt of ['50', null, NaN, Infinity, 1.5, [100]]) w.place(1, 2, amt);
  assert.equal(w.bet(1).mine, null);
  for (const who of ['p9', null, 'length', '__proto__'])
    assert.equal(english(bets.place(w.c, w.all[1], { id: 'u 2', who, amt: 50 })), 'You can’t bet on them now');
  w.place(1, 2, -500);
  assert.equal(w.bet(1).mine.amt, 50);
  // The game's own rules, on the server and on the sheet
  w.mayBet = (c, p, who) => p !== w.all[1] && who !== w.all[2];
  assert.equal(w.bet(1), null);
  assert.equal(w.place(1, 2, 50, 'u 2'), 'late');
  assert(!w.bet(2).who.some(x => x.id === 'p2'));
  assert.equal(w.place(2, 2, 50), 'You can’t bet on them now');
  bets.tick(w.c);
  assert.deepEqual(w.S.g.side.placed, {}, 'it stopped being allowed: cancelled');
}
for (let bank = 1; bank < 3e9; bank = Math.ceil(bank * 1.07)) {
  // The slider always has sensible ends, and every step on it is a bet the server takes.
  const w = world(2);
  w.all[0].bank = bank;
  bets.open(w.c);
  const { min, max, step, start } = w.bet(0);
  assert([min, max, step, start].every(Number.isInteger) && 0 < min && min <= start && start <= max && max <= bank);
  assert(max <= Math.max(50, bank / 2) && (max - min) % step === 0 && (max - min) / step <= 100, 'bank ' + bank);
}

// ---- real rooms
const last = c => c.view;
const put = (c, who, amt) => {
  const b = last(c).bet;
  if (b) c.say({ t: 'bet', id: b.id, who: who || b.who[0].id, amt: amt || b.min });
  return b;
};
let made = 0;
const newCode = () => 'B' + String(1000 + made++).replace(/\d/g, d => 'CDFGHJKLMN'[d]);
const answer = (c, i) => {
  const v = last(c),
    o = (v.options || []).filter(x => !x.mine);
  if (v.input) c.act({ key: v.input.key, text: 'x' + i + c.me.id });
  if (v.draw) c.act({ key: v.draw.key, drawing: [{ c: 0, p: [1, 1, 9, 9] }] });
  if (v.map) c.act({ n: v.map.n, pin: [i * 100, 0] });
  if (o.length) c.act({ pick: o[i % o.length].pick, q: o[i % o.length].q });
};

// ---- when a round's bets are open, and for whom. A second opinion about the games we have: one that isn't here is held to usual() below.
// open: phases in which people can bet on the round that's coming or going on, from round 2 unless first says otherwise.
// no: who can't.
const ROUNDS = {
  trivia: { open: 'reveal scores choose wager ask' },
  fib: { open: 'reveal scores lie vote' },
  doodle: { open: 'reveal scores lie vote', no: g => (/reveal|scores/.test(g.phase) ? g.queue[0] : g.r.artist) },
  oddone: { open: 'reveal scores write' },
  pin: { open: 'reveal scores ask' },
  mindreader: { open: 'reveal scores ask', no: g => (/reveal|scores/.test(g.phase) ? g.order[g.n] : g.about) },
  comeback: { open: 'reveal scores write', first: 1 },
  brawl: { open: 'reveal' },
  maze: { open: 'reveal' },
  blast: { open: 'reveal' },
  snake: { open: 'reveal' },
  hop: { open: 'done reveal' },
  farm: { open: 'done reveal' },
  tag: { open: 'reveal' },
  catch: { open: 'reveal' },
  frog: { open: 'reveal' },
  telephone: null, // no rounds
  scribble: null, // nobody is meant to win one
  battle: null, // one battle is the game
  poker: null, // bets of its own
};
for (const game in ROUNDS) assert(parts.games[game], 'no such game any more: ' + game);
// Without a round() there's nothing to bet on. With one, bets are open in every breather with a round to come, and at most in the first
// phase after it: not even there if things move. For everybody the game's own mayBet() allows.
const BREATHER = /^(reveal|scores|done)$/;
function usual(id) {
  const game = parts.games[id];
  if (game.round === DEFAULTS.round) return null;
  let live, first;
  parts.games[id] = { ...game, round: c => game.round((live = c)) };
  return {
    is(g) {
      if (g.breather) first = null;
      else if (!first) first = g.phase;
      return g.breather ? !g.ending : !game.frame && g.phase === first;
    },
    may: id => live.here.some(who => game.mayBet(live, live.byId(id), who)),
  };
}
for (const game of Object.keys(parts.games)) {
  const listed = game in ROUNDS,
    rule = listed ? ROUNDS[game] : usual(game),
    due = new Set(); // the breathers it had, if it isn't listed
  const r = open(newCode(), { geo }),
    all = ['Ann', 'Bob', 'Cy', 'Dee'].map(name => r.join(name)),
    phases = new Set();
  all[0].say({ t: 'set', id: 'bets', value: false });
  all[0].say({ t: 'start', game });
  for (let i = 0; r.state().screen === 'game'; i++) {
    assert(i < 9000, game);
    const g = r.g(),
      bet = all.map(c => last(c).bet);
    if (rule && g.phase !== 'intro' && g.phase !== 'setup') {
      const n = bet.find(Boolean) && +bet.find(Boolean).id.split(' ')[1],
        no = n && rule.no && rule.no(g),
        fits = listed ? rule.open.split(' ').includes(g.phase) : rule.is(g);
      if (!listed && BREATHER.test(g.phase) && !g.ending) due.add(g.phase);
      if (n) {
        assert(fits, game + ' ' + g.phase + ' is open');
        assert(n >= (rule.first || 2), game + ': round ' + n);
        phases.add(g.phase);
        all.forEach((c, k) => {
          const may = listed ? c.me.id !== no : rule.may(c.me.id);
          assert.equal(!!bet[k], may, game + ' ' + g.phase + ': ' + c.me.name);
        });
      }
    } else assert(!bet.some(Boolean), game + ' ' + g.phase);
    // Everybody answers, one by one: open until the last has, then closed at once.
    if (i % 4 === 3) all.forEach((c, k) => answer(c, k));
    const now = r.g();
    if (
      rule &&
      (listed ? now.phase === 'ask' || (now.phase === 'write' && now.ans) : !now.breather) &&
      all.every(c => (now.votes || now.pins || {})[c.me.id] != null || (now.ans && now.ans[c.me.id]))
    )
      assert(!all.some(c => last(c).bet), game + ': still open after the last answer');
    r.frame(0.2);
    if (i % 4 === 1) all[0].say({ t: 'skip' });
    r.wait();
  }
  if (listed)
    assert.deepEqual(
      [...phases].sort(),
      rule ? rule.open.split(' ').sort() : [],
      game + ' was never open in some phase'
    );
  else for (const phase of rule ? due : []) assert(phases.has(phase), game + ' was never open in ' + phase);
}
{
  // Brain Freeze: once you've answered, not on yourself any more. What you had stands, and others can still be chosen.
  const r = open(newCode()),
    [ann, bob] = ['Ann', 'Bob', 'Cy'].map(name => r.join(name));
  ann.say({ t: 'start', game: 'trivia' });
  r.skipTo(ann, S => S.g.phase === 'ask' && S.g.n === 2);
  put(ann, ann.me.id, 60);
  ann.act({ pick: 0, q: 2 });
  assert(!last(ann).bet.who.some(x => x.id === ann.me.id));
  assert(last(bob).bet.who.some(x => x.id === ann.me.id));
  put(ann, ann.me.id, 200);
  assert.equal(ann.error, 'You can’t bet on them now');
  r.wait();
  assert.equal(last(ann).bet.mine.amt, 60);
  // Time runs out: closed at once, not at the next tick.
  put(bob, ann.me.id, 70);
  ann.say({ t: 'skip' });
  assert.equal(last(bob).bet, null);
  bob.got.length = 0;
  bob.say({ t: 'bet', id: r.g().uid + ' 2', who: ann.me.id, amt: 200 });
  assert(bob.got.some(m => m.t === 'late'));
  r.wait();
  const all = r.g().betNews.all;
  assert.deepEqual(all.map(x => x.amt).sort(), [60, 70]);
}
{
  // Mind Reader with two: a single guesser would win or get it back.
  const r = open(newCode()),
    [ann, bob] = ['Ann', 'Bob'].map(name => r.join(name));
  ann.say({ t: 'start', game: 'mindreader' });
  r.skipTo(ann, S => {
    if (S.g && !['setup', 'intro'].includes(S.g.phase)) assert(!last(ann).bet && !last(bob).bet);
    return S.screen === 'final';
  });
}

// ---- secret or not
{
  const r = open(newCode()),
    [ann, bob, cy] = ['Ann', 'Bob', 'Cy'].map(name => r.join(name)),
    tv = r.tv(),
    quiet = (who, amt) => {
      for (const c of [bob, cy, tv]) c.got.length = 0;
      put(ann, who, amt);
      for (const c of [bob, cy]) assert.deepEqual(c.got, [], 'another phone heard about it');
      return tv.got;
    };
  for (const stage of ['game', 'round']) {
    if (stage === 'game') ann.say({ t: 'start', game: 'fib' });
    else r.skipTo(ann, S => S.g.phase === 'reveal');
    const before = last(tv),
      got = quiet(bob.me.id, 100);
    assert.equal(before.bets, 0);
    assert.deepEqual(got, [{ ...got[0], v: { ...before, bets: 1 } }], 'the TV hears a number, and nothing else');
    assert.equal(quiet(cy.me.id, 60).length, 0, 'changing it doesn’t show');
    assert(!JSON.stringify(last(bob)).includes(bob.me.name + '!'));
  }
  // not secret: who, how much and on whom, once per change
  ann.say({ t: 'set', id: 'secretBets', value: false });
  const said = () => tv.got.filter(m => m.t === 'say').map(m => m.m);
  tv.got.length = 0;
  put(ann, bob.me.id, 80);
  put(ann, bob.me.id, 80);
  assert.deepEqual(said(), ['Ann: 80 on Bob']);
  // afterwards everybody may know, also when it was secret
  ann.say({ t: 'set', id: 'secretBets', value: true });
  r.skipTo(ann, S => S.g.phase === 'vote');
  cy.act({ pick: r.g().r.options.findIndex(o => o.truth) });
  r.skipTo(ann, S => S.g.phase === 'reveal');
  assert.deepEqual(
    last(tv).chips.map(x => [x.name, x.points]),
    [['Ann: 80 on Bob', '−80']]
  );
  assert.equal(last(ann).news, 'Your bet on Bob lost 80');
  assert.equal(last(cy).news, null);
  r.skipTo(ann, S => S.g.phase === 'scores');
  assert.equal(last(tv).chips, null);
}

// ---- no way through a room makes or loses points. Whatever happens, what somebody has (their bank and what's staked) only
// changes by what the results say, and by their score at the end.
const has = S =>
  Object.fromEntries(
    S.players.map(p => [p.id, p.bank + stakes(S).reduce((n, s) => n + (s.id === p.id ? s.amt : 0), 0)])
  );
const net = list => {
  const out = {};
  for (const s of list || []) out[s.id] = (out[s.id] || 0) + s.net;
  return out;
};
const { seeded } = (() => {
  let x = 7;
  return { seeded: () => (x = (x * 16807) % 2147483647) / 2147483647 };
})();
const oneOf = list => list[Math.floor(seeded() * list.length)];
let settled = 0,
  restarts = 0;
for (const game of ['trivia', 'fib', 'doodle', 'mindreader', 'comeback', 'oddone', 'brawl', 'snake', 'farm'])
  for (const [finish, bots] of [
    [true, false],
    [false, false],
    [true, true],
    [false, true],
  ]) {
    const id = newCode();
    let r = open(id),
      people = ['Ann', 'Bob', 'Cy', 'Dee'].map(name => r.join(name));
    const robo = bots && r.bot('Robo'),
      start = has(r.state());
    people[0].say({ t: 'start', game });
    let before = has(r.state()),
      seen = null;
    // After each thing that happens
    const check = what => {
      const S = r.state(),
        now = has(S),
        news = S.g && S.g.betNews ? JSON.stringify([S.g.uid, S.g.n, S.g.round, S.g.queue, S.g.betNews]) : null,
        won = news && news !== seen ? net(S.g.betNews.all) : {};
      if (news && news !== seen) settled += S.g.betNews.all.length;
      seen = news;
      if (S.screen === 'game')
        for (const p of S.players) {
          assert(Number.isInteger(p.bank) && p.bank >= 0, what + ': bank ' + p.bank);
          assert.equal(
            now[p.id] - (before[p.id] ?? now[p.id]),
            won[p.id] || 0,
            [game, S.g.phase, what, p.name].join(', ')
          );
        }
      before = now;
    };
    const stop = 40 + Math.floor(seeded() * 60);
    for (let i = 0; r.state().screen === 'game' && (finish || i < stop); i++) {
      assert(i < 9000);
      const c = oneOf(people);
      for (const x of people)
        if (seeded() < 0.3)
          (put(x, oneOf(last(x).bet ? last(x).bet.who : [{}]).id, 10 * Math.floor(seeded() * 40)), check('bet'));
      if (seeded() < 0.3) people.forEach((x, k) => (answer(x, k + i), check('answer')));
      if (seeded() < 0.06) (c.say({ t: 'sit' }), check('leaves or jumps in'));
      if (seeded() < 0.03) (r.join('Late' + i, {}), check('somebody new'));
      if (seeded() < 0.05)
        (people[0].say({ t: 'pause' }), check('pause'), people[0].say({ t: 'pause' }), check('resume'));
      if (seeded() < 0.04) (people[0].say({ t: 'set', id: 'roundBets', value: seeded() < 0.7 }), check('switch'));
      if (seeded() < 0.05) {
        restarts++;
        const again = people.map(x => x.me);
        r = open(id);
        people = again.map(me => r.join('', { me }));
        if (robo) r.bot('', { me: robo.me });
        check('restart');
      }
      if (seeded() < 0.5) {
        people[0].say({ t: 'skip' });
        const S0 = r.state();
        r.wait();
        const S = r.state();
        if (S.screen === 'final' && !bots) {
          const now = has(S),
            won = net([
              ...(S.g.betNews && JSON.stringify(S.g.betNews) !== JSON.stringify(S0.g.betNews) ? S.g.betNews.all : []),
              ...S.results.all,
            ]);
          for (const p of S.players.filter(p => S.g.ids.includes(p.id)))
            assert.equal(
              now[p.id] - before[p.id],
              Math.max(0, p.score) + (won[p.id] || 0),
              game + ' at the end: ' + p.name
            );
        } else if (S.screen === 'game') check('next');
      }
      r.frame(0.2);
    }
    if (!finish) {
      const early = has(r.state()),
        { players, screen, g } = r.state();
      if (screen === 'game') for (const p of players) if (g.ids.includes(p.id)) early[p.id] += p.score; // they keep that
      people[0].say({ t: 'menu' });
      assert.deepEqual(stakes(r.state()), []);
      const now = has(r.state());
      if (!bots) assert.deepEqual(now, early, game + ' ended early');
    }
    assert(!stakes(r.state()).length);
    if (bots)
      for (const p of Object.keys(start)) assert.equal(has(r.state())[p], 2000, game + ': practice changed a bank');
  }
assert(settled > 150 && restarts > 30, 'too little happened: ' + settled + ' bets, ' + restarts + ' restarts');
console.log(settled + ' round bets settled, ' + restarts + ' restarts');

{
  // A room saved by the version before, with people's bets on the rules screen, including one "no bet".
  const id = newCode(),
    r = open(id),
    [ann, bob] = ['Ann', 'Bob', 'Cy'].map(name => r.join(name));
  ann.say({ t: 'start', game: 'fib' });
  const S = r.state();
  S.bet = {
    draft: { [ann.me.id]: { who: bob.me.id, amt: 1 } },
    done: { [ann.me.id]: { who: bob.me.id, amt: 200 }, [bob.me.id]: null },
    odds: 3,
  };
  delete S.settings.roundBets;
  delete S.settings.secretBets;
  delete S.g.breather;
  fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify(S));
  const later = open(id),
    [a2, b2] = [ann, bob].map(c => later.join('', { me: c.me })),
    tv = later.tv();
  assert.equal(last(a2).bet.mine.text, '200 on Bob!');
  assert.equal(last(b2).bet.mine, null);
  assert.equal(last(tv).bets, 1);
  assert.deepEqual([later.settings().roundBets, later.settings().secretBets], [true, true]);
  later.skipTo(a2, x => x.g.phase === 'lie');
  assert.equal(later.p('Ann').bank, 1800);
  a2.say({ t: 'menu' });
  assert.equal(later.p('Ann').bank, 2000);
}
{
  // Visiting another room while a stake is out, which makes the phone's copy newer: what's staked stays staked, and what was won or
  // lost there counts. Also when the server restarts meanwhile.
  for (const stage of ['game', 'round'])
    for (const restart of [false, true])
      for (const elsewhere of [0, 300, -300]) {
        const id = newCode();
        let r = open(id);
        const [ann, bob] = ['Ann', 'Bob', 'Cy'].map(name => r.join(name));
        ann.say({ t: 'start', game: 'oddone' });
        if (stage === 'round') r.skipTo(ann, S => S.g.phase === 'reveal');
        const { bank } = bob.me;
        put(bob, ann.me.id, 200);
        bob.leave();
        r.skipTo(ann, S => S.g.phase === 'vote');
        assert.equal(r.p('Bob').bank, bank - 200, stage);
        let host = ann;
        if (restart) {
          r = open(id);
          host = r.join('', { me: ann.me });
        }
        const back = r.join('', { me: { ...bob.me, rev: 50, bank: bank + elsewhere } });
        assert.equal(r.p('Bob').bank, bank - 200 + elsewhere, stage + ': the stake came back by itself');
        assert(back.me.bank === bank - 200 + elsewhere && back.me.rev > 50, 'their phone has to hear');
        host.say({ t: 'menu' });
        assert.equal(r.p('Bob').bank, bank + elsewhere);
      }
}
{
  // The stake leaves, but the phone never hears it: it still has the old bank, and says so when it's back from another room.
  const r = open(newCode()),
    [ann, bob] = ['Ann', 'Bob', 'Cy'].map(name => r.join(name)),
    { rev, bank } = bob.me,
    phone = { ...bob.me, told: { rev, bank } };
  ann.say({ t: 'start', game: 'oddone' });
  put(bob, ann.me.id, 500);
  r.skipTo(ann, S => S.g.phase === 'write'); // sent, but lost on the way
  bob.leave();
  const back = r.join('', { me: { ...phone, rev: 50 } });
  assert.deepEqual([r.p('Bob').bank, back.me.bank], [1500, 1500]);
  // Back again with the same copy, as our answer got lost too. That's nothing new.
  r.join('', { me: { ...phone, rev: 50, bank: 2300 } });
  r.join('', { me: { ...phone, rev: 50, bank: 2300 } });
  assert.equal(r.p('Bob').bank, 1800);
  ann.say({ t: 'menu' });
  assert.equal(r.p('Bob').bank, 2300);
}
{
  // Something was won here while the phone was away, and then the server restarted: the phone and its other rooms hear about it.
  const [here, there] = [newCode(), newCode()];
  let a = open(here);
  const b = open(there),
    ann = a.join('Ann'),
    bob = a.join('Bob');
  a.join('Cy');
  const other = b.join('', { me: bob.me });
  other.leave();
  ann.say({ t: 'start', game: 'trivia' });
  a.skipTo(ann, S => S.g.phase === 'ask');
  bob.act({ pick: a.g().right, q: a.g().n });
  bob.leave();
  a.skipTo(ann, S => S.screen === 'final');
  const { bank } = a.p('Bob');
  assert(bank > 2000);
  a = open(here);
  const again = a.join('', { me: bob.me });
  assert.equal(again.me.bank, bank);
  again.leave();
  assert.equal(b.join('', { me: again.me }).me.bank, bank, 'the other room took it away');
}
{
  // Whoever you bet on leaves: your bet is gone at once, and you can choose again.
  const r = open(newCode()),
    [ann, bob, cy, dee] = ['Ann', 'Bob', 'Cy', 'Dee'].map(name => r.join(name)),
    tv = r.tv();
  ann.say({ t: 'start', game: 'fib' });
  put(bob, cy.me.id, 300);
  put(ann, dee.me.id, 300);
  cy.say({ t: 'sit' });
  assert(last(bob).bet && !last(bob).bet.mine && last(ann).bet.mine);
  r.wait();
  assert.equal(last(tv).bets, 1);
  cy.say({ t: 'sit' });
  assert.equal(last(bob).bet.mine, null, 'it came back with them');
}
{
  // Without a breather before the winner, how the bets on that round went is on the results screen.
  const r = open(newCode(), { config: { lastBreather: 0 } }),
    [ann, bob] = ['Ann', 'Bob', 'Cy'].map(name => r.join(name)),
    tv = r.tv();
  ann.say({ t: 'start', game: 'oddone' });
  put(bob, ann.me.id, 100);
  r.skipTo(ann, S => S.g.phase === 'write' && S.g.n === 6);
  put(ann, bob.me.id, 60);
  r.skipTo(ann, S => S.screen === 'final');
  assert.deepEqual(
    last(tv).chips.map(x => x.name),
    ['Bob: 100 on Ann', 'Ann: 60 on Bob']
  );
  assert(last(ann).news && last(bob).news);
}
{
  // One player on two phones has one bet, and both show it.
  const r = open(newCode()),
    ann = r.join('Ann');
  r.join('Bob');
  ann.say({ t: 'start', game: 'fib' });
  const other = r.join('', { me: ann.me });
  put(ann, ann.me.id, 100);
  put(other, r.p('Bob').id, 300);
  assert.equal(last(ann).bet.mine.text, '300 on Bob!');
  assert.deepEqual(last(ann).bet, last(other).bet);
  r.skipTo(ann, S => S.g.phase === 'lie');
  assert.equal(r.p('Ann').bank, 1700);
}
{
  // A full room doesn't push out a spectator who has points in a bet, or they'd be gone with them.
  const r = open(newCode()),
    people = Array.from({ length: 12 }, (_, i) => r.join('P' + i));
  people[11].say({ t: 'sit' });
  people[0].say({ t: 'start', game: 'fib' });
  put(people[11], people[0].me.id, 100);
  r.skipTo(people[0], S => S.g.phase === 'lie');
  people[11].leave();
  r.wait(20000);
  assert.equal(r.join('New').error, 'The room is full');
  people[0].say({ t: 'menu' });
  assert.equal(r.p('P11').bank, 2000);
  assert(!r.join('New').error);
}
assert.deepEqual(
  logs.filter(l => l.startsWith('!!')),
  []
);
console.log('PASS');
process.exit();
