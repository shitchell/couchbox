// Jeepney Crew's rules: who gets which order and which buttons, what's late and what that costs, phones that die or lie about, small children,
// the things for everybody at once, lookalikes, one trip through all rounds, stars and awards, and that it can be reached with its pack.
const { assert, english } = require('./helpers'),
  { fakeGame } = require('./fake'),
  parts = require('../games'),
  { ALL } = require('../packs/philippines/lib/jeepney-look'),
  { games, kit, options, packs } = parts,
  G = games.jeepney,
  { TWEAK, THINGS, TRIP, AWARDS, starsFor } = G._,
  PASS = THINGS.length,
  TICK = 0.2;

// ---- a trip with these people: {little: true} and such, or how many
function trip(who, { traffic = 'normal', skip = 1 } = {}) {
  const players = (typeof who === 'number' ? Array.from({ length: who }, () => ({})) : who).map((p, i) => ({
      id: 'p' + i,
      name: 'N' + i,
      ...p,
    })),
    w = fakeGame({ players, game: 'jeepney' });
  G.start(w.c);
  assert.equal(w.g.phase, 'setup');
  G.action(w.c, w.c.lead, { set: 'traffic', v: traffic });
  G.action(w.c, w.c.lead, { go: 1 });
  assert.equal(w.g.opt.traffic, traffic);
  w.g.deadline = 0;
  Object.assign(w, {
    who: id => w.all.find(p => p.id === id),
    now: w.now,
    clock: () => (w.g.event ? w.g.event.at : kit.played(w.c) - w.g.away),
    press: (id, n) => G.action(w.c, w.who(id), { pick: n, q: kit.asking(w.c) }),
    tap: (id, n = 1) => Array.from({ length: n }, () => G.input(w.c, w.who(id), { tap: 1 })),
    phone: id => english(G.phone(w.c, w.who(id))),
    tv: () => english(G.tv(w.c)),
    asks: () => Object.entries(w.g.asks),
    step(secs = TICK, each = () => {}) {
      for (let t = 0; t < secs - 1e-6; t += TICK) {
        w.pass(TICK);
        G.tick(w.c);
        for (let i = 0; i < 6; i++) w.frame = G.frame(w.c, TICK / 6) || w.frame;
        each();
      }
    },
    // Until this is so. Meanwhile everybody does what they should, so nothing goes wrong, or what each does
    until(f, each = w.good) {
      for (let i = 0; !f(); i++) {
        assert(i < 3000, 'it never comes: ' + f);
        each();
        w.step();
      }
    },
    good() {
      const e = w.g.event;
      if (w.g.phase !== 'play') return;
      if (!e) return w.asks().forEach(([, a]) => w.clock() - a.from > 1 && w.press(a.by, a.n));
      if (e.hold) e.hold.slice().forEach(id => kit.played(w.c) - e.since[id] > 0.5 && w.press(id, PASS));
      else if (e.kind !== 'hush') w.all.forEach(p => w.tap(p.id));
    },
    // Something on their phone that nobody asks for, and that isn't forgiven any more
    wrong: id => w.g.has[id].find(n => !w.asks().some(([, a]) => a.n === n) && !(w.g.calm[n] > w.clock())),
  });
  w.until(() => w.g.phase === 'play' && w.g.n === skip);
  w.step();
  return w;
}
const nothing = () => {};

