// What strangers can't do: hold up the server, fill its disk, come in from another website, or spoil somebody else's game.
const { assert, english, run, sleep, startServer, until } = require('./helpers'),
  { logs, open } = require('./pretend-room'),
  parts = require('../games'),
  { drawing } = require('../games/lib'),
  { isOurs } = require('../net'),
  openRooms = require('../rooms'),
  tell = require('../tell'),
  crypto = require('crypto'),
  fs = require('fs'),
  net = require('net'),
  os = require('os'),
  path = require('path'),
  WebSocket = require('ws');
const HOUR = 36e5,
  temp = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-limits-')),
  AWAY = '203.0.113.9',
  HOST = '198.51.100.1';

// ---- a real server, with strangers
async function server(cleanup) {
  const CONFIG = path.join(temp, 'config.json');
  fs.writeFileSync(CONFIG, '{"url":"https://games.example.com","trustProxy":true}');
  const s = await startServer({ CONFIG, BETS: '0' });
  cleanup.push(s.stop);
  const visit = async (ip, hello, headers = {}) => {
    const ws = new WebSocket('ws://127.0.0.1:' + s.port, {
        headers: { ...(ip && { 'x-forwarded-for': ip }), ...headers },
      }),
      c = { ws, views: 0, say: m => ws.readyState === 1 && ws.send(typeof m === 'string' ? m : JSON.stringify(m)) };
    ws.on('error', () => {});
    ws.on('unexpected-response', (_, res) => ((c.status = res.statusCode), (c.closed = true)));
    ws.on('close', () => (c.closed = true));
    ws.on('message', d => {
      const m = JSON.parse(d);
      if (m.t === 'view') (c.views++, (c.v = m.v));
      if (m.t === 'room') c.code = m.code;
      if (m.t === 'me') c.me = m.me;
    });
    await until(() => c.v || c.closed, 'a visitor');
    if (hello) {
      c.say(hello);
      await sleep(200);
    }
    return c;
  };

  // Other websites can't connect; our own pages can, however they were reached, and so can programs.
  for (const [origin, fine] of [
    ['https://evil.example', false],
    ['null', false],
    ['http://127.0.0.1:' + s.port, true],
    ['https://games.example.com', true],
    [undefined, true],
  ]) {
    const c = await visit(HOST, null, origin && { origin });
    assert.equal(!c.closed, fine, origin);
    if (!fine) assert.equal(c.status, 403);
    c.ws.terminate();
  }

  const tv = await visit(HOST, { t: 'tv' });
  await until(() => tv.code, 'a room');
  const join = (ip, name) => visit(ip, { t: 'join', code: tv.code, name }),
    ann = await join(HOST, 'Annabel'),
    bob = await join(HOST, 'Bob');
  await until(() => ann.me && bob.me, 'two players');
  assert(!/Annabel/.test(s.log()), 'names in the log');

  // Somebody who has stopped reading, but goes on saying "still here".
  const lazy = await visit(HOST, { t: 'tv', code: tv.code }),
    since = Date.now();
  lazy.ws._socket.pause();
  const pongs = setInterval(() => lazy.ws.readyState === 1 && lazy.ws.pong(), 500);
  cleanup.push(() => clearInterval(pongs));
  let dropped = null;
  lazy.ws._socket.on('error', () => {});

  // A burst of changes: shown together, and the last one counts.
  await sleep(300);
  const before = bob.views;
  for (let i = 0; i < 35; i++) ann.say({ t: 'profile', name: 'Ann ' + i });
  await until(() => s.state(tv.code).players.some(p => p.name === 'Ann 34'), 'the last change');
  ann.say({ t: 'menu' });
  await until(() => bob.v.cards, 'the menu');
  assert(bob.views - before < 25, bob.views - before + ' views for one burst');

  // A joystick can be busy. Anything else can't be busier than a person tapping, also when it makes no sense.
  await sleep(1000);
  for (let i = 0; i < 150; i++) ann.say({ t: 'j', x: i / 150, y: 0 });
  await sleep(300);
  assert(!ann.closed, 'let go for using the joystick');
  for (let i = 0; i < 100; i++) ann.say({ t: 'horn' }); // held up by bad wifi
  await sleep(300);
  assert(!ann.closed, 'let go after a hiccup');
  const mad = await join(HOST, 'Mad');
  for (let i = 0; i < 2100; i++) mad.say({ t: 'j', x: i / 2100, y: 0 });
  await until(() => mad.closed, 'an end to a mad joystick', 3000);
  for (const junk of ['{"t":"prefer","id":"units","value":"metric"}', '{"t":"zz"}', 'not json', '[]']) {
    const c = await join(HOST, 'Eve');
    for (let i = 0; i < 420; i++) c.say(junk);
    await until(() => c.closed, 'an end to ' + junk, 3000);
  }
  // Coming in over and over, or sending a lot: one network, whichever socket. At home there's no such limit.
  const many = await visit(AWAY);
  for (let i = 0; i < 70 && !many.closed; i++) {
    many.say({ t: 'join', code: tv.code, name: 'Flo' });
    await sleep(30);
  }
  assert(many.closed, 'joined all day');
  const heavy = await visit('2001:db8:7:1::1'),
    neighbor = await visit('2001:db8:7:2::1');
  for (let i = 0; i < 14; i++) heavy.say(JSON.stringify({ t: 'zz', a: 'x'.repeat(390000) }));
  await until(() => heavy.closed, 'an end to that much', 3000);
  neighbor.say('{"t":"zz"}');
  await until(() => neighbor.closed, 'the same block of networks to be counted together', 3000);

  // One connection too many, with nonsense right behind it.
  const crowd = [];
  for (let i = 0; i < 60; i++) crowd.push(await visit('203.0.113.60'));
  for (let i = 0; i < 5; i++) {
    const raw = net.connect(s.port, '127.0.0.1');
    raw.on('error', () => {});
    raw.write(
      Buffer.concat([
        Buffer.from(
          'GET / HTTP/1.1\r\nHost: x\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\n' +
            'Sec-WebSocket-Key: Y291Y2hib3gtaGVhbHRoIQ==\r\nX-Forwarded-For: 203.0.113.60\r\n\r\n'
        ),
        Buffer.from([0xff, 0xff, 0xff, 0xff]),
      ])
    );
  }
  await sleep(500);
  assert(!ann.closed, 'one bad message stopped the server');
  for (const c of crowd) c.ws.terminate();
  const home = await visit(null, { t: 'join', code: tv.code, name: 'Hal' });
  await until(() => home.me, 'somebody at home'); // or the next one asks for a name that is taken, when the computer is busy
  for (let i = 0; i < 70; i++) {
    home.say({ t: 'join', code: tv.code, name: 'Hal' });
    await sleep(30);
  }
  assert(!home.closed && home.me);

  lazy.ws._socket.on('close', () => (dropped = Date.now() - since));
  // We only hear it's over once we read again; the server says it at the other end.
  await until(() => Date.now() - since > 18000, '18 seconds', 20000);
  lazy.ws._socket.resume();
  await until(() => dropped !== null, 'them to be let go', 1500);
  assert(!s.log().includes('!!'), s.log());
}

