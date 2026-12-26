// Brain Freeze and Odd One Out in a room with two languages. The translations are made up. (Mind Reader: mindreader.js)
const { assert } = require('./helpers'),
  { games } = require('../games'),
  say = require('../games/say');
const { tl } = say.words,
  real = tl.pools,
  ps = ['Ann', 'Bob', 'Cy', 'Dee'].map((name, i) => ({ id: name, name, prefs: { lang: i % 2 ? 'tl' : 'en' } }));
tl.ui = {}; // only the questions matter here, so everything around them stays in English
// Ann reads English, Bob Taglish. tvLang: the TV's.
function room(game, state, tvLang = 'en') {
  const G = games[game],
    g = { ids: ps.map(p => p.id), votes: {}, gain: {}, ...state },
    settings = { tvLang },
    c = { g, now: 1, speed: 1, players: ps, here: ps, host: ps[0], settings, isOn: () => true };
  c.byId = id => ps.find(p => p.id === id);
  ps.forEach(p => (p.score = 0));
  return {
    g,
    c,
    tick: () => G.tick(c),
    act: (i, a) => G.action(c, ps[i], a),
    showing: () => G.showing(c),
    tv: lang => say.render(lang, G.tv(c)),
    phone: (i, lang = ps[i].prefs.lang) => say.render(lang, G.phone(c, ps[i])),
  };
}
const labels = v => v.options.map(o => o.label || o.text);

// ---- Brain Freeze
{
  const [item, bare] = require('../games/trivia-questions'),
    theirs = { q: 'Tanong', a: 'Tama', wrong: ['Mali 1', 'Mali 2', 'Mali 3'] };
  tl.pools = { ...real, trivia: { [item.q]: theirs } };
  const ask = ({ q, a, wrong }) => ({
    n: 1,
    cat: 'Food',
    phase: 'ask',
    item: q,
    q,
    opts: [wrong[1], a, wrong[0], wrong[2]],
    right: 1,
    deadline: 9e9,
  });
  const r = room('trivia', ask(item)),
    inTaglish = ['Mali 2', 'Tama', 'Mali 1', 'Mali 3'];
  for (const [lang, q, options] of [
    ['en', item.q, r.g.opts],
    ['tl', theirs.q, inTaglish],
  ])
    for (const v of [r.tv(lang), r.phone(0, lang)]) assert.deepEqual([v.title, labels(v)], [q, options]);
  assert.deepEqual(r.showing(), [item.q], 'what counts as seen is the English');
  const press = (i, label) => {
    const o = r.phone(i).options.find(o => o.label === label);
    r.act(i, { pick: o.pick, q: o.q });
  };
  press(0, item.a);
  press(1, 'Tama');
  press(2, item.wrong[0]);
  press(3, 'Mali 1');
  r.tick();
  assert.equal(r.g.phase, 'reveal');
  assert(r.g.gain.Ann > 0 && r.g.gain.Ann === r.g.gain.Bob, 'the same button, the same points');
  assert(!r.g.gain.Cy && !r.g.gain.Dee);
  assert.deepEqual([r.phone(0).note, r.phone(1).note], ['Answer: ' + item.a, 'Answer: Tama']);
  assert.deepEqual(r.showing(), [item.q]);
  // No translation: English, all of it.
  const plain = room('trivia', ask(bare));
  for (const v of [plain.tv('tl'), plain.phone(1)]) assert.deepEqual([v.title, labels(v)], [bare.q, plain.g.opts]);
}

// ---- Odd One Out
{
  const [pair, bare] = require('../games/oddone-questions'),
    theirs = ['Unang tanong?', 'Ikalawang tanong?'];
  tl.pools = { ...real, oddone: { [pair[0]]: theirs } };
  // The odd one is Bob or somebody else, and gets the second of the two.
  const start = ([real, fake], odd = 'Bob', tvLang, more) =>
    room(
      'oddone',
      { n: 1, item: real, real, fake, odd, ans: {}, past: [], phase: 'write', deadline: 9e9, ...more },
      tvLang
    );
  let r = start(pair);
  assert.deepEqual([r.phone(0).title, r.phone(1).title, r.phone(3).title], [pair[0], theirs[1], theirs[0]]);
  assert.deepEqual(r.showing(), [pair[0]], 'both stand for the same pair');
  ps.forEach((p, i) => r.act(i, { key: 'odd1' + p.id, text: 'Sagot ' + i }));
  r.tick();
  assert.equal(r.g.phase, 'vote');
  assert.deepEqual([r.tv('en').title, r.tv('tl').title], [pair[0], theirs[0]]);
  assert.deepEqual(labels(r.tv('tl')), ['Sagot 0', 'Sagot 1', 'Sagot 2', 'Sagot 3'], 'as typed');

  // Voting: your question is in the TV's language, whatever your phone's is, or it couldn't be compared.
  const asked = (r, i) => /^You were asked: (.*) Compare that with the TV!$/.exec(r.phone(i).note)[1];
  for (const [tvLang, questions] of [
    ['en', pair],
    ['tl', theirs],
  ]) {
    const v = start(pair, 'Bob', tvLang, { phase: 'vote' });
    for (const [i] of ps.entries()) assert.equal(asked(v, i), questions[i === 1 ? 1 : 0]);
    assert.equal(asked(v, 0), v.tv(tvLang).title);
    // Nothing else tells the odd one from Dee, who reads the same language.
    const look = i => ({
      ...v.phone(i),
      note: v.phone(i).note.replace(asked(v, i), ''),
      options: v.phone(i).options.length,
    });
    assert.deepEqual(look(1), look(3));
  }
  const bots = start(pair, 'Bob', 'tl', { phase: 'vote' });
  ps[0].bot = true;
  assert.equal(asked(bots, 0), pair[0], 'a bot sees the TV in English');
  delete ps[0].bot;

  // The same vote from either language. Everybody but Bob finds him.
  for (const i of [0, 2, 3]) r.act(i, { q: 1, pick: r.phone(i).options.find(o => o.label === 'Bob').pick });
  r.act(1, { q: 1, pick: 0 });
  r.tick();
  assert.equal(r.g.phase, 'reveal');
  assert.deepEqual(
    ps.map(p => p.score),
    [500, 0, 500, 500]
  );
  assert.equal(r.tv('en').options[1].by, 'Bob was asked: ' + pair[1]);
  assert(r.tv('tl').options[1].by.includes(theirs[1]));

  // No translation: English everywhere.
  r = start(bare, 'Bob', 'tl', { phase: 'vote' });
  assert.deepEqual([r.tv('tl').title, asked(r, 1), asked(r, 3)], [bare[0], bare[1], bare[0]]);
}
tl.pools = real;
console.log('PASS');
