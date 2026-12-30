// Picking questions: never the same one twice in a game, and hardly ever one that people here have seen before.
const { assert, english } = require('./helpers'),
  path = require('path');
const NAMES = ['Ann', 'Bob', 'Cy', 'Dee', 'Eve'],
  JUMP = 200000, // ms, past any phase's clock
  GAMES = path.join(__dirname, '../games');
let { games, items } = require(GAMES);

// A pretend room: S lives on from game to game, like the real one.
function world(count, more = {}) {
  const S = { used: {}, plays: {}, prefs: {}, gameId: null },
    all = NAMES.slice(0, count).map(name => ({ id: name, name, color: '#000', score: 0, prefs: { units: 'auto' } })),
    w = { S, all, now: 0, over: true };
  w.c = () => {
    const ids = S.g ? S.g.ids : all.map(p => p.id),
      players = all.filter(p => ids.includes(p.id));
    return {
      S,
      g: S.g,
      now: w.now,
      speed: 1,
      all,
      players,
      here: players.filter(p => !p.sit),
      isOn: p => !p.sit,
      byId: id => all.find(p => p.id === id),
      host: all[0],
      lead: all[0],
      settings: { level: 'PG-13' },
      games,
      finish: () => (w.over = true),
      quit: () => (w.over = true),
      ...more,
    };
  };
  w.start = (id, first = count) => {
    for (const p of all) Object.assign(p, { score: 0, sit: false });
    S.gameId = id;
    S.g = { uid: 'u' + w.now, ids: all.slice(0, first).map(p => p.id), phase: 'intro', deadline: 0, began: w.now };
    w.over = false;
    games[id].start(w.c());
  };
  // On to the next phase, or a bit further through this one.
  w.tick = () => {
    w.now += JUMP;
    games[S.gameId].tick(w.c());
  };
  return w;
}

// The bug people noticed: a category that ran out mid-game started over, with questions from ten minutes ago.
{
  const w = world(3),
    { trivia } = games;
  for (let game = 1; game <= 150; game++) {
    const asked = [];
    w.start('trivia');
    while (!w.over) {
      w.tick();
      if (!w.over && w.S.g.phase === 'ask') asked.push(w.S.g.q);
    }
    assert.equal(asked.length, 10);
    assert.equal(new Set(asked).size, 10, trivia.name + ' game ' + game + ' asked the same question twice');
  }
}

// Like saving a file in games/ while people are playing.
function reload() {
  for (const k of Object.keys(require.cache)) if (k.startsWith(GAMES + path.sep)) delete require.cache[k];
  ({ games, items } = require(GAMES));
}
// This test asks for the same ids millions of times, so remember them.
const seenFile = require('../seen'),
  ids = new Map(),
  slow = seenFile.itemId,
  itemId = (seenFile.itemId = x => ids.get(x) || ids.set(x, slow(x)).get(x));
reload();
const bank = name => require(path.join(GAMES, name));
const any = list => list[Math.floor(Math.random() * list.length)],
  range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// What people have seen, like seen.js but in memory. seen: {player id: {item id: minute}}
