// Many TVs, many rooms: kept apart, found again, limited for strangers, and people carry their own points between them.
const { tempDir } = require('./temp');
const { assert, run, sleep, startServer, until } = require('./helpers'),
  fs = require('fs'),
  path = require('path'),
  WebSocket = require('ws');
const ID = { id: 'aaaaaaaa', token: 'b'.repeat(24) };
run(async cleanup => {
  const CONFIG = path.join(tempDir('config'), 'config.json');
  fs.writeFileSync(CONFIG, '{"url":null,"trustProxy":true}');
  const s = await startServer({ CONFIG, BETS: '0' });
  cleanup.push(s.stop);
  // ip null: the server's own network
  const visit = async (ip, hello) => {
    const c = { errors: [], games: [], gone: 0 },
      ws = (c.ws = new WebSocket('ws://127.0.0.1:' + s.port, { headers: ip ? { 'x-forwarded-for': ip } : {} }));
    c.say = m => ws.send(JSON.stringify(m));
    c.close = () => new Promise(r => (ws.on('close', r), ws.close()));
    ws.on('error', () => {});
    ws.on('close', () => (c.closed = true));
    ws.on('message', d => {
      const m = JSON.parse(d);
      if (m.t === 'view') c.view = m.v;
      if (m.t === 'room') c.code = m.code;
      if (m.t === 'me') Object.assign(c, { me: m.me, room: m.room });
      if (m.t === 'err') c.errors.push(m.m);
      if (m.t === 'gone') c.gone++;
      if (m.t === 'played') c.games.push(...m.games);
    });
    await until(() => c.view || c.closed, 'a visitor');
    if (hello) c.say(hello);
    if (hello && hello.t === 'join') await until(() => c.me || c.errors.length || c.gone || c.closed, 'an answer'); // a busy machine takes its time
    // A TV gets a room, unless it has to choose one or all are taken. Those are for the test to say.
    if (hello && hello.t === 'tv')
      await until(() => c.code || c.view.choose || c.errors.length || c.closed, 'a room', 3000).catch(() => {});
    await sleep(150);
    return c;
  };
  const tv = (ip, m = {}) => visit(ip, { t: 'tv', ...m }),
    phone = (ip, code, name, more = {}) => visit(ip, { t: 'join', code, name, ...more });
  const A = '203.0.113.1',
    B = '203.0.113.2';

  // Two families, two rooms, nothing shared.
  const tvA = await tv(A),
    tvB = await tv(B);
  assert(tvA.code && tvB.code && tvA.code !== tvB.code);
  assert(!/[AEIOU]/.test(tvA.code + tvB.code));
  const ann = await phone(A, tvA.code, 'Ann'),
    bob = await phone(A, tvA.code.toLowerCase(), 'Bob'),
    zed = await phone(B, tvB.code, 'Ann'); // same name, other room
  assert.equal(zed.errors.length, 0);
  await until(() => tvA.view.chips.length === 2 && tvB.view.chips.length === 1, 'both TVs to show their own');
  ann.say({ t: 'start', game: 'trivia' });
  await until(() => s.state(tvA.code).screen === 'game', 'the game');
  assert.equal(s.state(tvB.code).screen, 'lobby', 'one room started the other');
  zed.say({ t: 'kick', id: ann.me.id });
  zed.say({ t: 'menu' });
  await sleep(200);
  assert.equal(s.state(tvA.code).players.length, 2);
  assert.equal(s.state(tvA.code).screen, 'game');

  // A refreshed TV gets its room back; a stranger's TV is offered nothing of theirs.
  await tvA.close();
  const again = await tv(A, { code: tvA.code });
  assert.equal(again.code, tvA.code);
  const second = await tv(A); // another screen in the same house
  assert.deepEqual(second.view.choose, [{ code: tvA.code, players: 2 }]);
  second.say({ t: 'tv', code: tvA.code });
  await until(() => second.view.title === again.view.title, 'two screens with one game', 5000);
  const elsewhere = await tv('198.51.100.9');
  assert(elsewhere.code && ![tvA.code, tvB.code].includes(elsewhere.code));

  // Everybody leaves mid-game: it waits, even through a restart, and picks up with the same time left.
  const left = () => s.state(tvA.code).g.deadline - (s.state(tvA.code).pausedAt || Date.now());
  for (const c of [again, second, ann, bob]) await c.close();
  await until(() => s.state(tvA.code).asleep, 'the room to doze off', 8000);
  const before = left();
  await s.restart();
  await sleep(1500);
  const from = Date.now(),
    back = await tv(A, { code: tvA.code });
  await until(() => !s.state(tvA.code).asleep, 'the room to wake up');
  // The clock goes on from the moment the TV is back, which was some time since then: on a busy computer more than a moment.
  const lost = before - left(),
    since = Date.now() - from;
  assert(lost > -300 && lost < since + 300, 'lost ' + lost + ' ms in ' + since);
  await back.close();

  // Bots look at the board as a TV, but nobody is watching that one, so a new TV isn't asked about their room.
  const C = '203.0.113.3',
    first = await tv(C);
  await first.close();
  const board = await tv(C, { code: first.code, bot: true });
  assert.equal(board.code, first.code);
  const alone = await tv(C);
  assert(alone.code && alone.code !== first.code, 'offered a room that only bots were looking at');
  for (const c of [board, alone]) await c.close();

  // What's yours comes with you: to another room, and back again.
  const mine = {
      ...ID,
      rev: 7,
      name: 'Pat',
      icon: 'crown',
      color: '#e6194b',
      bank: 5400,
      wins: 3,
      favs: ['poker', 'nonsense', 'poker'],
    },
    tvB2 = await tv(B, { code: tvB.code }),
    pat = await phone(B, tvB.code, '', { me: mine });
  assert.deepEqual([pat.room, pat.me.bank, pat.me.rev], [tvB.code, 5400, 7]);
  let p;
  // The phone hears it a moment before it's in the file.
  await until(() => (p = s.state(tvB.code).players.find(p => p.id === ID.id)), 'Pat in the file');
  assert.deepEqual([p.name, p.icon, p.bank, p.wins, p.favs], ['Pat', 'crown', 5400, 3, ['poker', 'nonsense']]); // which another server may have
  assert(p.color !== '#e6194b' && p.likes === '#e6194b', 'their color is taken here, but not forgotten');
  assert.equal(pat.me.color, '#e6194b');
  pat.say({ t: 'profile', name: 'Patty', icon: 'ghost' });
  await until(() => pat.me && pat.me.name === 'Patty', 'the phone to be told');
  assert(pat.me.rev > 7);
  await pat.close();
  // an old copy doesn't undo that, and a made-up one is cleaned up
  const stale = await phone(B, tvB.code, '', { me: mine });
  assert.equal(stale.me.name, 'Patty');
  await stale.close();
  const cheeky = await phone(B, tvB.code, '', {
    me: { ...mine, rev: 99, bank: 'lots', wins: -4, icon: '<b>', name: 'Ann' },
  });
  p = s.state(tvB.code).players.find(p => p.id === ID.id);
  assert.deepEqual([p.name, p.bank, p.wins, p.icon], ['Patty', 5400, 3, 'ghost'], 'kept the good values');
  // somebody else can't be them
  const thief = await phone(B, tvB.code, '', { me: { ...mine, token: 'c'.repeat(24) } });
  assert.equal(thief.errors.length, 1);

  // Finished games reach the phone, once, including ones it missed.
  const g = { at: 50, game: 'fib', title: 'Fib Factory', players: [{ id: ID.id }, { id: 'x' }], pairs: {} };
  await Promise.all([tvB2, zed, cheeky, pat].map(c => c.closed || c.close()));
  await s.restart();
  fs.writeFileSync(
    path.join(s.dir, tvB.code + '.games.json'),
    JSON.stringify([g, { ...g, at: 60 }, { ...g, at: 70, players: [] }])
  );
  const caught = await phone(B, tvB.code, '', { me: { ...mine, rev: 99 }, since: 50 });
  await until(() => caught.games.length, 'the game it missed', 5000); // that's a message of its own, after the first
  assert.deepEqual(
    caught.games.map(g => g.at),
    [60]
  );

  // Being removed sticks, rather than the phone walking straight back in.
  const host = await tv(B, { code: tvB.code }),
    zoe = await phone(B, tvB.code, 'Zoe'),
    named = n => s.state(tvB.code).players.find(p => p.name === n),
    boss = await phone(B, tvB.code, '', { me: zed.me }), // the first to join is the host
    out = zoe;
  caught.say({ t: 'kick', id: zoe.me.id });
  await sleep(200);
  assert(named('Zoe'), 'only the host can');
  boss.say({ t: 'kick', id: out.me.id });
  await until(() => out.gone, 'the news');
  await until(() => out.view.join && !named(out.me.name), 'the end of Zoe');
  out.say({ t: 'horn' });
  out.say({ t: 'profile', name: 'Ghost' });
  await sleep(200);
  assert(!named('Ghost'));
  await host.close();

  // Strangers can't guess codes or make rooms all day. At home there are no limits.
  let guesser;
  for (let i = 0; i < 17; i++) {
    if (guesser) await guesser.close();
    guesser = await phone('192.0.2.7', 'QQQQ', 'Eve');
  }
  assert(/Too many/.test(guesser.errors[0]));
  const right = await phone('192.0.2.7', tvB.code, 'Eve');
  assert(right.errors.length, 'a right guess still counted');
  for (let i = 0; i < 10; i++) await (await tv('192.0.2.8', { fresh: true })).close();
  assert((await tv('192.0.2.8', { fresh: true })).errors.length, 'unlimited rooms');
  const rooms = s.codes().length;
  for (let i = 0; i < 11; i++) await (await tv(null, { fresh: true })).close();
  assert.equal(s.codes().length, rooms + 11);
  for (const bad of ['../../etc', '....', '', null, 5, {}, ['A'], 'A'.repeat(9999)])
    await (await phone(null, bad, 'Eve')).close();
  assert(!s.log().includes('!!'), s.log());
  // Things that can't even be turned into text: logged, and the server goes on. An id has to be text, or the host couldn't
  // remove its owner.
  const odd = { toString: 1, valueOf: 1 };
  for (const [code, more] of [[odd], [tvA.code, { name: odd }], [tvA.code, { me: { id: odd, token: odd } }]])
    await (await phone(null, code, 'Eve', more)).close();
  const listed = await phone(null, tvA.code, 'Lister', { me: { id: ['bbbbbbbb'], token: ['b'.repeat(24)] } });
  assert(listed.me && listed.me.id !== 'bbbbbbbb' && typeof listed.me.id === 'string', 'joined with a list for an id');
  await listed.close();

  // Codes can't be tried as a TV either, and the limit counts a whole block of IPv6 networks.
  const tries = async (ip, hello) => {
    const c = await visit(ip, hello('QQQQ'));
    for (let i = 0; i < 20; i++) c.say(hello('QQQQ'));
    await sleep(300);
    c.say(hello(tvB.code));
    await sleep(300);
    return c;
  };
  const asTv = await tries('192.0.2.20', code => ({ t: 'tv', code }));
  assert(
    asTv.errors.some(e => /Too many/.test(e)),
    'a TV can try as many codes as it likes'
  );
  assert(asTv.code !== tvB.code && asTv.view.code !== tvB.code, 'a TV got in by guessing'); // it may have a room of its own
  const watcher = await tries('192.0.2.21', code => ({ t: 'tv', code, bot: true }));
  assert(watcher.code !== tvB.code, 'got in by calling itself a bot');
  for (let i = 0; i < 16; i++) await (await phone('2001:db8:7:' + i.toString(16) + '::1', 'QQQQ', 'Eve')).close();
  const hopper = await phone('2001:db8:7:ff::1', tvB.code, 'Eve');
  assert(/Too many/.test(hopper.errors[0]), 'changing IPv6 networks got around the limit');
  assert(
    !(await phone('2001:db8:8:1::1', 'QQQQ', 'Eve')).errors.some(e => /Too many/.test(e)),
    'other people are limited too'
  );

  // Old rooms are forgotten; the one from before there were many is brought in.
  const old = s.codes()[0];
  await sleep(100);
  const month = new Date(Date.now() - 31 * 864e5);
  const keepsakes = s.codes().length;
  const proc = s.restart;
  fs.writeFileSync(path.join(s.dir, 'ZZZZ.json'), fs.readFileSync(path.join(s.dir, old + '.json')));
  fs.writeFileSync(path.join(s.dir, 'ZZZZ.seen.json'), '{}');
  fs.utimesSync(path.join(s.dir, 'ZZZZ.json'), month, month);
  await proc();
  assert(!s.codes().includes('ZZZZ') && s.codes().length === keepsakes);
  assert(!fs.existsSync(path.join(s.dir, 'ZZZZ.seen.json')));
  // Joining without a code can't make a stranger's server open every room, and counts as a wrong guess.
  const opened = () => s.log().split('resumed').length,
    openBefore = opened();
  let nosy;
  for (let i = 0; i < 16; i++) {
    if (nosy) await nosy.close();
    nosy = await visit('192.0.2.9', { t: 'join', name: 'Eve', token: 'b'.repeat(24) });
  }
  assert.equal(opened(), openBefore, 'opened rooms for a stranger without a code');
  assert(/Too many/.test(nosy.errors[0]), 'unlimited tries without a code');
  const dir = tempDir('adopt'),
    legacy = {
      code: 'BCDF',
      screen: 'menu',
      hostId: 'p1',
      players: [{ id: 'p1', token: 't', name: 'Mom', color: '#e6194b', bank: 10000, wins: 8 }],
    };
  fs.writeFileSync(path.join(dir, 'state.json'), JSON.stringify(legacy));
  fs.writeFileSync(path.join(dir, 'history.jsonl'), '{"at":1}\n{"at":2}\n');
  const all = require('../rooms')({
    dir: path.join(dir, 'rooms'),
    log() {},
    parts: require('../games'),
    geo: { open: () => ({}) },
    address: () => ({}),
  });
  all.adopt(path.join(dir, 'state.json'), path.join(dir, 'history.jsonl'));
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'rooms/BCDF.json'))).players[0].bank, 10000);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'rooms/BCDF.games.json'))).length, 2);
  assert(fs.existsSync(path.join(dir, 'state.json.old')));
}, 85);
