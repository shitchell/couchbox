// "Move my player" on the server: a code works once, for ten minutes, for one player at a time, and can't be guessed or misused.
const { assert, run, sleep, startServer, until } = require('./helpers'),
  openMoves = require('../moves'),
  { idOf } = require('../keys'),
  fs = require('fs'),
  path = require('path'),
  WebSocket = require('ws');
const { LETTERS, LENGTH, LASTS, LOADING, WRONG, WRONG_ALL, WAITING, NETWORK_WAITING, MOST, PART } = openMoves;
let clock = 1e12,
  players = 0,
  networks = 0;
const now = () => clock,
  fresh = () => openMoves({ now }),
  network = () => '203.0.' + (networks >> 8) + '.' + (networks++ & 255);
function phone(moves, net = network()) {
  const ws = { net, readyState: 1, bufferedAmount: 0, got: [], send: t => ws.got.push(JSON.parse(t)), terminate() {} };
  ws.last = () => ws.got.at(-1) || {};
  ws.say = m => moves.message(ws, m);
  ws.give = (all, size = PART) => {
    const text = typeof all === 'string' ? all : JSON.stringify(all),
      n = Math.ceil(text.length / size);
    for (let i = 0; i < n; i++) ws.say({ t: 'give', i, n, text: text.slice(i * size, (i + 1) * size) });
    return ws.last();
  };
  ws.take = code => {
    ws.got = [];
    ws.say({ t: 'take', code });
    while (ws.last().t === 'moved' && ws.last().i + 1 < ws.last().n) ws.say({ t: 'take', i: ws.last().i + 1 });
    return ws.last().t === 'moved' ? JSON.parse(ws.got.map(m => m.text).join('')) : ws.last();
  };
  return ws;
}
const player = (more = {}) => {
  const token = (++players).toString(16).padStart(24, '0');
  return {
    me: {
      id: idOf(token),
      token,
      rev: 7,
      name: 'Mom',
      icon: 'cat',
      color: '#e6194b',
      bank: 2500,
      wins: 3,
      favs: ['maze'],
      prefs: { lang: 'tl', from: ['PH'] },
      ledger: { id: '0a1b2c3d', base: 2000, made: { BCDF: { n: 4, net: 500 } } },
    },
    told: { BCDF: { rev: 7, bank: 2500 } },
    since: { BCDF: 1700000000000 },
    games: [
      {
        at: 1700000000000,
        game: 'maze',
        title: 'Lights Out',
        players: [{ id: idOf(token), name: 'Mom', icon: 'cat', color: '#e6194b', score: 900 }],
        pairs: {},
      },
    ],
    seen: { '0a1b2c3d': 28000000 },
    room: 'BCDF',
    ...more,
  };
};
const WRONG_CODE = LETTERS[0].repeat(LENGTH),
  no = why => ({ t: 'move', no: why });

// ---- the code
{
  const m = fresh(),
    all = player(),
    { t, code, secs } = phone(m).give(all);
  assert.deepEqual([t, secs, code.length], ['code', 600, 9]);
  assert(new Set(LETTERS).size === 16 && !/[AEIOU01258GLQSV]/.test(LETTERS), 'letters that look alike');
  assert([...code].every(x => LETTERS.includes(x)));
  // Everything arrives as it was, once.
  const spaced = code.toLowerCase().replace(/(...)(?=.)/g, '$1 ');
  assert.deepEqual(phone(m).take(spaced), all);
  assert.deepEqual(phone(m).take(code), no('wrong'), 'it worked twice');
  assert.equal(m.waiting(), 0, 'still in memory');
}
{
  // The phone that gave it hears it's used. Its code survives the phone going away.
  const m = fresh(),
    a = phone(m),
    { code } = a.give(player());
  m.disconnect(a);
  assert.equal(phone(m).take(code).me.name, 'Mom');
  assert.deepEqual(a.last(), { t: 'given' });
}
{
  // Ten minutes
  const m = fresh(),
    codes = [phone(m).give(player()).code, phone(m).give(player()).code];
  clock += LASTS - 1;
  assert(phone(m).take(codes[0]).me);
  clock += 1;
  assert.deepEqual(phone(m).take(codes[1]), no('wrong'), 'it still worked after ten minutes');
  assert.equal(m.waiting(), 0);
}
{
  // Two phones at once: one gets it. And a new code for the same player ends the one before.
  const m = fresh(),
    a = phone(m),
    all = player(),
    long = { ...all, games: Array(400).fill({ ...all.games[0], title: 'x'.repeat(400) }) },
    { code } = a.give(long),
    [b, c] = [phone(m), phone(m)];
  b.say({ t: 'take', code });
  assert(b.last().n > 1, 'this one should need several messages');
  c.say({ t: 'take', code });
  assert.deepEqual(c.last(), no('wrong'));
  c.say({ t: 'take', i: 1 });
  assert.deepEqual(c.last(), no('wrong'), 'somebody else’s second part');
  b.say({ t: 'take', i: 1 });
  assert.equal(b.last().i, 1);
  m.disconnect(b);
  assert.equal(m.waiting(), 0, 'kept for a phone that left halfway');
  const first = a.give(all).code,
    second = a.give(all).code;
  assert.deepEqual([phone(m).take(first), phone(m).take(second).me.id], [no('wrong'), all.me.id]);
  // Two different players at the same time don't mix.
  const [x, y] = [player(), player()],
    [cx, cy] = [phone(m).give(x).code, phone(m).give(y).code];
  assert.deepEqual([phone(m).take(cy).me.id, phone(m).take(cx).me.id], [y.me.id, x.me.id]);
}