const memory = (seen = {}) => ({
  seen,
  of: id => seen[id] || {},
  saw: (id, item, now) => ((seen[id] = seen[id] || {})[item] = Math.ceil(now / 60000)),
});
// What the players do: answer whatever their phone asks for, most of the time.
function play(w) {
  for (const p of w.c().here)
    for (let i = 0; i < 2; i++) {
      const c = w.c(),
        g = games[w.S.gameId];
      if (c.g.phase === 'intro' || c.g.phase === 'setup' || Math.random() < 0.2) continue;
      const v = g.phone(c, p);
      if (v.input) g.action(c, p, { key: v.input.key, text: p.name + ' ' + w.now + i });
      else if (v.draw) g.action(c, p, { key: v.draw.key, drawing: [{ c: 1, p: [1, 1, 500, 500] }] });
      else if (v.map) g.action(c, p, { n: v.map.n, pin: [any([0, 5000]), 100] });
      else if (v.options) {
        const o = any(v.options);
        g.action(c, p, { q: o.q, pick: o.pick });
      }
    }
}
// What really got asked, read from the screens' own data rather than from the bookkeeping: {where in the game: item text}
const raw = (file, shown) => {
  const plain = s => s.replace(/[^\p{L}\p{N}{}]+/gu, ' '),
    fits = q => new RegExp('^' + plain(q).replace(/\{P\}/g, '.+') + '$').test(plain(shown));
  return bank(file).find(q => fits(q.q || q));
};
const ASKED = {
  trivia: g => g.phase === 'ask' && { [g.n]: g.q },
  mindreader: g => g.phase === 'ask' && { [g.n]: raw('mindreader-questions', g.q).q },
  fib: g => g.phase === 'lie' && { [g.n]: g.r.title },
  oddone: g => g.phase === 'write' && { [g.n]: bank('oddone-questions').find(x => x.includes(g.real))[0] },
  comeback: g =>
    g.phase === 'write' &&
    Object.fromEntries(g.matches.map((m, i) => [g.round + '.' + i, raw('comeback-prompts', m.prompt)])),
  doodle: g =>
    g.phase === 'draw'
      ? { ...g.secret }
      : g.phase === 'vote' &&
        Object.fromEntries(g.r.options.flatMap((o, i) => (o.by || o.truth ? [] : [[g.r.artist + i, o.text]]))),
  telephone: g => g.phase === 'make' && !g.s && Object.fromEntries(g.ids.map(id => [id, g.idea[id]])),
  pin: g => g.phase === 'ask' && { [g.n]: g.t.name },
};
// One whole game. halfway(w): called now and then. Returns the texts in the order they were asked.
function whole(w, id, halfway = () => {}, first, look = () => {}) {
  const slots = {};
  w.start(id, first);
  for (let i = 0; !w.over; i++) {
    assert(i < 500, id + ' never ends');
    items.remember(w.c());
    look(w.c());
    Object.assign(slots, ASKED[id](w.S.g));
    play(w);
    halfway(w, i);
    w.tick();
  }
  assert(Object.values(slots).every(Boolean), id + ' left somebody without a question');
  return Object.values(slots);
}
const distinct = (list, what) =>
  assert.equal(new Set(list).size, list.length, what + ' repeated: ' + list.filter((x, i) => list.indexOf(x) !== i));
const town = (streets, places, photos) => ({
  fresh: () => true,
  picks: 1,
  state: 'ready',
  guessNow() {},
  data: {
    area: 'x',
    id: 'x',
    unit: 1,
    miles: 4,
    streets: range(streets, i => ({ name: 'Street ' + i, cls: i % 4, lines: [[i * 90, 0, 900, 900]] })),
    pois: range(places, i => ({ name: 'Place ' + i, kind: any(['park', 'cafe']), big: i % 2, pts: [[i * 90, 5]] })),
    photos: range(photos, i => ({ title: 'Photo ' + i, p: [5, i * 90], tags: ['landmark'], inside: i % 3 === 0 })),
  },
});

const BANKED = Object.keys(games).filter(id => games[id].showing);
assert.deepEqual(
  [...BANKED, 'pin'].sort(),
  Object.keys(ASKED).sort(),
  'a game with a bank that this test cannot follow'
);

