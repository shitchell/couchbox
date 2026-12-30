// Usage: node test/sim.js [game]. Bots play a whole game at high speed: betting, buying, once with somebody idle.
// N=3 for three players instead of four; SIT=1 has one of them leave partway instead.
const { assert, copyOfUs, run, sleep, startServer, TOWN, until } = require('./helpers'),
  fs = require('fs'),
  path = require('path'),
  connect = require('../bots/client'),
  play = require('../bots/random');
const { games } = require('../games'),
  SPEED = 20,
  ONLY = process.argv[2];
assert(!ONLY || Object.hasOwn(Object(games), ONLY), 'no such game: ' + ONLY);
let server;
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
        if (c.lazy || c.tv) return;
        if (m.v.locate) c.send(TOWN);
        play(c, SPEED);
      },
      frame: () => c.frames++,
      error: text => c.errs.push(text),
    },
  });
  return Object.assign(c, { tv: o.tv, views: [], errs: [], frames: 0 });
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
        assert(
          ['maze', 'blast', 'poker', 'pin', 'snake', 'farm', 'hop', 'tag', 'catch', 'frog'].includes(game) ||
            (lazy && ps.length === 1 && game === 'scribble') ||
            (lazy && game === 'doodle') /* so few guesses that nobody scores 45% of the time */ ||
            tv.v.rows[0].score > 0,
          'nobody scored'
        ); // bots at random often score nothing in these; their own tests cover scoring
        if (game === 'telephone')
          assert(
            tv.views.some(v => /^Step 5 of 5/.test(v.kicker)) &&
              tv.views.filter(v => v.reveal).every(v => v.options.length === 5),
            'chain length'
          );
        if (game === 'brawl')
          assert(
            tv.frames > 10 && tv.views.filter(v => /standing|survived/.test(v.title)).length === 5,
            'brawl rounds/frames'
          );
        else if (game === 'maze') {
          assert(
            tv.frames > 10 && tv.views.filter(v => /got out first|Nobody made/.test(v.title)).length === 3,
            'maze rounds'
          );
        } else if (game === 'blast') {
          assert(
            tv.frames > 10 && tv.views.filter(v => /wins the battle|standoff|survived/.test(v.title)).length === 2,
            'battles'
          );
        } else if (game === 'battle') {
          const { ink } = server.state().g || { ink: [] };
          assert(
            tv.views.some(v => v.sheet && v.sheet.do === 'turn') && tv.views.some(v => v.sheet && v.sheet.won),
            'a battle, and who won'
          );
          assert(ink.some(x => x[0] === 's') && ink.some(x => x[0] === 'd'), 'shots and dashes');
        } else if (['tag', 'catch', 'frog'].includes(game)) {
          // games made with rounds()
          assert(!games[game].frame || tv.frames > 10, 'nothing moved');
          assert(tv.views.filter(v => v.rows && /^Round/.test(v.kicker)).length >= (game === 'frog' ? 5 : 3), 'rounds');
        } else if (game === 'snake') {
          assert(tv.frames > 10 && tv.views.filter(v => / long!|empty pit/.test(v.title)).length === 2, 'snake rounds');
        } else if (game === 'farm') {
          assert(tv.frames > 10 && tv.views.filter(v => /silly scarecrows/.test(v.title)).length === 3, 'harvests');
        } else if (game === 'hop') {
          assert(tv.frames > 10 && tv.views.filter(v => /somersaults!$/.test(v.title)).length === 3, 'rides');
        } else if (game === 'poker') {
          assert(
            (lazy && ps.length === 1) /* blackjack, without a single bet */ ||
              tv.views.some(v => v.poker && /wins|split|dealer has|dealer goes/.test(v.poker.msg)),
            'poker hands'
          );
          const b = server.state().players.map(p => p.bank);
          assert(b.every(x => x >= 0));
          console.log('     banks', b.join(' '));
        } else if (game === 'scribble') {
          const all = tv.views.filter(v => v.deal && v.deal.plays);
          assert(
            tv.views.filter(v => v.deal && v.deal.step === 2).length >= 3 &&
              (all.length >= 3 || (lazy && ps.length === 1)),
            'cards and drawings'
          );
          assert(
            all.every(v => v.deal.cards.every(c => c.start.drawing.length)),
            'made from nothing'
          );
        } else if (game === 'pin') {
          const r = tv.views.filter(v => v.reveal);
          assert(
            r.length === 8 &&
              r.every(v => v.rows.length === ps.length && (v.map.pts || v.map.lines)) &&
              tv.views.some(v => v.photo),
            'pin rounds'
          );
          console.log('     targets:', r.map(v => v.title).join(' | '));
        } else assert(tv.views.some(v => v.reveal && v.options.some(o => o.voters.length)));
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