// ---- guessing
{
  const m = fresh(),
    { code } = phone(m).give(player()),
    net = network(),
    guess = (n = net) => phone(m, n).take(WRONG_CODE === code ? 'DDDDDDDDD' : WRONG_CODE);
  for (const typo of ['', 'BCD', 'AEIOUAEIO', '0123456789', code + 'B', null, 7, {}, [code], 'x'.repeat(1e5)])
    assert.deepEqual(phone(m, net).take(typo), no('wrong')); // can't be a code, so it doesn't count
  for (let i = 0; i < WRONG; i++) assert.deepEqual(guess(), no('wrong'));
  assert.deepEqual(guess(), no('tries'));
  assert.deepEqual(phone(m, net).take(code), no('tries'), 'after too many tries even the right one says nothing');
  assert.equal(phone(m).take(code).me.name, 'Mom', 'one network used up everybody’s tries');
  // Many networks together
  let tried = WRONG;
  while (guess(network()).no === 'wrong') tried++;
  assert.equal(tried, WRONG_ALL);
}
{
  // One customer has many IPv6 networks: they count as one.
  const m = fresh();
  for (let i = 0; i < WRONG; i++) phone(m, '2001:db8:1:' + i + '::/64').take(WRONG_CODE);
  assert.deepEqual(phone(m, '2001:db8:1:ff::/64').take(WRONG_CODE), no('tries'));
}

// ---- how much, and how many
{
  const m = fresh(),
    a = phone(m);
  assert.deepEqual(a.give('x'.repeat(MOST + 1)), no('big'));
  assert.deepEqual(a.give('é'.repeat(MOST / 2 + PART)), no('big'), 'bytes, not letters');
  a.got = [];
  a.say({ t: 'give', i: 0, n: 1e9, text: 'x' });
  assert.deepEqual(a.last(), no('big'));
  for (const odd of [
    { i: 0, n: 1, text: 'x'.repeat(PART + 1) },
    { i: 0, n: 1, text: 7 },
    { i: 0, n: 1 },
    { i: 0, n: 1, text: '{' },
    { i: 0, n: 1, text: 'null' },
  ]) {
    a.got = [];
    a.say({ t: 'give', ...odd });
    assert.deepEqual(a.got, [no('bad')], JSON.stringify(odd).slice(0, 60));
  }
  assert.equal(m.waiting(), 0);
}
{
  const m = fresh(),
    a = phone(m);
  a.say({ t: 'give', i: 0, n: 3, text: '{' });
  a.say({ t: 'give', i: 2, n: 3, text: '}' });
  assert.deepEqual(a.last(), no('bad'), 'a part went missing');
  a.say({ t: 'give', i: 0, n: 3, text: '{' });
  a.say({ t: 'give', i: 1, n: 1, text: '}' });
  assert.deepEqual(a.last(), no('bad'), 'n changed');
  a.got = [];
  for (const m of [{}, { i: 5 }, { i: -1 }, { i: '__proto__' }]) a.say({ t: 'give', ...m });
  assert.deepEqual(a.got, []);
  for (const i of [0, -1, 1e9, 'length', null]) a.say({ t: 'take', i });
  assert(a.got.length === 5 && a.got.every(x => x.no === 'wrong'));
  // Half of one, and then nothing: forgotten soon, or when they leave.
  a.say({ t: 'give', i: 0, n: 3, text: '{' });
  assert.equal(m.waiting(), 1);
  m.disconnect(a);
  assert.equal(m.waiting(), 0);
  a.say({ t: 'give', i: 0, n: 3, text: '{' });
  clock += LOADING;
  phone(m).take('B'.repeat(LENGTH));
  assert.equal(m.waiting(), 0);
}
{
  const m = fresh(),
    net = network();
  for (let i = 0; i < NETWORK_WAITING; i++) assert(phone(m, net).give(player()).code);
  assert.deepEqual(phone(m, net).give(player()), no('busy'));
  assert(phone(m).give(player()).code, 'somebody else still can');
  while (m.waiting() < WAITING) assert(phone(m).give(player()).code);
  assert.deepEqual(phone(m).give(player()), no('busy'));
  // Large ones run out of memory for them sooner.
  const big = fresh();
  let n = 0;
  while (phone(big).give({ ...player(), room: 'x'.repeat(2.4e6) }).code) assert(n++ < WAITING);
  const half = fresh();
  for (n = 0; n < WAITING; n++) {
    const a = phone(half);
    a.say({ t: 'give', i: 0, n: 25, text: 'x' });
    if (a.last().no === 'busy') break;
  }
  assert(n >= 10 && n <= 16, n + ' unfinished ones at once');
}

