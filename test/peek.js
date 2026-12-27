// The server's side of the TV on top of a phone's page: it isn't a TV being on, and can't keep a room awake, wake one, make one or
// be used to guess codes.
const { assert } = require('./helpers'),
  { open } = require('./pretend-room'),
  openRooms = require('../rooms'),
  parts = require('../games'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
// ---- a room
{
  const r = open('BCDF'),
    room = r.room,
    mom = r.join('Mom', { net: '1.1.1.1' }),
    look = net => {
      const got = [],
        ws = { tv: true, peek: true, net, readyState: 1, send: d => got.push(JSON.parse(d)) };
      room.connect(ws);
      return { ws, got };
    };
  const peek = look('2.2.2.2');
  assert(
    peek.got.some(m => m.t === 'view' && m.v.lobby),
    'it shows nothing'
  );
  assert.deepEqual(room.tvNets(), [], 'it counts as a TV');
  // Whoever is on "the TV's network" can come straight back after being removed. A peek mustn't make somebody's own network that.
  const eve = r.join('Eve', { net: '2.2.2.2' });
  mom.say({ t: 'kick', id: eve.me.id });
  assert.equal(r.join('Eve', { net: '2.2.2.2', me: eve.me }).error, 'The host removed you');
  const tv = r.tv('3.3.3.3');
  assert.deepEqual(room.tvNets(), ['3.3.3.3']);
  tv.leave();
}
// ---- mid-game the phone goes and the peek stays: the game waits, and the room can go out of memory
{
  const r = open('BCDG'),
    mom = r.join('Mom'),
    ws = { tv: true, peek: true, readyState: 1, send() {}, terminate: () => (ws.ended = true) };
  r.room.connect(ws);
  mom.say({ t: 'start', game: 'maze' });
  r.wait();
  assert.equal(r.state().screen, 'game');
  assert(!r.state().pausedAt);
  mom.leave();
  for (let i = 0; i < 30; i++) r.wait(1000);
  assert(r.state().asleep, 'a game goes on for nobody');
  assert(r.room.emptyFor() >= 29000, 'it keeps the room in memory: ' + r.room.emptyFor());
  // Another one coming or going changes nothing about that.
  const other = { ...ws };
  r.room.connect(other);
  assert(r.state().asleep, 'it woke the room up');
  r.room.disconnect(other);
  assert(r.room.emptyFor() >= 29000, 'its going counts as somebody going');
  assert.equal(other.peek, false, 'a phone on the same socket later wouldn’t count');
  r.room.close();
  assert(ws.ended);
}
// ---- all the rooms
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-peek-'));
process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
const all = openRooms({
  dir,
  parts,
  log() {},
  address: () => ({ url: 'http://x', qr: '' }),
  geo: { open: () => ({}) },
  config: { trustProxy: true },
});
const visit = net => {
  const ws = { net, readyState: 1, got: [], send: d => ws.got.push(JSON.parse(d)), terminate: () => (ws.ended = true) };
  all.connect(ws);
  ws.say = m => all.message(ws, m);
  ws.last = t => ws.got.filter(m => m.t === t).at(-1);
  return ws;
};
const A = '203.0.113.1',
  files = () => fs.readdirSync(dir).filter(f => /^[A-Z]{4}\.json$/.test(f)).length,
  tv = visit(A);
tv.say({ t: 'tv' });
const { code } = tv.last('room'),
  peek = visit(A);
peek.say({ t: 'tv', code: code.toLowerCase(), peek: true });
assert(peek.last('view').v.lobby && !peek.last('room'), 'it can’t see the room');
all.disconnect(tv);
all.tick();
const guest = visit(A);
assert.deepEqual(guest.last('view').v, { join: true, near: [] }, 'the room is nearby because of a peek');
// A new TV of the family's is offered a room of its own, not a choice.
const tv2 = visit(A);
tv2.say({ t: 'tv' });
assert(tv2.last('room') && tv2.last('room').code !== code);
// Without a room, or with a wrong code: nothing is made, and it counts as a wrong code.
const n = files(),
  B = '198.51.100.7';
for (const bad of [undefined, 'QQQQ', { x: 1 }, '__proto__']) {
  const ws = visit(B);
  ws.say({ t: 'tv', code: bad, peek: true, fresh: true });
  assert(ws.last('err') && !ws.ended, 'no answer to ' + bad);
}
for (let i = 0; i < 12; i++) visit(B).say({ t: 'tv', code: 'QQQQ', peek: true });
const guesser = visit(B);
guesser.say({ t: 'tv', code, peek: true });
assert(/Too many/.test(guesser.last('err').m), 'codes can be guessed this way');
assert.equal(files(), n, 'it made a room');
// A room that nobody has woken up yet: try again, without counting as wrong.
fs.copyFileSync(path.join(dir, code + '.json'), path.join(dir, 'ZZZZ.json'));
const early = visit(A);
early.say({ t: 'tv', code: 'ZZZZ', peek: true });
assert(early.ended && !early.last('err'));
console.log('PASS');
process.exit();
