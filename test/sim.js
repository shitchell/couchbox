// Usage: node test/sim.js [game]. Bots play a whole game at high speed: betting, buying, once with somebody idle.
// N=3 for three players instead of four; SIT=1 has one of them leave partway instead.
const { assert, copyOfUs, run, sleep, startServer, TOWN, until } = require('./helpers'),
  fs = require('fs'),
  path = require('path'),
  connect = require('../bots/client'),
  play = require('../bots/random');
const { games } = require('../games'),
  { DEFAULTS } = require('../games/every-game'),
  SPEED = 20,
  ONLY = process.argv[2];
assert(!ONLY || Object.hasOwn(Object(games), ONLY), 'no such game: ' + ONLY);
let server;

// How many frames come depends on how busy this computer is: Tag has 160 here, and had 39 on one with other tests running.
const moved = (game, tv) => assert(tv.frames > 10, game + ': nothing moved, ' + tv.frames + ' frames');
// ---- was it really played? Any game: things moved if it has frame(), and if it has round(), each round it says there is was seen,
// first with something to do and then with how it went. That takes "Round 2 of 3", or "Pin 2 of 8", in the TV's kicker.
function played(game, tv) {
  const { frame, round } = games[game],
    total = tv.rounds.length ? tv.rounds.at(-1).total : 0;
  if (frame) moved(game, tv);
  if (round === DEFAULTS.round) return 'no rounds to count';
  assert(total, game + ' has round(), but the TV never said "Round 1 of 3" or so in its kicker');
  for (let n = 1; n <= total; n++)
    for (const over of [false, true])
      assert(
        tv.rounds.some(r => r.n === n && r.over === over),
        game + ': round ' + n + ' of ' + total + (over ? ' had no breather after it' : ' was never played')
      );
  return total + ' rounds';
}
// What's special about a game. w: {game, tv, views: what was on the TV, ps, lazy: one of them does nothing or left, alone}.
// One that isn't here is held to the above, and random bots may score nothing in it.
// scores: somebody has to have points at the end, or a function of w that says whether.
// check(w): instead of the above, for what a round looks like in it and how many there have to be.
const times = (w, re) => w.views.filter(v => re.test(v.title)).length,
  seen = w => 'The TV showed:\n' + w.views.map(v => v.kicker + ' | ' + (v.title || '')).join('\n'),
  rounds = (re, n) => w => {
    moved(w.game, w.tv);
    const ends = times(w, re);
    assert.equal(ends, n, w.game + ': ' + ends + ' rounds that ended as they should. ' + seen(w));
  },
  votes = w =>
    assert(
      w.views.some(v => v.reveal && v.options.some(o => o.voters.length)),
      'no answers were shown'
    ),
  tables = n => w => {
    played(w.game, w.tv);
    assert(w.views.filter(v => v.rows && /^Round/.test(v.kicker)).length >= n, 'rounds');
  };
const SPECIAL = {
  comeback: { scores: true, check: votes },
  doodle: { scores: w => !w.lazy, check: votes }, // with one idle so few guesses that nobody scores 45% of the time
  fib: { scores: true, check: votes },
  trivia: { scores: true, check: votes },
  oddone: { scores: true, check: votes },
  mindreader: { scores: true, check: votes },
  telephone: {
    scores: true,
    check(w) {
      assert(
        w.views.some(v => /^Step 5 of 5/.test(v.kicker)) &&
          w.views.filter(v => v.reveal).every(v => v.options.length === 5),
        'chain length'
      );
      votes(w);
    },
  },
  brawl: { scores: true, check: rounds(/standing|survived/, 5) },
  maze: { check: rounds(/got out first|Nobody made/, 3) },
  blast: { check: rounds(/wins the battle|standoff|survived/, 2) },
  snake: { check: rounds(/ long!|empty pit/, 2) },
  farm: { check: rounds(/silly scarecrows/, 3) },
  hop: { check: rounds(/somersaults!$/, 3) },
  tag: { check: tables(3) },
  catch: { check: tables(3) },
  frog: { check: tables(5) },
  battle: {
    scores: true,
    check({ views }) {
      const { ink } = server.state().g || { ink: [] };
      assert(
        views.some(v => v.sheet && v.sheet.do === 'turn') && views.some(v => v.sheet && v.sheet.won),
        'a battle, and who won'
      );
      assert(ink.some(x => x[0] === 's') && ink.some(x => x[0] === 'd'), 'shots and dashes');
    },
  },
  poker: {
    check({ views, lazy, alone }) {
      assert(
        (lazy && alone) /* blackjack, without a single bet */ ||
          views.some(v => v.poker && /wins|split|dealer has|dealer goes/.test(v.poker.msg)),
        'poker hands'
      );
      const b = server.state().players.map(p => p.bank);
      assert(b.every(x => x >= 0));
      console.log('     banks', b.join(' '));
    },
  },
  scribble: {
    scores: w => !(w.lazy && w.alone),
    check({ views, lazy, alone }) {
      const all = views.filter(v => v.deal && v.deal.plays);
      assert(
        views.filter(v => v.deal && v.deal.step === 2).length >= 3 && (all.length >= 3 || (lazy && alone)),
        'cards and drawings'
      );
      assert(
        all.every(v => v.deal.cards.every(c => c.start.drawing.length)),
        'made from nothing'
      );
    },
  },
  pin: {
    check({ views, ps }) {
      const r = views.filter(v => v.reveal);
      assert(
        r.length === 8 &&
          r.every(v => v.rows.length === ps.length && (v.map.pts || v.map.lines)) &&
          views.some(v => v.photo),
        'pin rounds'
      );
      console.log('     targets:', r.map(v => v.title).join(' | '));
    },
  },
};
for (const id in SPECIAL) assert(games[id], 'no such game any more: ' + id);

