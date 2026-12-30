// Paper Army with "Moving: Draw", without screens: what a drawn dash does to a turn, misses that cost nothing, the dash that's suggested after
// three of them, and everything that has to go on working: bots that flick, pieces that are boxed in, coffee, old battles.
const { assert, english } = require('./helpers'),
  { world, battle } = require('./battle-bench'),
  { dist, lengthOf } = require('../games/paper'),
  G = require('../games/battle');
const { R, DASH, men } = G._;
const last = (g, kind) => g.ink.findLast(t => t[0] === kind),
  text = s => s && english(s);
// A turn of the first player, who has a piece at (600, 450) and one at (600, 700), with a wall to the right
function turn(opt = {}) {
  const w = world(2, { moving: 'draw', coffee: false, ...opt }),
    { g, c } = w,
    [me, other] = w.ps;
  for (let i = 0; i < 200 && g.phase !== 'draw'; i++) w.wait();
  G.action(c, me, { line: [700, 300, 700, 600] });
  G.action(c, other, { line: [1300, 100, 1400, 100] });
  for (let i = 0; i < 900 && g.phase !== 'turn'; i++) {
    if (g.phase === 'place') {
      const mine = g.turns[0] === me.id,
        n = men(g, g.turns[0]).length;
      G.action(c, mine ? me : other, { k: g.n, at: mine ? [600, [450, 700, 200][n]] : [1100, 200 + 250 * n] });
    }
    w.wait();
  }
  const mine = () => G.action(c, me, { k: g.n, done: 1 }),
    theirs = () => G.action(c, other, { k: g.n, done: 1 });
  for (let i = 0; i < 90 && !(g.phase === 'turn' && g.t.id === me.id && !g.t.half); i++) {
    if (g.phase === 'turn') (g.t.id === me.id ? mine : theirs)();
    w.wait();
  }
  assert.equal(g.t.id, me.id);
  const m = men(g, me.id)[0],
    act = a => G.action(c, me, { k: g.n, ...a });
  return { w, g, c, me, other, m, act, i: g.men.indexOf(m), draw: (p, i = g.men.indexOf(m)) => act({ draw: { m: i, p } }), view: () => G.phone(c, me).sheet }; // prettier-ignore
}
const left = (m, y = 0) => [m.x, m.y + y, m.x - 20, m.y + y + 6, m.x - 40, m.y + y + 6, m.x - 60, m.y + y], // to the left, a bit bent
  wall = m => [m.x + 5, m.y, m.x + 170, m.y]; // through the wall, and then some

