// Paper Army: what lines enclose, what a flick is, what a shot does, and that every battle ends with a winner.
const { assert, english } = require('./helpers'),
  { HANDS, thumb, world, aim, battle } = require('./battle-bench'),
  coffee = require('../games/coffee'),
  paper = require('../games/paper'),
  G = require('../games/battle');
const { R, DASH, DASHES, SHOT, FLICK, men, armies } = G._,
  { W, H, dist } = paper;
const ring = (x, y, r, to = 6.28) => {
  const p = [];
  for (let a = 0; a <= to; a += 0.1) p.push(Math.round(x + r * Math.cos(a)), Math.round(y + r * Math.sin(a)));
  return p;
};
const filled = lines => paper.build(lines).ink.filter(v => v === 2).length * paper.CELL ** 2;

// ---- what's enclosed
{
  const disc = Math.PI * 95 * 95,
    about = (n, what) => assert(Math.abs(filled(what) - n) < n * 0.12, filled(what) + ' instead of ' + n);
  about(disc, [ring(400, 400, 100)]);
  about(disc, [ring(400, 400, 100, 5.9)]); // a small gap is closed, as a person would see it
  assert.equal(filled([ring(400, 400, 100, 5.4)]), 0, 'a wide open one was filled');
  about(195 * 195, [
    [300, 300, 500, 300, 500, 500],
    [505, 505, 300, 500, 296, 308],
  ]); // by two people together // prettier-ignore
  assert(filled([ring(400, 400, 14)]) > 0, 'a small one');
  assert.equal(filled([[0, 300, 300, 0]]), 0, 'the edge of the sheet isn’t a line');
  assert.equal(filled([[100, 100, 800, 700]]), 0);
  const { ink } = paper.build([ring(400, 400, 100)]);
  for (const p of paper.hatch(i => ink[i] === 2))
    for (let i = 0; i < p.length; i += 2)
      assert(dist(p[i], p[i + 1], 400, 400) < 106, 'it’s colored in outside the lines');
  assert.equal(
    paper
      .close(ring(0, 0, 100, 5.6))
      .slice(-2)
      .join(),
    '100,0',
    'nearly closed: they meant to'
  );
  assert.equal(paper.close([0, 0, 300, 10, 600, 0]).length, 6);
}

// ---- what's a flick
{
  const read = (points, up) => thumb.read(points, up),
    go = (dx, dy, n = 8, ms = 12) => Array.from({ length: n }, (_, i) => [i * dx, i * dy, i * ms]);
  const f = read(go(12, 0), 90);
  assert(Math.abs(f.a) < 0.01 && Math.abs(f.v - 1) < 0.05, JSON.stringify(f));
  assert(Math.abs(read(go(-9, -9), 90).a + (3 * Math.PI) / 4) < 0.01);
  assert.equal(read([[5, 5, 0]], 60).why, 'short', 'a tap');
  assert.equal(read(go(1, 1), 90).why, 'short');
  assert.equal(read(go(12, 0), 300).why, 'slow', 'it stopped before it was lifted');
  assert.equal(read(go(2.4, 0, 60), 712).why, 'slow', 'slowly across');
  assert.equal(
    read(
      [0, 1, 2, 3, 4, 5, 6, 7].map(i => [(i % 2) * 40, i * 4, i * 12]),
      90
    ).why,
    'crooked'
  );
  // First slowly to take aim, then the flick: only that counts.
  const slow = go(-2, 0, 20, 16),
    [x, , t] = slow.at(-1);
  assert(Math.abs(read([...slow, ...go(0, 14).map(p => [x + p[0], p[1], t + 12 + p[2]])], t + 105).a - Math.PI / 2) < 0.05); // prettier-ignore
}
// ---- how often people hit: from a middling distance about half the time, and never for sure or without a chance
{
  const usual = [150, 350, 700].map(d => aim(d, HANDS.usual)),
    child = aim(250, HANDS.child);
  console.log('hits at 150, 350 and 700:', usual.map(r => Math.round(r.hit * 100) + '%').join(' '), '| a child at 250:', Math.round(child.hit * 100) + '%'); // prettier-ignore
  assert(usual[1].hit > 0.4 && usual[1].hit < 0.57 && usual[1].box > 0.08, JSON.stringify(usual[1]));
  assert(usual[0].hit > 0.75 && usual[2].hit > 0.12 && usual[2].hit < 0.35 && child.hit > 0.33);
  assert(
    usual.every(r => r.none < 0.02),
    'flicks that don’t count'
  );
}

