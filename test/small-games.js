// The rules of Tag, Catch It and Leap Frog, in rooms without a server. That they can be played: sim.js and the others.
const { assert } = require('./helpers'),
  { logs, open, parts } = require('./pretend-room');
const NAMES = 'Ann,Bob,Cy,Dee,Eve,Fay,Gus,Hal,Ida,Jo,Kim,Lou'.split(',');
let made = 0;
// A room in the first round of this game. w.c: what the game last got, with the room's own state in it.
function start(id, n, hasTv = true) {
  const w = {},
    game = parts.games[id],
    { tick } = game;
  game.tick = c => tick((w.c = c));
  const r = open('SML' + 'BCDFGHJKLMNPQRST'[made++]),
    all = NAMES.slice(0, n).map(name => r.join(name)),
    tv = hasTv && r.tv();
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

// ---- Leap Frog. The TV says when the frog was there, phones say when they were pressed (games/quick.js)
{
  // One round, up to the frog. tv: is there one? early: presses before it comes
  const frog = (tv = true, early = () => {}) => {
    const w = start('frog', 3, tv),
      { r, all } = w;
    w.tap = (i, more = {}) =>
      all[i].say({ t: 'j', tap: 1, k: all[i].view.tap && all[i].view.tap.key, at: Date.now(), ms: 200, ...more });
    w.ms = i => w.g().ms[all[i].me.id];
    w.title = i => all[i].view.title;
    w.shown = (more, from = w.tv) => from.say({ t: 'shown', k: w.tv.view.mark, at: Date.now(), ...more });
    early(w);
    for (let i = 0; !w.g().quick.out; i++) {
      assert(i < 60, 'no frog');
      r.wait();
    }
    w.out = Date.now();
    return w;
  };
  // Both with a TV and without: too early means locked for a moment, and then they're back.
  const early = w => {
    const { tap } = w.all[0].view;
    assert(!w.tv || w.tv.view.big.picture === 'flower');
    assert(!w.tv || !('mark' in w.tv.view), 'the TV would say that it’s there');
    w.tap(0);
    w.r.wait();
    assert.equal(w.title(0), 'Too early!');
    w.tap(0, { k: tap.key });
    w.r.wait(1600);
    assert(w.all[0].view.tap, 'still locked');
  };
  // A pause while it's there isn't time that anybody took, whether they pressed before or after it.
  for (const tv of [true, false]) {
    const w = frog(tv);
    if (tv) w.shown();
    w.r.wait(300);
    w.tap(1, { ms: 300 });
    w.all[0].say({ t: 'pause' });
    w.r.wait(60000);
    w.all[0].say({ t: 'pause' });
    w.r.wait(200);
    w.tap(2, { ms: 60500 });
    const [one, two] = [w.ms(1), w.ms(2)];
    assert(one >= 200 && one <= 600, 'before the pause: ' + one);
    assert(two >= 400 && two <= 1200, 'after the pause: ' + two);
    w.r.wait(1000);
  }
  {
    let before;
    const w = frog(true, w => {
        assert.equal(w.all[0].got.filter(m => m.t === 'view').at(-1).deadline, 0, 'the clock gives it away');
        early(w);
        before = JSON.stringify(w.all.map(p => p.view));
      }),
      { r, all, out } = w;
    assert.equal(w.tv.view.big.picture, 'frog');
    assert.equal(JSON.stringify(all.map(p => p.view)), before, 'phones were told');
    // It's drawn after 300 ms, and that takes 200 to get here. By then two have pressed: one of them a bit before it was there.
    all[1].ws.delay = all[2].ws.delay = 600;
    r.wait(400);
    w.tap(1, { at: out + 290 });
    assert(!w.g().locked && w.ms(1) === undefined, 'nobody knows yet');
    r.wait(100);
    w.tap(2, { at: out + 480 });
    assert.equal(w.ms(2), undefined);
    w.shown({ at: out + 300 });
    r.wait(0);
    assert.equal(w.title(1), 'Too early!');
    assert.equal(w.title(2), 'Got it!');
    assert.equal(w.ms(2), 180);
    w.shown({ at: out + 10 }); // too late to change that
    assert.equal(w.ms(2), 180);
    r.wait(700);
    // Bob's phone is close now, so what it says can't be true.
    all[0].ws.delay = 20;
    w.tap(0, { at: out + 400 });
    assert.equal(w.ms(0), 1200 - 300 - 270, 'too good to be true, for a phone that is close');
    r.wait(1500);
    w.tap(1, { at: Date.now() + 5000 });
    assert.equal(w.ms(1), Date.now() - out - 300, 'nobody presses later than now');
    r.wait();
    assert.equal(r.g().phase, 'reveal', 'everybody has it');
    assert.deepEqual([0, 1, 2].map(w.score), [300, 200, 500]);
    assert.match(w.tv.view.title, /^Cy was fastest: 0\.18 seconds!$/);
  }
  // Pressed long before the frog came, and on its way for long
  {
    const w = frog();
    w.shown();
    w.r.wait(400);
    w.tap(0, { at: w.out - 50 });
    w.r.wait(0);
    assert.equal(w.title(0), 'Too early!');
  }
  // A phone and a TV that don't know the time yet: half of the way there and back
  {
    const w = frog();
    w.tv.ws.delay = 200;
    w.all[0].ws.delay = 100;
    w.r.wait(300);
    w.shown({ at: undefined });
    w.r.wait(250);
    w.tap(0, { at: undefined });
    assert.equal(w.ms(0), 300);
  }
  // A TV that never says anything (it's an old page, or in the background): it counts from when we sent it, and the wait has an end.
  {
    const w = frog();
    w.r.wait(300);
    w.tap(0);
    w.r.wait(1000);
    assert.equal(w.ms(0), undefined);
    w.r.wait(800);
    assert.equal(w.ms(0), 300);
  }
  // Two TVs: the first one counts, and the other is only waited for a moment.
  for (const both of [true, false]) {
    let second;
    const w = frog(true, w => (second = w.r.tv()));
    w.r.wait(300);
    w.shown({ at: w.out + 200 });
    w.tap(0);
    assert.equal(w.ms(0), undefined);
    if (both) w.shown({ at: w.out + 100 }, second);
    else w.r.wait(500);
    assert.equal(w.ms(0), both ? 200 : 100);
  }
  // The TV on top of a phone doesn't count: it's not what the others watch.
  {
    const w = frog();
    w.tv.ws.peek = true;
    w.shown();
    assert.deepEqual(w.g().quick.stamps, []);
  }
  // Loading again just then: it's when the frog is there that counts.
  {
    const w = frog(true, w => {
      while (w.g().deadline - Date.now() > 5600) w.r.wait(); // 5 seconds of it are after the frog
      w.tv.leave();
    });
    w.r.wait(1000);
    const tv = w.r.tv();
    w.r.wait(200);
    assert.equal(tv.view.big.picture, 'frog');
    tv.say({ t: 'shown', k: tv.view.mark, at: Date.now() });
    w.r.wait(250);
    w.tap(0);
    assert.equal(w.ms(0), 250);
  }
  // Paused right after it came: what the TV says still arrives.
  {
    const w = frog();
    w.all[0].say({ t: 'pause' });
    w.shown();
    assert.equal(w.g().quick.stamps.length, 1);
  }
  // Without a TV phones show it themselves, and each says how long that was ago.
  {
    const w = frog(false, early),
      { r, all } = w;
    assert.match(all[1].view.tap.key, / go$/);
    assert.equal(all[1].view.tap.color, w.c.byId(all[1].me.id).color);
    r.wait(1200);
    w.tap(1, { ms: 900 });
    all[2].ws.delay = 600;
    w.tap(2, { ms: 420 });
    assert.equal(w.ms(1), 950, 'too good to be true, for a phone that is close'); // 1200 waited, less 250
    assert.equal(w.ms(2), 420);
    w.tap(0, { k: '1.0 wait' }); // before the frog was on that phone
    assert.equal(w.ms(0), undefined);
    r.wait(1700);
    w.tap(0);
    r.wait();
    assert.equal(r.g().phase, 'reveal');
  }
  // A TV that goes and stays away: then they do, too.
  {
    const w = frog(true, w => w.tv.leave());
    for (let i = 0; i < 20 && !/ go$/.test(w.all[1].view.tap.key); i++) w.r.wait();
    assert.match(w.all[1].view.tap.key, / go$/);
    w.r.wait(300);
    w.tap(1, { ms: 280 });
    assert.equal(w.ms(1), 280);
  }
}
assert.deepEqual(
  logs.filter(l => l.startsWith('!!')),
  []
);
console.log('PASS');
process.exit();
