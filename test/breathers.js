// Breathers (pauses with nothing to do) and config.json: which phases are which in every game, how long the one before the winner
// is, and that screens hear when to hide the clock.
const { assert } = require('./helpers'),
  { fakeGame } = require('./fake'),
  { open, parts, logs } = require('./pretend-room'),
  { read } = require('../config');

// ---- config.json: defaults for whatever is missing or odd
const STANDARD = {
  url: null,
  trustProxy: false,
  webapp: true,
  heartCount: false,
  breatherClock: false,
  lastBreather: 5,
  betsClosedSecs: 1.5,
};
for (const given of [{}, null, undefined, [], 'x', { lastbreather: 9 }]) assert.deepEqual(read(given), STANDARD);
assert.deepEqual(read(require('../config.json')), STANDARD, 'the file we ship says the same');
{
  const odd = [];
  const bad = {
    url: 5,
    trustProxy: 'yes',
    webapp: 0,
    heartCount: 1,
    breatherClock: null,
    lastBreather: -1,
    betsClosedSecs: '2',
  };
  assert.deepEqual(
    read(bad, name => odd.push(name)),
    STANDARD
  );
  assert.deepEqual(odd, Object.keys(bad));
  for (const v of [NaN, Infinity, 61, [5], true]) assert.equal(read({ lastBreather: v }).lastBreather, 5);
  const good = {
    url: 'https://x',
    trustProxy: true,
    webapp: false,
    heartCount: true,
    breatherClock: true,
    lastBreather: 0,
    betsClosedSecs: 0,
  };
  assert.deepEqual(
    read(good, () => assert.fail()),
    good
  );
}