// ---- a battle set up by hand: p0 at (300, 450) and others where we want them
function stage(places, lines = []) {
  const w = world(places.length),
    { g, c } = w;
  while (g.phase !== 'draw') w.wait();
  for (const line of lines) {
    g.left.p0 = 1;
    assert(!G.action(c, w.ps[0], { line }));
  }
  for (const p of w.ps) g.left[p.id] = 0;
  g.men = [];
  g.ink = g.ink.filter(x => 'lh'.includes(x[0]));
  places.forEach((list, i) => list.forEach(([x, y]) => {
    g.men.push({ w: i, x, y, s: 0 });
    g.ink.push(['c', i, g.men.length - 1, x, y]);
  })); // prettier-ignore
  g.order = w.ps.map(p => p.id);
  Object.assign(g, { phase: 'look', breather: true, deadline: 0 });
  w.wait();
  assert.equal(g.t.id, 'p0');
  // The very first turn of a battle is a shot or a move. The rest of these tests are about any other turn.
  assert(g.t.half);
  g.t.half = false;
  w.act = (a, i = 0) => {
    const no = G.action(c, w.ps[i], { k: g.n, ...a });
    return no && english(no);
  };
  w.straight = (a, v = FLICK[1], m = 0) => {
    g.fx = { steady: { [w.ps[g.men[m].w].id]: 1 } };
    return w.act({ fire: { m, a, v } }, g.men[m].w);
  };
  return w;
}
{
  // Through it: gone. Just the edge: boxed in. Past it: nothing. And straight on through the next one.
  const w = stage([[[300, 450]], [[600, 450], [800, 450 + R * 0.95], [900, 450 + R * 1.3]]]); // prettier-ignore
  w.straight(0);
  assert.deepEqual(w.g.men.map(m => m.s), [0, 2, 1, 0]); // prettier-ignore
  assert.deepEqual(w.g.ink.slice(4).map(x => x[0]), ['s', 'x', 'b']); // prettier-ignore
  assert.equal(w.ps[0].score, 0, 'an action changed a score');
  w.wait();
  assert.equal(w.ps[0].score, 350);
  assert.equal(w.act({ fire: { m: 0, a: 0, v: 2 } }), undefined);
  assert.equal(w.g.ink.filter(x => x[0] === 's').length, 1, 'fired twice in a turn');
  w.act({ done: 1 });
  while (w.g.phase !== 'turn') w.wait();
  assert.equal(w.g.t.id, 'p1');
  // The boxed one can't move, but it can fire.
  assert.equal(w.act({ dash: { m: 2, a: 0, v: 2 } }, 1), 'It’s boxed in: it can only fire');
  assert.equal(w.g.t.left, DASHES);
  w.straight(Math.PI + 0.053, FLICK[1], 2);
  assert.equal(w.g.men[0].s, 2);
  while (!w.over) w.wait();
  assert.deepEqual(w.g.winners, ['p1']);
  assert(w.ps[1].score > w.ps[0].score);
}
{
  // Walls and filled shapes stop shots, and so does the edge. Your own pieces are in nobody's way.
  const w = stage([[[300, 450], [420, 450]], [[700, 450]]], [[560, 300, 560, 600]]); // prettier-ignore
  w.straight(0);
  const shot = w.g.ink.find(x => x[0] === 's');
  assert(shot.at(-2) > 540 && shot.at(-2) < 560, 'stopped at ' + shot.at(-2));
  assert.deepEqual(w.g.men.map(m => m.s), [0, 0, 0]); // prettier-ignore
  // Five dashes with one piece, no further than the wall, each about as long as the others.
  for (let i = 0; i < 4; i++) assert(!w.act({ dash: { m: 1, a: Math.PI / 2, v: 1 } }));
  // The fifth can be with another piece. Then everything is used up, so the turn ends by itself.
  assert.deepEqual([w.g.phase, w.g.t.left], ['turn', 1]);
  assert(!w.act({ dash: { m: 0, a: -Math.PI / 2, v: 1 } }));
  assert.equal(w.g.phase, 'look');
  const ways = w.g.ink.filter(x => x[0] === 'd').map(([, , , x, y, X, Y]) => dist(x, y, X, Y));
  assert(ways.length === 5 && ways.every(d => Math.abs(d - DASH) < DASH * 0.2), ways.join());
  assert.deepEqual(w.g.ink.filter(x => x[0] === 'o').map(x => x[2]), [1, 0], 'each old place is crossed out once'); // prettier-ignore
}
{
  // In any order: one piece, the shot from another (a boxed one), and on with the first or a third. Dashes are 5 in all.
  const w = stage([[[300, 200], [300, 450], [300, 700]], [[1200, 450]]]), // prettier-ignore
    go = m => w.act({ dash: { m, a: Math.PI, v: 1 } });
  w.g.men[1].s = 1;
  assert(!go(0) && !go(2));
  assert.equal(go(1), 'It’s boxed in: it can only fire');
  assert.equal(w.g.t.left, 3, 'that cost a dash');
  assert(!w.act({ fire: { m: 1, a: 2, v: 1 } }));
  assert(w.g.phase === 'turn' && w.g.t.shot && !go(0) && !go(2) && w.g.phase === 'turn' && w.g.t.left === 1);
  assert(!w.act({ dash: { m: 0, a: 0, v: 1 } }));
  assert.equal(w.g.phase, 'look');
  assert.deepEqual(w.g.ink.filter(x => x[0] === 'o').map(x => x[2]), [0, 2]); // prettier-ignore
}
{
  // Nobody left who can move: the shot is the turn.
  const w = stage([[[300, 200], [300, 450]], [[1200, 450]]]); // prettier-ignore
  w.g.men[0].s = w.g.men[1].s = 1;
  w.act({ fire: { m: 0, a: 2, v: 1 } });
  assert.equal(w.g.phase, 'look');
}
{
  const w = stage([[[500, 450]], [[900, 850]]], [[560, 300, 560, 600]]); // prettier-ignore
  assert(!w.act({ dash: { m: 0, a: 0, v: 1 } }));
  assert.equal(w.act({ dash: { m: 0, a: 0, v: 1 } }), 'Something’s in the way');
  assert.equal(w.g.t.left, DASHES - 1, 'that cost a dash');
  assert(w.g.men[0].x + R <= 560);
  // Too slow doesn't cost the shot, and nonsense does nothing at all.
  assert.equal(w.act({ fire: { m: 0, a: 0, v: 0.1 } }), 'Flick a bit faster');
  const before = JSON.stringify(w.g);
  for (const a of [
    { fire: { m: 1, a: 0, v: 1 } },
    { fire: { m: '0', a: 0, v: 1 } },
    { fire: { m: 0, a: 'x', v: 1 } },
    { fire: { m: 0, a: NaN, v: 1 } },
    { fire: 1 },
    { dash: { m: '__proto__', a: 0, v: 1 } },
    { k: 1, done: 1 },
    { at: [1, 1] },
    { line: [[]] },
  ])
    // prettier-ignore
    assert(!w.act(a));
  assert(!w.act({ fire: { m: 1, a: 0, v: 1 } }, 1), 'out of turn');
  assert.equal(JSON.stringify(w.g), before);
  // Skipped after a while, or at once when their phone is gone.
  w.wait(25000);
  assert.equal(w.g.phase, 'look');
}
{
  // Drawing: too small, too big, and what would wall somebody in is refused; it can be rubbed out again.
  const w = world(2),
    { g, c } = w,
    [ann, bob] = w.ps;
  while (g.phase !== 'draw') w.wait();
  const line = (p, l) => {
    const no = G.action(c, p, { line: l });
    return no && english(no);
  };
  assert(/too small/.test(line(ann, [5, 5, 6, 6])));
  assert(/too big/.test(line(ann, ring(700, 450, 290))));
  assert(/wall off/.test(line(ann, [420, 0, 430, 460, 0, 470])));
  for (const x of [null, 1, 'abcd', [{}, {}, {}, {}], [NaN, 1, 2], { length: 4 }]) line(ann, x);
  assert.equal(g.ink.length, 0);
  assert(!line(ann, ring(400, 400, 80)) && !line(ann, ring(900, 400, 80)));
  assert.deepEqual(g.ink.map(x => x[0]), ['l', 'h'], 'one each'); // prettier-ignore
  assert(!line(bob, ring(900, 400, 80)));
  const { e } = g;
  G.action(c, ann, { undo: 1 });
  assert.deepEqual(g.ink.map(x => x[0] + x[1]), ['l1', 'h1']); // prettier-ignore
  assert(g.e > e && g.left.p0 === 1);
  // What's drawn right now goes to the TV, but isn't kept.
  G.input(c, ann, { n: 1, p: [10, 10, 9999, 'x', 30, 30] });
  G.input(c, bob, { n: 1, p: [10, 10] }); // has nothing left to draw
  for (const p of [null, 5, [[]], ['a']]) G.input(c, ann, { n: 1, p });
  assert.deepEqual(G.frame(c), { live: [[0, 1, 0, 10, 10, W, 0, 30, 30]] });
  assert.equal(G.frame(c), null);
  // Placing: on a shape or on top of an enemy isn't possible, right next to a good place is.
  assert(!line(ann, ring(400, 400, 80)));
  while (g.phase !== 'place') w.wait();
  const [id] = g.turns,
    p = c.byId(id);
  assert.equal(english(G.action(c, p, { k: g.n, at: [400, 400] })), 'Not enough room there');
  assert(!G.action(c, p, { k: g.n, at: [5, 700] }));
  assert(g.men[0].x >= R && g.turns[0] !== id);
  assert.equal(
    english(G.action(c, c.byId(g.turns[0]), { k: g.n, at: [170, 700] })),
    'That’s too close to somebody else'
  );
  // Whoever doesn't place anything gets a place.
  for (let i = 0; i < 500 && g.phase === 'place'; i++) w.wait();
  assert(armies(g).every(x => men(g, x).length === 3));
  // Somebody new brings an army with the next round, and one who leaves takes theirs along.
  const cy = { id: 'p9', name: 'Cy', color: '#445566', icon: 'cat', score: 0 };
  w.ps.push(cy);
  while (g.phase !== 'turn') w.wait();
  G.join(c, cy);
  assert(G.phone(c, cy).sheet.waits);
  for (let i = 0; i < 800 && !men(g, 'p9').length; i++) w.wait();
  assert(men(g, 'p9').length > 0 && g.round <= 2);
  while (g.phase !== 'turn') w.wait();
  w.ps.splice(1, 1);
  G.leave({ ...c, g, byId: x => [bob, ...w.ps].find(q => q.id === x) }, bob);
  assert(!men(g, 'p1').length);
}
for (const [first, then] of [
  ['fire', 'dash'],
  ['dash', 'fire'],
]) {
  // prettier-ignore
  const w = stage([[[300, 450]], [[1200, 450]]]); // prettier-ignore
  w.g.t.half = true;
  w.act({ [first]: { m: 0, a: 2, v: 1 } });
  const { length } = w.g.ink;
  w.act({ [then]: { m: 0, a: 2, v: 1 } });
  assert.equal(w.g.ink.length, length, 'both in the very first turn');
}
// ---- whoever seems to be asleep gets less time, and nobody else; one touch gives it back
{
  const w = stage([[[300, 450]], [[1200, 450]]]), // prettier-ignore
    { g, c } = w,
    secs = () => (g.deadline - c.now) / 1000,
    next = id => {
      while (g.phase !== 'turn' || g.t.id !== id) {
        if (g.phase === 'turn') w.act({ done: 1 }, w.ps.indexOf(c.byId(g.t.id)));
        w.wait();
      }
    },
    sleep = () => {
      const { n } = g;
      while (g.n === n) w.wait();
    };
  sleep();
  next('p1');
  assert.equal(secs(), 25, 'hurried because of somebody else');
  next('p0');
  assert.equal(secs(), 10);
  sleep();
  next('p0');
  assert.equal(secs(), 6);
  G.input(c, w.ps[1], { hi: 1 });
  assert.equal(secs(), 6, 'somebody else’s touch');
  for (let i = 0; i < 2; i++) G.input(c, w.ps[0], { hi: 1 });
  assert.equal(secs(), 25);
  sleep();
  next('p0');
  assert.equal(secs(), 10, 'that was the first again');
}
// ---- nobody does anything: it ends all the same, in every mode, and nothing gets wet without a warning of at least a round
{
  const every = [1, 2, 3, 5],
    kinds = ['edges', 'wander', 'spills'].flatMap(flavor => every.map(every => ({ flavor, every }))),
    all = [...kinds, ...kinds.filter(o => o.flavor === 'spills'), { coffee: false }].flatMap(o => [2, 5].map(n => [n, o])); // prettier-ignore
  for (const [n, opt] of [...all, [12, { flavor: 'spills' }], [12, { flavor: 'wander' }]]) {
    const w = world(n, { pieces: '5', ...opt }),
      { g, c } = w,
      came = new Set(),
      said = new Set(),
      told = new Map(); // what was announced -> in which round
    let seen = 0;
    for (let i = 0; !w.over; i++) {
      assert(i < 40000, 'it never ends');
      w.wait();
      if (!g.who) continue;
      const { coffee, said: s, ink } = english(G.phone(c, w.ps[0])).sheet;
      if (g.phase === 'look' && s) said.add(s);
      for (; seen < ink.length; seen++) {
        const [kind, , , after] = ink[seen];
        if (kind !== 't') continue;
        came.add(g.round);
        const since = told.get(JSON.stringify(after));
        assert(
          since != null && since < g.round,
          JSON.stringify(opt) + ': coffee without a warning in round ' + g.round
        );
        assert.equal(g.round - since, +(opt.every || 1), 'announced ' + since + ', came ' + g.round);
      }
      if (coffee) for (const [, after] of coffee.next) if (!told.has(JSON.stringify(after))) told.set(JSON.stringify(after), g.round); // prettier-ignore
      if (g.phase === 'turn')
        for (const m of g.men) assert(m.s === 2 || !inCoffee(g, m), 'somebody is standing in it, and nothing happens');
    }
    assert(g.winners.length);
    const top = Math.max(...w.ps.map(p => p.score));
    assert(g.winners.every(id => c.byId(id).score === top) && top > 0);
    if (opt.coffee === false) {
      assert(!came.size && !g.coffee.stains.length && !told.size);
      assert.equal([...said].filter(s => /most pieces win/.test(s)).length, 2, [...said].join());
      assert.equal(g.winners.length, n, 'nobody did anything, so nobody is better');
    } else {
      const rounds = [...came];
      assert(
        rounds[0] > (n < 7 ? 5 : 3) && rounds.every((r, i) => !i || r - rounds[i - 1] === +(opt.every || 1)),
        rounds.join()
      );
    }
    if (n < 5 || n > 6) console.log(n + ' sleepers ' + JSON.stringify(opt) + ': over after', g.round, 'rounds and', Math.round(w.secs() / 60), 'minutes'); // prettier-ignore
  }
}
function inCoffee(g, m) {
  return coffee.wet(g.coffee.stains, m.x, m.y);
}
// ---- where coffee goes: never back, in the end everywhere, and the same rim on the server and the screens
{
  const page = require('vm').createContext({ Math });
  require('vm').runInContext(
    require('fs')
      .readFileSync(__dirname + '/../public/battle-sheet.js', 'utf8')
      .match(/function stainRim[\s\S]*?\n}/)[0],
    page
  );
  for (let i = 0; i < 50; i++) assert(Math.abs(page.stainRim(i / 8, i) - coffee.rim(i / 8, i)) < 1e-9);
  const times = {};
  for (const flavor of ['edges', 'wander', 'spills'])
    for (const large of [1, 1.35, 1.7, 2.4])
      for (let game = 0; game < 25; game++) {
        let stains = [],
          n = 0;
        const dry = () => {
          let k = 0;
          for (let i = 0; i < paper.SIZE; i += 13) if (!coffee.wet(stains, ...paper.middle(i))) k++;
          return k / (paper.SIZE / 13);
        };
        let before = 1;
        for (; before > 0; n++) {
          assert(n < 12, flavor + ' never ends');
          const steps = coffee.next(flavor, stains, n, large, () => true);
          assert(steps.length > 0);
          for (const [was, now] of steps) {
            assert(!was || stains.some(s => String(s) === String(was)), 'a stain from nowhere');
            stains = [...stains.filter(s => String(s) !== String(was)), now];
          }
          const after = dry();
          assert(after < before, 'nothing got wet');
          // The first few leave most of the sheet.
          if (n === 0) assert(after > 0.35, flavor + ' ' + large + ': only ' + after);
          before = after;
        }
        (times[flavor + ' x' + large] = times[flavor + ' x' + large] || []).push(n);
      }
  console.log('times until everything is wet:', Object.entries(times).map(([k, l]) => k + ' ' + Math.min(...l) + '-' + Math.max(...l)).join(', ')); // prettier-ignore
  // To Go doesn't stay in the middle.
  const middles = Array.from({ length: 40 }, () => {
    let s = null;
    for (let n = 0; n < 4; n++) [[, s]] = coffee.next('wander', s ? [s] : [], n, 1, () => true);
    return (s[1] + s[3]) / 2;
  });
  assert(Math.max(...middles) - Math.min(...middles) > 200);
}
{
  // One from before there were flavors, woken up again
  const w = stage([[[300, 450]], [[1100, 450]]]), // prettier-ignore
    { g } = w;
  Object.assign(g, { coffee: 85, opt: { pieces: '3', shapes: '1' }, round: 7 });
  g.ink.push(['t', -1, 0, 85]);
  delete g.t.moved;
  w.wait();
  assert.deepEqual(g.ink.at(-1), ['t', -1, null, ['b', 85, 85, W - 85, H - 85]]);
  assert(!w.act({ dash: { m: 0, a: 0, v: 1 } }));
  for (let i = 0; !w.over; i++) {
    assert(i < 9000);
    w.wait(1000);
  }
}
{
  // Walking into it is as bad as being where it comes: when the next round starts.
  const w = stage([[[300, 450], [300, 700]], [[1100, 450], [1100, 700]]]), // prettier-ignore
    { g } = w;
  g.opt.every = 5;
  g.coffee.stains = [['c', 300, 450, 100, 1]];
  const { round } = g;
  while (g.round === round) w.wait(1000);
  assert.deepEqual(g.men.map(m => m.s), [2, 0, 0, 0]); // prettier-ignore
}
{
  // Without coffee: a hit starts the count again, and the most pieces win.
  const w = stage([[[300, 200], [300, 700]], [[600, 700], [1200, 450]]]), // prettier-ignore
    { g } = w,
    rounds = n => {
      const to = g.round + n;
      while (g.round < to && !w.over && g.phase !== 'reveal') w.wait(1000);
    };
  g.opt.coffee = false;
  rounds(4);
  assert(g.lull > 2);
  while (g.phase !== 'turn' || g.t.id !== 'p0') w.wait();
  w.straight(0, FLICK[1], 1);
  assert.equal(g.men[2].s, 2);
  rounds(1);
  assert.equal(g.lull, 0);
  rounds(9);
  assert.deepEqual(g.winners, ['p0']);
}
{
  // The rounds between spills are only asked about when there are any.
  const w = world(2),
    { g, c } = w,
    [ann] = w.ps,
    keys = () => G.phone(c, ann).picks.map(x => x.key);
  c.lead = ann;
  g.phase = 'setup';
  assert(keys().includes('every') && keys().includes('flavor'));
  G.action(c, ann, { set: 'every', v: { by: 2 } });
  assert.equal(g.opt.every, 3);
  G.action(c, ann, { set: 'coffee', v: false });
  assert.deepEqual([g.opt.every, g.opt.flavor], [null, null]);
  assert(!keys().includes('every') && !keys().includes('flavor') && keys().includes('coffee'));
}
// ---- what it is until somebody chooses: one tap for a base, and no map on phones. What a room has chosen before stays.
{
  const { decide } = require('../games/options'),
    { games } = require('../games'),
    of = (chosen, prefs) => decide({ games, S: { chosen: chosen && { battle: chosen }, prefs: { battle: prefs } }, settings: {}, players: [], g: {} }, 'battle').options; // prettier-ignore
  assert.deepEqual([of({}).placing, of({}).map], ['base', false]);
  assert.deepEqual([of({ map: true, placing: 'each' }).map, of({ placing: 'each' }).placing], [true, 'each']);
  // Once, any tap kept everything as it was: there 'on' was no choice.
  assert.deepEqual([of(null, { map: 'on', pieces: '4' }).map, of(null, { map: 'on', pieces: '4' }).pieces], [false, 4]); // prettier-ignore
}
// ---- one tap for a base: wherever that is on many drawn sheets, everybody is there, on free paper and in one bunch, not in a line
{
  const { shape } = require('../bots/brains/battle')._,
    b = { chance: p => Math.random() < p, pick: l => l[Math.floor(Math.random() * l.length)] },
    corners = [[0, 0], [W, 0], [0, H], [W, H], [W / 2, 0], [W / 2, H], [0, H / 2], [W, H / 2]]; // prettier-ignore
  let bases = 0,
    close = 0,
    two = 0,
    shots = 0,
    longest = 0;
  for (let sheet = 0; sheet < 14; sheet++) {
    const w = world(5, { placing: 'base', shapes: '3', pieces: '5' }),
      { g, c } = w;
    while (g.phase !== 'draw') w.wait();
    for (const p of w.ps) {
      g.left[p.id] = 3;
      for (let i = 0; i < 9 && g.left[p.id]; i++) G.action(c, p, { line: shape(b) });
    }
    g.near = 200;
    const { room, free } = G._.sheetOf(g),
      lines = g.ink.filter(x => x[0] === 'l').map(x => x.slice(2)),
      spots = [...corners, ...lines.map(l => [l[0], l[1]]), ...lines.map(l => paper.middle(paper.cellAt(l[0], l[1])))]; // on the lines, too
    for (let i = 0; i < 30; i++) spots.push([Math.random() * W, Math.random() * H]);
    for (const [k, [x, y]] of spots.entries()) {
      // Now and then in the middle of what others have placed, and after the coffee came.
      if (k % 6 === 0) {
        g.men = [];
        g.coffee.stains =
          k % 4
            ? []
            : [
                ['b', 85, 85, W - 85, H - 85],
                ['c', 700, 60, 220, 2],
              ];
      }
      g.size = 2 + (k % 4);
      const before = g.men.length,
        t = process.hrtime.bigint();
      G._.placeBase(g, k % 5, x, y);
      longest = Math.max(longest, Number(process.hrtime.bigint() - t) / 1e6);
      const mine = g.men.slice(before),
        where = JSON.stringify({ sheet, x, y, mine });
      bases++;
      assert.equal(mine.length, g.size, 'somebody is missing: ' + where);
      const walk = new Set(paper.around(mine[0].x, mine[0].y, i => free.in[i]));
      for (const m of mine) {
        const i = paper.cellAt(m.x, m.y);
        assert(room[i] >= R && !G._.isWet(g, m.x, m.y), 'in something: ' + where);
        assert(walk.has(i), 'behind a wall: ' + where);
        for (const q of g.men)
          assert(q === m || dist(q.x, q.y, m.x, m.y) >= 2 * R + 6, 'on top of each other: ' + where);
      }
      const gaps = mine.flatMap((m, i) => mine.slice(i + 1).map(q => dist(m.x, m.y, q.x, q.y)));
      if (Math.min(...gaps) < 120) close++;
      // A perfect shot at one of them from anywhere: does it take a second one?
      for (let i = 0; i < 40; i++) {
        const [m] = mine,
          a = Math.random() * 6.283,
          d = 250 + Math.random() * 350,
          line = [m.x + d * Math.cos(a), m.y + d * Math.sin(a), m.x - 200 * Math.cos(a), m.y - 200 * Math.sin(a)];
        shots++;
        if (mine.some(q => q !== m && paper.nearest(line, q.x, q.y).d < R * G._.DEAD)) two++;
      }
    }
  }
  console.log(`${bases} bases: ${close} with somebody closer than usual, a perfect shot at one takes two in ${((100 * two) / shots).toFixed(0)}%, the slowest took ${longest.toFixed(0)} ms`); // prettier-ignore
  assert(close < bases * 0.35 && two < shots * 0.35, close + ' ' + two);
}
{
  // Everybody taps once, and nobody has to: then it's anywhere. One who comes later gets a whole army as well.
  const w = world(3, { placing: 'base' }),
    { g, c } = w;
  while (g.phase !== 'place') w.wait();
  assert.equal(g.turns.length, 3);
  assert(!G.action(c, c.byId(g.turns[0]), { k: g.n, at: [0, 0] }), 'a corner is fine');
  assert(g.men.length === 3 && g.men.every(m => m.x < 400 && m.y < 400));
  for (let i = 0; i < 400 && g.phase === 'place'; i++) w.wait();
  assert.deepEqual(armies(g).map(id => men(g, id).length), [3, 3, 3]); // prettier-ignore
}
// ---- whole battles: the last army standing has the most points, everything is plain data, and it stays small
for (const [n, opt] of [
  [2, {}],
  [3, { shapes: '2' }],
  [4, { pieces: '5' }],
  [8, {}],
  [12, {}],
]) {
  // prettier-ignore
  const { won, g, ps } = battle(n, opt),
    top = Math.max(...ps.map(p => p.score));
  assert(won.length && ps.every(p => won.includes(p.id) === (p.score === top)), JSON.stringify(ps));
  assert.deepEqual(JSON.parse(JSON.stringify(g)), g);
  assert(JSON.stringify(g).length < 25000, 'a big state: ' + JSON.stringify(g).length);
  for (const m of g.men) assert(m.x > 0 && m.y > 0 && m.x < W && m.y < H);
  for (const [kind, , ...p] of g.ink) if (kind === 's') assert(paper.lengthOf(p) < SHOT[1] * 1.02);
}
console.log('PASS');
