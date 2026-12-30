// What each person has seen: written down per room, carried between rooms by their phone, and never trusted blindly.
const { assert, ROOT, run, skipTo, sleep, startServer, until } = require('./helpers'),
  { itemId, createMemory, MAX } = require('../seen'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  vm = require('vm'),
  WebSocket = require('ws');
const MIN = 60000,
  now = Math.floor(Date.now() / MIN),
  hex = n => n.toString(16).padStart(8, '0'),
  many = (n, minute) => Object.fromEntries(Array.from({ length: n }, (_, i) => [hex(i), minute(i)])),
  X = 'aaaaaaaa',
  Y = 'bbbbbbbb',
  Z = 'cccccccc';
const HOSTILE = JSON.parse(
  '{"__proto__":5,"constructor":5,"toString":5,"AAAAAAAA":5,"aaaaaaa":5,"aaaaaaaaa":5,"dddddd01":-1,"dddddd02":0,' +
    '"dddddd03":1.5,"dddddd04":"7","dddddd05":null,"dddddd06":[7],"dddddd07":1e999,"dddddd08":{},"dddddd09":true}'
);

run(async cleanup => {
  // ---- ids
  assert.match(itemId('What is 2+2?'), /^[0-9a-f]{8}$/);
  assert.equal(itemId('What’s  the CAPITAL of Peru?'), itemId('what s the capital of peru'));
  assert.notEqual(itemId('Año nuevo'), itemId('Ao nuevo'));

  // ---- somebody who has seen everything still has room for half as much again. If not, raise MAX here and in public/keep.js
  const pools = Object.values(require('../games/say').POOLS).reduce(
    (n, { file }) => n + require('../games/' + file).length,
    0
  );
  assert(MAX >= 1.5 * pools, MAX + ' is too few for ' + pools + ' questions');

  // ---- one room's memory
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-seen-')),
    file = path.join(dir, 'BBBB.seen.json');
  cleanup.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  let mem = createMemory(file);
  assert.deepEqual(mem.of('p1'), {});
  mem.save();
  assert(!fs.existsSync(file), 'nothing to write yet');
  const began = (now - 30) * MIN;
  assert(mem.saw('p1', X, began + 5 * MIN, began));
  assert(!mem.saw('p1', X, began + 9 * MIN, began), 'once per game');
  assert.deepEqual(mem.of('p1'), { [X]: now - 25 });
  assert(mem.saw('p1', X, began + 20 * MIN, began + 10 * MIN), 'but again in the next');
  assert.deepEqual(mem.of('p1'), { [X]: now - 10 });
  mem.save();
  const { ino } = fs.statSync(file); // a new file each time it's written
  mem.saw('p1', X, now * MIN, began);
  mem.bring('p1', { [X]: now - 90 });
  mem.keepOnly(['p1']);
  mem.save();
  assert.equal(fs.statSync(file).ino, ino, 'written again with nothing new');
  mem = createMemory(file);
  assert.deepEqual(mem.of('p1'), { [X]: now - 10 }, 'lost in a restart');
  // both copies count, and the later minute wins
  assert.deepEqual(mem.bring('p1', { [X]: now - 50, [Y]: now - 3 }), { [X]: now - 10 });
  assert.deepEqual(mem.bring('p1', { [X]: now - 1, [Z]: now - 60 }), { [Y]: now - 3 });
  assert.deepEqual(mem.of('p1'), { [X]: now - 1, [Y]: now - 3, [Z]: now - 60 });
  // junk
  const before = JSON.stringify(mem.of('p1'));
  for (const junk of [null, 5, 'x', true, [], [1, 2], [[X, 5]], {}, HOSTILE])
    assert.deepEqual(mem.bring('p1', junk), JSON.parse(before));
  assert.equal(JSON.stringify(mem.of('p1')), before);
  assert.equal({}.dddddd01, undefined);
  mem.bring('p2', { [X]: now + 1e6 });
  assert(mem.of('p2')[X] <= now + 1, 'a stamp from the future');
  // never more than MAX, and the oldest go first
  mem.bring(
    'p3',
    many(MAX + 500, i => 1000 + i)
  );
  assert.equal(Object.keys(mem.of('p3')).length, MAX);
  assert.deepEqual([mem.of('p3')[hex(499)], mem.of('p3')[hex(500)]], [undefined, 1500]);
  mem.saw('p3', X, now * MIN, 0);
  assert.equal(Object.keys(mem.of('p3')).length, MAX);
  assert(mem.of('p3')[X] === now && !mem.of('p3')[hex(500)]);
  mem.keepOnly(['p1']);
  mem.save();
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(file, 'utf8'))), ['p1']);
  for (const broken of ['{"p1":', '[]', 'null', '5', '{"p1":[1]}']) {
    fs.writeFileSync(file, broken);
    assert.deepEqual(createMemory(file).of('p1'), {});
  }

  // ---- the phone's own copy
  const stored = {},
    phoneKeep = vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'public/keep.js'), 'utf8') + ';keep', {
      store: (k, v) => (v === undefined ? (k in stored ? stored[k] : null) : (stored[k] = v)),
    }),
    plain = o => JSON.parse(JSON.stringify(o));
  assert.deepEqual(plain(phoneKeep.seen()), {});
  phoneKeep.addSeen({ [X]: 5, [Y]: 9 });
  stored.seen = JSON.stringify({ ...JSON.parse(stored.seen), [Z]: 7 }); // another tab
  phoneKeep.addSeen({ [X]: 8, [Y]: 2 });
  assert.deepEqual(plain(phoneKeep.seen()), { [X]: 8, [Y]: 9, [Z]: 7 });
  phoneKeep.addSeen(many(MAX + 10, i => 100 + i));
  assert.equal(Object.keys(phoneKeep.seen()).length, MAX);
  assert.deepEqual([phoneKeep.seen()[hex(9)], phoneKeep.seen()[hex(10)]], [undefined, 110]);
  stored.seen = '{broken';
  phoneKeep.addSeen({ [X]: 5 });
  assert.deepEqual(plain(phoneKeep.seen()), { [X]: 5 });

  // ---- a real server
  const s = await startServer({ BETS: '0' });
  cleanup.push(s.stop);
  const memory = code => {
    const f = path.join(s.dir, code + '.seen.json');
    return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  };
  // got: every 'seen' message; all: what a real phone would have stored
  const phone = async (code, name, more = {}) => {
    const c = { got: [], all: { ...more.seen }, say: m => c.ws.send(JSON.stringify(m)) };
    c.ws = new WebSocket('ws://127.0.0.1:' + s.port);
    c.close = () => new Promise(r => (c.ws.on('close', r), c.ws.close()));
    c.ws.on('error', () => {});
    c.ws.on('open', () => c.say({ t: 'join', code, name, ...more }));
    c.ws.on('message', d => {
      const m = JSON.parse(d);
      if (m.t === 'view') c.view = m.v;
      if (m.t === 'me') c.me = m.me;
      if (m.t !== 'seen') return;
      assert.equal(m.room, code);
      c.got.push(m.items);
      Object.assign(c.all, m.items);
    });
    await until(() => c.me, name + ' to be in');
    await sleep(100);
    return c;
  };
  const count = o => Object.keys(o).length;
  // Plays Fib Factory with this host to the end of question n, and returns the ids asked.
  const playFib = async (code, host, n) => {
    const g = () => s.state(code).g;
    host.say({ t: 'start', game: 'fib' });
    await until(() => g(), 'the game');
    const ids = new Set();
    await skipTo(
      () => s.state(code),
      host.say,
      g => g.phase === 'reveal' && g.n >= n,
      async g => {
        if (g.phase === 'lie') ids.add(g.asked.at(-1));
        await sleep(250); // on screen for a tick
      }
    );
    return [...ids];
  };

  const one = await s.openRoom(),
    old = many(400, i => 1000 + i),
    ann = await phone(one, 'Ann', { seen: old }),
    bob = await phone(one, 'Bob', { seen: {} }),
    vintage = await phone(one, 'Vin'), // a page from before this existed
    robo = await phone(one, 'Robo', { seen: {}, bot: true });
  assert.deepEqual(ann.got, [], 'told what it just said');
  const asked = await playFib(one, ann, 2);
  assert.equal(asked.length, 2);
  await sleep(450);
  assert.deepEqual(Object.keys(bob.all).sort(), [...asked].sort());
  assert.deepEqual(ann.got.map(count), [1, 1], 'only news is sent');
  assert.deepEqual(memory(one)[ann.me.id], ann.all);
  assert.equal(count(ann.all), 402);
  assert.equal(count(memory(one)[vintage.me.id]), 2);
  assert(!memory(one)[robo.me.id], 'bots don’t count');
  assert(!JSON.stringify(s.state(one)).includes('"seen"'), 'kept apart from the busy state file');
  const written = fs.statSync(path.join(s.dir, one + '.seen.json')).ino;
  bob.say({ t: 'horn' });
  bob.say({ t: 'prefer', id: 'units', value: 'km' });
  await sleep(700);
  assert.equal(fs.statSync(path.join(s.dir, one + '.seen.json')).ino, written, 'written with nothing new');

  // Bob's phone takes it to another room, and brings back what he saw there.
  const two = await s.openRoom(),
    bobToo = await phone(two, 'Bob', { me: bob.me, seen: bob.all }),
    cy = await phone(two, 'Cy', { seen: {} }),
    dee = await phone(two, 'Dee', { seen: {} });
  await sleep(300);
  assert.deepEqual(memory(two)[bob.me.id], bob.all, 'lost on the way');
  const more = await playFib(two, bobToo, 1);
  await sleep(450);
  assert.equal(count(bobToo.all), new Set([...asked, ...more]).size);
  await bob.close();
  // rev is an old one: this counts all the same
  const back = await phone(one, 'Bob', {
    me: { ...bob.me, rev: 1 },
    seen: { ...more.reduce((o, id) => ({ ...o, [id]: now }), {}) },
  });
  assert.deepEqual(
    Object.keys(back.got[0]).sort(),
    asked.filter(id => !more.includes(id)).sort(),
    'sent what it lacked'
  );
  const both = new Set([...asked, ...more]).size;
  await until(() => count(memory(one)[bob.me.id]) === both, 'all of it in the file', 5000); // which a busy computer takes longer for

  // Restarted, and with phones that send rubbish.
  const kept = memory(one)[bob.me.id];
  await s.restart();
  for (const seen of [null, 5, 'x', [], [[X, 5]], HOSTILE, { [X]: { valueOf: 1 } }]) {
    const c = await phone(one, 'Bob', { me: bob.me, seen });
    assert.deepEqual(c.got, [kept], 'after ' + JSON.stringify(seen));
    await c.close();
  }
  const greedy = await phone(one, 'Bob', { me: bob.me, seen: many(15000, i => i + 1) });
  await until(() => count(memory(one)[bob.me.id]) === MAX, 'no more than there may be', 5000);
  await greedy.close();
  const early = await phone(one, 'Bob', { me: bob.me, seen: { [X]: 9e15 } });
  await until(() => memory(one)[bob.me.id][X] > 9e4, 'the stamp from the future', 5000);
  assert(memory(one)[bob.me.id][X] <= Date.now() / MIN);
  await early.close();

  // ---- a room from before this existed
  for (const c of [bobToo, cy, dee]) c.ws.close();
  const p = (id, name, more) => ({
      id,
      token: id.repeat(3),
      name,
      color: '#e6194b',
      bank: 2000,
      rev: 1,
      score: 0,
      ...more,
    }),
    game = (id, at, ...ids) => ({ at: at * MIN, game: id, title: id, players: ids.map(id => ({ id })), pairs: {} }),
    used = {
      'trivia Food': ['What’s 2+2?'],
      doodle: ['a cat'],
      telephone: ['a dog'],
      fib: ['odd fact'],
      'pin street 5': ['Main St'],
      'random game': ['fib'],
    },
    state = {
      code: 'ZZZZ',
      screen: 'menu',
      hostId: X,
      players: [p(X, 'Al'), p(Y, 'Bea'), p(Z, 'Bot', { bot: true })],
      used,
    },
    put = (kind, o) => fs.writeFileSync(path.join(s.dir, 'ZZZZ' + kind + '.json'), JSON.stringify(o));
  put('', state);
  put('.games', [
    game('trivia', 5000, X, Y, Z),
    game('trivia', 6000, X, Z),
    game('doodle', 7000, Y),
    game('telephone', 5500, X, 'someone'),
  ]);
  const want = {
    [X]: { [itemId('What’s 2+2?')]: 6000, [itemId('a dog')]: 5500 },
    [Y]: { [itemId('What’s 2+2?')]: 5000, [itemId('a cat')]: 7000 },
  };
  const al = await phone('ZZZZ', 'Al', { me: { id: X, token: X.repeat(3), rev: 1 }, seen: {} });
  assert.deepEqual(memory('ZZZZ'), want);
  assert.deepEqual(al.got, [want[X]], 'handed to the phone');
  assert.deepEqual(Object.keys(s.state('ZZZZ').used).sort(), ['pin street 5', 'random game']);
  await al.close();
  // Stopped halfway: the memory was written, the old lists were still there. Something newer isn't undone.
  await s.restart();
  put('', state);
  const later = { ...want, [X]: { ...want[X], [itemId('a dog')]: 9000 } };
  put('.seen', later);
  const al2 = await phone('ZZZZ', 'Al', { me: { id: X, token: X.repeat(3), rev: 1 }, seen: {} });
  assert.deepEqual(memory('ZZZZ'), later);
  await al2.close();
  assert(!s.log().includes('!!'), s.log());
}, 58);