function sending() {
  const got = [],
    ws = { readyState: 1, bufferedAmount: 0, send: x => got.push(x), terminate: () => (ws.readyState = 2) };
  tell(ws, 'a');
  ws.bufferedAmount = 5e5;
  tell(ws, 'b');
  ws.bufferedAmount = 2e6;
  tell(ws, 'c');
  tell(ws, 'd');
  assert.deepEqual([got, ws.readyState], [['a', 'b'], 2]);
}

function origins() {
  for (const [origin, host, url, ours] of [
    ['http://192.168.0.24', '192.168.0.24', null, true],
    ['http://192.168.0.24:8080', '192.168.0.24:8080', null, true],
    ['http://192.168.0.24:8080', '192.168.0.24', null, true], // a proxy that leaves out the port
    ['http://[fd7a::1]:8080', '[fd7a::1]:8080', null, true],
    ['http://libre.local', 'libre.local', null, true],
    ['https://games.example.com', '127.0.0.1:8750', 'https://games.example.com', true],
    [undefined, '127.0.0.1', null, true],
    ['http://192.168.0.25', '192.168.0.24', null, false],
    ['https://games.example.com.evil.example', 'games.example.com', 'https://games.example.com', false],
    ['nonsense', undefined, null, false],
  ])
    assert.equal(isOurs(origin, host, url), ours, origin + ' to ' + host);
}

