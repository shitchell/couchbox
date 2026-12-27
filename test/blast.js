// Real physics: battles always end, nobody ends up inside the hill or scores by hurting themselves, each weapon does its job.
const { games } = require('../games'),
  G = games.blast,
  { W, WEAPONS, ground, alive } = G._,
  { assert, english } = require('./helpers');
function world(n) {
  let now = 0;
  const ps = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'N' + i, color: '#000', score: 0 })),
    g = { ids: ps.map(p => p.id), phase: 'intro', deadline: 0 },
    w = { ps, g, over: false, ev: [] };
  w.c = {
    S: {},
    g,
    get now() {
      return now;
    },
    speed: 1,
    players: ps,
    here: ps,
    isOn: () => true,
    byId: id => ps.find(p => p.id === id),
    finish: () => {
      w.over = true;
    },
  };
  w.go = () => {
    now += 33;
    G.tick(w.c);
    if (!w.over) {
      const f = G.frame(w.c, 0.033);
      if (f) w.ev.push(...f.e);
      return f;
    }
  };
  G.start(w.c);
  return w;
}
const fire = (w, p, weapon, x, y) => G.action(w.c, p, { fire: 1, k: w.g.n + '.' + w.g.turn, weapon, x, y });
const until = (w, f) => {
  let i = 0;
  while (!f()) {
    w.go();
    assert(++i < 20000, 'stuck in ' + w.g.phase);
  }
};
const stage = n => {
  const w = world(n);
  until(w, () => w.g.phase === 'aim');
  w.g.land = w.g.land.map(() => 600);
  w.g.wind = 0;
  w.ps.forEach((p, i) => Object.assign(w.g.b[p.id], { x: 300 + i * 400, y: 600 }));
  return w;
};
// a level shot lands where physics says, hurts only the target, and leaves a crater
let w = stage(2),
  [a, b] = w.ps,
  v = Math.sqrt(360 * 620) / 980;
fire(w, a, 'rocket', v * Math.SQRT1_2, -v * Math.SQRT1_2);
fire(w, b, 'rocket', 0.95, -0.3);
until(w, () => w.g.phase !== 'aim');
until(w, () => w.g.phase !== 'fly');
assert(w.g.b.p1.hp < 75 && w.g.b.p0.hp === 100, 'rocket hit ' + w.g.b.p1.hp);
assert(a.score >= 250 && b.score === 0);
assert(!G.action(w.c, a, { fire: 1, k: '1.1', x: 1, y: 0 }) && !w.g.b.p0.fired, 'stale fire ignored');
// self-harm scores nothing; empty ammo can't be fired; bad weapon names are ignored
w = stage(2);
[a, b] = w.ps;
fire(w, a, 'big', 0, -0.35);
fire(w, b, '__proto__', 0.5, -0.1);
assert.equal(w.g.b.p1.w, 'rocket');
until(w, () => w.g.phase === 'fly');
assert.equal(w.g.b.p0.ammo.big, 0);
until(w, () => w.g.phase !== 'fly');
assert(w.g.b.p0.hp < 60, 'own bomb hurts');
assert(a.score <= 0 + (w.g.b.p1.hp < 100 ? 1000 : 0), 'scored on self');
if (w.g.phase === 'aim' && w.g.b.p0.hp > 0) {
  G.action(w.c, a, { weapon: 'big', k: w.g.n + '.' + w.g.turn });
  assert.notEqual(w.g.b.p0.w === 'big' && w.g.b.p0.ammo.big === 0 && fire(w, a, 'big', 0, -0.3), true);
}
// teleport moves you, dirt raises the ground, walking runs out of steam
w = stage(2);
[a, b] = w.ps;
const x0 = w.g.b.p0.x;
fire(w, a, 'warp', 0.45, -0.45);
fire(w, b, 'dirt', -0.25, -0.35);
until(w, () => w.g.phase === 'fly');
until(w, () => w.g.phase !== 'fly');
assert(Math.abs(w.g.b.p0.x - x0) > 100, 'teleport');
assert(Math.min(...w.g.land) < 560, 'dirt');
G.input(w.c, a, { w: 1 });
const x1 = w.g.b.p0.x;
for (let i = 0; i < 200; i++) w.go();
const far = Math.abs(w.g.b.p0.x - x1);
assert(far > 20 && far < 180, 'walked ' + far);
// "Next battle" is only promised when there is one: to somebody who's out, and somebody who just joined.
w = stage(2);
w.g.b.p0.hp = 0;
const notes = () => [w.ps[0], { id: 'late' }].map(p => english(G.phone(w.c, p)).note);
assert.deepEqual(notes(), ['Back in for the next battle.', 'You start next battle.']);
w.g.n = 2;
assert.deepEqual(notes(), ['Look at the TV!', 'This is the last battle, so enjoy the show.']);
// whole games with random shooters, some who never fire
const turns = [],
  secs = [];
for (const n of [2, 3, 3, 3, 6, 12])
  for (let rep = 0; rep < 5; rep++) {
    w = world(n);
    let t = 0,
      last = 0,
      aimT = 0;
    const used = {};
    while (!w.over) {
      const f = w.go();
      t += 33;
      assert(t < 3e6, 'endless');
      if (w.g.phase === 'aim') {
        aimT += 33;
        w.ps.forEach((p, i) => {
          if (i === 0 && rep === 0) return;
          const q = w.g.b[p.id];
          if (q.hp > 0 && !q.fired) {
            const r = -Math.PI * Math.random(),
              l = 0.35 + Math.random() * 0.65,
              k = Object.keys(WEAPONS)[Math.floor(Math.random() * 6)];
            used[k] = 1;
            fire(w, p, k, Math.cos(r) * l, Math.sin(r) * l);
          }
        });
      } else if (w.g.phase === 'fly') last += 33;
      if (w.g.b)
        for (const p of alive(w.c)) {
          const q = w.g.b[p.id];
          assert(q.x >= 0 && q.x <= W && isFinite(q.y) && q.y <= ground(w.g, q.x) + 3, 'inside the hill');
          assert(q.hp > 0 && q.hp <= 100);
        }
      if (w.g.phase === 'reveal' && turns[turns.length - 1] !== w.g) {
        turns.push(w.g);
        (w.g.log = w.g.log || []).push(w.g.turn);
      } else if (w.g.phase === 'reveal' && w.g.log && w.g.log.length < w.g.n) w.g.log.push(w.g.turn);
    }
    assert(w.ps.every(p => p.score >= 0));
    if (rep === 1)
      console.log(
        n + ' random shooters: turns per battle',
        w.g.log.join(', '),
        '| action time',
        (last / 1000).toFixed(0) + 's | scores',
        w.ps
          .map(p => p.score)
          .slice(0, 4)
          .join(' ')
      );
  }
console.log('PASS');