// ---- orders: for a button on somebody else's phone, no more than so many at once, and everybody has a part soon
for (const n of [2, 3, 5, 7, 12]) {
  const w = trip(n),
    most = Math.min(n, n >= TWEAK.atOnce.from ? TWEAK.atOnce.many : TWEAK.atOnce.few),
    since = {};
  let longest = 0;
  assert.equal(w.asks().length, most, n + ' people');
  for (const [id, a] of w.asks()) assert(a.by !== id && w.g.has[a.by].includes(a.n), 'the first ones are for others');
  w.until(
    () => w.g.phase !== 'play',
    () => {
      const on = w.asks();
      assert(on.length <= most);
      assert.equal(new Set(on.map(([, a]) => a.n)).size, on.length, 'two orders for one thing');
      for (const id of w.all.map(p => p.id)) {
        assert(on.filter(([, a]) => a.by === id).length <= 2, 'too much for one phone');
        if (w.g.event || on.some(([x, a]) => x === id || a.by === id)) since[id] = w.clock();
        longest = Math.max(longest, w.clock() - (since[id] || 0));
      }
      const all = Object.values(w.g.has).flat();
      assert.equal(new Set(all).size, all.length, 'one thing on two phones');
      w.good();
    }
  );
  assert(longest < 10, n + ' people: ' + longest.toFixed(1) + ' s with nothing to do');
}
// Now and then it's on your own phone, but not at first
{
  const seen = new Set(),
    list = [];
  for (let i = 0; i < 4; i++) {
    const w = trip(4);
    seen.clear();
    w.until(
      () => w.g.phase !== 'play',
      () => {
        for (const [id, a] of w.asks()) {
          const key = id + a.n + a.from;
          if (seen.has(key) || w.g.event) continue;
          seen.add(key);
          list.push([seen.size, id === a.by]);
        }
        w.good();
      }
    );
  }
  const own = list.filter(([, mine]) => mine);
  assert(own.length > 0 && own.length < list.length / 3, own.length + ' of ' + list.length + ' on their own phone');
  assert(own.every(([nth]) => nth > TWEAK.ownAfter));
}

// ---- pressing: points for both, a double tap is forgiven, and a wrong one locks the buttons for a moment without costing points
{
  const w = trip(4),
    [[id, a]] = w.asks();
  w.press(id, a.n);
  assert.equal(w.g.asks[id], a, 'it isn’t on that phone');
  w.press(a.by, a.n);
  assert.deepEqual([w.who(a.by).score, w.who(id).score], [TWEAK.press, TWEAK.yell]);
  assert(!w.g.asks[id]);
  const [yes] = w.phone(a.by).options.filter(o => o.flash);
  assert(yes.flash.good && yes.flash.text === 'YES!' && yes.pick === a.n);
  w.press(a.by, a.n);
  assert(!w.g.out[a.by] && w.who(a.by).score === TWEAK.press, 'a double tap');
  w.step(1.6);
  const one = w.all.find(p => w.wrong(p.id) !== undefined),
    n = w.wrong(one.id),
    before = one.score;
  w.press(one.id, n);
  assert(w.phone(one.id).options.every(o => o.mine) && one.score === before);
  assert.equal(w.phone(one.id).options.find(o => o.pick === n).flash.text, 'Oops!');
  assert.equal(w.phone(one.id).note, undefined, 'a line of text would move the buttons');
  w.step(TWEAK.out - 0.5);
  assert(w.phone(one.id).options.every(o => o.mine));
  w.step(0.8);
  assert(w.phone(one.id).options.some(o => !o.mine));
  // What anybody could send
  for (const pick of [-1, 1e9, 'x', null, PASS]) G.action(w.c, one, { pick, q: kit.asking(w.c) });
  G.action(w.c, one, { pick: w.g.has[one.id][0], q: 'old' });
}

// ---- too late: it counts, with half a second of grace, and after some of them a piece falls off
{
  const w = trip(4),
    [[id, a]] = w.asks();
  w.step(a.due - w.clock() + TWEAK.grace - 0.3, nothing);
  if (w.g.asks[id] === a) w.press(a.by, a.n);
  assert.equal(w.g.done, 1, 'on its way when time was up');
  // Everybody is awake (they press what's wrong), but nobody does what's needed
  w.until(
    () => w.g.lost === 2 || w.g.phase !== 'play',
    () => w.all.forEach(p => (w.g.touched[p.id] = w.clock()))
  );
  assert(w.g.late >= 2 && w.g.lost === 2, w.g.late + ' late, ' + w.g.lost + ' pieces gone');
}
// Easier and harder: how long an order has
{
  const secs = ['easy', 'normal', 'rush'].map(traffic => trip(5, { traffic }).asks()[0][1].secs);
  assert(secs[0] > secs[1] + 2 && secs[1] > secs[2] + 1, secs.join());
  assert(trip(5, { skip: 3 }).asks()[0][1].secs < secs[1] - 2, 'faster later on');
}