// A drawing stays whole, but a very busy one gets coarser rather than cut off.
function drawings() {
  const plain = [{ c: 2, p: [0, 0, 1, 1, 2, 2, 500, 500] }];
  assert.deepEqual(drawing(plain), plain);
  const scribble = Array.from({ length: 10 }, (_, k) => ({
    c: k % 6,
    p: Array.from({ length: 1750 }, (_, i) => [500 + 400 * Math.cos(i / 9 + k), 500 + 400 * Math.sin(i / 11)]).flat(),
  }));
  const out = drawing(scribble),
    size = out.reduce((n, s) => n + s.p.length, 0);
  assert(size <= 10000 && size > 4000, size + ' numbers');
  assert.equal(out.length, 10);
  out.forEach((s, k) =>
    assert.deepEqual(
      [s.p.slice(0, 2), s.p.slice(-2)],
      [0, -2].map(at => scribble[k].p.slice(at || 0, at ? undefined : 2).map(Math.round))
    )
  );
  const dots = Array.from({ length: 700 }, () => ({ c: 0, p: Array(400).fill(7) }));
  assert(JSON.stringify(drawing(dots)).length < 50000);
}

// ---- the folder with rooms, with pretend sockets
function folder(hosted, files = {}) {
  const dir = fs.mkdtempSync(path.join(temp, 'rooms-')),
    timers = [],
    opened = [],
    real = global.setInterval;
  for (const [name, { size, text = '', age = 0 }] of Object.entries(files)) {
    const f = path.join(dir, name);
    fs.writeFileSync(f, text);
    if (size) fs.truncateSync(f, size); // takes no real space
    fs.utimesSync(f, new Date(Date.now() - age), new Date(Date.now() - age));
  }
  global.setInterval = (fn, ms) => (timers.push([fn, ms]), { unref() {} });
  const rooms = openRooms({
    dir,
    parts,
    log: (...a) => a[0] === 'resumed' && opened.push(a[1]),
    address: () => ({}),
    geo: { open: () => ({}) },
    config: { trustProxy: hosted },
    keeper: { works: () => true, want() {} },
  });
  global.setInterval = real;
  const visit = (net, hello) => {
    const ws = { net, readyState: 1, got: [], send: d => ws.got.push(JSON.parse(d)), terminate() {} };
    ws.say = m => rooms.message(ws, m);
    ws.find = t => ws.got.findLast(m => m.t === t);
    rooms.connect(ws);
    ws.leave = () => rooms.disconnect(ws);
    ws.say(hello);
    return ws;
  };
  return {
    visit,
    opened,
    tick: rooms.tick,
    names: () => fs.readdirSync(dir).sort(),
    read: code => JSON.parse(fs.readFileSync(path.join(dir, code + '.json'), 'utf8')),
    anHourLater: () => timers.filter(([, ms]) => ms === HOUR).forEach(([fn]) => fn()),
  };
}
function disk() {
  const big = size => ({ 'QQQQ.seen.json': { size } }),
    TV = { t: 'tv', fresh: true };
  let f = folder(true, big(6e8));
  assert(/full/.test(f.visit(AWAY, TV).find('err').m), 'a stranger’s room on a full server');
  assert(f.visit('lan', TV).find('room'));
  f = folder(true, big(4e8));
  const { code } = f.visit(AWAY, TV).find('room');
  assert.equal(f.read(code).stranger, true);
  // At home there's no such thing, over a VPN either.
  f = folder(false, big(6e8));
  assert(!('stranger' in f.read(f.visit('100.64.0.7', TV).find('room').code)));
  // Far too full: a room of strangers isn't saved, and still works.
  const saved = JSON.stringify({ code: 'BBBB', players: [], stranger: true }),
    ours = JSON.stringify({ code: 'CCCC', players: [] });
  f = folder(true, { ...big(1.1e9), 'BBBB.json': { text: saved }, 'CCCC.json': { text: ours } });
  for (const [room, name] of [
    ['BBBB', 'Ann'],
    ['CCCC', 'Cy'],
  ]) {
    const ws = f.visit(AWAY, { t: 'join', code: room, name });
    assert.equal(ws.find('view').v.me.name, name);
  }
  assert.deepEqual([f.read('BBBB').players.length, f.read('CCCC').players.length], [0, 1]);

  // Rooms nobody ever played in go after a day, if they're a stranger's.
  const old = 25 * HOUR,
    room = more => JSON.stringify({ code: 'x', players: [], ...more }),
    files = {
      'BBBB.json': { text: room({ stranger: true }), age: old },
      'BBBB.seen.json': { text: '{}', age: old },
      'CCCC.json': { text: room({ stranger: true, played: true }), age: old },
      'DDDD.json': { text: room({}), age: old }, // from before this, or somebody at home
      'FFFF.json': { text: room({ stranger: true }), age: HOUR },
      'GGGG.json': { text: '{"stranger":true', age: old },
      'HHHH.json': { text: room({ played: true }), age: 31 * 24 * HOUR },
      'HHHH.json.damaged': { text: 'x' },
    },
    stay = ['CCCC.json', 'DDDD.json', 'FFFF.json', 'GGGG.json'];
  f = folder(true, files);
  assert.deepEqual(f.names(), ['BBBB.json', 'BBBB.seen.json', ...stay], 'at the start only what’s a month old goes');
  f.anHourLater();
  assert.deepEqual(f.names(), stay);
  f = folder(false, files);
  f.anHourLater();
  assert.deepEqual(f.names(), ['BBBB.json', 'BBBB.seen.json', ...stay], 'lost a room at home');

  // Playing, with bots too, is noted. Whose a bot is can't be traced back to an address.
  f = folder(true);
  const mine = f.visit(AWAY, TV).find('room').code,
    ann = f.visit(AWAY, { t: 'join', code: mine, name: 'Ann' });
  ann.say({ t: 'addBot' });
  const by = f.read(mine).players[1].by;
  assert.match(by, /^[0-9a-f]{12}$/);
  assert.notEqual(by, crypto.createHash('sha256').update(AWAY).digest('hex').slice(0, 12));
  assert(!f.read(mine).played);
  ann.say({ t: 'start', game: 'maze' });
  assert.equal(f.read(mine).played, true);

  // Empty rooms leave memory after a minute, but not while their bots count for the limits.
  ann.leave();
  const { now } = Date;
  Date.now = () => now() + 5 * 60000;
  f.tick();
  assert.equal(f.visit(AWAY, { t: 'join', code: mine, name: 'Bo' }).find('view').v.me.name, 'Bo');
  assert.equal(f.opened.filter(c => c === mine).length, 0, 'it had left');
  Date.now = now;
}

