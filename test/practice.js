// Bots: a game with one in it is practice (no points, wins or history), and people come first for seats, names and hosting.
const { assert } = require('./helpers'),
  createRoom = require('../room'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const parts = require('../games'),
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-practice-')),
  logs = [];
let clock = Date.now();
Date.now = () => clock;

// A room without a server or real time. state() is what it saved.
function open(code) {
  const file = kind => path.join(dir, code + kind + '.json'),
    room = createRoom({
      code,
      file: file(''),
      gamesFile: file('.games'),
      seenFile: file('.seen'),
      parts,
      address: () => ({ url: 'http://x', qr: '' }),
      geo: { open: () => ({}) },
      log: (...a) => logs.push(a.join(' ')),
      release() {},
    }),
    read = kind => JSON.parse(fs.readFileSync(file(kind), 'utf8')),
    r = {
      state: () => read(''),
      g: () => read('').g,
      games: () => (fs.existsSync(file('.games')) ? read('.games') : []),
      p: name => read('').players.find(p => p.name === name),
      wait(ms = 200) {
        clock += ms;
        room.tick();
      },
      join(name, more = {}) {
        const c = { say: m => room.message(ws, m), act: a => c.say({ t: 'act', a }) },
          ws = {
            readyState: 1,
            send(data) {
              const m = JSON.parse(data);
              if (m.t === 'view') c.view = m.v;
              if (m.t === 'me') c.me = m.me;
              if (m.t === 'err') c.error = m.m;
            },
          };
        c.leave = () => room.disconnect(ws);
        c.error = room.join(ws, { name, ...more });
        if (!c.error) room.connect(ws);
        return c;
      },
      bot: (name, more) => r.join(name, { bot: true, ...more }),
      skipTo(host, done) {
        for (let i = 0; !done(r.state()); i++) {
          assert(i < 400, 'never got there: ' + r.state().screen + ' ' + (r.g() || {}).phase);
          const { phase } = r.g();
          if (phase === 'setup') host.act({ go: 1 });
          host.say({ t: 'skip' });
          r.wait();
        }
      },
    };
  return r;
}
const hosts = c => c.view.settings.room !== null;

// ---- who is a bot
{
  const r = open('BBBB'),
    robo = r.bot('Robo');
  assert.equal(r.p('Robo').bot, true);
  assert(hosts(robo), 'bots alone have a host');
  const fake = r.join('Truthy', { bot: 1 }),
    ann = r.join('Ann');
  assert.equal(r.p('Truthy').bot, undefined, 'only true counts');
  fake.leave();
  r.wait();
  assert(!hosts(robo), 'a person takes over from a bot');
  // coming back never changes what you are
  ann.leave();
  r.bot('', { me: ann.me });
  assert.equal(r.p('Ann').bot, undefined, 'a person became a bot');
  r.bot('', { token: ann.me.token });
  assert.equal(r.p('Ann').bot, undefined, 'a person became a bot');
  robo.leave();
  r.join('', { me: robo.me });
  assert.equal(r.p('Robo').bot, true, 'a bot became a person');
}
// Bots that have left give up their seats, but not during a game, on its results, or because of a short dropout. People keep theirs.
{
  const r = open('DROP'),
    ann = r.join('Ann'),
    bob = r.join('Bob'),
    robo = r.bot('Robo');
  ann.say({ t: 'menu' });
  ann.say({ t: 'start', game: 'maze' });
  assert.equal(r.state().screen, 'game');
  robo.leave();
  bob.leave();
  r.wait(20000);
  r.wait();
  assert(r.p('Robo'), 'dropped in the middle of a game');
  assert.equal(r.join('robo').error, 'Somebody already has that name', 'a person took a bot’s seat');
  r.skipTo(ann, s => s.screen === 'final');
  r.wait();
  assert(r.p('Robo'), 'dropped while the results are up');
  ann.say({ t: 'menu' });
  r.wait();
  assert(!r.p('Robo'), 'a bot that left still has a seat');
  assert(r.p('Bob'), 'a person lost their seat');
  const again = r.bot('Robo');
  again.leave();
  r.wait(5000);
  assert(r.p('Robo'), 'dropped after a moment away');
}
// Names of people who are away can be taken over, but not by bots.
{
  const r = open('CCCC'),
    ann = r.join('Ann'),
    robo = r.bot('Robo'),
    bob = r.join('Bob');
  bob.leave();
  robo.leave();
  r.wait(20000);
  const { id } = r.p('Bob');
  assert.equal(r.bot('bob').error, 'Somebody already has that name');
  const again = [r.join('bob'), r.bot('Robo')];
  assert(!again[0].error && !again[1].error);
  assert.equal(r.p('Bob').id, id);
  assert.equal(r.p('Bob').bot, undefined);
  assert.equal(r.p('Robo').bot, true);
  // the host sits out, so somebody in the game decides: a person rather than a bot
  ann.say({ t: 'sit' });
  ann.say({ t: 'start', game: 'poker' });
  r.wait();
  assert(again[0].view.picks && !again[1].view.picks);
}
// A full room drops bots first, however recently they were there, and a bot never costs a person their seat.
{
  const r = open('DDDD'),
    people = Array.from({ length: 10 }, (_, i) => r.join('P' + i));
  people[0].leave();
  r.wait(20000);
  const bots = [r.bot('B0'), r.bot('B1')];
  assert.equal(r.bot('B2').error, 'The room is full', 'a bot took a person’s seat');
  bots[1].leave();
  r.wait(20000);
  assert(!r.bot('B2').error, 'a bot may replace a bot');
  assert(!r.p('B1') && r.p('P0'));
  bots[0].leave();
  r.wait(20000);
  assert(!r.join('New').error);
  assert(!r.p('B0') && r.p('P0'), 'the bot goes first');
  assert(!r.join('Newer').error);
  assert(!r.p('P0') && r.p('B2'), 'then whoever has been away longest');
}

// ---- practice
const banks = r => r.state().players.map(p => p.bank),
  RICH = { id: 'aaaaaaaa', token: 'b'.repeat(24), rev: 5, name: 'Ann', bank: 9000, wins: 4 };
// Ann wins a trivia game she bet on, and uses the shop. change(r): something that happens in the middle.
function winTrivia(code, bot, change = () => {}) {
  const r = open(code),
    ann = r.join('', { me: RICH }),
    robo = bot ? r.bot('Robo') : r.join('Robo'),
    zed = r.join('Zed'); // bets, but doesn't play
  zed.say({ t: 'sit' });
  ann.say({ t: 'start', game: 'trivia' });
  ann.act({ set: 'who', v: RICH.id });
  ann.act({ place: 1 });
  zed.act({ set: 'who', v: r.p('Robo').id });
  zed.act({ place: 1 });
  r.skipTo(ann, S => S.g.phase === 'ask');
  assert(r.p('Ann').bank < 9000 && r.p('Zed').bank < 2000, 'stakes are paid');
  const staked = r.p('Ann').bank;
  ann.say({ t: 'buy', item: 'half' });
  assert(r.p('Ann').bank < staked, 'so is the shop');
  ann.act({ pick: r.g().right, q: r.g().n });
  change(r, { ann, robo, zed });
  r.wait();
  return { r, ann, robo, zed };
}
{
  // Without bots everything counts...
  const { r, ann } = winTrivia('FFFF', false);
  r.skipTo(ann, S => S.screen === 'final');
  assert(r.p('Ann').bank > 9000 && r.p('Zed').bank < 2000);
  assert.deepEqual([r.p('Ann').wins, r.games().length, r.state().plays.trivia], [5, 1, 1]);
}
{
  // ...and with one, nothing does, for players, bots and people who only bet.
  let told;
  const { r, ann } = winTrivia('GGGG', true, (r, { ann }) => (told = ann.me.bank));
  assert.equal(told, 9000, 'a phone never hears about practice points, so it can’t take them to another room');
  r.skipTo(ann, S => S.screen === 'final');
  assert(r.p('Ann').score > 0);
  assert.deepEqual(banks(r), [9000, 2000, 2000]);
  assert.deepEqual([r.p('Ann').wins, r.games().length, r.state().plays.trivia], [4, 0, 0]);
  const c = { S: r.state(), g: r.g(), games: parts.games, all: r.state().players, url: 'http://x' };
  c.players = c.all.filter(p => c.g.ids.includes(p.id));
  const tv = parts.screens.tv(c);
  assert(/^Just practice/.test(tv.lines[0]), tv.lines[0]);
  assert.deepEqual(tv.rows.map(x => x.tag).sort(), ['4 wins  ·  bank 9,000', 'bot']);
  // The next real game counts again.
  ann.say({ t: 'menu' });
  assert.deepEqual(banks(r), [9000, 2000, 2000]);
}
{
  // Ending it early gives everything back too, including to somebody who arrived in the middle.
  const { r, ann } = winTrivia('HHHH', true, r =>
    r.join('', { me: { ...RICH, id: 'cccccccc', name: 'Late', bank: 70 } })
  );
  ann.say({ t: 'menu' });
  assert.deepEqual(banks(r), [9000, 2000, 2000, 70]);
  assert.equal(r.state().plays.trivia, 0);
}
{
  // A bot that joins halfway makes it practice from the start.
  const { r, ann } = winTrivia('JJJJ', false, r => r.bot('Late').say({ t: 'sit' }));
  r.skipTo(ann, S => S.screen === 'final');
  assert(r.g().ids.includes(r.p('Late').id));
  assert.deepEqual(banks(r), [9000, 2000, 2000, 2000]);
  assert.equal(r.games().length, 0);
}
{
  // Points won in another room meanwhile aren't undone.
  const { r, ann } = winTrivia('KKKK', true, (r, { ann }) => {
    ann.leave();
    r.join('', { me: { ...ann.me, rev: 50, bank: 12345 } });
  });
  ann.leave();
  const back = r.join('', { me: { ...RICH, rev: 50, bank: 12345 } });
  r.skipTo(back, S => S.screen === 'final');
  assert.equal(r.p('Ann').bank, 12345);
}
{
  // A stake isn't lost by visiting another room (which makes the phone's copy newer) before a bot turns up.
  const { r, ann } = winTrivia('MMMM', false, (r, { ann }) => {
    r.wait();
    ann.leave();
    r.join('', { me: { ...ann.me, rev: 50, bank: ann.me.bank + 100 } });
    r.bot('Late').say({ t: 'sit' });
  });
  ann.leave();
  const back = r.join('', { token: RICH.token });
  back.say({ t: 'menu' });
  assert.equal(r.p('Ann').bank, 9100);
}
{
  // Somebody brand new who joins a practice game and scores keeps the points they came with.
  const r = open('NNNN'),
    ann = r.join('Ann');
  r.bot('Robo');
  ann.say({ t: 'start', game: 'trivia' });
  r.skipTo(ann, S => S.g.phase === 'ask');
  const zed = r.join('Zed');
  zed.say({ t: 'sit' });
  zed.act({ pick: r.g().right, q: r.g().n });
  r.skipTo(ann, S => S.screen === 'final');
  assert(r.p('Zed').score > 0);
  assert.equal(r.p('Zed').bank, 2000);
}
{
  // Updating from a version without any of this, in the middle of a game: it still doesn't ask anything twice.
  const facts = require('../games/fib-facts').map(f => f.q),
    r = open('PPPP'),
    ann = r.join('Ann');
  r.join('Bob');
  ann.say({ t: 'start', game: 'fib' });
  r.skipTo(ann, S => S.g.phase === 'lie');
  const S = r.state(),
    now = S.g.r.title,
    asked = facts.filter(q => q !== now).slice(0, -5); // leaves exactly the five facts still to come
  for (const key of ['asked', 'began', 'banks']) delete S.g[key];
  S.used = { fib: [...asked, now] };
  fs.writeFileSync(path.join(dir, 'PPPP.json'), JSON.stringify(S));
  const later = open('PPPP'),
    host = later.join('', { me: ann.me }),
    after = new Set();
  later.join('Bob');
  later.skipTo(host, x => {
    if (x.g.phase === 'lie' && x.g.r.title !== now) after.add(x.g.r.title);
    return x.screen === 'final';
  });
  assert.deepEqual([...after].sort(), facts.filter(q => q !== now && !asked.includes(q)).sort());
}
{
  // Poker settles the bank itself.
  const r = open('LLLL'),
    ann = r.join('', { me: RICH }),
    robo = r.bot('Robo');
  ann.say({ t: 'start', game: 'poker' });
  r.skipTo(ann, S => S.g.phase === 'bet');
  for (const quit of [true, false]) {
    if (!quit) {
      ann.say({ t: 'start', game: 'poker' });
      r.skipTo(ann, S => S.g.phase === 'bet');
    }
    // whoever is first folds their blind away
    const { n, h } = r.g();
    (h.cur === RICH.id ? ann : robo).act({ k: n + '.' + h.seq, do: 'fold' });
    r.wait();
    assert(Object.keys(r.g().h.folded).length && r.g().stack[RICH.id] !== 1000);
    if (quit) ann.say({ t: 'menu' });
    else r.skipTo(ann, S => S.screen === 'final');
    assert.deepEqual(banks(r), [9000, 2000]);
  }
}
assert.deepEqual(
  logs.filter(l => l.startsWith('!!')),
  []
);
fs.rmSync(dir, { recursive: true });
console.log('PASS');
process.exit();