// ---- a phone that dies: no order for it or from it, and nothing lost. When it's back, so are they
{
  const w = trip(4);
  w.away.add('p1');
  w.step(8, () => assert(!w.asks().some(([id, a]) => id === 'p1' || a.by === 'p1') || w.g.event));
  w.away.clear();
  w.until(() => w.asks().some(([id, a]) => id === 'p1' || a.by === 'p1'));
  // Alone for a moment: then it's their own buttons
  for (const id of ['p1', 'p2', 'p3']) w.away.add(id);
  w.step();
  w.until(() => w.g.phase !== 'play' || (!w.g.event && w.asks().length === 1), nothing);
  if (w.g.phase === 'play')
    assert.deepEqual(
      w.asks().map(([id, a]) => id + a.by),
      ['p0p0']
    );
}
// Somebody comes in the middle, and somebody goes
{
  const w = trip(3),
    late = { ...w.all[0], id: 'late', name: 'Late', score: 0 };
  w.all.push(late);
  w.g.ids.push('late');
  G.join(w.c, late);
  assert.equal(w.g.has.late.length, 3);
  w.until(() => w.asks().some(([id]) => id === 'late'));
  w.all[1].sit = true;
  G.leave(w.c, w.all[1]);
  w.step(5, w.good);
  assert(!w.g.has.p1 && !w.g.b.p1 && !w.asks().some(([id, a]) => id === 'p1' || a.by === 'p1'));
}
// A phone that lies about costs a little at first, and then nothing. Somebody who only yells, and is heard, isn't one.
{
  const w = trip(4);
  const others = () => {
    if (w.g.event) return ['p1', 'p2', 'p3'].forEach(id => w.tap(id));
    for (const [id, a] of w.asks()) if (id !== 'p0' && a.by !== 'p0' && w.clock() - a.from > 1) w.press(a.by, a.n);
  };
  w.until(() => w.clock() > 24 || w.g.phase !== 'play', others);
  const lost = w.g.late;
  w.until(() => w.g.phase !== 'play', others);
  assert(lost > 0 && w.g.late <= lost + 1, 'late: ' + lost + ', and at the end ' + w.g.late);

  const y = trip(3);
  y.until(
    () => y.g.phase !== 'play',
    () => {
      if (y.g.event) return y.good();
      // Whatever is on p0's phone is never pressed
      for (const [, a] of y.asks()) if (a.by !== 'p0' && y.clock() - a.from > 1) y.press(a.by, a.n);
      if (y.g.calm && y.asks().every(([id]) => id !== 'p0')) return;
      assert(
        !(y.g.missed.p0 >= TWEAK.sleepy.late && y.clock() - y.g.touched.p0 > 30),
        'yells well, and counts as asleep'
      );
    }
  );
  const z = trip(3),
    [mine] = z.asks().filter(([id]) => id === 'p0');
  Object.assign(z.g.missed, { p0: 9 });
  z.g.touched.p0 = -99;
  z.press(mine[1].by, mine[1].n);
  assert.equal(z.g.missed.p0, 0, 'it was heard, so p0 is there');
  assert(z.clock() - z.g.touched.p0 < 1);
}

