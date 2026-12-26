// Scoring and fairness: equal turns, never twice running, correct points, silent subject scores nobody.
const { games } = require('../games'),
  G = games.mindreader,
  assert = require('assert'),
  QS = require('../games/mindreader-questions');
for (const n of [2, 3, 4, 5, 6, 9])
  for (let rep = 0; rep < 30; rep++) {
    let now = 0,
      over = false;
    const ps = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'N' + i, color: '#000', score: 0 })),
      g = { ids: ps.map(p => p.id), phase: 'intro', deadline: 0 };
    const c = {
      S: { used: {} },
      g,
      get now() {
        return now;
      },
      speed: 1,
      players: ps,
      isOn: () => true,
      byId: id => ps.find(p => p.id === id),
      finish: () => {
        over = true;
      },
    };
    G.start(c);
    const turns = {};
    let last,
      done = 0;
    while (!over) {
      now += 100000;
      G.tick(c);
      if (g.phase === 'choose') {
        const by = ps.find(p => p.id !== g.about),
          want = g.cats[1];
        G.action(c, by, { q: g.n, pick: 2 });
        assert.equal(g.choice, null, 'only the subject picks');
        G.action(c, c.byId(g.about), { q: g.n, pick: 1 });
        assert(g.cats.length === 3 && !g.cats.includes(g.cat));
        G.tick(c);
        assert.equal(g.cat, want);
        assert(QS.find(q => q.q.replace(/\{P\}/g, c.byId(g.about).name) === g.q).cat === want);
      }
      if (g.phase !== 'ask' || g.n === done) continue;
      done = g.n;
      assert.notEqual(g.about, last, 'twice in a row');
      last = g.about;
      turns[g.about] = (turns[g.about] || 0) + 1;
      assert(!(g.q + g.opts).includes('{P}'));
      const before = ps.map(p => p.score),
        quiet = done % 4 === 0;
      ps.forEach((p, i) => {
        if (!(quiet && p.id === g.about)) G.action(c, p, { q: g.n, pick: p.id === g.about ? 2 : i % 2 ? 2 : 1 });
      });
      const right = ps.filter((p, i) => p.id !== g.about && i % 2).length;
      now += 100000;
      G.tick(c);
      assert.equal(g.phase, 'reveal');
      ps.forEach((p, i) =>
        assert.equal(p.score - before[i], quiet ? 0 : p.id === g.about ? 500 * right : i % 2 ? 1000 : 0)
      );
    }
    assert.equal(new Set(Object.values(turns)).size, 1, 'uneven turns');
    assert.equal(Object.keys(turns).length, n);
    if (!rep) console.log(n + ' players: ' + done + ' questions');
  }
const n = {};
QS.forEach(q => {
  n[q.cat] = (n[q.cat] || 0) + 1;
  assert(q.q && q.opts.length === 4, q.q);
});
console.log(QS.length, JSON.stringify(n));
assert(Object.values(n).every(x => x >= 9));
console.log('PASS');
