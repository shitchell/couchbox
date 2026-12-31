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
    g.men.push({ w: i, x, y, s: 0, h: 1 });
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
  g.ids.push(cy.id);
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
// Only the first player's first turn, and only while the host wants it so
for (const opening of ['half', 'full']) {
  const w = world(2, { opening }),
    { g } = w,
    seen = [];
  let n = 0;
  while (seen.length < 4) {
    w.wait();
    if (g.phase !== 'turn' || g.n === n) continue;
    n = g.n;
    seen.push(g.t.half);
    G.action(w.c, w.ps.find(p => p.id === g.t.id), { k: g.n, done: 1 }); // prettier-ignore
  }
  assert.deepEqual(seen, [opening !== 'full', false, false, false], 'half a turn with ' + opening);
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
    kinds = ['edges', 'wander', 'spills', 'drip'].flatMap(flavor => every.map(every => ({ flavor, every }))),
    soon = [{ flavor: 'spills', first: 1, every: 3 }, { flavor: 'edges', first: 2, amount: 'lots' }, { flavor: 'spills', first: 9, amount: 'little' }], // prettier-ignore
    all = [...kinds, ...soon, ...kinds.filter(o => o.flavor === 'spills'), { coffee: false }].flatMap(o => [2, 5].map(n => [n, o])); // prettier-ignore
  for (const [n, opt] of [...all, [12, { flavor: 'spills' }], [12, { flavor: 'wander' }], [12, { flavor: 'drip' }]]) {
    const w = world(n, { pieces: '5', ...opt }),
      { g, c } = w,
      came = [], // in which rounds
      said = new Set();
    let seen = 0,
      full = false,
      told = null, // what's announced
      from = null, // after whose turn that was
      had = [], // who had a turn since then
      turn = null,
      turns = 0;
    const spills = []; // after how many turns each came, and how many people were left
    for (let i = 0; !w.over; i++) {
      assert(i < 40000, 'it never ends');
      w.wait();
      if (!g.who) continue;
      const { coffee, said: s, ink } = english(G.phone(c, w.ps[0])).sheet;
      if (g.phase === 'look' && s) said.add(s);
      // The coffee that was announced came when everybody who is still there had had one turn, whoever the outline appeared after last.
      for (let first = true; seen < ink.length; seen++) {
        const [kind, , , after] = ink[seen];
        if (kind !== 't') continue;
        const what = JSON.stringify(opt) + ' in round ' + g.round;
        assert(told && told.has(JSON.stringify(after.slice(0, 5))), 'coffee without a warning: ' + what); // without from when it grows
        if (first) {
          assert(!full, 'it spills although everything is wet');
          for (const id of armies(g))
            assert.equal(had.filter(x => x === id).length, 1, 'turns before the coffee: ' + had + ' ' + what);
          assert(!armies(g).includes(from) || had.at(-1) === from, 'it appeared after ' + from + ', and then ' + had);
          assert(g.round > (opt.first || (n < 7 ? 5 : 3)), 'too soon: ' + what);
          came.push(g.round);
          spills.push({ turns, left: armies(g).length });
        }
        first = false;
        full = !!g.coffee.all;
      }
      if (!coffee) told = null;
      else if (!told) {
        told = new Set(coffee.next.map(([, after]) => JSON.stringify(after)));
        assert.notEqual(from, g.t === turn ? null : turn.id, 'twice in a row after the same one');
        from = turn.id;
        had = [];
      }
      if (g.phase === 'turn' && g.t !== turn) {
        turn = g.t;
        had.push(turn.id);
        turns++;
        if (coffee) {
          const wait = G.phone(c, w.ps[0]).sheet.coffee;
          assert.equal(wait.soon, g.who[wait.after] === turn.id);
          if (armies(g).includes(from)) assert.equal(g.who[wait.after], from);
        }
      }
      if (g.phase === 'turn')
        for (const m of g.men)
          assert(m.s === 2 || !inCoffee(g, m) || m.wet, 'somebody is standing in it, and nothing happens');
    }
    assert(g.winners.length);
    const top = Math.max(...w.ps.map(p => p.score));
    assert(g.winners.every(id => c.byId(id).score === top) && top > 0);
    if (opt.coffee === false) {
      assert(!came.length && !g.coffee.stains.length && !told);
      assert.equal([...said].filter(s => /most pieces win/.test(s)).length, 2, [...said].join());
      assert.equal(g.winners.length, n, 'nobody did anything, so nobody is better');
    } else {
      // As often as the settings say, about: the place in the round is another one each time. Rounds get short when few are left, so in
      // every round it's counted in turns: one for each, and at most half as many (or two) before the outline appears. Whoever is gone by
      // then leaves that to the next one.
      const N = opt.every || 1;
      assert(came[0] <= (opt.first || 7) + 2, 'late: ' + came);
      for (let i = 1; i < came.length; i++) {
        const { turns, left } = spills[i - 1],
          gone = left - spills[i].left,
          took = spills[i].turns - turns,
          what = JSON.stringify([n, opt, came, spills]);
        if (N === 1) assert(took > spills[i].left && took <= left + Math.max(2, Math.floor(left / 2)) + 2 * gone, what);
        else assert(came[i] - came[i - 1] >= N - 1 && came[i] - came[i - 1] <= N + 1 + (gone > 0), what);
      }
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
      .match(/function (stainRim|soakedAt|stainBetween|stainsNow)\([\s\S]*?\n}/g)
      .join('\n'),
    page
  );
  // A growing one too: that's when it gets to a piece
  const box = m => ['b', m, m, W - m, H - m];
  for (const [a, b] of [
    [null, ['c', 500, 400, 120, 2]],
    [
      ['c', 500, 400, 120, 2],
      ['c', 500, 400, 200, 2],
    ],
    [null, box(40)],
    [box(40), box(90)],
    [box(200), ['b', 0, 0, 0, 0]],
  ])
    // prettier-ignore
    for (let t = 0; t <= 1; t += 0.1)
      page.stainBetween({ z: { w: W, h: H } }, a, b, page.soakedAt(t)).forEach((v, i) => {
        const here = coffee.between(a, b, coffee.soakedAt(t))[i];
        assert(v === here || Math.abs(v - here) < 1e-9, [a, b, t].join());
      });
  for (let i = 0; i < 50; i++) assert(Math.abs(page.stainRim(i / 8, i) - coffee.rim(i / 8, i)) < 1e-9);
  const times = {};
  for (const flavor of ['edges', 'wander', 'spills'])
    for (const much of Object.values(coffee.AMOUNTS).flatMap(x => [x, x * 1.7, x * 2.4]))
      for (let game = 0; game < 25; game++) {
        let stains = [],
          n = 0;
        const dry = () => {
          let k = 0; // as fine as spills() looks itself: a coarser grid misses a thin rim
          for (let i = 0; i < paper.SIZE; i += 7) if (!coffee.wet(stains, ...paper.middle(i))) k++;
          return k / (paper.SIZE / 7);
        };
        let before = 1;
        for (; before > 0; n++) {
          assert(n < 16, flavor + ' never ends');
          const steps = coffee.next(flavor, stains, n, much, () => true);
          assert(steps.length > 0);
          for (const [was, now] of steps) {
            assert(!was || stains.some(s => String(s) === String(was)), 'a stain from nowhere');
            stains = [...stains.filter(s => String(s) !== String(was)), now];
          }
          const after = dry();
          assert(after < before, 'nothing got wet');
          // The first few leave most of the sheet.
          if (n === 0) assert(after > 0.35, flavor + ' ' + much + ': only ' + after);
          before = after;
        }
        const what = flavor + ' x' + much.toFixed(1);
        (times[what] = times[what] || []).push(n);
      }
  console.log('times until everything is wet:', Object.entries(times).map(([k, l]) => k + ' ' + Math.min(...l) + '-' + Math.max(...l)).join(', ')); // prettier-ignore
  // A stain under another one doesn't grow: nobody would see a thing, after a warning and a splash.
  const under = [['c', 600, 450, 420, 1], ['c', 600, 450, 60, 2], ['c', 500, 400, 50, 3]]; // prettier-ignore
  for (let i = 0; i < 100; i++) {
    const then = coffee.after(
      under,
      coffee.next('spills', under, 3, 0.4, () => true)
    );
    assert(Array.from({ length: paper.SIZE / 7 }, (_, i) => paper.middle(i * 7)).some(p => coffee.wet(then, ...p) && !coffee.wet(under, ...p)), 'an empty spill'); // prettier-ignore
  }
  // The first spills land anywhere on the sheet, as often in the middle of it as they should, and only on free paper
  const all = () => true,
    first = Array.from({ length: 400 }, () => coffee.next('spills', [], 0, 0.4, all)[0]),
    inMiddle = ([, s]) => s[1] > W / 4 && s[1] < (3 * W) / 4 && s[2] > H / 4 && s[2] < (3 * H) / 4;
  assert(first.every(([before]) => before === null));
  assert(first.filter(inMiddle).length > 70, 'only at the edges');
  assert(first.filter(([, s]) => s[1] < W / 4).length > 60 && first.filter(([, s]) => s[2] < H / 4).length > 60, 'only in the middle'); // prettier-ignore
  const right = k => paper.middle(k)[0] > W / 2;
  for (let i = 0; i < 50; i++) assert(coffee.next('spills', [], 0, 0.4, right)[0][1][1] > W / 2 - paper.CELL);
  // Coming in from the edges, it splashes into the middle now and then, away from the new edges, but not the first time. Regular never does.
  const edges = [box(40)];
  let splashes = 0;
  for (let i = 0; i < 300; i++) {
    assert.equal(coffee.next('edges', [], 0, 0.4, all).length, 1);
    assert.equal(coffee.next('wander', edges, 1, 0.4, all).length, 1);
    const [[, b], splash] = coffee.next('edges', edges, 1, 0.4, all);
    if (!splash) continue;
    splashes++;
    const [kind, x, y, r] = splash[1];
    assert(kind === 'c' && x - r > b[1] && y - r > b[2] && x + r < b[3] && y + r < b[4], 'a bay');
    assert(coffee.next('edges', edges, 1, 0.4, all, steps => steps.length).length === 1, 'it splashed on somebody');
  }
  assert(splashes > 50 && splashes < 170, splashes + ' splashes');
  // How much: each amount is clearly more than the one before it
  for (const flavor of ['edges', 'wander', 'spills']) {
    const [little, normal, lots] = ['little', 'normal', 'lots'].map(k => {
      let all13 = 0;
      for (let game = 0; game < 30; game++) {
        let stains = [];
        for (let n = 0; n < 3; n++)
          for (const [was, now] of coffee.next(flavor, stains, n, coffee.AMOUNTS[k], all)) stains = [...stains.filter(s => s !== was), now]; // prettier-ignore
        for (let i = 0; i < paper.SIZE; i += 13) if (coffee.wet(stains, ...paper.middle(i))) all13++;
      }
      return (all13 * 13) / paper.SIZE / 30;
    });
    assert(little * 1.5 < normal && normal * 1.5 < lots && normal < 0.45, [flavor, little, normal, lots].join(' '));
  }
  // Regular doesn't stay in the middle.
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
// ---- health: in coffee it goes in seconds, whoever's turn it is, and slowly comes back when it's dry
{
  const at = [[[300, 450], [300, 700]], [[1100, 450], [1100, 700]]], // prettier-ignore
    PUDDLE = ['c', 300, 450, 100, 1],
    { DRAIN, DRIES, SPLASH } = G._,
    healthOn = (w, i = 0) => {
      const { health } = G.phone(w.c, w.ps[0]).sheet,
        m = health && health.men.find(m => m[0] === i);
      if (!m) return 1;
      const ms = health.at ? w.c.now - health.at : 0;
      return m[2] ? m[1] - health.down * Math.max(0, ms - m[3]) : Math.min(1, m[1] + health.up * ms);
    },
    // Coffee is there when a turn of p1 starts
    puddle = (stains = [PUDDLE], opt = {}, whose = 'p1') => {
      const w = stage(at),
        { g } = w;
      Object.assign(g.opt, { every: 5, drain: 30, dries: 5, ...opt }); // round numbers
      while (g.phase !== 'turn' || g.t.id !== whose) w.wait();
      g.coffee.stains = stains;
      g.flow = null; // it looks again
      w.wait(0);
      w.until = f => {
        for (let i = 0; !f(); i++) {
          assert(i < 9000, 'never');
          w.wait();
        }
      };
      w.health = i => healthOn(w, i);
      return w;
    },
    near = (a, b, what) => assert(Math.abs(a - b) < 0.002, what + ': ' + a + ' instead of ' + b);
  // As it comes: a bit more than 5 seconds to live, and about as long to get dry again as before, in proportion
  assert.deepEqual([DRAIN, DRIES], [19, 3]);
  {
    const w = puddle([PUDDLE], { drain: undefined, dries: undefined });
    w.wait(5200);
    assert.equal(w.g.men[0].s, 0, 'gone too soon');
    w.wait(200);
    assert.equal(w.g.men[0].s, 2);
  }

  // Somebody else's turn, and it's gone after three seconds and a bit. Their turn goes on.
  let w = puddle(),
    k = w.g.n;
  const sent = JSON.stringify(G.phone(w.c, w.ps[0]).sheet.health);
  w.wait(1000);
  near(w.health(), 0.7, 'after a second');
  w.wait(1000);
  near(w.health(), 0.4, 'after two');
  assert.equal(JSON.stringify(G.phone(w.c, w.ps[0]).sheet.health), sent, 'screens are told again and again');
  w.wait(1200);
  assert.equal(w.g.men[0].s, 0);
  w.wait(200);
  assert.deepEqual(w.g.men.map(m => m.s), [2, 0, 0, 0]); // prettier-ignore
  assert.deepEqual([w.g.phase, w.g.n, english(w.g.said)], ['turn', k, 'The coffee got one of N0’s!']);
  assert(!w.act({ fire: { m: 2, a: 2, v: 1 } }, 1) && w.g.ink.some(x => x[0] === 's'), 'their shot is lost');
  w.wait();
  assert.equal(w.ps[1].score, 0, 'points for what the coffee did');

  // Out in time: it stops where it is, comes back slowly, and the second time there's less to go on with
  w = puddle([PUDDLE], {}, 'p0');
  w.g.men[0].x = 380;
  w.wait(2000);
  w.act({ dash: { m: 0, a: 0, v: 1 } });
  assert(!w.g.men[0].wet);
  near(w.health(), 0.4, 'out');
  w.wait(4000);
  near(w.health(), 0.6, 'after four dry seconds');
  w.act({ dash: { m: 0, a: Math.PI, v: 1 } });
  assert(w.g.men[0].wet);
  near(w.health(), 0.6, 'in again');
  w.wait(1800);
  assert.equal(w.g.men[0].s, 0);
  w.wait(400);
  assert.equal(w.g.men[0].s, 2, 'it had 2 seconds left');
  assert.equal(w.g.phase, 'turn', 'there’s another one to play with');
  // It gets well, no further, and nobody hears about it any more
  w = puddle([PUDDLE], {}, 'p0');
  w.wait(1000);
  w.g.men[0].x = 700;
  w.act({ dash: { m: 0, a: 0, v: 1 } });
  for (let i = 0; i < 20; i++) w.wait(1000);
  w.act({ done: 1 });
  assert.equal(w.g.men[0].h, 1);
  assert.equal(G.phone(w.c, w.ps[0]).sheet.health, null);

  // The numbers are options, for the server only
  w = puddle([PUDDLE], { drain: 100, dries: 0 });
  w.wait(1200);
  assert.equal(w.g.men[0].s, 2);

  // The clock stands still while something is only shown
  w = puddle();
  w.wait(1000);
  w.act({ done: 1 }, 1);
  assert.equal(w.g.phase, 'look');
  near(w.health(), 0.7, 'the turn is over');
  assert.equal(G.phone(w.c, w.ps[0]).sheet.health.at, 0);
  w.g.deadline += 60000;
  w.wait(50000);
  near(w.health(), 0.7, 'somebody waited');
  // In a pause, and in the night: the room says how long it was (setPaused in room.js)
  w = puddle();
  w.wait(1000);
  w.g.deadline += 3600000;
  w.g.pausedFor = 3600000;
  w.g = w.c.g = JSON.parse(JSON.stringify(w.g));
  w.wait(3600000);
  assert.equal(w.g.men[0].s, 0, 'gone overnight');
  near(w.health(), 0.7, 'after a pause');
  w.wait(1000);
  near(w.health(), 0.4, 'and it goes on');
  // One who's back from a nap gets more time (awake()): that's not a pause
  w = puddle();
  w.g.idle.p1 = 1;
  w.wait(1000);
  G.input(w.c, w.ps[1], { hi: 1 });
  near(w.health(), 0.7, 'a touch');
  // The host skips ahead, and somebody touches their phone before that has happened
  w = puddle();
  w.g.idle.p1 = 1;
  w.g.deadline = 0;
  w.act({ dash: { m: 2, a: 0, v: 1 } }, 1);
  w.wait();
  assert.deepEqual([w.g.phase, w.g.men[0].s], ['look', 0]);

  // The last piece of whoever's turn it is: the turn is over. A flick that comes too late does nothing.
  w = puddle([PUDDLE], {}, 'p0');
  w.g.men[1].s = 2;
  w.g.who.push('p2');
  w.ps.push({ id: 'p2', name: 'N2', color: '#112233', icon: 'cat', score: 0 });
  w.g.order.push('p2');
  w.g.men.push({ w: 2, x: 700, y: 200, s: 0, h: 1 });
  w.wait(3200);
  k = w.g.n;
  const { length } = w.g.ink;
  w.c = { ...w.c, now: w.c.now + 190 };
  assert(!G.action(w.c, w.ps[0], { k, fire: { m: 0, a: 0, v: 2 } }));
  assert.deepEqual(w.g.ink.slice(length).map(x => x[0]), ['x'], 'a shot from a piece that’s gone'); // prettier-ignore
  assert.equal(w.g.phase, 'look');
  // Or the last one that could still move, after the shot: nobody waits for the clock
  w = puddle([PUDDLE], {}, 'p0');
  w.g.men[1].s = 1;
  assert(!w.act({ fire: { m: 1, a: Math.PI / 2, v: 1 } }));
  assert.equal(w.g.phase, 'turn', 'the other one can still move');
  w.wait(3400);
  assert.deepEqual([w.g.men[0].s, w.g.phase], [2, 'look']);
  // The last but one army: that's the end, and the other one has won
  w = puddle();
  w.g.men[1].s = 2;
  w.until(() => w.g.phase === 'reveal');
  assert.deepEqual(w.g.winners, ['p1']);

  // All at once: the most pieces, then whoever would have lasted longer, or else a draw
  for (const [there, health, won] of [
    [[0, 2, 3], [1, 1, 1, 1], ['p1']], // prettier-ignore
    [[0, 1, 2, 3], [1, 1, 1, 1], ['p0', 'p1']], // prettier-ignore
    [[0, 2], [0.32, 1, 0.31, 1], ['p0']], // prettier-ignore
  ]) {
    w = puddle([['b', 0, 0, 0, 0]]);
    w.g.men.forEach((m, i) => Object.assign(m, { h: health[i], s: there.includes(i) ? 0 : 2 }));
    w.wait(4000);
    assert.equal(w.g.phase, 'reveal');
    assert.deepEqual(w.g.winners, won);
  }

  // A new spill: everybody it catches loses health from the moment people see it get to them, while it still grows and before the next turn
  w = stage([[[300, 450], [390, 450]], [[1100, 450], [1100, 700]]]); // prettier-ignore
  Object.assign(w.g.opt, { every: 5, drain: 30 });
  Object.assign(w.g.coffee, { next: [[null, PUDDLE], [null, ['c', 1100, 450, 100, 1]]], wait: ['p0', 'p1'] }); // prettier-ignore
  while (!w.g.coffee.times) w.wait();
  assert.deepEqual([w.g.phase, english(w.g.said)], ['look', 'The coffee is spreading!']);
  assert(coffee.wet([PUDDLE], 390, 450));
  const [soon, later, other] = w.g.men.map(m => m.safe || 0);
  assert(soon < 0.1 && other < 0.1 && later > 0.4 && later < 2, [soon, later, other].join());
  const poured = w.c.now;
  assert(healthOn(w, 0) > 0.99);
  w.wait(400);
  near(healthOn(w, 0), 1 - 0.3 * (0.4 - soon), 'while it grows');
  near(healthOn(w, 1), 1, 'the coffee isn’t there yet');
  while (w.g.phase !== 'turn') w.wait();
  assert.equal(w.g.t.id, 'p0');
  const past = (w.c.now - poured) / 1000;
  assert(past < SPLASH + 0.5);
  near(healthOn(w, 0), 1 - 0.3 * (past - soon), 'the turn starts');
  assert(w.g.men[1].h < 1 === past > later);
  // As it comes (19%): a second and a half to find the phone and the piece, then the four dashes that hard() allows at most
  assert(5.2 - (past - soon) > 1.5 + 3 * 0.7, 'whoever is next can’t save it');
  for (let i = 0; i < 2; i++) w.act({ dash: { m: 0, a: Math.PI, v: 1 } });
  assert(!w.g.men[0].wet && w.g.men[0].s === 0);
  w.wait(2400);
  assert.equal(w.g.men[2].s, 2, 'the others had no moment to themselves');

  // It can take somebody while it's still growing. That's not a turn that ends, unless it was the last one but one.
  for (const [there, phase] of [
    [[0, 1, 2, 3], 'look'],
    [[0, 2], 'reveal'],
  ]) {
    // prettier-ignore
    w = stage([[[300, 450], [300, 700]], [[1100, 450], [1100, 700]]]); // prettier-ignore
    w.g.men.forEach((m, i) => (m.s = there.includes(i) ? 0 : 2));
    w.g.opt.every = 5;
    Object.assign(w.g.coffee, { next: [[null, PUDDLE]], wait: ['p0', 'p1'] });
    while (!w.g.coffee.times) w.wait();
    w.g.men[0].h = 0.1;
    while (w.g.men[0].s < 2) {
      w.wait(100);
      assert(w.g.round < 5);
    }
    assert.equal(w.g.phase, 'look');
    for (let i = 0; i < 30 && w.g.phase === 'look'; i++) w.wait();
    assert.equal(w.g.phase, phase === 'look' ? 'turn' : phase);
  }

  // Drip: a stain goes on growing by itself, on the clock that health has. Nothing is sent for it, and screens have it exactly as large.
  {
    const page = require('vm').createContext({ Math, net: { now: () => w.c.now } }),
      code = require('fs').readFileSync(__dirname + '/../public/battle-sheet.js', 'utf8');
    require('vm').runInContext(code.match(/function (stainRim|stainsNow|healthOf)\([\s\S]*?\n}/g).join('\n'), page); // prettier-ignore
    page.net.paused = () => false;
    const sheet = () => G.phone(w.c, w.ps[0]).sheet,
      see = () => {
        const v = sheet();
        return { brew: v.brew, health: v.health };
      },
      large = () => page.stainsNow(see(), JSON.parse(JSON.stringify(w.g.coffee.stains)))[0][3],
      ring = i => page.healthOf(see(), i);
    w = puddle([['c', 300, 450, 60, 1, 0]], { flavor: 'drip', amount: 'lots', every: 1 });
    w.g.coffee.next = null;
    const speed = G._.drip(w.g);
    assert(speed > 3 && speed < 30, speed + ' px per second');
    w.g.men[0].x = 420; // it will get there
    w.g.men[1].x = 900;
    w.g.brew = 0;
    w.g.flow = null;
    w.wait(0);
    const was = JSON.stringify(sheet()),
      secs = coffee.until(w.g.coffee.stains, 0, speed, 420, 450);
    assert(secs > 1 && secs < 20 && large() === 60, [secs, large()].join());
    assert(!ring(0).wet && ring(0).h === 1);
    for (let t = 0; t + 0.2 < secs; t += 0.2) {
      w.wait();
      assert.equal(large(), Math.round(60 + speed * (w.c.now - w.g.flow.at) / 1000)); // prettier-ignore
    }
    assert.equal(w.g.men[0].s, 0);
    assert(ring(0).h > 0.95, 'it hurts before it gets there');
    assert.equal(JSON.stringify(sheet()), was, 'something is sent while it grows');
    w.wait(2000);
    assert(ring(0).wet && ring(0).h < 0.6 && ring(0).h > 0.35, JSON.stringify(ring(0)));
    // What the server takes for wet is what people see, also after a pause, and for one that looks at it for the first time
    const h = ring(0).h,
      r = large();
    w.g.deadline += 3600000;
    w.g.pausedFor = 3600000;
    w.g = w.c.g = JSON.parse(JSON.stringify(w.g));
    w.wait(3600000);
    assert.deepEqual([ring(0).h.toFixed(3), large()], [h.toFixed(3), r], 'it grew in a pause');
    w.act({ dash: { m: 2, a: 0, v: 1 } }, 1);
    assert(Math.abs(large() - r) <= 1 && Math.abs(G._.stainsAt(w.g)[0][3] - large()) <= 0.5);
    w.act({ done: 1 }, 1);
    const then = large();
    w.g.deadline += 60000;
    w.wait(50000);
    assert.equal(large(), then, 'it grew while it was nobody’s turn');
    // A new one starts small and is announced. The old one isn't.
    Object.assign(w.g, { round: 20 });
    w.g.coffee.next = null;
    G._.ahead(w.g);
    assert.equal(w.g.coffee.next.length, 1);
    assert.equal(w.g.coffee.next[0][0], null);
  }

  // New coffee isn't announced where it would take somebody more dashes than they have to get everybody out, or on a piece that can't move
  for (const [m, too] of [
    [{}, false],
    [{ s: 1 }, true],
  ]) {
    // prettier-ignore
    w = stage(at);
    w.g.men.forEach(q => Object.assign(q, m));
    for (const [r, hard] of [
      [60, too],
      [700, true],
    ])
      // prettier-ignore
      assert.equal(G._.hard(w.g, [[null, ['c', 300, 450, r, 1]]]) > 0, hard, JSON.stringify([m, r]));
  }
  w = stage([[[600, 400], [700, 450], [600, 500]], [[1000, 450]]]); // prettier-ignore
  Object.assign(w.g.opt, { flavor: 'spills', every: 1, first: 1, amount: 'normal' });
  for (let i = 0; i < 100; i++) {
    G._.ahead(w.g);
    assert.equal(G._.hard(w.g, w.g.coffee.next), 0, 'somebody has no chance to get out');
  }

  // A battle that was put to sleep before pieces had health, with one of them in coffee
  w = puddle();
  w.g.men.forEach(m => ['h', 'wet', 'safe'].forEach(k => delete m[k]));
  ['drain', 'dries'].forEach(k => delete w.g.opt[k]);
  delete w.g.flow;
  w.g = w.c.g = JSON.parse(JSON.stringify(w.g));
  w.wait(0);
  w.wait(3000);
  assert.deepEqual(w.g.men.map(m => m.h), [1, 1, 1, 1]); // prettier-ignore
  near(w.health(), 1, 'no moment to get out');
  w.wait(3000);
  near(w.health(), 1 - (2 * DRAIN) / 100, 'later');
  for (let i = 0; !w.over; i++) {
    assert(i < 9000);
    w.wait(1000);
  }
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
  g.phase = 'setup';
  assert(['every', 'flavor'].every(k => keys().includes(k)));
  assert(!keys().includes('drain') && !keys().includes('dries'), 'only for whoever runs the server');
  G.action(c, ann, { set: 'every', v: { by: 2 } });
  assert.equal(g.opt.every, 3);
  assert.deepEqual([g.opt.drain, g.opt.dries], [19, 3]);
  assert.deepEqual([g.opt.first, g.opt.amount], [0, 'normal']);
  // The standard one comes first in the list, though another one is on. Its key is from when it was called To Go.
  const flavors = english(G.phone(c, ann)).picks.find(x => x.key === 'flavor').options;
  assert.deepEqual([flavors[0].v, flavors[0].label, flavors.find(x => x.on).v], ['wander', 'Regular', 'spills']);
  assert.deepEqual(keys().filter(k => ['first', 'every', 'amount'].includes(k)), ['first', 'every', 'amount']); // prettier-ignore
  G.action(c, ann, { set: 'coffee', v: false });
  assert.deepEqual([g.opt.first, g.opt.every, g.opt.amount, g.opt.flavor], [null, null, null, null]);
  assert(!['first', 'every', 'amount', 'flavor'].some(k => keys().includes(k)) && keys().includes('coffee'));
}
// ---- giving up: all of somebody's pieces go, before the next turn, and nobody gets a hit for it
{
  const three = () => stage([[[300, 450], [300, 600], [300, 750]], [[900, 450], [900, 600]], [[1200, 200]]]), // prettier-ignore
    ctl = (w, i) => english(G.ctl(w.c, w.ps[i])),
    quit = (w, i) => assert(!G.action(w.c, w.ps[i], { quit: 1 })),
    lost = w => w.g.ink.filter(x => x[0] === 'x').map(x => x[1]), // prettier-ignore
    turn = w => {
      for (let i = 0; w.g.phase !== 'turn' && !w.g.winners; i++) {
        assert(i < 300, 'stuck in ' + w.g.phase);
        w.wait();
      }
    },
    scores = w => w.ps.map(p => p.score);
  {
    // In their own turn: at once, and the next one is on. Those who are left have outlasted somebody.
    const w = three();
    w.g.opt.coffee = false;
    assert.deepEqual(ctl(w, 0)[0].confirm, {
      title: 'Give up?',
      note: 'All your pieces get crossed out.',
      yes: 'Give up',
    });
    quit(w, 0);
    assert.deepEqual([w.g.phase, ctl(w, 0)[0].off, ctl(w, 0)[0].confirm], ['look', true, undefined]);
    quit(w, 0);
    while (!lost(w).length) w.wait();
    assert.deepEqual(lost(w), [0, 0, 0]);
    assert.equal(english(w.g.said), w.ps[0].name + ' gives up. Well fought!');
    assert.deepEqual(ctl(w, 0), []);
    const from = w.secs();
    turn(w);
    assert(w.secs() - from > 3.5, 'the next turn begins before all are crossed out');
    assert.equal(w.g.t.id, 'p1');
    assert.deepEqual(scores(w), [0, 200, 200]);
    assert(G.phone(w.c, w.ps[0]).sheet.doodles > 0, 'out, but nothing to doodle with');
    assert(!G.action(w.c, w.ps[0], { pencil: [100, 100, 300, 300] }));
    assert.equal(w.g.ink.at(-1)[0], 'p');
    // One of the last two: the other wins
    quit(w, 2);
    assert.deepEqual([w.g.phase, w.g.t.id], ['turn', 'p1'], 'it cut somebody’s turn short');
    w.act({ done: 1 }, 1);
    turn(w);
    assert.deepEqual(w.g.winners, ['p1']);
    assert.equal(w.g.men.filter(m => m.s === 2).length, 4);
    assert(w.ps[1].score > Math.max(w.ps[0].score, w.ps[2].score));
    assert.deepEqual(ctl(w, 1), []);
  }
  {
    // Somebody else is aiming: they can fire, and the shot lands. What it hits is a hit, the rest goes after that.
    const w = three();
    w.g.opt.coffee = false;
    quit(w, 1);
    for (let i = 0; i < 10; i++) w.wait();
    assert.deepEqual([w.g.phase, w.g.t.id, lost(w).length], ['turn', 'p0', 0]);
    w.straight(0);
    assert.deepEqual(lost(w), [1]);
    w.wait();
    assert.equal(lost(w).length, 1, 'while the shot is flying');
    w.act({ done: 1 });
    turn(w);
    assert.deepEqual(lost(w), [1, 1]);
    assert.equal(w.g.t.id, 'p2', 'whoever gave up had a turn');
    assert.deepEqual(scores(w), [450, 0, 200]);
  }
  {
    // Shot before it came to that: the last of the others hasn't given up any more, they were hit
    const w = stage([[[300, 450]], [[600, 450]]]);
    quit(w, 1);
    w.straight(0);
    turn(w);
    assert.deepEqual([w.g.winners, lost(w)], [['p0'], [1]]);
  }
  {
    // Everybody: one after the other, so whoever was the last to do it has won
    const w = three();
    for (const i of [2, 0, 1]) quit(w, i);
    turn(w);
    assert.deepEqual([w.g.winners, lost(w)], [['p1'], [2, 0, 0, 0]]);
    assert(scores(w)[1] > scores(w)[0] && scores(w)[0] > scores(w)[2], scores(w).join());
  }
  {
    // Coffee is due at that moment: it comes, after the pieces have gone, and doesn't drain anybody meanwhile
    const w = three();
    w.g.at = 2;
    w.g.round = G._.calm(w.g);
    w.g.t.id = 'p2';
    G._.ahead(w.g);
    w.g.coffee.wait = ['p2'];
    quit(w, 0);
    assert.equal(w.g.phase, 'turn');
    w.act({ done: 1 }, 2);
    turn(w);
    const kinds = w.g.ink.map(x => x[0]);
    assert(kinds.indexOf('t') > kinds.lastIndexOf('x') && kinds.includes('x'), kinds.join());
    assert.equal(w.g.coffee.times, 1);
    assert.equal(w.g.t.id, 'p1');
  }
  {
    // Not before the battle or for a bot; and in a battle saved by older code it works too
    const w = world(2);
    for (; w.g.phase !== 'turn'; w.wait()) {
      assert.deepEqual(w.g.phase === 'setup' ? [] : ctl(w, 0), w.g.phase === 'look' ? ctl(w, 0) : []);
      if (w.g.phase === 'place') quit(w, 0);
    }
    assert.equal(lost(w).length, 0);
    w.ps[1].bot = true;
    assert.deepEqual(ctl(w, 1), []);
    delete w.g.quits;
    quit(w, 0);
    for (let i = 0; !w.g.winners; i++, w.wait()) assert(i < 400); // it may be the other's turn
    assert.deepEqual(w.g.winners, ['p1']);
  }
  {
    // In a real room: nothing in a pause, and no button with the child lock
    const { open } = require('./pretend-room'),
      r = open('QUIT'),
      [ann, bob] = ['Ann', 'Bob'].map(name => r.join(name)),
      button = c => english(c.view).ctl.find(b => b.own);
    ann.say({ t: 'start', game: 'battle' });
    for (let i = 0; !(r.g() && r.g().phase === 'turn'); i++) {
      assert(i < 3000, 'no turn');
      if (r.g() && r.g().phase === 'setup') ann.act({ go: 1 });
      r.wait();
    }
    assert(button(ann).confirm && button(bob).confirm);
    ann.say({ t: 'pause' });
    assert(button(bob).off && !button(bob).confirm);
    bob.act({ quit: 1 });
    ann.say({ t: 'pause' });
    assert(button(bob).confirm, 'it got through in a pause');
    bob.say({ t: 'little', on: true });
    r.wait();
    assert(!button(bob) && button(ann));
    bob.say({ t: 'little', on: false });
    bob.act({ quit: 1 });
    for (let i = 0; !r.g().winners; i++) {
      assert(i < 400);
      r.wait();
    }
    assert.deepEqual(r.g().winners, [ann.me.id]);
  }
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
// ---- "if gameplay goes P1 > P2 > P3, then the initial placement of pieces on the map goes P3 > P2 > P1"
{
  const until = (w, phase) => { while (w.g.phase !== phase) w.wait(); }, // prettier-ignore
    put = w => {
      const [id] = w.g.turns,
        { sheet } = G.phone(w.c, w.c.byId(id));
      const no = G.action(w.c, w.c.byId(id), { k: w.g.n, at: [100 + Math.random() * 1400, 100 + Math.random() * 700] });
      return no ? put(w) : { id, ...sheet, next: sheet.who[sheet.next] && w.ps[sheet.next].id };
    },
    all = w => {
      const list = [];
      while (w.g.phase === 'place') list.push(put(w));
      return list;
    },
    come = (w, id) => {
      const p = { id, name: id, color: '#445566', icon: 'cat', score: 0 };
      if (!w.ps.some(q => q.id === id)) w.ps.push(p);
      if (!w.g.ids.includes(id)) w.g.ids.push(id);
      G.join(w.c, w.c.byId(id));
    };
  for (const placing of ['base', 'each']) {
    const w = world(4, { placing, reverse: true });
    until(w, 'place');
    const { order } = w.g,
      list = all(w);
    assert.deepEqual(list.slice(0, 4).map(x => x.id), order.slice().reverse()); // prettier-ignore
    // Everybody's screens know who comes next, and what it means for the first and the last
    assert(list.every(x => x.back));
    assert.deepEqual(list.map(x => x.next), [...list.slice(1).map(x => x.id), undefined]); // prettier-ignore
    assert.deepEqual(list.map(x => x.end), list.map((x, i) => (i ? (i === list.length - 1 ? 2 : 0) : 1))); // prettier-ignore
    assert(order.every(id => men(w.g, id).length === 3));
    until(w, 'turn');
    assert.equal(w.g.t.id, order[0]);

    // One who comes meanwhile plays last, so they're next. One who goes and comes back keeps their turn, and has one.
    const late = world(3, { placing, reverse: true });
    until(late, 'place');
    const now = late.g.turns[0];
    put(late);
    const [second] = late.g.turns;
    come(late, 'p9');
    assert.deepEqual([late.g.turns[0], late.g.turns[1], late.g.order.at(-1)], [second, 'p9', 'p9']);
    G.leave(late.c, late.c.byId(now));
    assert(!late.g.turns.includes(now));
    come(late, now);
    assert.equal(late.g.order.filter(id => id === now).length, 1);
    assert.equal(late.g.turns[0], second);
    all(late);
    assert(
      late.g.order.every(id => men(late.g, id).length === 3),
      placing
    );

    // Whoever is placing leaves: the next one's turn
    const gone = world(3, { placing, reverse: true });
    until(gone, 'place');
    const [a, b] = gone.g.turns;
    gone.ps.find(p => p.id === a).off = true;
    G.leave(gone.c, gone.c.byId(a));
    assert.equal(gone.g.turns[0], b);

    // A battle that was put to sleep by older code while people were placing goes on as it was.
    const old = world(3, { placing, reverse: true });
    until(old, 'place');
    const turns = (old.g.turns = old.g.turns.slice().reverse());
    delete old.g.back;
    come(old, 'p9');
    assert.deepEqual(old.g.turns.slice(0, turns.length), turns);
    const then = all(old);
    assert(then.every(x => !x.back && !x.end));
    assert(old.g.order.every(id => men(old.g, id).length === 3));
  }
  // And in the order of play: everybody still hears who's next, and nobody that whoever places first plays last
  for (const placing of ['base', 'each']) {
    const w = world(3, { placing, reverse: false });
    until(w, 'place');
    come(w, 'p9'); // comes last
    const { order } = w.g,
      list = all(w);
    assert.deepEqual(list.slice(0, 3).map(x => x.id), order.slice(0, 3)); // prettier-ignore
    assert.equal(list.at(-1).id, 'p9');
    assert(list.every(x => !x.back && !x.end));
    assert.deepEqual(list.map(x => x.next), [...list.slice(1).map(x => x.id), undefined]); // prettier-ignore
    assert(order.every(id => men(w.g, id).length === 3));
  }
  // An army that comes in later: nobody is told that it plays last because it places first
  const w = world(2, { placing: 'base', reverse: true });
  until(w, 'turn');
  come(w, 'p9');
  for (let i = 0; w.g.phase !== 'place'; i++, w.wait()) assert(i < 900);
  const [x] = all(w);
  assert.deepEqual([x.id, x.back, x.end, x.next], ['p9', false, 0, undefined]);
}
// ---- everybody places at once, and nobody finds out where the others are before all of them are there
{
  const until = (w, phase) => { for (let i = 0; w.g.phase !== phase; i++, w.wait()) assert(i < 900, 'never ' + phase); }, // prettier-ignore
    begun = (n, opt = {}) => {
      const w = world(n, { placing: 'base', together: 'all', ...opt });
      until(w, 'place');
      return w;
    },
    send = (w, i, a) => { const no = G.action(w.c, w.ps[i], { k: w.g.n, ...a }); return no && english(no); }, // prettier-ignore
    hide = (w, i) => G.phone(w.c, w.ps[i]).sheet.hide,
    put = (w, i, ...spots) => {
      spots.forEach(at => assert(!send(w, i, { at })));
      assert(!send(w, i, { done: 1 }));
    },
    // Everything on the other screens
    others = (w, i) => JSON.stringify([G.tv(w.c), ...w.ps.filter((p, k) => k !== i).map(p => G.phone(w.c, p))]),
    army = (w, i) => men(w.g, w.ps[i].id).map(m => [m.x, m.y]),
    far = w => {
      const live = w.g.men.filter(m => m.s < 2);
      for (const a of live) for (const b of live) assert(a.w === b.w || dist(a.x, a.y, b.x, b.y) >= w.g.near, 'too close: ' + JSON.stringify([a, b, w.g.near])); // prettier-ignore
    };
  {
    const w = begun(3),
      { g } = w,
      { deadline } = g,
      before = others(w, 0);
    assert(!send(w, 0, { done: 1 }) && !g.spots.p0.done, 'done with nothing');
    // It can be changed until they're done, and no other screen gets a hint of it. Those only hear that they're done.
    assert(!send(w, 0, { at: [300, 300] }));
    const { men: first } = hide(w, 0);
    assert(first.length === 3 && first.every(p => dist(...p, 300, 300) < 260));
    assert(!send(w, 0, { at: [300, 700] }));
    assert.notDeepEqual(hide(w, 0).men, first);
    assert.equal(others(w, 0), before);
    assert.equal(g.ink.length, 0);
    // The first to be done is where they wanted to be
    put(w, 0);
    const mine = hide(w, 0).men;
    assert.equal(send(w, 0, { at: [1200, 200] }), undefined);
    assert.deepEqual(hide(w, 0).men, mine, 'changed after they were done');
    assert.deepEqual(G.tv(w.c).chips.map(x => x.done), [true, false, false]); // prettier-ignore
    assert.equal(others(w, 0).replaceAll('"done":true', '"done":false'), before);
    // The next one right there: nothing says so while they try, however often, only when they say they're done
    for (const at of [[300, 690], [320, 700], [300, 700]]) assert.equal(send(w, 1, { at }), undefined); // prettier-ignore
    const tried = hide(w, 1).men,
      alone = begun(1).g;
    assert.deepEqual(tried, mine, 'where it goes tells where somebody is');
    assert(alone.turns.length === 1 && !alone.spots, 'nobody to hide it from');
    const rest = others(w, 1);
    assert.equal(send(w, 1, { done: 1 }), undefined);
    assert.deepEqual([hide(w, 1).todo, hide(w, 1).no, hide(w, 1).on], [3, tried, true]);
    assert.equal(others(w, 1), rest, 'others hear about it');
    assert(g.deadline === deadline);
    // Once. If they insist they're done like everybody else, and hear nothing more.
    put(w, 1, [300, 700]);
    assert.deepEqual([hide(w, 1).on, hide(w, 1).men], [false, tried]);
    assert.equal(g.phase, 'place');
    put(w, 2, [1200, 300]);
    w.wait();
    // Then all of it at once, the later one as near as there's room
    assert.equal(g.phase, 'look');
    assert(!g.spots && g.men.length === 9);
    assert.deepEqual(army(w, 0), mine);
    assert.notDeepEqual(army(w, 1), tried);
    assert(
      army(w, 1).every(p => dist(...p, 300, 700) < 260 + 2.5 * g.near),
      JSON.stringify(army(w, 1))
    );
    far(w);
    assert.deepEqual(w.ps.map(p => G.phone(w.c, p).sheet.moved), [false, true, false]); // prettier-ignore
    until(w, 'turn');
    assert(!G.phone(w.c, w.ps[1]).sheet.moved);
  }
  {
    // Time runs out: who was done stays, who had only tapped moves away from them, and who did nothing is somewhere
    const w = begun(4),
      { g } = w;
    assert(!send(w, 0, { at: [700, 450] }));
    w.wait();
    assert(!send(w, 1, { at: [700, 450] }));
    w.wait();
    put(w, 2, [720, 450]);
    const [, , c] = [0, 1, 2].map(i => hide(w, i).men);
    until(w, 'look');
    assert.deepEqual(army(w, 2), c);
    assert(w.ps.every((p, i) => army(w, i).length === 3));
    assert.deepEqual([...g.moved].sort(), ['p0', 'p1']);
    assert.deepEqual(g.idle, { p3: 1 });
    far(w);
  }
  {
    // Whoever has to pick again just before the end has time for that
    const w = begun(2),
      { g } = w;
    put(w, 0, [700, 450]);
    assert(!send(w, 1, { at: [700, 450] }));
    while (g.deadline - w.now > 1000) w.wait();
    send(w, 1, { done: 1 });
    assert(g.deadline - w.now > 9000);
  }
  {
    // Each piece: a tap for each, then a tap moves the nearest one, and one can be dragged
    const w = begun(2, { placing: 'each' }),
      { g } = w;
    for (const at of [[300, 200], [300, 450], [300, 700]]) assert(!send(w, 0, { at })); // prettier-ignore
    assert(!send(w, 0, { at: [400, 700] }));
    assert(!send(w, 0, { at: [500, 200], i: 1 }));
    assert.deepEqual(hide(w, 0).men, [[300, 200], [500, 200], [400, 700]]); // prettier-ignore
    assert.equal(send(w, 0, { at: [500, 200], i: 0 }), 'Not enough room there');
    assert(!send(w, 0, { at: [310, 200], i: 0 }), 'onto where it was itself');
    put(w, 0);
    // Only those that are too close are taken back, and the others can't be moved any more: or each round would tell about all of them
    for (const at of [[1200, 200], [410, 700], [1200, 700]]) assert(!send(w, 1, { at })); // prettier-ignore
    send(w, 1, { done: 1 });
    assert.deepEqual(hide(w, 1).men, [[1200, 200], [1200, 700]]); // prettier-ignore
    assert.deepEqual([hide(w, 1).no, hide(w, 1).todo, hide(w, 1).kept], [[[410, 700]], 1, 2]);
    assert(!send(w, 1, { at: [1000, 450], i: 0 })); // a new one
    assert(!send(w, 1, { at: [1100, 300] })); // and that one is moved, as it's the only one that can be
    assert.deepEqual(hide(w, 1).men.slice(0, 2), [[1200, 200], [1200, 700]]); // prettier-ignore
    assert(!send(w, 1, { at: [420, 690] }));
    put(w, 1);
    w.wait();
    assert.deepEqual(army(w, 1).slice(0, 2), [[1200, 200], [1200, 700]]); // prettier-ignore
    assert(g.moved.join() === 'p1' && dist(...army(w, 1)[2], 420, 690) < g.near + 40, 'the smallest shift');
    far(w);
  }
  {
    // People come and go. A phone that's off isn't waited for, but what it tapped counts.
    const w = begun(4),
      { g } = w,
      cy = { id: 'p9', name: 'Cy', color: '#445566', icon: 'cat', score: 0 };
    put(w, 0, [700, 450]);
    assert(!send(w, 1, { at: [1200, 200] }));
    const tapped = hide(w, 1).men;
    w.ps[1].off = true;
    while (g.deadline - w.now > 1000) w.wait();
    w.ps.push(cy);
    g.ids.push('p9');
    G.join(w.c, cy);
    assert(g.deadline - w.now > 9000 && g.order.at(-1) === 'p9');
    const gone = w.ps[0];
    G.leave(w.c, gone);
    put(w, 2, [700, 450]); // free again
    assert(!hide(w, 2).on);
    G.leave(w.c, w.ps[3]);
    gone.off = w.ps[3].off = true;
    // Put to sleep and woken up
    w.g = w.S.g = JSON.parse(JSON.stringify(g));
    put(w, 4, [300, 200]);
    w.wait();
    assert.equal(w.g.phase, 'look');
    assert.deepEqual(army(w, 1), tapped);
    assert.deepEqual(
      [0, 1, 2, 3, 4].map(i => army(w, i).length),
      [0, 3, 3, 0, 3]
    );
    until(w, 'turn');
  }
  {
    // Two who bring an army later: they see who's there, and can't go too close to them, but not each other
    const w = begun(2),
      { g } = w,
      late = ['p8', 'p9'].map(id => ({ id, name: id, color: '#445566', icon: 'cat', score: 0 }));
    put(w, 0, [300, 450]);
    put(w, 1, [1200, 450]);
    until(w, 'turn');
    late.forEach(p => {
      w.ps.push(p);
      g.ids.push(p.id);
      G.join(w.c, p);
    });
    until(w, 'place');
    assert.deepEqual(Object.keys(g.spots), ['p8', 'p9']);
    assert(!G.tv(w.c).chips.some(x => x.off));
    assert(!send(w, 2, { at: [300, 450] }));
    assert(hide(w, 2).men.every(p => army(w, 0).every(q => dist(...p, ...q) >= g.near)));
    put(w, 2);
    w.wait(30000);
    assert.deepEqual(
      [2, 3].map(i => army(w, i).length),
      [g.size, g.size]
    );
    far(w);
    until(w, 'turn');
  }
  {
    // A battle that was put to sleep before there was this goes on one after the other
    const w = world(3, { placing: 'base' });
    until(w, 'place');
    assert(w.g.turns.length === 3 && !w.g.spots && G.phone(w.c, w.ps[0]).sheet.hide === undefined);
  }
  // What a room has chosen stays; only the others get the new defaults
  const { decide } = require('../games/options'),
    { games } = require('../games'),
    of = chosen => decide({ games, S: { chosen: { battle: chosen } }, settings: {}, players: [], g: {} }, 'battle').options; // prettier-ignore
  assert.deepEqual([of({}).opening, of({}).together], ['full', 'all']);
  assert.deepEqual([of({ opening: 'half' }).opening, of({ together: 'turns' }).together], ['half', 'turns']);
  assert.equal(G.rules.filter(r => r.pic === 'army' && r.when(of({}))).length, 1);
}
// ---- paper sizes: the sheet is the same to the game, and what's on it is larger or smaller. A crowd finds a place on the smallest too.
{
  const at = [[[300, 450]], [[1100, 450]]], // prettier-ignore
    far = {};
  for (const size of ['small', 'medium', 'large']) {
    const w = stage(at),
      { g } = w;
    g.opt.size = size;
    const d = G._.dims(g),
      z = G.phone(w.c, w.ps[0]).paper,
      tv = G.tv(w.c).paper;
    assert.deepEqual([z.r, z.dash, z.shot, z.w, z.h], [d.R, d.DASH, d.SHOT, W, H]);
    assert.deepEqual([tv.r, tv.dash], [d.R, d.DASH]);
    w.act({ dash: { m: 0, a: 0, v: 1 } });
    const step = g.men[0].x - 300;
    assert(Math.abs(step - d.DASH) < d.DASH * 0.2, size + ': a step of ' + step);
    w.act({ fire: { m: 0, a: Math.PI / 2, v: FLICK[1] } });
    const shot = paper.lengthOf(g.ink.findLast(x => x[0] === 's').slice(2));
    assert(shot <= d.SHOT[1] * 1.02);
    far[size] = d;
  }
  assert.deepEqual([far.medium.R, far.medium.DASH, far.medium.SHOT], [R, DASH, SHOT]);
  for (const k of ['R', 'DASH']) assert(far.small[k] > far.medium[k] * 1.2 && far.large[k] < far.medium[k] * 0.8);
  // Two steps past a piece, or right through it: that depends on how large it is here
  for (const [size, hit] of [
    ['small', 1],
    ['large', 0],
  ]) {
    // prettier-ignore
    const w = stage([[[300, 450]], [[500, 450 + 33]]]); // prettier-ignore
    Object.assign(w.g.opt, { size });
    w.straight(0, FLICK[1]);
    assert.equal(+(w.g.men[1].s > 0), hit, size);
  }
  for (const [size, n, placing, together] of [
    ['small', 20, 'base', 'turns'],
    ['small', 20, 'base', 'all'],
    ['small', 8, 'base', 'all'],
    ['small', 9, 'each', 'turns'],
    ['small', 9, 'each', 'all'],
    ['large', 5, 'base', 'all'],
  ]) {
    // prettier-ignore
    const { g } = battle(n, { size, placing, together, shapes: '2', pieces: '5' }),
      placed = g.ink.filter(x => x[0] === 'c'),
      { R } = G._.dims(g);
    assert.equal(placed.length, n * g.size, 'not everybody has a place on ' + size);
    for (const a of placed) for (const b of placed) assert(a === b || dist(a[3], a[4], b[3], b[4]) > 2 * R, 'on top of each other'); // prettier-ignore
    assert(g.winners.length);
  }
}

// ---- whole battles: the last army standing has the most points, everything is plain data, and it stays small
for (const [n, opt] of [
  [2, {}],
  [3, { shapes: '2' }],
  [4, { pieces: '5', together: 'all' }],
  [8, { placing: 'base', together: 'all' }],
  [12, { together: 'all' }],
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
// ---- in a real room: the host pauses, everybody leaves, and the server starts again. None of that costs health.
{
  const { open } = require('./pretend-room');
  let r = open('PAWS'),
    [ann, bob] = ['Ann', 'Bob'].map(name => r.join(name));
  ann.say({ t: 'start', game: 'battle' });
  for (let i = 0; !(r.g() && r.g().phase === 'turn' && r.g().round > 1); i++) {
    assert(i < 3000, 'no second round');
    if (r.g() && r.g().phase === 'setup') ann.act({ go: 1 });
    r.wait();
  }
  const again = change => {
      const S = r.state(),
        ids = [ann, bob].map(x => x.me);
      if (change) change(S.g);
      r.save(S);
      r = open('PAWS');
      [ann, bob] = ids.map((me, i) => r.join(['Ann', 'Bob'][i], { me }));
    },
    left = () => {
      const { health } = ann.view.sheet,
        { now } = ann.got.filter(m => m.t === 'view').at(-1);
      return { ...health, now, h: health.men[0][1] };
    };
  again(g => {
    const m = g.men.find(m => g.who[m.w] !== g.t.id);
    g.coffee.stains = [['c', m.x, m.y, 60, 1]];
    g.men.forEach(q => q !== m && q.s < 2 && dist(q.x, q.y, m.x, m.y) < 90 && (q.s = 2));
    g.flow = null;
    g.deadline += 1e6;
  });
  r.wait();
  const wet = () => r.g().men.find(m => m.wet && m.s < 2);
  r.wait(1000);
  assert(wet() && left().at > 0);
  ann.say({ t: 'pause' });
  const { at } = left();
  for (let i = 0; i < 100; i++) r.wait(1000);
  assert(wet(), 'gone in a pause');
  ann.say({ t: 'pause' });
  assert.equal(left().at, at + 100000, 'the screens count the pause');
  r.wait(500);
  assert(wet());
  // Everybody's gone for the night, and so is the server
  [ann, bob].forEach(x => x.leave());
  for (let i = 0; i < 100; i++) r.wait();
  assert(r.state().asleep);
  r.wait(3600000);
  assert(wet(), 'gone while nobody was here');
  again();
  r.wait();
  assert(wet(), 'gone with a restart');
  // Still the same turn: the host skips it, and none of those pauses count after all
  const { n } = r.g();
  ann.say({ t: 'skip' });
  r.wait();
  assert(r.g().n > n && wet(), 'gone when the host skipped ahead');
  for (let i = 0; wet(); i++) {
    assert(i < 60, 'it lives forever');
    r.wait();
  }
}