function client(o) {
  const url = 'http://127.0.0.1:' + server.port;
  const c = connect({
    ...o,
    url,
    on: {
      view(m) {
        // The same screen again, with another number of bets, doesn't count as a new one.
        const { bets, ...v } = m.v,
          json = JSON.stringify(v);
        if (json !== c.last) c.views.push(m.v);
        c.last = json;
        const [, n, total] = /(\d+) of (\d+)/.exec(m.v.kicker) || [];
        if (n) c.rounds.push({ n: +n, total: +total, over: m.breather });
        if (c.lazy || c.tv) return;
        if (m.v.locate) c.send(TOWN);
        play(c, SPEED);
      },
      frame: () => c.frames++,
      error: text => c.errs.push(text),
    },
  });
  return Object.assign(c, { tv: o.tv, views: [], rounds: [], errs: [], frames: 0 });
}
run(
  async cleanup => {
    const copy = copyOfUs(); // it saves a file in games/ below
    cleanup.push(copy.remove);
    server = await startServer({ SPEED }, copy.dir);
    cleanup.push(server.stop);
    const tv = client({ tv: true });
    await until(() => tv.v && tv.v.qr, 'tv lobby');
    const code = tv.v.code,
      ps = ['Ann', 'Bob', 'Cy', 'Dee'].slice(-(process.env.N || 4)).map(name => client({ name, code }));
    await until(() => ps.every(p => p.me), 'join');
    const bad = client({ name: 'Eve', code: 'zzzz' });
    await until(() => bad.errs.length, 'bad code');
    const dup = client({ name: 'dee', code });
    await until(() => dup.errs.length, 'dup name');
    console.log('ok   join, wrong code and duplicate name refused');
    const host = () => ps.find(p => p.v.buttons && p.v.buttons.some(b => /menu|Choose/.test(b.label)));
    await until(() => host(), 'host');
    for (const game of ONLY ? [ONLY] : Object.keys(games))
      for (const lazy of process.env.SIT ? ['leaves'] : [false, true]) {
        ps[ps.length - 1].lazy = lazy === true;
        tv.views = [];
        tv.rounds = [];
        await until(host, 'host menu');
        host().send({ t: 'start', game });
        await until(() => !tv.v.party && !tv.v.menu, 'started');
        if (lazy === 'leaves') {
          await until(
            () => !/How to play|What should|Set up|Points Poker/.test(tv.v.kicker || '') && !tv.v.lines,
            'under way'
          );
          await sleep(400);
          const q = ps[ps.length - 1];
          q.send({ t: 'sit' });
          await until(() => /watching/.test(q.v.title), 'spectating');
          q.t0 = Date.now();
        }
        if (game === 'fib' && !lazy) {
          await until(() => tv.v.options, 'mid game');
          fs.utimesSync(path.join(copy.dir, 'games/fib.js'), new Date(), new Date());
          await until(() => server.log().split('games loaded').length > 2, 'the hot reload');
          const seen = tv.v.kicker;
          await server.restart();
          await until(() => /resumed \w+ game/.test(server.log()), 'the room to resume');
          console.log('ok   hot swap + restart mid-game, at', seen);
        }
        await until(() => tv.v.party, game + ' finishes', 90000);
        const w = { game, tv, views: tv.views, ps, lazy, alone: ps.length === 1 },
          { scores, check } = SPECIAL[game] || {};
        assert(!(typeof scores === 'function' ? scores(w) : scores) || tv.v.rows[0].score > 0, 'nobody scored');
        if (check) check(w);
        else console.log('    ', played(game, tv));
        console.log(
          'ok  ',
          game,
          lazy === 'leaves'
            ? '(one left, finished ' + ((Date.now() - ps[ps.length - 1].t0) / 1000).toFixed(0) + 's later)'
            : lazy
              ? '(one idle player)'
              : '',
          tv.v.rows.map(r => r.name + ' ' + r.score).join(', ')
        );
      }
    {
      const s = server.state();
      assert(
        s.players.every(p => Number.isInteger(p.bank) && p.bank >= 0),
        'banks ' + s.players.map(p => p.bank)
      );
      assert(!(s.stakes || []).length && !(s.g && s.g.side), 'unsettled bets');
    }
    assert(!server.log().includes('!!'), server.log());
  },
  ONLY === 'battle' ? 200 : ONLY ? 110 : 900
);