// ---- in a room. Time is pretend.
function nothing() {
  const r = open('BCBC'),
    ann = r.join('Ann'),
    bob = r.join('Bob'),
    { phone } = parts.screens;
  let drawn = 0;
  parts.screens.phone = (...a) => (drawn++, phone(...a));
  for (const t of ['zz', '__proto__', 'toString', 'menu', 'kick']) bob.say({ t, id: ann.me.id });
  assert.equal(drawn, 0, 'redrawn for nothing');
  bob.say({ t: 'fav', game: 'maze', on: true });
  assert(drawn > 0);
  parts.screens.phone = phone;
  // Lists that look like the text they hold.
  ann.say({ t: 'menu' });
  for (const game of [['trivia'], [[['trivia']]]]) {
    bob.say({ t: 'vote', game });
    bob.say({ t: 'fav', game, on: true });
    ann.say({ t: 'start', game });
    r.join('', { me: { ...bob.me, rev: 99, favs: [game, 'maze'] } });
  }
  assert.deepEqual([r.state().screen, r.state().menu.votes, r.p('Bob').favs], ['menu', {}, ['maze']]);
}
function identity() {
  const r = open('CBCB'),
    ann = r.join('Ann'),
    { id, token } = ann.me;
  assert.equal(id, crypto.createHash('sha256').update(token).digest('hex').slice(0, 16));
  // In another room, somebody else comes first with that id. It doesn't get them anywhere.
  const other = open('CDCD'),
    eve = other.join('Eve', { me: { id, token: 'e'.repeat(24) } });
  assert.notEqual(eve.me.id, id, 'took somebody’s id');
  const there = other.join('Ann', { me: ann.me });
  assert(!there.error && there.me.id === id, there.error);
  // Players from before keep theirs.
  const old = { id: 'aaaaaaaa', token: 'b'.repeat(24) };
  assert.equal(other.join('Old', { me: old }).me.id, old.id);
}
function removing() {
  const r = open('DBDB', { release: ws => (ws.pid = null) }),
    kick = c => ann.say({ t: 'kick', id: c.me.id }),
    NO = 'The host removed you',
    ann = r.join('Ann', { net: HOST }),
    eve = r.join('Eve', { net: AWAY }),
    sis = r.join('Sis', { net: AWAY });
  kick(eve);
  assert.equal(r.join('Eve', { net: AWAY, me: eve.me }).error, NO);
  assert.equal(r.join('Eve', { net: '192.0.2.1', me: eve.me }).error, NO, 'from another network');
  assert.equal(r.join('Eva', { net: AWAY }).error, NO, 'as somebody new');
  assert(!r.join('', { net: AWAY, me: sis.me }).error, 'took somebody along who was here');
  assert(!r.join('Cy', { net: '192.0.2.1' }).error);
  // Family, so perhaps a mistake: at home, with the host, or a phone that was away.
  for (const net of ['lan', HOST]) {
    const kid = r.join('Kid', { net });
    kick(kid);
    const back = r.join('Kid', { net, me: kid.me });
    assert(!back.error, back.error);
    kick(back);
  }
  // Dad on the TV's wifi while the host is on mobile data. A TV that somebody opens later doesn't count.
  r.tv('192.0.2.7');
  r.tv('192.0.2.8');
  for (const [net, back] of [
    ['192.0.2.7', undefined],
    ['192.0.2.8', NO],
  ]) {
    const dad = r.join('Dad', { net });
    kick(dad);
    const again = r.join('Dad', { net, me: dad.me });
    assert.equal(again.error || undefined, back);
    if (!back) kick(again);
  }
  assert(r.room.needed(), 'it would be forgotten');
  const pat = r.join('Pat', { net: '192.0.2.5' });
  pat.leave();
  kick(pat);
  assert(!r.join('Pat', { net: '192.0.2.5', me: pat.me }).error);
  r.wait(31 * 60000);
  assert(!r.room.needed());
  assert(!r.join('Eve', { net: AWAY, me: eve.me }).error, 'for ever');
}
function bots() {
  const r = open('FBFB'),
    ann = r.join('Ann', { net: HOST }),
    sit = net => {
      const b = r.bot('Bot ' + net.slice(0, 5), { net });
      b.say({ t: 'sit' });
      r.wait();
      return r.g().ids.includes(b.me.id) || r.g().waiting.includes(b.me.id);
    };
  r.join('Bea', { net: HOST });
  ann.say({ t: 'start', game: 'maze' });
  assert(!sit(AWAY), 'a guest’s bot spoiled the game');
  assert(sit(HOST), 'the host’s own can');
}

run(async cleanup => {
  cleanup.push(() => fs.rmSync(temp, { recursive: true, force: true }));
  for (const test of [sending, origins, drawings, disk, nothing, identity, removing, bots]) test();
  assert(!logs.some(l => l.includes('!!')), logs.join('\n'));
  Date.now = () => performance.timeOrigin + performance.now(); // pretend-room.js stopped it
  await server(cleanup);
}, 60);