// Whole games with people coming and going, state going through a file, and new code arriving halfway.
function comeAndGo(w) {
  const { S, all } = w,
    game = games[S.gameId];
  if (Math.random() < 0.1) {
    const p = any(w.c().here);
    if (w.c().here.length > 2) {
      p.sit = true;
      if (game.leave) game.leave(w.c(), p);
    }
  }
  const p = all.find(x => !S.g.ids.includes(x.id));
  if (p && Math.random() < 0.2 && !(game.busy && game.busy(w.c()))) {
    S.g.ids.push(p.id);
    if (game.join) game.join(w.c(), p);
  }
  S.g = JSON.parse(JSON.stringify(S.g));
  S.used = JSON.parse(JSON.stringify(S.used));
  if (Math.random() < 0.02) reload();
}
for (const id of [...BANKED, 'pin']) {
  const m = memory(),
    w = world(5, { memory: m, geo: town(30, 20, 20) }),
    everything = new Set(),
    screens = new Set();
  // What was really up, on the TV and every phone.
  const look = c => {
    if (id !== 'pin' && c.g.phase !== 'intro')
      for (const v of [games[id].tv(c), ...c.here.map(p => games[id].phone(c, p))]) screens.add(JSON.stringify(v));
  };
  let n = 0;
  for (let game = 0; game < 60; game++) {
    const asked = whole(w, id, comeAndGo, game % 2 ? 3 : 5, look); // two more to come later
    distinct(asked, id + ' game ' + game);
    n += asked.length;
    for (const x of asked) everything.add(x);
  }
  assert(n > 200, id + ' hardly asked anything: ' + n);
  if (id === 'pin') continue;
  const noted = new Set(Object.values(m.seen).flatMap(Object.keys));
  // Some are never shown: a prompt for somebody who left before the drawing began.
  for (const x of [...everything].filter(x => !noted.has(itemId(x)))) {
    const longest = x.split('{P}').sort((a, b) => b.length - a.length)[0], // names are filled in
      text = JSON.stringify(longest).slice(1, -1);
    assert(
      ![...screens].some(s => s.includes(text)),
      id + ' showed this, but nobody is recorded as having seen it: ' + x
    );
  }
}

// Banks smaller than a game: go round in order, and never crash, hang, or ask the same thing twice running.
const FILES = {
  trivia: 'trivia-questions',
  mindreader: 'mindreader-questions',
  fib: 'fib-facts',
  oddone: 'oddone-questions',
  comeback: 'comeback-prompts',
  doodle: 'doodle-prompts',
  telephone: 'doodle-prompts',
};
assert.deepEqual(Object.keys(FILES).sort(), BANKED.slice().sort());
const inTurn = (asked, size, what) =>
  asked.forEach((x, i) => distinct(asked.slice(i, i + size), what + ' with only ' + size));
for (const [id, file] of Object.entries(FILES))
  for (const size of [1, 2, 3, 5]) {
    const list = bank(file),
      all = list.splice(0);
    for (let rep = 0; rep < 15; rep++) {
      list.splice(0, list.length, ...range(size, i => all[(rep * 7 + i * 11) % all.length]));
      const asked = whole(world(4, { memory: memory() }), id);
      assert(asked.length >= 4, id);
      if (id !== 'doodle') inTurn(asked, size, id); // its made-up options may come from anywhere
    }
    list.splice(0, list.length, ...all);
  }
for (const [streets, places, photos] of [
  [0, 0, 0],
  [1, 0, 0],
  [1, 0, 2],
  [0, 0, 1],
  [2, 1, 0],
  [3, 2, 1],
])
  for (const theme of ['all', 'streets', 'landmarks', 'food', 'photos'])
    for (const level of ['easy', 'normal', 'hard']) {
      const w = world(3, { geo: town(streets, places, photos) }),
        asked = whole(w, 'pin', (_, i) => i || (w.S.chosen = { pin: { theme, level } })),
        kinds = new Set(asked);
      assert(asked.length === 8 || !asked.length, 'pin stopped early');
      if (level === 'hard' && theme === 'all') assert.equal(kinds.size, streets + places + photos);
      inTurn(asked, kinds.size, 'pin ' + theme);
    }
// A category that disappears in an update, and a game begun by code that kept no list.
{
  const w = world(3),
    { trivia } = games;
  w.start('trivia');
  w.tick();
  w.S.g.cats = ['Gone'];
  delete w.S.g.asked;
  w.tick();
  assert(w.S.g.phase === 'ask' && w.S.g.q && w.S.g.cat !== 'Gone');
  delete w.S.g.item;
  const m = memory();
  items.remember({ ...w.c(), memory: m });
  assert.deepEqual(m.seen, {});
  trivia.tv(w.c());
}

// ---- how likely
const people = range(3, i => ({ id: 'p' + i })),
  list = range(300, i => 'item ' + i);
