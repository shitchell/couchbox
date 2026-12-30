// Games that are broken in every way we could think of. Whatever they do, the server goes on, other rooms don't notice, the host can
// end the game, points stay right, and a game that keeps failing ends by itself.
const { assert, copyOfUs, run, sleep, startServer, until } = require('./helpers'),
  { dir, logs, open, parts } = require('./pretend-room'),
  connect = require('../bots/client'),
  { complete } = require('../games/every-game'),
  say = require('../games/say'),
  watchdog = require('../watchdog'),
  fs = require('fs'),
  path = require('path');
const STOPPED = 'That game had a problem, so it stopped',
  WRONG = 'Something went wrong';
const fail = () => {
  throw Error('on purpose');
};
// A game that works, apart from what's given.
const make = broken => ({
  name: 'Bad',
  min: 1,
  color: '#123456',
  blurb: 'x',
  rules: ['x'],
  start() {},
  tick(c) {
    if (c.g.phase === 'intro' && c.now >= c.g.deadline) c.g.phase = 'play';
  },
  action() {},
  tv: () => ({ title: 'Fine' }),
  phone: () => ({ title: 'Fine' }),
  ...broken,
});
const errors = () => logs.filter(l => l.startsWith('!!'));
let rooms = 0;
// Ann, the host, and Bob, past the rules of a game that's broken like this. setup(game): before it starts
function playing(broken, options) {
  parts.games.bad = complete(make(broken));
  logs.length = 0;
  const r = open('BAD' + String.fromCharCode(65 + rooms++), options),
    ann = r.join('Ann', { net: 'lan' }),
    bob = r.join('Bob', { net: 'lan' }),
    tv = r.tv('lan');
  ann.say({ t: 'menu' });
  ann.say({ t: 'start', game: 'bad' });
  ann.say({ t: 'skip' });
  r.wait();
  return { r, ann, bob, tv };
}
const ends = (r, secs) => {
  for (let i = 0; i < secs * 5; i++) r.wait();
  return r.state().screen === 'menu';
};
const endGame = c => (c.view.ctl || []).find(b => b.send.t === 'menu');