// ---- a drawn dash: with its bend, and it counts as one
{
  const { g, m, draw, act, i, view } = turn(),
    from = [m.x, m.y];
  assert.equal(draw(left(m)), undefined);
  const d = last(g, 'd');
  assert.equal(d[2], i);
  assert.deepEqual(d.slice(3), [...left({ x: from[0], y: from[1] })], 'not as it was drawn');
  assert(d.length > 7, 'straight: ' + d);
  assert.deepEqual(d.slice(-2), [m.x, m.y]);
  assert(dist(m.x, m.y, from[0] - 60, from[1]) < 4, 'elsewhere: ' + [m.x, m.y]);
  assert(lengthOf(d.slice(3)) <= DASH * 1.05);
  assert.equal(g.t.left, 4);
  assert.equal(view().miss, null);
  assert.equal(g.ink.filter(t => t[0] === 'o').length, 1);
  // Four more, and that was it
  for (let k = 0; k < 4; k++) assert.equal(draw(left(m, k)), undefined);
  assert.equal(g.t.left, 0);
  const n = g.ink.length;
  draw(left(m));
  assert.equal(g.ink.length, n, 'a sixth dash');
  // Firing is a flick
  act({ fire: { m: i, a: 3, v: 1 } });
  assert(last(g, 's'));
}
// ---- misses cost nothing and say why; after three in a row there's a suggestion
{
  const { g, m, draw, act, view, i, w, c } = turn(),
    n = g.ink.length,
    tv = () => G.tv(c).sheet;
  const at = [m.x, m.y];
  assert.equal(draw([m.x - 150, m.y, m.x - 210, m.y]), undefined);
  assert.equal(text(view().miss.say), 'Start at your piece');
  draw([m.x, m.y, m.x - 100, m.y, m.x - 400, m.y]);
  assert.equal(text(view().miss.say), 'One short dash at a time');
  assert(!view().miss.offer);
  assert.deepEqual([g.t.left, g.ink.length, m.x, m.y], [5, n, ...at], 'it cost something');
  assert.equal(tv().missed, 2);
  assert.equal(tv().miss, undefined, 'the TV shows what only they should see');
  draw([m.x, m.y, m.x - 100, m.y + 10, m.x - 400, m.y]);
  let { offer } = view().miss;
  assert.deepEqual(offer.slice(0, 2), at);
  assert(offer.at(-2) < m.x - 40, 'not where they were going: ' + offer);
  // No: it's gone, and three more until the next
  act({ no: 1 });
  assert(!view().miss.offer);
  act({ yes: 1 });
  assert.equal(g.ink.length, n);
  for (let k = 0; k < 2; k++) draw([m.x - 150, m.y, m.x - 210, m.y]);
  assert(!view().miss.offer, 'too soon');
  draw([m.x - 150, m.y, m.x - 210, m.y]);
  ({ offer } = view().miss);
  // Somebody else can't say yes
  G.action(c, w.ps[1], { k: g.n, yes: 1 });
  assert.equal(g.ink.length, n);
  act({ yes: 1 });
  assert.deepEqual(last(g, 'd').slice(2), [i, ...offer]);
  assert.deepEqual([m.x, m.y, g.t.left], [...offer.slice(-2), 4]);
  assert(!view().miss.offer && !view().miss.say);
  act({ yes: 1 });
  assert.equal(g.t.left, 4, 'twice');
  // One that's made begins the count anew, and drawing again is a No.
  draw([m.x - 150, m.y, m.x - 210, m.y]);
  draw([m.x - 150, m.y, m.x - 210, m.y]);
  draw(left(m));
  assert.equal(g.t.left, 3);
  for (let k = 0; k < 3; k++) draw([m.x - 150, m.y, m.x - 210, m.y]);
  assert(view().miss.offer);
  draw([m.x - 150, m.y, m.x - 210, m.y]);
  assert(!view().miss.offer);
}
// ---- a wall
{
  const { m, draw, view, g } = turn();
  m.x = 660; // right next to it, in the middle of its length
  m.y = 450;
  for (let k = 0; k < 3; k++) {
    draw(wall(m).map((v, i) => (i === 2 ? m.x + 60 : v)));
    if (k < 2) assert.equal(text(view().miss.say), 'Something’s in the way. Go around it');
  }
  assert(!view().miss.offer);
  assert.equal(text(view().miss.say), 'No way through there. Try somewhere else');
  assert.equal(g.t.left, 5);
}
// ---- what whoever runs the server can set
{
  const strict = turn({ differs: 5, tries: 1 });
  strict.draw([strict.m.x - R - DASH * 0.3, strict.m.y, strict.m.x - R - DASH, strict.m.y]);
  assert(strict.view().miss.offer, 'after one');
  const lax = turn({ differs: 100 });
  lax.draw([lax.m.x - R - DASH * 0.6, lax.m.y, lax.m.x - R - DASH * 1.6, lax.m.y]);
  assert.equal(lax.g.t.left, 4);
  for (const k of ['differs', 'tries']) assert.equal(G.options.find ? undefined : G.options[k].show, false);
}
// ---- boxed in, nonsense, out of turn, and when it's off
{
  const { g, m, draw, act, c, other, i, w } = turn(),
    n = g.ink.length;
  m.s = 1;
  assert.match(text(draw(left(m))), /boxed in/);
  m.s = 0;
  for (const p of [undefined, null, 'x', {}, [], [1], [NaN, NaN, NaN, NaN], [m.x, m.y, 'a', 'b'], Array(1e5).fill(1)])
    draw(p);
  act({ draw: 1 });
  act({ draw: { m: 99, p: left(m) } });
  act({ draw: { m: g.men.findIndex(q => g.who[q.w] === other.id), p: left(m) } });
  G.action(c, other, { k: g.n, draw: { m: i, p: left(m) } });
  assert.equal(g.ink.length, n);
  assert.equal(g.t.left, 5);
  // Bots flick
  act({ dash: { m: i, a: 3.14, v: 1.5 } });
  assert.equal(last(g, 'd').length, 7);
  // The TV sees it while it's drawn, but only from whoever's turn it is
  G.input(c, w.ps[0], { p: [10, 10, 20, 20], n: 3 });
  G.input(c, other, { p: [10, 10, 20, 20], n: 3 });
  assert.deepEqual(G.frame(c).live, [[g.who.indexOf(w.ps[0].id), 3, 2, 10, 10, 20, 20]]);
  // What hasn't been sent yet when the dash is there would stay on the TV
  G.input(c, w.ps[0], { p: [10, 10, 20, 20], n: 4 });
  draw(left(m));
  assert.equal(G.frame(c), null);
  for (const moving of ['flick', undefined, null]) {
    const old = turn({ moving });
    old.draw(left(old.m));
    assert.equal(old.g.t.left, 5, 'drawn, with moving ' + moving);
    assert.equal(G.phone(old.c, old.me).paper.draw, false);
    old.act({ dash: { m: old.i, a: 3.14, v: 1.5 } });
    assert.equal(old.g.t.left, 4);
  }
}
// ---- coffee: a drawn dash gets a piece out of it, and one that isn't made doesn't
{
  const { g, m, draw, w, view } = turn({ coffee: true });
  g.coffee.stains = [['c', m.x + 60, m.y, 70, 1]];
  w.wait(0);
  g.flow = null;
  w.wait(1000);
  w.wait(1000);
  assert(
    view().health.men.some(h => h[2]),
    'dry'
  );
  draw([m.x - 150, m.y, m.x - 210, m.y]);
  assert(m.wet);
  draw(left(m));
  assert(!m.wet && m.h < 1 && m.s === 0, JSON.stringify(m));
}
// ---- battles of bots end as they do otherwise, with coffee and people who join
for (const n of [2, 4]) {
  const b = battle(n, { moving: 'draw', shapes: '2', placing: 'base' });
  assert(b.won.length, 'nobody won');
}
assert(R < DASH);
console.log('PASS');