// ---- a small child: two buttons, never locked, what's late with them breaks nothing, and hammering brings no points
{
  const w = trip([{ little: true }, {}, {}, {}]);
  assert.equal(w.phone('p0').options.length, TWEAK.little.buttons);
  w.until(
    () => w.g.done > 12,
    () => {
      if (w.g.event) return w.good();
      for (const n of w.g.has.p0) w.press('p0', n);
      assert(!w.g.out.p0 && !w.phone('p0').options.some(o => o.mine));
      for (const [, a] of w.asks()) if (a.by !== 'p0' && w.clock() - a.from > 1) w.press(a.by, a.n);
    }
  );
  assert(
    w.g.stats.p0.pressed > 0 && !(w.g.gain.p0 > w.g.stats.p0.yelled * TWEAK.yell + 2 * TWEAK.helped + TWEAK.press)
  );
  const fair = trip([{ little: true }, {}, {}, {}]);
  fair.until(() => (fair.g.stats.p0 || {}).pressed);
  assert(fair.who('p0').score >= TWEAK.press, 'the same points as anybody');
  const idle = trip([{ little: true }, { little: true }]);
  idle.until(() => idle.g.news.p0 === 'late' || idle.g.news.p1 === 'late', nothing);
  assert(!idle.g.late && !idle.g.hurt && !idle.g.lost);
  // What they need is on the TV, above their name and off everybody's face
  const seen = trip([{ little: true }, {}, {}, {}, {}, {}]);
  seen.until(() => seen.g.asks.p0 && !seen.g.event);
  seen.step();
  const kinds = Object.keys(seen.tv().field.kinds),
    [, x, y] = seen.frame.o.find(o => kinds[o[3]] === 'bubble'),
    faces = seen.frame.b.map(b => Math.hypot(b[1] - x, b[2] - y));
  assert(
    faces.every(far => far > 80),
    'on a face: ' + faces.map(Math.round)
  );
}

// ---- things for everybody at once
const event = (kind, who = 5) => {
  const at = TRIP.findIndex(t => t.events.includes(kind)),
    w = trip(who, { skip: at + 1 });
  w.until(() => w.g.event && w.g.event.kind === kind);
  w.g.lost = 3;
  return w;
};
const over = (w, each) => w.until(() => !w.g.event, each || nothing);
// Orders wait, and have all their time again afterwards
{
  const w = event('hush'),
    was = w.asks().map(([id, a]) => id + a.n);
  assert(was.length);
  over(w);
  assert.deepEqual(w.asks().map(([id, a]) => id + a.n).slice(0, was.length), was); // prettier-ignore
  for (const [, a] of w.asks()) assert(a.due - w.clock() > a.secs - 0.5, 'time to yell again');
  assert.equal(w.g.lost, 2, 'nobody made a sound: a piece is back');
}
// Shhh: the buttons look off and still count. One is all right with five, two aren't.
for (const [loud, lost] of [
  [1, 3],
  [2, 4],
]) {
  const w = event('hush');
  w.step(TWEAK.hush.notice + 0.2);
  assert(w.phone('p1').options.every(o => o.dim && !o.mine));
  for (let i = 0; i < loud; i++) w.press('p' + i, w.g.has['p' + i][0]);
  over(w);
  assert.equal(w.g.lost, lost, loud + ' of 5 pressed');
}
// The mud: all together it works, a slow one is no trouble, one alone can't, and without anybody it goes wrong
for (const [what, rates, works] of [
  ['everybody', [3, 3, 3, 3], true],
  ['with somebody slow', [1.3, 3.5, 3.5, 3.5], true],
  ['one alone, very fast', [20, 0.4, 0.4, 0.4], false],
  ['nobody', [0, 0, 0, 0], false],
]) {
  const w = event('push', 4),
    owed = rates.map(() => 0);
  let most = 0;
  over(w, () => {
    assert(w.phone('p0').tap);
    rates.forEach((rate, i) => {
      for (owed[i] += rate * TICK; owed[i] >= 1; owed[i]--) w.tap('p' + i);
    });
    most = Math.max(most, w.g.event.far);
  });
  assert.equal(w.g.lost < 4, works, what + ', as far as ' + most.toFixed(2));
}
// The bump: whoever lets go hangs on behind for a moment
{
  const w = event('bump');
  for (const id of ['p0', 'p1', 'p2', 'p3']) w.tap(id);
  over(w);
  assert.equal(w.g.lost, 3);
  w.step();
  assert(w.frame.b.find(b => b[0] === 'p4')[1] < 60, 'behind the jeepney');
  w.step(TWEAK.bump.hang + 0.5, w.good);
  assert(w.g.phase !== 'play' || w.g.event || w.frame.b.find(b => b[0] === 'p4')[1] > 60);
  const bad = event('bump');
  over(bad);
  assert.equal(bad.g.lost, 4);
}
// The lechon: to everybody once, past a phone that lies about, and also to somebody who has only just come
{
  const w = event('lechon', 4),
    late = { ...w.all[0], id: 'late', name: 'Late', score: 0 };
  let had;
  w.step();
  w.all.push(late);
  w.g.ids.push('late');
  G.join(w.c, late);
  over(w, () => {
    const e = w.g.event;
    had = Object.keys(e.had);
    for (const id of e.hold.slice()) {
      const { options: its } = w.phone(id);
      assert.deepEqual(its.map(o => o.pick), [PASS]); // prettier-ignore
      if (id !== 'p2' && kit.played(w.c) - e.since[id] > 1) w.press(id, PASS);
    }
  });
  assert.deepEqual(had.sort(), ['late', 'p0', 'p1', 'p2', 'p3']);
  assert(w.g.lost <= 3, 'nobody can help that');
  assert(!(w.g.gain.p2 >= TWEAK.helped && w.g.stats.p2 && w.g.stats.p2.helped));
  const slow = event('lechon', 5);
  over(slow, () =>
    slow.g.event.hold.slice().forEach(id => kit.played(slow.c) - slow.g.event.since[id] > 2.7 && slow.press(id, PASS))
  );
  assert.equal(slow.g.lost, 4, 'too slow');
}