// ---- what fails all the time ends after five seconds: on time, with a word about it, and one about each kind of error in the log
const circular = {};
circular.me = circular;
const ALWAYS = {
  tick: { tick: fail },
  'an async tick': { tick: async () => fail() },
  'throwing nothing': {
    tick() {
      throw null;
    },
  },
  tv: { tv: fail },
  phone: { phone: fail },
  'a view that can’t be sent': { phone: () => ({ title: circular }) },
  busy: { busy: fail },
  needs: { needs: fail },
  round: { round: fail },
  atRisk: { atRisk: fail },
  showing: { showing: fail },
  'a timer in its state': { start: c => (c.g.timer = setTimeout(() => {}, 1e6).unref()) },
  'something circular in its state': { start: c => (c.g.x = circular) },
  'a BigInt in a player': { start: c => (c.players[0].x = 1n) },
  'something circular in the room': { start: c => (c.S.prefs = { x: circular }) },
};
(async () => {
  for (const [what, broken] of Object.entries(ALWAYS)) {
    const { r, ann, bob, tv } = playing(broken);
    for (let i = 0; i < 15; i++) {
      await null; // promises
      r.wait();
    }
    assert(r.room.game() === 'bad', what + ': over too soon');
    assert(endGame(ann), what + ': the host can’t end it');
    for (let i = 0; i < 20 && r.room.game(); i++) {
      await null;
      r.wait();
    }
    await null;
    assert.equal(r.room.game(), null, what + ' goes on');
    assert.equal(tv.view.kicker, STOPPED, what);
    assert.equal(bob.view.note, STOPPED, what);
    for (const c of [tv, ann, bob])
      assert(
        c.got.some(m => m.t === 'say' && m.m === STOPPED),
        what + ': nobody was told'
      );
    const said = errors();
    assert(said.length >= 2 && said.length <= 4 && said[0].includes('bad'), what + ':\n' + said.join('\n'));
    assert.match(said.at(-1), /BAD. bad failed \d+ times/);
    // The room is fine again, and is saved.
    assert.equal(r.state().screen, 'menu', what + ': not saved');
    ann.say({ t: 'vote', game: 'brawl' });
    assert.equal(tv.view.kicker, 'Pick a game!');
    ann.say({ t: 'start', game: 'trivia' });
    r.wait();
    assert.equal(r.state().gameId, 'trivia', what);
    assert(ann.view.ctl.length === 3 && r.room.saved(), what);
  }
  for (const [lang, w] of Object.entries(say.words)) assert(w.ui[STOPPED] && w.ui[WRONG], lang);

  // ---- a start that fails: straight back to the menu
  {
    const { r, tv } = playing({ start: fail });
    assert.equal(r.state().screen, 'menu');
    assert.equal(tv.view.kicker, STOPPED);
    assert.deepEqual(
      r.state().players.map(p => p.bank),
      [2000, 2000]
    );
  }
  // ---- what fails now and then doesn't end it
  {
    let n = 0;
    const { r, ann, bob } = playing({
      tick() {
        if (n++ % 10 === 0) fail();
      },
      action: fail,
      input: fail,
      leave: fail,
      join: fail,
    });
    for (let i = 0; i < 10; i++) {
      bob.act({ x: 1 });
      bob.say({ t: 'j', x: 1, y: 0 });
      r.wait(2000);
    }
    bob.say({ t: 'sit' }); // leave
    assert.equal(bob.view.title, 'You’re watching');
    const cy = r.join('Cy', { net: 'lan' });
    cy.say({ t: 'sit' }); // join
    r.wait();
    assert.equal(cy.view.title, 'There’s a game on!');
    assert.equal(r.state().screen, 'game', 'it ended');
    assert(errors().length < 10, errors().join('\n'));
    ann.say({ t: 'menu' });
    assert(!r.state().menu.stopped, 'the host ended it');
  }
  // One that takes two seconds to fail each time has no good moments in between either.
  {
    const real = Date.now;
    let spent = 0;
    Date.now = () => real() + spent;
    const { r } = playing({
      tick() {
        spent += 2000;
        fail();
      },
    });
    assert(ends(r, 2), 'slow failures go on');
    Date.now = real;
  }
  // A joystick whose every move fails does.
  {
    const { r, bob } = playing({ input: fail });
    for (let i = 0; i < 30; i++) {
      bob.say({ t: 'j', x: 1, y: 0 });
      r.wait();
    }
    assert.equal(r.state().screen, 'menu');
  }
  // ---- frame, 30 times a second
  {
    const { r } = playing({ frame: fail });
    for (let i = 0; i < 180; i++) {
      r.frame(0.033);
      if (i % 6 === 5) r.wait();
    }
    assert.equal(r.state().screen, 'menu');
    assert(errors().length === 2, errors().join('\n'));
  }
  // ---- the host's buttons, when the pages fail: also after a reload, and while it's paused
  for (const paused of [false, true]) {
    const { r, ann, bob, tv } = playing({ phone: fail, tv: fail, abort: fail, endNote: fail });
    if (paused) ann.say({ t: 'pause' });
    assert.equal(tv.view.title, WRONG);
    assert.equal(bob.view.title, WRONG);
    assert(bob.view.me && bob.view.settings && !bob.view.ctl.length, 'the rest of the page is missing');
    ann.leave();
    const back = r.join('', { me: ann.me, net: 'lan' });
    assert.equal(back.view.title, WRONG);
    back.say(endGame(back).send);
    assert.equal(r.state().screen, 'menu', 'the host can’t end it');
    assert.equal(back.view.title, 'What should we play?');
  }
  // ---- results that can't be shown
  {
    const { r, ann } = playing({ tick: c => c.finish(), nobodyWon: fail });
    assert.equal(r.state().screen, 'final');
    assert(ann.view.buttons.some(b => b.send.t === 'menu'));
    assert(ends(r, 6));
  }

  // ---- points
  const banks = r => r.state().players.map(p => p.bank);
  const { award } = require('../games/lib');
  // Whatever a score is, the bank gets a whole number, and so do phones and the history.
  for (const [n, worth] of [
    [undefined, 0],
    [NaN, 0],
    [Infinity, 0],
    ['100', 0],
    [null, 0],
    [{}, 0],
    [100.4, 100],
    [-50.6, 0], // a score below 0 costs nothing
    [250, 250],
  ])
    for (const how of ['award', 'direct', 'final']) {
      const { r, ann } = playing({
        action(c, p) {
          if (how === 'award') award(c, {}, p.id, n);
          else p.score = n;
          if (how === 'final') c.finish();
        },
      });
      ann.act({});
      r.wait();
      const what = String(n) + ' ' + how;
      if (how !== 'final') ann.say({ t: 'menu' });
      const { score } = r.p('Ann');
      assert(Number.isFinite(score), what + ' ' + score);
      assert.deepEqual(banks(r), [2000 + worth, 2000], what);
      for (const m of ann.got.filter(m => m.t === 'me')) assert(Number.isInteger(m.me.bank), what);
      for (const g of r.games())
        assert(
          g.players.every(p => Number.isInteger(p.score)),
          what
        );
    }
  // One bad award doesn't take the good ones with it, and what a phone hears it won is a whole number too.
  {
    const gains = {},
      { r, ann } = playing({ action: (c, p) => [250, undefined, 0.6].forEach(n => award(c, gains, p.id, n)) });
    ann.act({});
    ann.say({ t: 'menu' });
    assert.deepEqual(banks(r), [2251, 2000]);
    assert.deepEqual(Object.values(gains), [251]);
  }
  // A score that was good and then isn't: what was good counts. And a bank that a game breaks itself.
  {
    const { r, ann } = playing({
      action(c, p, a) {
        if (a.n) p.score += a.n;
        else p.score += undefined;
        if (a.bank) p.bank = NaN;
      },
    });
    ann.act({ n: 300 });
    ann.act({ bank: 1 });
    assert.equal(r.p('Ann').score, 300);
    ann.say({ t: 'menu' });
    assert.deepEqual(banks(r), [2300, 2000]);
  }
  // It stops by itself after somebody bet on it: the bet comes back, points are kept.
  {
    let bad = false;
    const { r, ann, bob } = playing({
      tick(c) {
        if (bad) fail();
        if (c.now >= c.g.deadline) c.g.phase = 'play';
      },
      abort: fail,
      action: (c, p) => award(c, {}, p.id, 500),
    });
    ann.say({ t: 'menu' });
    ann.say({ t: 'start', game: 'bad' });
    bob.say({ t: 'bet', id: bob.view.bet.id, who: r.p('Ann').id, amt: 400 });
    ann.say({ t: 'skip' });
    r.wait();
    assert.deepEqual(banks(r), [2000, 1600]);
    ann.act({});
    bad = true;
    assert(ends(r, 6));
    assert.deepEqual(banks(r), [2500, 2000]);
    assert.equal(r.p('Ann').wins, 0);
    assert.equal(r.games().length, 0);
  }
  // A game with its own bank that can't give it back: what they came with.
  {
    const { r, ann } = playing({
      ownBank: true,
      start: c => c.players.forEach(p => (p.bank -= 1500)),
      abort: fail,
    });
    assert.deepEqual(banks(r), [500, 500]);
    ann.say({ t: 'menu' });
    assert.deepEqual(banks(r), [2000, 2000]);
  }
  // A game that throws away what every game has.
  {
    const { r, ann } = playing({ action: c => (c.S.g = { mine: 1 }) });
    ann.act({});
    r.wait();
    assert.equal(r.state().screen, 'game');
    assert.equal(r.g().mine, 1);
    ann.say({ t: 'menu' });
    assert.equal(r.state().screen, 'menu');
  }
  // One that keeps c and ends "the game" later, when another one is on.
  {
    let late;
    const { r, ann } = playing({ start: c => (late = c) });
    ann.say({ t: 'menu' });
    ann.say({ t: 'start', game: 'trivia' });
    late.finish();
    late.quit();
    r.wait();
    assert.equal(r.state().screen, 'game');
  }

  // ---- a game that's gone: while it's on, paused, being shown, about to start, or in a saved room
  for (const when of ['on', 'paused', 'results', 'chosen', 'saved', 'practice']) {
    const { r, ann, tv } = playing({
      action(c, p, a) {
        award(c, {}, p.id, 500);
        if (a.end) c.finish();
      },
    });
    if (when === 'practice') r.bot('Robo', { net: 'lan' }).say({ t: 'sit' });
    ann.act({ end: when === 'results' });
    if (when === 'paused' || when === 'saved') ann.say({ t: 'pause' });
    if (when === 'chosen') {
      ann.say({ t: 'menu' });
      ann.say({ t: 'vote', game: 'bad' });
      ann.say({ t: 'go' });
      assert.equal(r.state().menu.result.id, 'bad');
    }
    delete parts.games.bad;
    let now = r;
    if (when === 'saved') now = open(r.room.code);
    else r.room.reloaded();
    r.room.flush();
    assert.equal(now.state().screen, 'menu', when);
    assert.equal(now.state().menu.result, null, when);
    if (when !== 'saved') assert.equal(tv.view.kicker, ['results', 'chosen'].includes(when) ? 'Pick a game!' : STOPPED);
    assert.equal(now.p('Ann').bank, when === 'practice' ? 2000 : 2500, when);
  }
  assert(!errors().length, errors().join('\n'));

  // ---- and on a real server, with another room that shouldn't notice
  run(async cleanup => {
    const pretend = Date.now;
    Date.now = () => performance.timeOrigin + performance.now();
    cleanup.push(() => (Date.now = pretend));
    const { dir: root, remove } = copyOfUs();
    cleanup.push(remove);
    const file = path.join(root, 'games/bad.js'),
      index = path.join(root, 'games/index.js');
    const base = `const make = ${make.toString().replace('...broken', '...broken')};
const loop = () => { for (;;); };
module.exports = {
  timer: make({ start: c => (c.g.timer = setTimeout(() => {}, 1e6)) }),
  late: make({ start: () => { setInterval(() => { throw Error('late'); }, 20); setTimeout(() => Promise.reject(null), 50); } }),
  loop: make({ action: loop }),
  sleeper: make({ action: () => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000); } }),
  loopstart: make({ start: loop }),
  looptimer: make({ start: () => setTimeout(loop, 1500) }),
};`;
    fs.writeFileSync(file, base);
    fs.writeFileSync(
      index,
      fs.readFileSync(index, 'utf8') +
        "\nfor (const [id, g] of Object.entries(require('./bad'))) exports.games[id] = complete(g);\n"
    );
    // Writes down what it's told, and does nothing, as these games aren't drafts.
    fs.appendFileSync(
      path.join(root, 'drafts.js'),
      "module.exports.leaveOut = (id, why) => require('fs').appendFileSync(process.env.ROOMS + '/left-out.txt', id + ' ' + why + '\\n');"
    );
    const s = await startServer({ WATCHDOG: '2' }, root);
    cleanup.push(s.stop);
    const phone = async name => {
      const code = await s.openRoom(),
        c = connect({ url: s.url, code, name });
      cleanup.push(c.close);
      await until(() => c.v, name);
      return c;
    };
    const ann = await phone('Ann'),
      other = await phone('Bob'),
      starts = () => s.log().split('listening on').length - 1,
      otherScreen = () => s.state(other.code).screen;
    other.send({ t: 'start', game: 'maze' });
    await until(() => otherScreen() === 'game', 'the other game');
    const { uid } = s.state(other.code).g;
    ann.send({ t: 'start', game: 'timer' });
    await until(() => ann.v.note === STOPPED, 'the game with a timer to end', 9000);
    ann.send({ t: 'start', game: 'late' });
    await until(() => /in a promise/.test(s.log()), 'the promise to be noticed', 5000);
    await sleep(1000);
    assert.equal(s.log().split('Error: late').length, 2, 'it’s in the log more than once');
    assert(ann.up && other.up && starts() === 1, s.log());
    // taken out while it's on: back to the menu
    fs.writeFileSync(file, base.replace('late:', 'renamed:'));
    await until(() => ann.v.note === STOPPED, 'the menu, as the game is gone', 5000);

    // ---- never returning. The process is killed here, so somebody has to start it again: systemd, or this.
    const hang = async (game, act) => {
      const before = s.log().length;
      ann.send({ t: 'start', game });
      if (act) {
        await until(() => s.state(ann.code).gameId === game, game);
        ann.send({ t: 'act', a: {} });
      }
      // On a busy computer it's left alone for longer: see WORKED in watchdog.js.
      await s.died(15000).catch(e => {
        const { screen, gameId, g } = s.state(ann.code);
        throw Error(game + ': ' + e.message + JSON.stringify([ann.up, ann.error, screen, gameId, g && g.phase]));
      });
      assert.match(s.log().slice(before), /!! nothing moved for 2 seconds/);
      const line = s
        .log()
        .slice(before)
        .split('\n')
        .find(l => l.includes('nothing moved'));
      await s.boot();
      await until(() => ann.up && other.up && ann.v.cards, 'the menu after ' + game, 15000);
      assert.equal(s.state(ann.code).screen, 'menu');
      return line;
    };
    assert.match(await hang('loop', true), /It was: loop$/);
    assert.equal(otherScreen(), 'game', 'the other room lost its game');
    assert.equal(s.state(other.code).g.uid, uid);
    assert.match(await hang('loopstart'), /It was: loopstart$/);
    assert.equal(otherScreen(), 'game');
    const left = () => fs.readFileSync(path.join(s.dir, 'left-out.txt'), 'utf8');
    assert.equal(left(), 'loop it never returned\nloopstart it never returned\n');
    // In a timer it can be any game that's on.
    assert.match(await hang('looptimer'), /It may have been: (looptimer, maze|maze, looptimer)$/);
    await until(() => otherScreen() === 'menu', 'the other room’s menu');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(s.dir, 'stuck.json'))), { games: [], rooms: {} });

    // ---- not when it's paused, whatever paused it: longer than the watchdog waits, and then some
    s.signal('SIGSTOP');
    await sleep(5000);
    s.signal('SIGCONT');
    await sleep(2500);
    assert(s.alive(), 'killed for being paused\n' + s.log());
    // In a debugger, or with a disk that doesn't answer, only the main thread stops, and it isn't working.
    ann.send({ t: 'start', game: 'sleeper' });
    await until(() => s.state(ann.code).gameId === 'sleeper', 'the sleeper');
    ann.send({ t: 'act', a: {} });
    await sleep(6500);
    assert(s.alive(), 'killed for waiting\n' + s.log());
  }, 110);
})().catch(e => {
  console.error('FAIL', e.stack);
  process.exit(1);
});