// ---- made-up players. Whoever types the code trusts what comes out.
{
  const m = fresh(),
    all = player(),
    bad = x => assert.deepEqual(phone(m).give(x), no('bad'), JSON.stringify(x).slice(0, 80));
  bad({});
  bad({ me: null });
  bad({ me: { ...all.me, token: 'f'.repeat(24) } }); // somebody else's id
  bad({ me: { ...all.me, token: ['a'] } });
  bad({ me: { ...all.me, name: '' } });
  bad([]);
  const { code } = phone(m).give({
      me: { ...all.me, name: 'x'.repeat(50), color: 'red', icon: {}, bank: -5, wins: 'many', favs: 'no', extra: 1 },
      told: { __proto__: { a: 1 }, 'b/c': 1, BCDF: 'x' },
      games: [null, 5, {}, { ...all.games[0], players: [{ name: 'x', color: 'url(x)' }] }, all.games[0]],
      seen: { '<b>': 1, '0a1b2c3d': 'x' },
      since: [],
      room: '../..',
      more: 'things',
    }),
    got = phone(m).take(code);
  assert.deepEqual(got, {
    me: {
      id: all.me.id,
      token: all.me.token,
      rev: 7,
      name: 'x'.repeat(12),
      icon: '',
      color: '#888888',
      bank: 0,
      wins: 0,
      favs: [],
      prefs: all.me.prefs,
    },
    told: { BCDF: { rev: 0, bank: 0 } },
    since: {},
    games: all.games,
    seen: {},
    room: null,
  });
}
console.log('rules ok');

// ---- a real server: in no file, not in the log, and gone after a restart
run(async cleanup => {
  const s = await startServer();
  cleanup.push(s.stop);
  const connect = async () => {
    const ws = new WebSocket('ws://127.0.0.1:' + s.port);
    ws.got = [];
    ws.on('error', () => {});
    ws.on('message', d => {
      const m = JSON.parse(d);
      if (['code', 'moved', 'move', 'given'].includes(m.t)) ws.got.push(m);
    });
    await new Promise(r => ws.on('open', r));
    ws.ask = async m => {
      const n = ws.got.length;
      ws.send(JSON.stringify(m));
      await until(() => ws.got.length > n, 'an answer to ' + m.t);
      return ws.got.at(-1);
    };
    return ws;
  };
  await s.openRoom();
  const all = player(),
    a = await connect(),
    give = { t: 'give', i: 0, n: 1, text: JSON.stringify(all) },
    { code } = await a.ask(give);
  assert.equal((await a.ask({ ...give, text: '{"secret": ' + all.me.token })).no, 'bad');
  await sleep(300);
  const files = fs.readdirSync(s.dir).map(f => fs.readFileSync(path.join(s.dir, f), 'utf8'));
  for (const secret of [code, all.me.token, all.me.id])
    for (const text of [s.log(), ...files]) assert(!text.includes(secret), 'written down');
  assert(!s.log().includes('!!'), s.log());
  const b = await connect();
  assert.equal(JSON.parse((await b.ask({ t: 'take', code })).text).me.token, all.me.token);
  await until(() => a.got.at(-1).t === 'given', 'the first phone to hear');
  const next = (await a.ask(give)).code;
  await s.restart();
  assert.deepEqual(await (await connect()).ask({ t: 'take', code: next }), no('wrong'));
});