// seenBy(i): {player number: minute} for item i. Returns how often each item was picked, each time in a new game.
function tally(size, seenBy, picks = 1000, here = people) {
  const seen = {},
    some = list.slice(0, size),
    count = some.map(() => 0);
  some.forEach((x, i) => {
    for (const [p, minute] of Object.entries(seenBy(i))) (seen['p' + p] = seen['p' + p] || {})[itemId(x)] = minute;
  });
  for (let i = 0; i < picks; i++)
    count[some.indexOf(items.pick({ g: {}, here, settings: { level: 'PG-13' }, memory: memory(seen) }, some))]++;
  return count;
}
const sum = list => list.reduce((a, b) => a + b, 0),
  share = (count, f) => sum(count.filter((x, i) => f(i))) / sum(count),
  percent = x => (100 * x).toFixed(2) + '%';
{
  const all = i => (i < 250 ? { 0: 100 + i, 1: 100 + i, 2: 100 + i } : {}),
    one = i => (i < 250 ? { [i % 3]: 100 + i } : {}),
    evening = i => (i < 250 ? { [i % 3]: 100 } : {}),
    nearly = i => (i < 290 ? { [i % 3]: 100 } : {}),
    seenBefore = i => i < 250;
  const byAll = share(tally(300, all), seenBefore),
    byOne = share(tally(300, one), seenBefore),
    together = share(tally(300, evening, 3000), seenBefore),
    tenLeft = share(tally(300, nearly, 3000), i => i < 290);
  console.log(
    'seen ones picked: 250 of 300 seen by all',
    percent(byAll) + ', by one each',
    percent(byOne) + ', by one each in the same minute',
    percent(together) + '; 290 of 300',
    percent(tenLeft)
  );
  assert(byAll < 0.001);
  assert(byOne < 0.01);
  assert(together > 0.001 && together < 0.015, 'very unlikely, but possible');
  assert(tenLeft > 0.01 && tenLeft < 0.06);
  // Bots and people who aren't here don't count.
  const nobody = tally(300, all, 1000, [{ id: 'p0', bot: true }, { id: 'stranger' }]);
  assert(Math.abs(share(nobody, seenBefore) - 250 / 300) < 0.06, 'a bot’s memory counted');
}
// Three items: nobody has seen the first, one person the second, everybody the third.
{
  const three = tally(3, i => [{}, { 0: 100 }, { 0: 100, 1: 100, 2: 100 }][i], 5000);
  console.log('seen by nobody / one / all three:', three.join(' / '));
  assert(three[0] > 4900 && three[1] < 50 && three[2] <= three[1] + 1);
  const two = tally(2, i => [{ 0: 900 }, { 0: 100, 1: 100, 2: 100 }][i], 5000); // however recently that one person saw it
  assert(two[0] > 4900, 'one viewer beats three: ' + two);
  assert(items.weight(0, 0) === 1);
  for (const v of [0, 1, 2, 5, 11])
    assert(items.weight(v, 1) > items.weight(v + 1, 0), 'one more viewer must outweigh recency');
}
// When everybody has seen everything, long ago comes back first, whether evenings were a day or a year apart.
for (const [name, minute] of [
  ['evenly spread', i => 1000 + i * 1440],
  ['long gaps', i => 1000 + i + (i > 100) * 5e5 + (i > 200) * 5e5],
]) {
  const count = tally(300, i => ({ 0: minute(i), 1: minute(i), 2: minute(i) })),
    old = share(count, i => i < 100),
    recent = share(count, i => i >= 200);
  console.log('everything seen,', name + ': oldest third', percent(old) + ', newest third', percent(recent));
  assert(old > 0.7 && recent < 0.08, name);
  assert(count.filter(Boolean).length > 60, 'always the same few');
}
{
  const [old, recent] = tally(2, i => ({ 0: [100, 200][i], 1: [100, 200][i] }), 5000);
  assert(old > 5 * recent && recent, 'long ago before recent: ' + old + ' / ' + recent);
}
// Categories: one with something new is offered before those where everything has been seen.
{
  const QS = range(40, i => ({ cat: 'cat ' + (i % 8), q: 'question ' + i })),
    q = x => x.q,
    seen = { p0: Object.fromEntries(QS.filter(x => x.cat > 'cat 2').map(x => [itemId(x.q), 100])) },
    c = { g: { cat: 'cat 0' }, here: people, settings: { level: 'PG-13' }, memory: memory(seen) };
  let fresh = 0;
  for (let i = 0; i < 1000; i++) {
    const cats = items.topics(c, QS, q);
    assert(new Set(cats).size === 3 && !cats.includes('cat 0'));
    if (cats.includes('cat 1') && cats.includes('cat 2')) fresh++;
  }
  assert(fresh > 950, 'offered stale categories: ' + fresh);
  for (const x of QS) if (x.cat !== 'cat 0') items.mark(c, x.q);
  assert.deepEqual(items.topics(c, QS, q), ['cat 0'], 'the only one with anything left');
  assert.equal(items.fromTopic(c, QS, 'cat 5', q).cat, 'cat 0');
}

