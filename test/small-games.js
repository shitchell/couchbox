// The rules of Tag, Catch It and Leap Frog, in rooms without a server. That they can be played: sim.js and the others.
const { assert } = require('./helpers'),
  { logs, open, parts } = require('./pretend-room');
const NAMES = 'Ann,Bob,Cy,Dee,Eve,Fay,Gus,Hal,Ida,Jo,Kim,Lou'.split(',');
let made = 0;
// A room in the first round of this game. w.c: what the game last got, with the room's own state in it.
function start(id, n) {
  const w = {},
    game = parts.games[id],
    { tick } = game;
  game.tick = c => tick((w.c = c));
  const r = open('SML' + 'BCDFGHJKLMNPQRST'[made++]),
    all = NAMES.slice(0, n).map(name => r.join(name)),
    tv = r.tv();
  all[0].say({ t: 'start', game: id });
  all[0].say({ t: 'skip' });
  r.wait();
  while (r.g().phase === 'ready') r.wait();
  return Object.assign(w, {
    r,
    all,
    tv,
    g: () => w.c.g,
    b: i => w.c.g.b[all[i].me.id],
    score: i => w.c.byId(all[i].me.id).score,
    run(secs) {
      for (let k = 0; k < secs * 30; k++) r.frame(1 / 30);
    },
  });
}

// ---- Tag
{
  const w = start('tag', 3),
    its = () => Object.values(w.g().b).filter(b => b.it);
  w.run(1 / 30);
  assert.equal(its().length, 1);
  const [it] = its(),
    [a, b] = Object.values(w.g().b).filter(x => x !== it),
    at = (who, x, y) => Object.assign(who, { x, y, ix: 0, iy: 0 }),
    points = who => w.c.byId(who.id).score;
  at(it, 200, 200);
  at(a, 210, 200);
  at(b, 1400, 800);
  w.run(0.5);
  assert.equal(its()[0], it, 'caught by somebody who is still standing still');
  w.run(1);
  assert.equal(its()[0], a, 'not caught');
  assert.deepEqual([points(it) >= 50, !!it.ring, a.ring], [true, false, true]);
  assert(a.stuck > w.g().t && a.stuck - w.g().t < 3);
  w.run(1.6);
  assert.equal(its()[0], a, 'caught straight back');
  const had = [points(a), points(b)];
  at(it, 800, 100);
  w.run(3);
  assert.equal(points(a), had[0], 'whoever is it gets nothing for the time');
  assert.equal(points(b), had[1] + 30);
  // It leaves: somebody else is it.
  w.all.find(c => c.me.id === a.id).say({ t: 'sit' });
  w.run(1 / 30);
  assert(its().length === 1 && its()[0] !== a);
  const many = start('tag', 12);
  many.run(1 / 30);
  assert.equal(Object.values(many.g().b).filter(b => b.it).length, 3);
}

// ---- Catch It
{
  const w = start('catch', 2),
    drop = kind =>
      w.g().o.push({ id: 1000 + w.g().made++, kind, x: w.b(0).x, y: w.b(0).y - 60, vx: 0, vy: 300, born: w.g().t });
  w.g().due.drop = 1e9; // nothing but ours
  w.g().o = [];
  Object.assign(w.b(1), { x: 1500 });
  const { y } = w.b(0);
  w.all[0].say({ t: 'j', x: 0, y: -1 });
  drop('bomb');
  w.run(0.3);
  assert.equal(w.score(0), 0, 'below nothing');
  assert(w.b(0).stuck > w.g().t);
  w.run(1.5);
  for (const [kind, n] of [
    ['apple', 20],
    ['cake', 70],
    ['star', 170],
    ['bomb', 120],
  ]) {
    drop(kind);
    w.run(0.4);
    assert.equal(w.score(0), n, kind);
  }
  assert.equal(w.score(1), 0);
  assert.equal(w.b(0).y, y, 'only left and right');
}

// ---- Leap Frog
{
  const w = start('frog', 3),
    { r, all } = w,
    tap = (i, more = {}) => all[i].say({ t: 'j', tap: 1, k: all[i].view.tap && all[i].view.tap.key, ms: 200, ...more }),
    ms = i => w.g().ms[all[i].me.id];
  assert.equal(all[0].got.filter(m => m.t === 'view').at(-1).deadline, 0, 'the clock gives it away');
  assert(!w.tv.view.big || w.tv.view.big.picture === 'flower');
  // Too early: locked for a moment, and then they're back.
  const early = all[0].view.tap.key;
  tap(0);
  r.wait();
  assert.equal(all[0].view.title, 'Too early!');
  r.wait(1600);
  if (!w.g().since) assert(all[0].view.tap && all[0].view.tap.key !== early);
  for (let i = 0; !w.g().since; i++) {
    assert(i < 60, 'no frog');
    r.wait();
  }
  assert.equal(w.tv.view.big.picture, 'frog');
  r.wait(1200);
  // Bob's message comes first, but Cy was quicker, with a phone that is far away.
  w.c.now = Date.now();
  tap(1, { ms: 900 });
  all[2].ws.delay = 600;
  tap(2, { ms: 420 });
  assert(ms(2) < ms(1), 'the first message won: ' + [ms(1), ms(2)]);
  assert.equal(ms(1), 950, 'too good to be true, for a phone that is close'); // 1200 waited, less 250
  // One that was pressed before the frog was on that phone.
  tap(0, { k: '1 wait 0' });
  assert.equal(ms(0), undefined);
  r.wait(1700);
  tap(0);
  r.wait();
  assert.equal(r.g().phase, 'reveal', 'everybody has it');
  assert.deepEqual([0, 1, 2].map(w.score), [200, 300, 500]);
  assert.match(w.tv.view.title, /^Cy was fastest: 0\.\d\d seconds!$/);
}
assert.deepEqual(
  logs.filter(l => l.startsWith('!!')),
  []
);
console.log('PASS');
process.exit();