// ---- the rooster: it gets on, crows at the worst moment, and goes on until somebody has calmed it
{
  const { often } = TWEAK.rooster,
    ROOSTER = THINGS.findIndex(x => x.id === 'rooster'),
    has = w => w.all.filter(p => w.g.has[p.id].includes(ROOSTER)).map(p => p.id),
    aboard = w => w.g.o.filter(o => o.kind === 'passenger' && !o.loose).length,
    seen = w => w.g.o.some(o => o.kind === 'crow');
  TWEAK.rooster.often = 0;
  // Without it: no button, except on the last stretch, as it comes at least once
  const none = trip(4);
  none.until(
    () => none.g.phase !== 'play',
    () => (assert(!has(none).length && !aboard(none)), none.good())
  );
  none.until(() => none.g.n === TRIP.length && none.g.phase === 'play');
  assert(none.g.rooster);

  TWEAK.rooster.often = 1;
  for (const n of [2, 3, 5, 12, 18]) {
    const w = trip(n);
    w.until(() => aboard(w));
    assert(!w.g.event && has(w).length === 1, 'one button for it');
    w.until(() => w.g.rooster.crows);
    assert.equal(w.g.event.kind, 'hush', 'while everybody has to be quiet');
    w.step();
    assert(seen(w));
    w.until(() => !w.g.event, nothing);
    // Somebody yells for it, and somebody else has the button
    w.until(() => w.asks().some(([, a]) => a.n === ROOSTER));
    const [id, a] = w.asks().find(([, x]) => x.n === ROOSTER);
    assert(id !== a.by && has(w)[0] === a.by);
    assert.equal(w.phone(id).title, 'Calm the rooster!');
    const crows = w.g.rooster.crows;
    w.step(TWEAK.rooster.again + 0.2, nothing);
    assert(w.g.rooster.crows > crows, 'it goes on');
    w.press(a.by, ROOSTER);
    const calm = w.g.rooster.crows;
    w.until(() => !w.g.rooster);
    assert(!has(w).length && !aboard(w), 'it got off, and took its button along');
    assert(calm <= crows + 2);
    assert(
      w.all.every(p => w.g.has[p.id].length),
      'something else is on that button'
    );
  }
  // Too slow: it crows again, for somebody to yell again, and then it has had enough
  {
    const w = trip(4),
      titles = new Set();
    w.until(() => w.g.rooster && w.g.rooster.crows);
    w.until(
      () => !w.g.rooster || w.g.phase !== 'play',
      () => {
        w.all.forEach(p => titles.add(w.phone(p.id).title));
        w.all.forEach(p => (w.g.touched[p.id] = w.clock()));
        for (const [, a] of w.asks()) if (a.n !== ROOSTER && w.clock() - a.from > 1) w.press(a.by, a.n);
      }
    );
    assert(titles.has('It’s crowing again!') && w.g.late === TWEAK.rooster.tries, w.g.late + ' late');
  }
  // Whoever hears it before anybody yells may press at once. Before it crows, that's wrong as ever
  {
    const w = trip(4);
    w.until(() => aboard(w));
    w.until(() => w.g.rooster.crows);
    w.until(() => !w.g.event, nothing);
    const [by] = has(w),
      before = w.who(by).score;
    for (const [x, a] of w.asks()) if (a.n === ROOSTER) delete w.g.asks[x];
    w.press(by, ROOSTER);
    assert(w.g.rooster.calm !== undefined && !w.g.out[by]);
    assert.equal(w.who(by).score, before + TWEAK.press);
    const early = trip(4);
    early.until(() => aboard(early));
    early.step(TWEAK.calm + 0.2, early.good);
    assert(!early.g.rooster.crows);
    early.press(has(early)[0], ROOSTER);
    assert(early.g.out[has(early)[0]], 'nobody asked for that');
  }
  // The phone with the button dies: somebody else gets it
  {
    const w = trip(3);
    w.until(() => aboard(w));
    const [by] = has(w);
    w.away.add(by);
    w.step(0.6);
    assert(has(w).length === 1 && has(w)[0] !== by);
  }
  // Where there's no need to be quiet, it waits for an order that's nearly too late
  {
    const w = trip(4, { skip: 2 });
    w.until(() => aboard(w));
    w.until(() => w.g.rooster.crows, () => {}); // prettier-ignore
    assert(!w.g.event && w.asks().some(([, a]) => a.due - w.clock() < a.secs * 0.6));
  }
  TWEAK.rooster.often = often;
}

