// Scoring and fairness: equal turns, never twice running, correct points, silent subject scores nobody.
const { games } = require('../games'),
  G = games.mindreader,
  assert = require('assert'),
  { english } = require('./helpers'),
  { fakeGame } = require('./fake'),
  say = require('../games/say'),
  QS = require('../games/mindreader-questions');
for (const n of [2, 3, 4, 5, 6, 9])
  for (let rep = 0; rep < 30; rep++) {
    const w = fakeGame({ n, game: 'mindreader' }),
      { all: ps, c, g } = w;
    G.start(c);
    const turns = {};
    let last,
      cat,
      done = 0;
    while (!w.over) {
      w.now += 100000;
      G.tick(c);
      if (g.phase !== 'ask' || g.n === done) continue;
      done = g.n;
      assert.notEqual(g.cat, cat, 'the same category twice in a row');
      ({ cat } = g);
      assert.notEqual(g.about, last, 'twice in a row');
      last = g.about;
      turns[g.about] = (turns[g.about] || 0) + 1;
      assert(!JSON.stringify(english([G.tv(c), ps.map(p => G.phone(c, p))])).includes('{P}'));
      const before = ps.map(p => p.score),
        quiet = done % 4 === 0;
      ps.forEach((p, i) => {
        if (!(quiet && p.id === g.about)) G.action(c, p, { q: g.n, pick: p.id === g.about ? 0 : i % 2 ? 0 : 1 });
      });
      const right = ps.filter((p, i) => p.id !== g.about && i % 2).length,
        worth = 250 * g.opts.length; // questions with people as answers have fewer when there are fewer people
      w.now += 100000;
      G.tick(c);
      assert.equal(g.phase, 'reveal');
      ps.forEach((p, i) =>
        assert.equal(p.score - before[i], quiet ? 0 : p.id === g.about ? (worth / 2) * right : i % 2 ? worth : 0)
      );
    }
    assert.equal(new Set(Object.values(turns)).size, 1, 'uneven turns');
    assert.equal(Object.keys(turns).length, n);
    if (!rep) console.log(n + ' players: ' + done + ' questions');
  }
