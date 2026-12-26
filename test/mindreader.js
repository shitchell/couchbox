// Scoring and fairness: equal turns, never twice running, correct points, silent subject scores nobody.
const { games } = require('../games'),
  G = games.mindreader,
  assert = require('assert'),
  { english } = require('./helpers'),
  say = require('../games/say'),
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
      here: ps,
      settings: {},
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
        assert(QS.find(q => q.q === g.q).cat === want);
      }
      if (g.phase !== 'ask' || g.n === done) continue;
      done = g.n;
      assert.notEqual(g.about, last, 'twice in a row');
      last = g.about;
      turns[g.about] = (turns[g.about] || 0) + 1;
      assert(!JSON.stringify(english([G.tv(c), ps.map(p => G.phone(c, p))])).includes('{P}'));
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
// ---- the same round in English and in Taglish, with a made-up translation
{
  const { tl } = say.words,
    real = tl.pools,
    item = {
      q: '{P} finds a wallet. What now?',
      opts: ['Call {P}’s mom', 'Keep it', 'Hand it in', 'Look inside'],
    },
    theirs = {
      q: 'Nakapulot si {P} ng pitaka. Ano na?',
      opts: ['Tawagan ang nanay ni {P}', 'Itago', 'Isauli', 'Silipin'],
    },
    ps = ['Ann', 'Bob', 'Cy'].map(name => ({ id: name, name, color: '#000', score: 0 })),
    { items } = say.POOLS.mindreader;
  const round = state => {
    const g = { n: 1, order: ['Ann', 'Bob'], about: 'Ann', cat: 'Food', votes: {}, gain: {}, phase: 'ask', ...state },
      c = {
        g,
        now: 1,
        speed: 1,
        players: ps,
        here: ps,
        settings: {},
        isOn: () => true,
        byId: id => ps.find(p => p.id === id),
      };
    return { g, c, tv: lang => say.render(lang, G.tv(c)), phone: (lang, i) => say.render(lang, G.phone(c, ps[i])) };
  };
  const opts = [2, 0, 3, 1].map(i => item.opts[i]), // shuffled
    ann = t => t.replace('{P}', 'Ann'),
    inTagalog = opts.map(t => ann(theirs.opts[item.opts.indexOf(t)])),
    labels = v => v.options.map(o => o.label || o.text),
    whole = (r, lang, q, options) => {
      for (const v of [r.tv(lang), r.phone(lang, 0), r.phone(lang, 1)]) {
        assert.equal(v.title, q);
        assert.deepEqual(labels(v), options);
      }
    };
  items.set(item.q, item);
  tl.pools = { ...real, mindreader: { [item.q]: theirs } };
  const r = round({ item: item.q, q: item.q, opts, raw: true });
  whole(r, 'en', ann(item.q), opts.map(ann));
  whole(r, 'tl', ann(theirs.q), inTagalog);
  assert.deepEqual(G.showing(r.c), [item.q], 'what counts as seen is the English');
  // Ann presses "Itago" and Bob "Keep it": the same button.
  const pick = (lang, i, label) =>
    G.action(
      r.c,
      ps[i],
      r.phone(lang, i).options.find(o => o.label === label)
    );
  pick('tl', 0, 'Itago');
  pick('en', 1, 'Keep it');
  pick('tl', 2, 'Isauli');
  G.tick(r.c);
  assert.equal(r.g.phase, 'reveal');
  assert.deepEqual(
    ps.map(p => p.score),
    [500, 1000, 0]
  );
  for (const [lang, text] of [
    ['en', 'Keep it'],
    ['tl', 'Itago'],
  ])
    assert.equal(r.tv(lang).options.find(o => o.truth).text, text);

  // No translation: English, all of it.
  tl.pools = { ...real, mindreader: {} };
  whole(round({ item: item.q, q: item.q, opts, raw: true }), 'tl', ann(item.q), opts.map(ann));
  tl.pools = { ...real, mindreader: { [item.q]: theirs } };

  // Saved by older code, with the name filled in: in English, all of it, and it can be finished.
  const old = round({ item: item.q, q: ann(item.q), opts: opts.map(ann) });
  for (const lang of ['en', 'tl']) whole(old, lang, ann(item.q), opts.map(ann));
  ps.forEach((p, i) => G.action(old.c, p, old.phone('tl', i).options[1]));
  G.tick(old.c);
  assert.equal(old.g.phase, 'reveal');
  assert.equal(old.tv('tl').options[1].text, 'Call Ann’s mom');
  items.delete(item.q);
  tl.pools = real;
}
const n = {};
QS.forEach(q => {
  n[q.cat] = (n[q.cat] || 0) + 1;
  assert(q.q && q.opts.length === 4, q.q);
});
console.log(QS.length, JSON.stringify(n));
assert(Object.values(n).every(x => x >= 9));
console.log('PASS');