// ---- the last bit: things that look alike, never both on one phone, and not the plain one
for (const n of [2, 2, 2, 3, 3, 5, 12]) {
  const w = trip(n, { skip: TRIP.length }),
    pairs = list => list.map(i => THINGS[i].pair).filter(Boolean),
    all = () => Object.values(w.g.has);
  assert(new Set(pairs(all().flat())).size >= Math.min(n, 4), 'hardly any lookalikes');
  w.until(
    () => w.g.phase !== 'play',
    () => {
      for (const list of all()) assert.equal(new Set(pairs(list)).size, pairs(list).length, 'both on one phone');
      const ids = all().flat().map(i => THINGS[i].id); // prettier-ignore
      for (const { instead } of THINGS) assert(!instead || !ids.includes(instead), instead + ' could be either');
      w.good();
    }
  );
  const first = trip(n);
  assert(!pairs(Object.values(first.g.has).flat()).length, 'not before the last bit');
}

{
  // With everything else asked for often, so that these would come first
  const w = trip([{ little: true }, {}, {}], { skip: TRIP.length - 1 });
  THINGS.forEach((x, i) => (w.g.dealt[i] = x.pair ? 0 : 99));
  w.until(() => w.g.n === TRIP.length);
  for (const list of Object.values(w.g.has)) {
    const pairs = list.map(i => THINGS[i].pair).filter(Boolean);
    assert.equal(new Set(pairs).size, pairs.length, 'both on one phone');
  }
  assert(!w.g.has.p0.some(i => THINGS[i].pair), 'hard to tell apart for somebody of 4');
}