// ---- choosing the categories before the game
{
  const all = [...new Set(QS.map(q => q.cat))];
  const start = (S, more = {}) => {
    const players = ['a', 'b', 'c'],
      w = fakeGame({ players, game: 'mindreader', S, over: false, finish: () => (c.over = true), ...more }),
      { all: ps, c } = w;
    G.start(c);
    c.tap = (i, a) => english(G.action(c, ps[i], a));
    c.next = () => {
      w.now += 1e6;
      G.tick(c);
    };
    return c;
  };
  const S = { used: {} },
    one = start(S);
  assert.equal(one.g.phase, 'setup');
  const [pick] = english(G.phone(one, one.players[0])).picks;
  assert(
    pick.type === 'many' && pick.options.length === all.length && pick.options.every(o => o.on),
    'everything is on at first'
  );
  assert(!G.phone(one, one.players[1]).picks, 'only the lead chooses');
  one.tap(1, { set: 'cats', v: ['Food'] });
  one.tap(0, { set: 'cats', v: 'Food' });
  assert.deepEqual(one.g.opt.cats, all);
  for (let i = 1; i < all.length; i++) assert.equal(one.tap(0, { set: 'cats', v: all.slice(i) }), undefined);
  assert.equal(one.tap(0, { set: 'cats', v: [] }), 'Keep at least one');
  assert.equal(one.tap(0, { set: 'cats', v: ['Nonsense'] }), 'Keep at least one');
  one.tap(0, { go: 1 });
  assert.equal(one.g.phase, 'intro');
  // One category, with too few questions for the game: it repeats the oldest rather than stalling or going elsewhere.
  const few = QS.filter(q => q.cat === all.at(-1)).map(q => q.q);
  one.g.asked = few.slice(2).map(q => require('../seen').itemId(q));
  let asked = 0;
  while (!one.over) {
    one.next();
    if (one.g.phase !== 'ask') continue;
    asked++;
    assert(few.includes(one.g.q), 'a category nobody chose: ' + one.g.cat);
  }
  assert(asked >= 8);
  // The room remembers, and a category from an update is on.
  assert.deepEqual(start(S).g.opt.cats, [all.at(-1)]);
  S.chosen.mindreader.cats.not = ['Food', 'Gone'];
  assert.deepEqual(
    start(S).g.opt.cats,
    all.filter(c => c !== 'Food')
  );
  S.chosen.mindreader.cats.not = all;
  assert.deepEqual(start(S).g.opt.cats, all, 'nothing left');
  // Two take turns.
  S.chosen.mindreader.cats.not = all.slice(2);
  const two = start(S);
  let before;
  while (!two.over) {
    two.next();
    if (two.g.phase !== 'ask') continue;
    assert(all.slice(0, 2).includes(two.g.cat) && two.g.cat !== before);
    before = two.g.cat;
  }
  // Saved by older code while somebody was choosing: it asks something and goes on.
  const old = start({ used: {} });
  Object.assign(old.g, {
    phase: 'choose',
    n: 1,
    about: old.g.order[0],
    cats: all.slice(0, 3),
    choice: null,
    deadline: 9e9,
  });
  delete old.g.opt;
  english([G.tv(old), G.phone(old, old.players[0]), G.phone(old, old.players[1])]);
  G.tick(old);
  assert(old.g.phase === 'ask' && old.g.q && old.g.n === 1);
  while (!old.over) old.next();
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
    ps = ['Ann', 'Bob', 'Cy'].map(id => ({ id })),
    { items } = say.POOLS.mindreader;
  const round = state => {
    const g = { n: 1, order: ['Ann', 'Bob'], about: 'Ann', cat: 'Food', votes: {}, gain: {}, phase: 'ask', ...state },
      { c } = fakeGame({ players: ps, game: 'mindreader', g, now: 1 });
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
// ---- two, three or four answers: on both screens, with points for how hard it is to guess, and bots that can answer
for (const [many, right] of [
  [2, 500],
  [3, 750],
  [4, 1000],
]) {
  const item = {
      cat: 'Food',
      q: '{P} and pineapple on pizza',
      opts: ['Yes', 'No', 'Only the pineapple', 'On rice'].slice(0, many),
    },
    w = fakeGame({ players: ['a', 'b', 'c', 'd'], game: 'mindreader', S: { used: {} } }),
    { all: ps, c } = w,
    bot = require('../bots/brains/mindreader');
  say.POOLS.mindreader.items.set(item.q, item);
  Object.assign(c.g, { phase: 'ask', n: 1, order: ['a', 'b'], about: 'a', cat: 'Food', item: item.q, q: item.q, opts: item.opts, raw: true, votes: {}, gain: {} }); // prettier-ignore
  assert.equal(english(G.tv(c)).options.length, many);
  for (const p of ps) {
    const v = english(G.phone(c, p));
    assert.equal(v.options.length, many);
    for (let i = 0; i < 20; i++) assert(bot.answer({ v, me: p, skill: 0.6 }).a.pick < many);
  }
  G.action(c, ps[3], { q: 1, pick: many });
  assert(!('d' in c.g.votes), 'an answer that isn’t there');
  [1, 1, 1, 0].forEach((pick, i) => G.action(c, ps[i], { q: 1, pick }));
  w.now += 1e6;
  G.tick(c);
  assert.deepEqual(
    ps.map(p => p.score),
    [right, right, right, 0],
    many + ' answers'
  );
  const { note, options } = english(G.tv(c));
  assert(options[1].truth && options.length === many);
  assert(note.includes('+' + right.toLocaleString('en-US')), note);
  say.POOLS.mindreader.items.delete(item.q);
}
// ---- people as answers: {P}, {O} and {A}. See games/cast.js
{
  const cast = require('../games/cast'),
    room = (players, S = {}) => fakeGame({ players, game: 'mindreader', S: { used: {}, ...S } }),
    drawn = (c, q, opts, about = c.players[0]) => cast.draw(c, q, opts, about),
    ids = got => got.answers.map(a => Object.values(a.people).flat().map(p => p.id).join()); // prettier-ignore
  const O = ['{O}', '{O}', '{O}', '{O}'];
  // As many as there are, each once, and never the one it's about
  for (const [names, n] of [
    ['a b c d e f', 4],
    ['a b c d', 3],
    ['a b c', 2],
  ]) {
    const { c } = room(names.split(' '));
    for (let i = 0; i < 50; i++) {
      const got = ids(drawn(c, 'Not after {P}', O));
      assert(got.length === n && new Set(got).size === n && !got.includes('a'), got.join());
    }
  }
  const two = room(['a', 'b']).c,
    [ann] = two.players;
  assert(!cast.works(two, 'Not after {P}', O, ann), 'one answer is none');
  assert(cast.works(two, 'Not after {P}', ['{O}', '{O}', 'Nobody'], ann));
  assert.deepEqual(
    drawn(two, 'Not after {P}', ['{O}', '{O}', 'Nobody']).answers.map(a => a.text),
    ['{O}', 'Nobody'],
    'what can’t be filled falls away'
  );
  assert(!cast.works(two, '{P}, {O} and {O}', ['Yes', 'No'], ann), 'nobody for the question');
  assert(!cast.works(two, '{P} and {X}', ['Yes', 'No'], ann) && !cast.works(two, '{P}', ['{name}', 'Yes', 'No'], ann));
  assert(!cast.draw(two, '{P} and {o}', ['Yes', 'No'], ann));
  // {A} is the one it's about too, but not when they're in the question already
  const has = (q, opts) => {
    let n = 0;
    for (let i = 0; i < 60; i++) n += ids(drawn(room(['a', 'b', 'c', 'd', 'e']).c, q, opts)).includes('a');
    return n;
  };
  assert(has('Who snores?', ['{A}', '{A}']) > 5 && has('Who does {P} call?', ['{A}', '{A}']) === 0);
  assert(has('Who snores?', ['{O}', '{O}']) === 0 && has('Who snores?', ['{A}', '{A}', '{P} never']) === 0);
  // Whoever sits out or only watches is in the pot. A phone that's gone isn't
  const w = room(['a', 'b', 'c', 'd']);
  w.g.ids = ['a', 'b'];
  w.all[1].sit = true;
  w.away.add('d');
  assert.deepEqual(ids(drawn(w.c, '{P}', O)).sort(), ['b', 'c']);
  // The same number is the same person, and nobody else gets them
  for (let i = 0; i < 40; i++) {
    const { asked, answers } = drawn(room(['a', 'b', 'c', 'd']).c, '{P} and {O1}', ['Only {O1}', '{O}', '{O}', 'Yes']),
      o1 = asked.O1[0].id;
    assert(answers[0].people.O1[0].id === o1 && answers[1].people.O[0].id !== o1 && answers.length === 4);
  }
  // Two in one text, by their names now, and by the old one when somebody has left
  const v = room(['a', 'b', 'c']);
  const { asked } = drawn(v.c, '{P}, {O} or {O}?', ['Yes', 'No']);
  v.all.find(p => p.id === 'b').name = 'Bea';
  v.all.splice(2, 1);
  const names = cast.names(v.c, asked);
  assert.deepEqual(names.O.slice().sort(), ['Bea', 'c']);
  assert.equal(say.render('en', say('{P}, {O} or {O}?', { P: 'Ann', ...names })), 'Ann, ' + names.O.join(' or ') + '?');
  assert(cast.same('{P} {O} {O}', '{O} {P} {P} {O}') && !cast.same('{O} {O}', '{O}') && !cast.same('{O}', '{A}'));

  // Over an evening everybody is in it about equally often, also with people who come later
  const S = {},
    many = room(['a', 'b', 'c', 'd', 'e', 'f', 'g'], S),
    times = {};
  const evening = (c, n) => {
    for (let i = 0; i < n; i++)
      for (const id of ids(drawn(c, 'Not after {P}', O, c.players[i % c.players.length])))
        times[id] = (times[id] || 0) + 1;
  };
  evening(many.c, 70);
  let all = Object.values(times);
  assert(all.length === 7 && Math.max(...all) - Math.min(...all) <= 2, JSON.stringify(times));
  many.all.push({ ...many.all[0], id: 'new', name: 'New' });
  many.g.ids.push('new');
  for (const id in times) delete times[id];
  evening(many.c, 80);
  all = Object.values(times);
  assert(all.length === 8 && Math.max(...all) - Math.min(...all) <= 3, 'somebody new: ' + JSON.stringify(times));

  // In the game: the same names on every screen, with their icons, in every language
  const item = {
      cat: 'Habits & Quirks',
      q: 'Behind whom would {P} not queue?',
      opts: ['{O}', '{O}', 'Nobody, {P} runs'],
    },
    theirs = { q: 'Kanino ayaw pumila ni {P}?', opts: ['{O}', '{O}', 'Wala, tatakbo si {P}'] },
    { tl } = say.words,
    real = tl.pools;
  QS.push(item);
  say.POOLS.mindreader.items.set(item.q, item);
  tl.pools = { ...real, mindreader: { [item.q]: theirs } };
  const r = room(['Ann', 'Bob', 'Cy', 'Di']),
    { c, g } = r;
  G.start(c);
  g.opt = { cats: ['Habits & Quirks'] };
  g.phase = 'intro';
  g.asked = QS.filter(x => x !== item).map(x => require('../seen').itemId(x.q));
  r.now += 1e6;
  G.tick(c);
  assert.equal(g.q, item.q);
  JSON.parse(JSON.stringify(r.S)); // it's kept in a file
  const labels = v => v.options.map(o => o.label || o.text),
    screens = lang => [G.tv(c), ...c.players.map(p => G.phone(c, p))].map(v => say.render(lang, v)),
    english = screens('en').map(labels);
  assert(
    english.every(l => l.join() === english[0].join() && !/[{}]/.test(l.join())),
    english.join(' / ')
  );
  assert(screens('en')[0].options.filter(o => o.who).length === 2);
  assert.deepEqual(
    screens('tl').map(labels)[1],
    english[0].map(t => (/^Nobody/.test(t) ? 'Wala, tatakbo si ' + r.all.find(p => p.id === g.about).name : t))
  );
  // Somebody who's an answer leaves in the middle
  const gone = Object.values(g.opts.find(o => cast.isPerson(o.text)).people)[0][0].id;
  r.all.splice(
    r.all.findIndex(p => p.id === gone),
    1
  );
  assert.deepEqual(labels(screens('en')[0]), english[0]);
  c.players.forEach(p => G.action(c, p, { q: g.n, pick: 1 }));
  r.now += 1e6;
  G.tick(c);
  assert.equal(g.phase, 'reveal');
  assert.deepEqual(labels(screens('en')[0]), english[0]);
  // With nobody else it's not asked, whatever else was asked already
  const alone = room(['Ann', 'Bob']);
  G.start(alone.c);
  Object.assign(alone.g, { opt: g.opt, phase: 'intro', asked: g.asked.filter(x => x !== require('../seen').itemId(item.q)) }); // prettier-ignore
  item.opts = ['{O}', '{O}'];
  alone.now += 1e6;
  G.tick(alone.c);
  assert(alone.g.phase === 'ask' && alone.g.q !== item.q);
  QS.pop();
  say.POOLS.mindreader.items.delete(item.q);
  tl.pools = real;
}
// Comeback has them too, besides its own {P}: somebody who isn't writing, or Santa
{
  const PROMPTS = require('../games/comeback-prompts'),
    all = PROMPTS.splice(0),
    text = 'What {O} whispered to {P}',
    { c, g } = fakeGame({ players: ['Ann', 'Bob', 'Cy', 'Di'], game: 'comeback', S: { used: {} } });
  PROMPTS.push(text);
  g.round = 1;
  c.now = 1e6;
  games.comeback.start(c);
  games.comeback.tick(c);
  assert.equal(g.phase, 'write');
  for (const p of c.players) assert.match(english(games.comeback.phone(c, p)).title, /^What (Ann|Bob|Cy|Di) whispered to (Ann|Bob|Cy|Di)$/); // prettier-ignore
  for (const m of g.matches) assert(m.people.O[0].name !== m.who);
  PROMPTS.splice(0, 1, ...all);
}
const n = {};
QS.forEach(q => {
  n[q.cat] = (n[q.cat] || 0) + 1;
  assert(q.q && q.opts.length >= 2 && q.opts.length <= 4, q.q);
});
console.log(QS.length, JSON.stringify(n));
assert(Object.values(n).every(x => x >= 9));
console.log('PASS');