// ---- every phase of every game: is there something to do in it, or not? A second opinion about the games we have. One that isn't here is
// held to the usual: reveal, scores and done are breathers, and any other phase has a clock. If that's not how it is, add it.
const PHASES = {
  trivia: { countdown: 'intro choose wager ask', breather: 'reveal scores' },
  fib: { countdown: 'intro lie vote', breather: 'reveal scores' },
  doodle: { countdown: 'intro draw lie vote', breather: 'reveal scores' },
  oddone: { countdown: 'intro write vote', breather: 'reveal scores' },
  mindreader: { countdown: 'setup intro ask', breather: 'reveal scores' },
  comeback: { countdown: 'intro write vote', breather: 'reveal scores' },
  scribble: { countdown: 'setup intro start make show', breather: 'gallery deal thanks' }, // pick: only if chosen, see scribble.js
  telephone: { countdown: 'intro make vote', breather: 'show reveal' },
  brawl: { countdown: 'intro ready fight', breather: 'reveal' },
  maze: { countdown: 'intro ready run', breather: 'reveal' },
  snake: { countdown: 'setup intro ready play', breather: 'reveal' },
  hop: { countdown: 'intro ready play', breather: 'done reveal' },
  farm: { countdown: 'intro ready play', breather: 'done reveal' },
  tag: { countdown: 'intro ready play', breather: 'reveal' },
  catch: { countdown: 'intro ready play', breather: 'reveal' },
  frog: { countdown: 'intro play', breather: 'reveal' },
  blast: { countdown: 'intro ready aim', breather: 'fly reveal' },
  battle: { countdown: 'setup intro draw place turn', breather: 'look reveal' },
  poker: { countdown: 'setup intro bet', breather: 'show', maybe: 'runout' }, // draw: only in one kind
  pin: { countdown: 'setup intro ask', breather: 'reveal scores' }, // loading and locate: see pin.js
};
const AREA = {
  id: 'x',
  area: 'x',
  unit: 1,
  miles: 4,
  streets: Array.from({ length: 30 }, (_, i) => ({ name: 'S' + i, cls: 1, lines: [[i * 100, 0, i * 100, 500]] })),
  pois: [],
  photos: [],
};
const geo = { open: () => ({ data: AREA, picks: 1, state: 'ready', fresh: () => true, guessNow() {} }) };
let made = 0;
const code = () => 'QQQ' + 'BCDFGHJKLMNPQRSTVWXZ'[made++ % 20];
// Plays a game in which people only draw and write. Returns every phase: {phase, breather, secs, shown: whether phones have a clock}.
function phases(game, config) {
  const r = open(code() + made, { geo, config }),
    all = ['Ann', 'Bob', 'Cy'].map(name => r.join(name)),
    tv = r.tv(),
    seen = [];
  all[0].say({ t: 'start', game });
  const last = c => c.got.filter(m => m.t === 'view').at(-1);
  let key;
  for (let i = 0; r.state().screen === 'game'; i++) {
    assert(i < 6000, game + ' never ends');
    const g = r.g(),
      now = Date.now();
    if (key !== g.phase + g.deadline) {
      key = g.phase + g.deadline;
      const v = last(all[1]);
      assert.equal(last(tv).breather, v.breather);
      seen.push({
        phase: g.phase,
        breather: g.breather,
        ending: g.ending,
        secs: (g.deadline - now) / 1000,
        hidden: v.breather,
      });
    }
    for (const c of all) if (c.view.draw) c.act({ key: c.view.draw.key, drawing: [{ c: 0, p: [1, 1, 9, 9] }] });
    if (g.phase === 'draw') for (const c of all) c.act({ drawing: [{ c: 0, p: [1, 1, 9, 9] }] });
    if (g.phase === 'write')
      for (const c of all) if (c.view.input) c.act({ key: c.view.input.key, text: 'x' + i + c.me.name });
    if (!PHASES[game] || /^(fight|fly|play|run)$/.test(g.phase)) r.frame(0.1);
    if (i % 5 === 0) all[0].say({ t: 'skip' });
    r.wait();
  }
  return seen;
}
// Blackjack is a kind of Points Poker, with phases of its own. Alone, that's what it starts with.
const BLACKJACK = { countdown: 'setup intro stake play', breather: 'dealer show' };
for (const game in PHASES) assert(parts.games[game], 'no such game any more: ' + game);
for (const game of Object.keys(parts.games).filter(g => !PHASES[g])) {
  const seen = phases(game),
    last = seen.at(-1);
  for (const { phase, breather, hidden } of seen) {
    const usual = /^(reveal|scores|done)$/.test(phase);
    assert.equal(
      !!breather,
      usual,
      game +
        ' ' +
        phase +
        (usual ? ' has a clock: start it with breathe()' : ' is a breather: add it to PHASES in here')
    );
    assert.equal(hidden, usual, game + ' ' + phase + ': the clock');
  }
  assert(
    seen.some(x => !x.breather && !/^(setup|intro)$/.test(x.phase)),
    game + ' never got past its rules'
  );
  assert(last.breather, game + ' ends with ' + last.phase + ', not with a breather');
  for (const x of seen)
    assert.equal(
      !!x.ending,
      x === last,
      game +
        ' ' +
        x.phase +
        ': breathe(c, phase, secs, last) needs last for the one before the winner, and only for that'
    );
}
for (const [game, { countdown, breather, maybe = '' }] of Object.entries(PHASES)) {
  const seen = phases(game);
  for (const { phase, breather: is, hidden } of seen) {
    assert.equal(!!is, (breather + ' ' + maybe).split(' ').includes(phase), game + ' ' + phase);
    assert.equal(hidden, !!is, game + ' ' + phase + ': the clock');
  }
  for (const phase of (countdown + ' ' + breather).split(' '))
    assert(
      seen.some(x => x.phase === phase),
      game + ' never got to ' + phase
    );
  const last = seen.at(-1),
    before = seen.filter(x => x.phase === last.phase && x !== last).map(x => x.secs);
  assert(last.breather, game + ' ends with ' + last.phase);
  assert(last.secs > 4.5 && last.secs <= 5, game + ': ' + last.secs + 's before the winner');
  if (game !== 'poker' && before.length)
    assert(Math.min(...before) > 5.5, game + ': an earlier one was cut short, ' + before);
}
{
  const r = open('ZZZW'),
    ann = r.join('Ann'),
    seen = {};
  let secs;
  ann.say({ t: 'start', game: 'poker' });
  for (let i = 0; r.state().screen === 'game'; i++) {
    assert(i < 6000);
    const g = r.g();
    seen[g.phase] = !!g.breather;
    if (g.phase === 'show' && g.n === 6 && !secs) secs = (g.deadline - Date.now()) / 1000;
    if (g.phase === 'setup' || g.phase === 'intro') ann.say({ t: 'skip' });
    if (g.phase === 'stake') ann.act({ k: g.n, bet: 50 });
    r.wait();
  }
  assert(secs > 4.5 && secs <= 5, 'blackjack: ' + secs + 's before the winner');
  for (const [phase, is] of Object.entries(seen))
    assert.equal(is, BLACKJACK.breather.split(' ').includes(phase), phase);
  assert.deepEqual(Object.keys(seen).sort(), (BLACKJACK.countdown + ' ' + BLACKJACK.breather).split(' ').sort());
}
// ---- the settings
for (const [secs, want] of [
  [3, 3],
  [60, 7],
]) {
  const { secs: got } = phases('trivia', { lastBreather: secs }).at(-1);
  assert(Math.abs(got - want) < 0.5, 'lastBreather ' + secs + ' gave ' + got); // never longer than it was
}
assert.equal(phases('trivia', { lastBreather: 0 }).filter(x => x.phase === 'reveal').length, 9, '0 skips the last one');
assert(
  phases('brawl', { breatherClock: true }).every(x => x.hidden === false),
  'the clock is back'
);
{
  // "Here we go…" after the votes is one too. Paused is still told.
  const r = open('ZZZZ'),
    ann = r.join('Ann'),
    last = () => ann.got.filter(m => m.t === 'view').at(-1);
  r.join('Bob');
  ann.say({ t: 'menu' });
  ann.say({ t: 'vote', game: 'fib' });
  assert.equal(last().breather, false, 'voting is a countdown');
  ann.say({ t: 'go' });
  assert.equal(last().breather, true);
  r.wait(5000);
  assert.equal(last().breather, false, 'the rules');
  r.skipTo(ann, S => S.g.phase === 'reveal');
  ann.say({ t: 'pause' });
  assert(last().breather && last().paused);
}
{
  // Skip ahead says what it skips, so the second of two quick taps doesn't skip what comes next. An older page doesn't say.
  const r = open('ZZZV'),
    ann = r.join('Ann'),
    skip = () => ann.view.ctl.find(b => b.send.t === 'skip').send;
  r.join('Bob');
  ann.say({ t: 'start', game: 'fib' });
  const seen = [];
  for (const next of ['lie', 'vote', 'reveal', 'scores', 'lie']) {
    const send = skip();
    assert(!seen.includes(send.of), 'it’s another one each time');
    seen.push(send.of);
    ann.say(send);
    r.wait();
    assert.equal(r.g().phase, next);
    ann.say(send);
    r.wait();
    assert.equal(r.g().phase, next, 'skipped twice');
  }
  ann.say({ t: 'skip' });
  r.wait();
  assert.equal(r.g().phase, 'vote');
}
{
  // Skipping while Pin Drop loads its map: there's nothing to skip to, and it mustn't hang.
  const none = { open: () => ({ data: null, picks: 0, state: 'loading', fresh: () => false, guessNow() {} }) },
    r = open('ZZZY', { geo: none }),
    ann = r.join('Ann');
  ann.say({ t: 'start', game: 'pin' });
  r.skipTo(ann, S => S.g.phase === 'loading');
  ann.say({ t: 'skip' });
  for (let i = 0; i < 3; i++) r.wait();
  assert.equal(r.g().phase, 'loading');
}
{
  // Mind Reader: everybody still to be asked about leaves, so the reveal is followed by the winner, not by the scores.
  const r = open('ZZZX'),
    all = ['Ann', 'Bob', 'Cy', 'Dee'].map(name => r.join(name)),
    ids = Object.fromEntries(all.map(c => [c.me.id, c]));
  all[0].say({ t: 'start', game: 'mindreader' });
  r.skipTo(all[0], S => S.g.phase === 'ask' && S.g.n === 6);
  for (const id of new Set(r.g().order.slice(6))) ids[id].say({ t: 'sit' });
  const host = Object.values(ids).find(c => c.view.settings.room);
  host.say({ t: 'skip' });
  r.wait();
  assert(r.g().phase === 'reveal' && r.g().deadline - Date.now() <= 5000);
  r.wait(5100);
  assert.equal(r.state().screen, 'final');
}
{
  // Points Poker: after an all-in that ends the game it's short, but whoever can buy back in gets a clock and all of the time.
  const { poker } = parts.games;
  for (const [len, bank, breather, secs] of [
    ['last', 9000, true, 5],
    ['short', 9000, false, 11],
    ['short', 0, true, 5],
  ]) {
    const { c, all } = fakeGame({
      players: ['a', 'b'].map(id => ({ id, bank: 5000 })),
      game: 'poker',
      S: { prefs: { poker: { len, kind: 'holdem' } } },
      now: 1000,
    });
    poker.start(c);
    assert.equal(c.g.opt.len, len, 'a length that isn’t there any more');
    c.g.phase = 'intro';
    c.g.deadline = 0;
    poker.tick(c);
    for (const p of all) p.bank = bank + (c.g.bought[p.id] || 0);
    for (let i = 0; c.g.phase !== 'show'; i++) {
      assert(i < 400);
      if (c.g.phase === 'bet') {
        const { turn } = poker.phone(c, c.byId(c.g.h.cur)).poker;
        poker.action(c, c.byId(c.g.h.cur), { k: turn.k, do: turn.raise ? 'raise' : 'call', to: turn.max });
      } else c.now = c.g.deadline;
      if (c.g.phase !== 'show') poker.tick(c);
    }
    if (!Object.values(c.g.stack).includes(0)) continue; // a split pot: nobody is out
    assert.deepEqual([!!c.g.breather, (c.g.deadline - c.now) / 1000], [breather, secs], len + ' with ' + bank);
  }
}
// However long the computer is busy just as a result begins, every screen gets it. In a game at 20 times the speed the last one takes a
// quarter of a second, and when that had passed before the room looked again, it went on to the winner without showing it. That's how
// "play maze, someone leaves" failed by chance.
{
  const r = open('STAL', { speed: 20 }),
    tv = r.tv(),
    [ann] = ['Ann', 'Bob'].map(name => r.join(name)),
    { maze } = parts.games,
    { tick } = maze,
    clock = Date.now,
    shown = [];
  let busy = 0;
  Date.now = () => clock() + busy;
  maze.tick = c => {
    const before = c.g.phase;
    tick(c);
    if (c.g.phase === 'reveal' && before !== 'reveal') busy += 1000;
  };
  ann.say({ t: 'start', game: 'maze' });
  for (let i = 0; i < 400 && r.state().screen === 'game'; i++) {
    r.wait();
    for (const m of tv.got.splice(0)) if (m.t === 'view' && m.breather) shown.push(m.v.kicker);
  }
  Object.assign(maze, { tick });
  Date.now = clock;
  assert.deepEqual(shown, ['Maze 1 of 3', 'Maze 2 of 3', 'Maze 3 of 3']);
}
assert.deepEqual(
  logs.filter(l => l.startsWith('!!')),
  []
);
console.log('PASS');
process.exit();