// ---- one trip: what's off stays off, it always goes on to the end, and then the stars, the awards and the winner
{
  const w = trip(4),
    texts = [];
  w.g.lost = 2;
  w.until(() => w.g.phase === 'reveal', w.good);
  const { lost, done, late } = w.g;
  let v = w.tv();
  assert.equal(v.title, 'Next stop: the rainy mountain!');
  assert.equal(v.lines[0], `This round: ${done} orders in time, ${late} too late`);
  assert.match(v.note, lost ? /pieces of the jeepney are gone/ : /still on/);
  w.g.late += 3; // as if there had been more of them
  w.until(() => w.g.n === 2 && w.g.phase === 'play');
  assert.equal(w.g.lost, lost, 'it isn’t mended');
  assert(!w.g.o.some(o => o.kind === 'flag'), 'the first piece to go');
  w.g.lost = ALL;
  w.until(() => w.g.phase === 'reveal', w.good);
  v = w.tv();
  assert.equal(v.lines[0], `This round: ${w.g.done - done} orders in time, ${w.g.late - late - 3} too late`);
  w.g.lost = ALL;
  w.until(
    () => w.g.n === 3 && w.g.phase === 'reveal',
    () => {
      if (w.g.phase === 'play') w.g.lost = ALL;
      w.good();
    }
  );
  while (!w.over) {
    v = w.tv();
    const key = [v.title, v.big && 'big', v.rows && v.rows.length].join();
    if (texts.at(-1) !== key) texts.push(key);
    w.step();
  }
  assert.deepEqual(texts, ['We made it to the fiesta!,big,', 'And the awards go to…,,4']);
}
// Everything still on, also when something had come off and is back: it doesn't say that nothing ever fell off
{
  const w = trip(3);
  w.g.lost = 0;
  w.until(
    () => w.g.phase === 'reveal',
    () => (w.good(), (w.g.lost = 0))
  );
  assert.equal(w.tv().note, 'Every piece of the jeepney is still on!');
}
// Stars: for what's left, and for what was in time. All five only when nothing is missing
assert.deepEqual(
  [[0, 50, 0], [0, 50, 5], [1, 50, 0], [0, 10, 10], [0, 1, 20], [4, 50, 0], [ALL, 50, 0], [0, 0, 0]].map(([lost, done, late]) => starsFor({ lost, done, late })), // prettier-ignore
  [5, 4, 4, 2, 1, 3, 1, 1]
);
// Awards: nobody gets two, and each says why
{
  const w = trip(6, { skip: TRIP.length });
  w.g.stats = {
    p0: { wrong: 7, yelled: 3 },
    p1: { yelled: 9, pressed: 5, secs: 20 },
    p2: { noise: 2, yelled: 8 },
    p3: { pressed: 6, secs: 9 },
    p4: { own: 6.4 },
    p5: {},
  };
  w.g.phase = 'play';
  w.g.deadline = 0;
  G.tick(w.c);
  assert.equal(w.g.phase, 'reveal');
  assert.deepEqual(
    w.g.awards.map(x => x.id + ' ' + english(AWARDS[x.i].name) + ', ' + english(AWARDS[x.i].why(x.n))),
    [
      'p0 Goat Bother, 7 wrong presses',
      'p1 Loudest Crew Member, 9 orders yelled',
      'p2 Carabao Alarm, 2 times',
      'p3 Quickest Thumb, 1.5 seconds a button',
      'p4 Had It All Along, 6 seconds to look down',
    ]
  );
}

// ---- what's yelled: the same noun as on the button, in every language, and short enough for one line
{
  const say = require('../games/say'),
    odd = [];
  for (const { id, label, order } of THINGS)
    for (const lang of ['en', 'tl', 'zh']) {
      const [name, all] = [label, order].map(t => say.render(lang, t)),
        words =
          lang === 'zh' ? [name.slice(-1).toLowerCase()] : name.toLowerCase().replace('!', '').split(' ').slice(-1);
      if (!all.toLowerCase().includes(words[0])) odd.push(`${lang} ${id}: “${all}” is for “${name}”`);
      if (all.length > { en: 24, tl: 27, zh: 11 }[lang]) odd.push(`${lang} ${id}: “${all}” is long`);
      if (name.length > { en: 14, tl: 17, zh: 5 }[lang]) odd.push(`${lang} ${id}: “${name}” is long for a button`);
    }
  // A stop, and a hat that's called something else than what you do with it
  assert.deepEqual(odd, []);
  // The large words on the TV are in its language
  const { kinds } = say.render('tl', G.tv(event('hush').c)).field;
  assert.deepEqual([kinds.saypush.word, kinds.saybump.word], ['TULAK!', 'KAPIT!']);
}

// ---- its pack: on the menu as it comes, with "lots" and "only" too, and gone when it's off
{
  const on = how => {
    const S = { players: [], chosen: how === undefined ? {} : { packs: { philippines: how } } };
    return packs.isOn({ S, packs: options.decide({ S }).packs }, 'jeepney');
  };
  assert.equal(packs.of('jeepney'), 'philippines');
  assert.deepEqual([undefined, 'on', 'lots', 'only', 'off'].map(on), [true, true, true, true, false]);
}
console.log('PASS');
