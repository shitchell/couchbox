// Menu rules without sockets: countdown, ties, player minimums, random, and people leaving.
const { games, menu } = require('../games'),
  assert = require('assert');
function world(n) {
  let now = 1000;
  const all = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, color: '#000' })),
    S = { used: {}, players: all, gameId: null },
    off = new Set();
  const c = {
    S,
    all,
    games,
    get now() {
      return now;
    },
    speed: 1,
    isOn: p => !off.has(p.id),
    host: all[0],
  };
  menu.open(c);
  return {
    c,
    S,
    all,
    off,
    go: s => {
      now += s * 1000;
      return menu.tick(c);
    },
  };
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
assert(/needs 3/.test(menu.vote(w.c, w.all[0], 'telephone')));
assert(!w.S.menu.deadline);
assert.equal(menu.vote(w.c, w.all[0], '__proto__'), undefined);
assert(!w.S.menu.votes.p0);
w = world(3);
menu.vote(w.c, w.all[0], 'telephone');
w.off.add('p2');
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
console.log('PASS');
process.exit(0);