// ---- who is recorded as having seen what
const text = f => (Array.isArray(f) ? f : [f]).map(itemId).sort();
function watch(id, count = 4) {
  const m = memory(),
    w = world(count, { memory: m });
  w.start(id);
  // Who can see what at this moment, starting from nothing.
  w.record = () => {
    for (const k of Object.keys(m.seen)) delete m.seen[k];
    items.remember(w.c());
    return Object.fromEntries(w.all.map(p => [p.id, Object.keys(m.of(p.id)).sort()]));
  };
  w.sees = (want, what) =>
    assert.deepEqual(
      w.record(),
      Object.fromEntries(w.all.map(p => [p.id, text(want(p) || [])])),
      id + ' ' + w.S.g.phase + ': ' + (what || '')
    );
  w.until = phase => {
    for (let i = 0; w.S.g.phase !== phase; i++) {
      assert(i < 50 && !w.over, id + ' never got to ' + phase);
      w.tick();
    }
  };
  w.sees(() => [], 'the rules, or the setup');
  return w;
}
const everyone = f => () => f;
for (const [id, first, phases, item] of [
  ['trivia', 'choose', ['ask', 'reveal'], g => g.q],
  ['mindreader', 'intro', ['ask', 'reveal'], g => raw('mindreader-questions', g.q).q],
  ['fib', 'intro', ['lie', 'vote', 'reveal'], g => g.r.title],
  ['oddone', 'intro', ['write', 'vote', 'reveal'], g => bank('oddone-questions').find(x => x.includes(g.real))[0]],
]) {
  const w = watch(id);
  w.until(first);
  w.sees(everyone([]));
  for (const phase of phases) {
    w.until(phase);
    w.sees(everyone(item(w.S.g)));
  }
  w.all[1].sit = true;
  w.all[2].bot = true;
  w.sees(p => (p.sit || p.bot ? [] : item(w.S.g)), 'somebody left, and one is a bot');
}
{
  const w = watch('doodle'),
    g = () => w.S.g;
  w.until('draw');
  w.all[3].bot = true;
  w.sees(p => (p.bot ? [] : g().secret[p.id]), 'only your own secret');
  for (const p of w.all) games.doodle.action(w.c(), p, { drawing: [{ c: 0, p: [1, 1, 9, 9] }] });
  w.until('lie');
  w.all[3].bot = false;
  w.sees(p => (p.id === g().r.artist ? g().r.truth : []), 'the title is still secret');
  const liar = w.all.find(p => p.id !== g().r.artist);
  games.doodle.action(w.c(), liar, { text: 'something made up' });
  w.until('vote');
  const real = g()
    .r.options.filter(o => !o.by)
    .map(o => o.text);
  assert(g().r.options.length === 4 && real.length === 3);
  w.sees(everyone(real), 'not what people made up');
  w.until('reveal');
  w.sees(everyone(real));
}
{
  const w = watch('telephone'),
    g = () => w.S.g,
    { telephone } = games;
  w.until('make');
  w.sees(p => g().idea[p.id], 'your own idea');
  const [writer] = w.all;
  telephone.action(w.c(), writer, { key: telephone.phone(w.c(), writer).input.key, text: 'a thing of my own' });
  w.sees(p => (p === writer ? [] : g().idea[p.id]), 'sent');
  w.tick();
  assert.equal(g().s, 1);
  w.sees(p => {
    const before = g().ids[(g().ids.indexOf(p.id) + g().ids.length - 1) % g().ids.length];
    return before === writer.id ? [] : g().idea[before];
  }, 'the idea you have to draw');
  w.tick();
  w.sees(everyone([]), 'describing a drawing');
  w.until('show');
  for (let i = 0; i < 2; i++) {
    const [idea] = g().chains[g().i],
      own = idea.by === writer.id ? [] : idea.t;
    w.sees(everyone(own), 'on the TV');
    w.tick();
    if (g().phase === 'show') w.sees(everyone([]), 'a drawing on the TV');
    w.until('vote');
    w.sees(everyone(own));
    w.until('reveal');
    w.sees(everyone(own));
    w.until('show');
  }
}
{
  const w = watch('comeback', 5),
    g = () => w.S.g,
    { comeback } = games,
    item = title => raw('comeback-prompts', title);
  const fifth = w.S.g.ids.pop(); // turns up after the prompts are handed out
  w.until('write');
  w.S.g.ids.push(fifth);
  const mine = p => {
    const v = english(comeback.phone(w.c(), p));
    return v.input && item(v.title);
  };
  w.sees(p => mine(p) || [], 'your own prompt, not the next one');
  assert(!mine(w.all[4]) && mine(w.all[0]));
  const answer = p => comeback.action(w.c(), p, { text: p.name + ' ' + Math.random() });
  const before = mine(w.all[0]);
  answer(w.all[0]);
  assert.notEqual(mine(w.all[0]), before);
  w.sees(p => mine(p) || [], 'the second one');
  w.until('vote');
  w.sees(everyone(item(g().matches[g().i].prompt)));
  w.until('reveal');
  w.sees(everyone(item(g().matches[g().i].prompt)));
  while (g().round < 3) w.tick();
  g().matches[0].ids = g().matches[0].ids.filter(id => id !== fifth);
  answer(w.all[0]);
  w.sees(everyone(item(g().matches[0].prompt)), 'round 3 is on the TV');
}
// Doodle's made-up options are as fresh as the truth, or anyone who plays a lot could tell which is which.
{
  const prompts = bank('doodle-prompts'),
    known = Object.fromEntries(prompts.slice(0, -20).map(x => [itemId(x), 100])),
    all = range(3, i => ({ id: 'q' + i })),
    c = {
      g: { secret: { q0: prompts.at(-1) }, art: {}, queue: ['q0'], phase: 'scores', deadline: 0, uid: 'u' },
      here: all,
      players: all,
      now: 1,
      speed: 1,
      memory: { of: () => known },
      settings: { level: 'PG-13' },
      byId: id => all.find(p => p.id === id),
    };
  let old = 0;
  for (let i = 0; i < 100; i++) {
    c.g = { ...c.g, asked: [], queue: ['q0'], phase: 'scores', deadline: 0 };
    games.doodle.tick(c);
    assert.equal(new Set(c.g.r.decoys).size, 3);
    old += c.g.r.decoys.filter(x => known[itemId(x)]).length;
  }
  assert(old < 30, old + ' of 300 made-up options were old news');
}
// Doodle's prompts and Telephone's ideas are the same list, so seeing one there counts here too.
{
  const w = watch('doodle');
  w.until('draw');
  const m = memory();
  items.remember({ ...w.c(), memory: m });
  const [id] = Object.keys(m.of('Ann')),
    again = range(1000, () =>
      items.pick({ g: {}, here: [w.all[0]], settings: { level: 'PG-13' }, memory: m }, bank('doodle-prompts'))
    ).filter(x => itemId(x) === id);
  assert(again.length < 5, 'as likely as ever: ' + again.length); // 20 if it didn't count
}
console.log('PASS');
