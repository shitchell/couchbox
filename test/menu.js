// Menu rules without sockets: countdown, ties, player minimums, random, and people leaving.
const { games, menu } = require('../games'),
  { assert, english } = require('./helpers'),
  { fakeGame } = require('./fake');
function world(n) {
  const players = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i })),
    w = fakeGame({ players, now: 1000, g: null, packs: {} }), // all packs are on
    { c } = w;
  menu.open(c);
  w.go = s => {
    w.pass(s);
    return menu.tick(c);
  };
  return w;
}
let w = world(3);
assert(!w.go(300), 'idle menu must wait forever');
assert(!w.S.menu.result);
menu.vote(w.c, w.all[1], 'fib');
assert(!w.go(19) && !w.S.menu.result);
w.go(2);
assert.deepEqual(w.S.menu.result, { id: 'fib', random: false }, 'one vote wins after the wait');
assert.equal(w.go(4), 'fib');
w = world(3);
menu.vote(w.c, w.all[0], 'fib');
menu.vote(w.c, w.all[1], 'pin');
menu.vote(w.c, w.all[2], 'pin');
w.go(0.2);
assert.equal(w.S.menu.result.id, 'pin', 'majority beats host, immediately once all voted');
for (let i = 0; i < 20; i++) {
  w = world(2);
  menu.vote(w.c, w.all[0], 'fib');
  menu.vote(w.c, w.all[1], 'pin');
  w.go(1);
  assert.equal(w.S.menu.result.id, 'fib', 'host breaks ties');
}
w = world(2);
assert.equal(english(menu.vote(w.c, w.all[0], 'telephone')), 'That one needs 3 players');
for (const cards of [menu.phone(w.c, w.all[0]).cards, menu.tv(w.c).menu]) {
  const sub = id => english(cards.find(x => x.id === id).sub);
  assert.equal(sub('telephone'), 'Needs 3 players');
  assert.equal(sub('fib'), english(w.c.games.fib.blurb));
}
assert(!w.S.menu.deadline);
assert.equal(menu.vote(w.c, w.all[0], '__proto__'), undefined);
assert(!w.S.menu.votes.p0);
w = world(3);
menu.vote(w.c, w.all[0], 'telephone');
w.away.add('p2');
w.go(21);
assert(w.S.menu.result.random && games[w.S.menu.result.id].min <= 2, 'someone left: falls back to something playable');
const seen = new Set();
w = world(3);
for (let i = 0; i < 8; i++) {
  menu.open(w.c);
  for (const p of w.all) menu.vote(w.c, p, 'random');
  w.go(1);
  const id = w.S.menu.result.id;
  assert.notEqual(id, w.S.gameId, 'random repeated the last game');
  seen.add(id);
  w.S.gameId = id;
}
assert(seen.size >= 7, 'random variety ' + seen.size);
// hearts first, then most played; phones keep their order while the menu is up
w = world(3);
const first = v => v.slice(0, 3).map(x => x.id),
  onTv = () => menu.tv(w.c).menu,
  onPhone = () => menu.phone(w.c, w.all[0]).cards;
w.S.plays = { blast: 9, maze: 4 };
menu.open(w.c);
assert.deepEqual(first(onTv()).slice(0, 2), ['blast', 'maze']);
w.all[0].favs = ['poker'];
w.all[1].favs = ['poker', 'maze'];
assert.deepEqual(first(onTv()), ['poker', 'maze', 'blast']);
assert.deepEqual(
  onTv()[0].fans.map(p => p.name),
  ['P0', 'P1']
);
assert.equal(first(onPhone())[0], 'blast', 'phone order jumped');
assert.deepEqual(menu.phone(w.c, w.all[0]).favs, ['poker']);
menu.open(w.c);
assert.equal(first(onPhone())[0], 'poker');
assert.equal(onTv().at(-1).id, 'random');
// One row of drafts is first on the TV, those that nobody has played here before the others; the rest is after the finished games.
{
  const m = world(3),
    ids = ['a', 'b', 'c', 'd', 'e', 'f'].map(x => 'draft-' + x);
  m.c.games = { ...m.c.games };
  for (const id of ids) m.c.games[id] = { ...games.fib, draft: true, name: id };
  m.S.plays = { 'draft-a': 3 };
  m.all[0].favs = ['draft-a'];
  menu.open(m.c);
  const tv = menu.tv(m.c).menu.map(x => x.id),
    phone = menu.phone(m.c, m.all[0]).cards;
  assert.deepEqual(tv.slice(0, 4), ids.slice(1, 5));
  assert(!tv[4].startsWith('draft-'), 'more than a row of drafts');
  assert.deepEqual(tv.slice(-3), ['draft-f', 'draft-a', 'random']);
  assert.deepEqual(
    phone.slice(-7).map(x => x.id),
    [...ids.slice(1), 'draft-a', 'random']
  );
  assert.equal(english(phone.find(x => x.section).section), 'New games');
  assert.equal(phone.find(x => x.section).id, 'draft-b');
  m.c.games['draft-new'] = { ...games.fib, draft: true, name: 'New' };
  assert.equal(menu.tv(m.c).menu[0].id, 'draft-new', 'somebody is waiting for it');
  assert.equal(menu.phone(m.c, m.all[0]).cards[0].id, 'draft-new');
}
// There's something to skip only while the countdown runs.
{
  const m = world(3);
  assert(!menu.waiting(m.c), 'nobody has voted');
  menu.vote(m.c, m.all[0], 'maze');
  assert(menu.waiting(m.c));
  menu.decide(m.c);
  assert(!menu.waiting(m.c), 'it’s decided already');
}
// The number of hearts is only for the TV when config.json says so.
for (const [config, want] of [
  [{}, false],
  [{ heartCount: false }, false],
  [{ heartCount: true }, true],
])
  assert.equal(menu.tv({ ...w.c, config }).heartCount, want);
console.log('PASS');
process.exit(0);
