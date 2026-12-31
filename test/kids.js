// The host says that children are playing: some questions never come up, bets, sabotage and shaking are off, and turning it off puts everything back.
const { assert, english } = require('./helpers'),
  { fakeGame } = require('./fake'),
  createRoom = require('../room'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const parts = require('../games'),
  labels = require('../games/labels'),
  settings = require('../games/settings'),
  { decide } = require('../games/options'),
  { pick, topics, fromTopics } = require('../games/items'),
  { itemId } = require('../seen');

// ---- the settings themselves
const saved = { level: 'G', roundBets: false },
  before = JSON.stringify(saved),
  now = decide({ S: { settings: saved } }).room;
for (const id of ['bets', 'roundBets', 'sabotage']) assert.equal(now[id], false, id + ' is still on');
for (const id of ['horns', 'shake', 'powerups', 'wagers', 'secretBets'])
  assert.equal(now[id], true, id + ' went off too');
assert.equal(JSON.stringify(saved), before, 'the host’s own choices were changed');
// Only for small children: PG is what every room starts at, and that has everything.
const fresh = decide({ S: {} }).room;
assert.equal(fresh.level, 'PG');
for (const s of [{}, { level: 'PG' }, { level: 'PG-13' }])
  for (const id of ['bets', 'roundBets', 'sabotage', 'shake'])
    assert.equal(decide({ S: { settings: s } }).room[id], true, id + ' is off at ' + s.level);

// ---- questions: every pool, asked until long after it has run out
const POOLS = {
  'trivia-questions': x => x.q,
  'fib-facts': x => x.q,
  'mindreader-questions': x => x.q,
  'oddone-questions': x => x[0],
  'comeback-prompts': x => x,
  'doodle-prompts': x => x,
};
const isFor = text => labels.within(labels.of(text), 'PG'),
  player = { id: 'a', prefs: { lang: 'tl', from: ['PH'] } };
const context = kids => fakeGame({ players: [player], settings: { level: kids ? 'PG' : 'PG-13', places: 'mix' } }).c;
let hidden = 0;
for (const [file, key] of Object.entries(POOLS)) {
  const pool = require('../games/' + file),
    not = pool.filter(x => !isFor(key(x)));
  hidden += not.length;
  const c = context(true);
  for (let i = 0; i < pool.length * 1.3; i++) {
    const x = pick(c, pool, key);
    assert(isFor(key(x)), 'asked with kids: ' + key(x));
  }
  if (!pool[0].cat) continue;
  const cats = [...new Set(pool.map(x => x.cat))];
  for (const cat of cats) {
    const one = context(true);
    for (let i = 0; i < 90; i++) assert(isFor(key(fromTopics(one, pool, [cat], key))), 'asked with kids in ' + cat);
    assert(topics(one, pool, key).length);
  }
}
assert(hidden >= 15, 'only ' + hidden + ' have the label');
// Even when it's the only one nobody has seen, and without the switch it does come up.
{
  const pool = ['Seen by all', 'Never seen'],
    c = context(true),
    seen = { [itemId(pool[0])]: 1 };
  labels.mark('Never seen', 'PG-13');
  for (let i = 0; i < 50; i++)
    assert.equal(pick({ ...c, g: {}, memory: { of: () => seen, saw() {} } }, pool), 'Seen by all');
  assert.equal(pick({ ...context(false), memory: { of: () => seen, saw() {} } }, pool), 'Never seen');
}

// ---- in a room: a bet that's open is dropped, and all of it is back afterwards
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-kids-')),
  file = kind => path.join(dir, 'ABCD' + kind + '.json'),
  logged = [],
  room = createRoom({
    code: 'ABCD',
    file: file(''),
    gamesFile: file('.games'),
    seenFile: file('.seen'),
    parts,
    address: () => ({ url: 'http://x', qr: '' }),
    geo: { open: () => ({}) },
    log: (...a) => logged.push(a.join(' ')),
    release: () => {},
  });
function screen(more) {
  const ws = { readyState: 1, bufferedAmount: 0, net: 'lan', got: [], terminate() {}, ...more };
  ws.send = x => {
    const m = JSON.parse(x);
    if (m.t === 'view') ws.view = english(m.v);
    ws.got.push(m);
  };
  return ws;
}
const tv = screen({ tv: true }),
  [mom, kid] = ['Mom', 'Kid'].map(name => {
    const ws = screen();
    assert(!room.join(ws, { name }));
    room.connect(ws);
    return ws;
  });
room.connect(tv);
const state = () => JSON.parse(fs.readFileSync(file(''), 'utf8')),
  say = (ws, m) => {
    room.message(ws, m);
    room.tick();
    room.flush();
  },
  shown = id => mom.view.settings.room.find(x => x.id === id),
  set = (id, value) => say(mom, { t: 'set', id, value });
say(mom, { t: 'menu' });
say(mom, { t: 'start', game: 'trivia' });
assert(kid.view.bet, 'no bets to begin with');
const bank = () => state().players.map(p => p.bank);
say(kid, { t: 'bet', id: kid.view.bet.id, who: kid.view.bet.who[0].id, amt: 100 });
assert(state().S !== null && Object.keys(state().bet.placed).length === 1);
set('level', 'PG');
assert(kid.view.bet, 'no betting in a room for everybody');
set('level', 'G');
assert.equal(kid.view.bet, null, 'can still bet');
assert.equal(state().bet, null);
assert.deepEqual([shown('bets').on, shown('bets').fixed, shown('horns').fixed], [false, true, undefined]);
assert.equal(shown('bets').sub, 'Off while small children are playing');
say(mom, { t: 'skip' });
say(mom, { t: 'skip' });
assert.equal(state().g.phase, 'ask');
assert.deepEqual(bank(), [2000, 2000], 'the bet was paid for');
assert(!mom.view.shop.some(i => i.bad), 'sabotage is for sale');
assert(!mom.view.bet, 'a bet on a round');
const honks = () => {
  tv.got.length = 0;
  const real = Date.now;
  let at = real() + 60000;
  Date.now = () => at;
  try {
    for (let i = 0; i < 8; i++, at += 200) room.message(kid, { t: 'horn' }); // eight in a row, quickly
  } finally {
    Date.now = real;
  }
  return Math.max(...tv.got.filter(m => m.t === 'horn').map(m => m.n));
};
assert.equal(honks(), 8, 'eight horns in a row don’t shake the TV: children love that');
set('level', 'PG');
assert.deepEqual(
  [shown('bets').on, shown('sabotage').on, shown('shake').on, shown('roundBets').on],
  [true, true, true, true]
);
assert(
  mom.view.shop.some(i => i.bad),
  'sabotage never came back'
);

// ---- rooms from before PG was for everybody: none of them bets all of a sudden, and whoever chose another level keeps it
const from = (code, S) => {
  const at = kind => path.join(dir, code + kind + '.json'),
    open = () =>
      createRoom({
        code,
        file: at(''),
        gamesFile: at('.games'),
        seenFile: at('.seen'),
        parts,
        address: () => ({ url: 'http://x', qr: '' }),
        geo: { open: () => ({}) },
        log: () => {},
        release: () => {},
      }),
    read = () => JSON.parse(fs.readFileSync(at(''), 'utf8'));
  fs.writeFileSync(at(''), JSON.stringify({ code, players: [], ...S }));
  open();
  return { again: change => (fs.writeFileSync(at(''), JSON.stringify(change(read()))), open(), read()), S: read() };
};
for (const S of [{ settings: { kids: true, bets: true } }, { settings: { level: 'PG' }, chosen: {} }]) {
  const { S: now, again } = from('OLDY', S);
  assert.equal(now.settings.level, 'G');
  assert.equal(decide({ S: now }).room.bets, false, 'a family’s room bets');
  // Once only: PG that's chosen from now on stays.
  assert.equal(again(x => ({ ...x, settings: { level: 'PG' } })).settings.level, 'PG');
}
assert.equal(from('TEEN', { settings: { level: 'PG-13' }, chosen: {} }).S.settings.level, 'PG-13');
assert.equal(decide({ S: from('NONE', { settings: { horns: false }, chosen: {} }).S }).room.level, 'PG');
assert(!logged.some(l => l.includes('!!')), logged.join('\n'));
fs.rmSync(dir, { recursive: true, force: true });
console.log('PASS');
