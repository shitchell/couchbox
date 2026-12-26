// The games with typed answers, in two languages at once: our own texts are in everyone's language, what people typed is as typed.
const { assert } = require('./helpers'),
  say = require('../games/say'),
  [fib, doodle, telephone, comeback] = ['fib', 'doodle', 'telephone', 'comeback'].map(id => require('../games/' + id));
const FACTS = require('../games/fib-facts'),
  TITLES = require('../games/doodle-prompts'),
  PROMPTS = require('../games/comeback-prompts'),
  { tl } = say.words,
  real = tl.pools;
// Leaves only these in a pool, so we know what's asked.
const only = (list, ...items) => list.splice(0, list.length, ...items);
const fact = FACTS.find(f => f.alts.length && f.decoys.length === 3),
  bare = FACTS.find(f => f !== fact && f.decoys.length === 3),
  titles = TITLES.slice(0, 4),
  person = PROMPTS.find(x => x.includes('{P}')),
  up = s => s.toUpperCase(),
  both = v => ['en', 'tl'].map(lang => say.render(lang, v));
tl.ui = {}; // only the questions matter here, so everything around them stays in English
tl.pools = {
  ...real,
  fib: { [fact.q]: { q: 'Ang sagot ay ____', a: 'Totoo', alts: ['Talaga'], decoys: ['Una', 'Ikalawa', 'Ikatlo'] } },
  doodle: Object.fromEntries(titles.map((x, i) => [x, 'guhit ' + i])),
  comeback: { [person]: 'Ano ang sabi ni {P}?' },
};
only(TITLES, ...titles);
only(PROMPTS, person);

// A game with Ann, Bob and a bot. begin(): from the rules to the first thing to do.
function world(game, g = { phase: 'intro', deadline: 0, uid: 'u', ids: ['Ann', 'Bob', 'Bot Ada'] }) {
  const players = ['Ann', 'Bob', 'Bot Ada'].map(id => ({ id, name: id, score: 0, bot: /^Bot/.test(id) })),
    S = { used: {} };
  const w = { g, over: false };
  w.c = {
    S,
    g,
    players,
    here: players,
    settings: {},
    host: players[0],
    now: 1,
    speed: 1,
    isOn: () => true,
    byId: id => players.find(p => p.id === id),
    finish: () => (w.over = true),
  };
  [w.ann, w.bob, w.bot] = players;
  w.act = (p, a) => say.render('en', game.action(w.c, p, a));
  w.tick = () => {
    w.c.now += 200000;
    game.tick(w.c);
    w.c.g = w.g = JSON.parse(JSON.stringify(w.g)); // like a room that's saved and loaded
  };
  w.tv = () => both(game.tv(w.c));
  w.phone = p => both(game.phone(w.c, p));
  return w;
}
function asking(f) {
  only(FACTS, f);
  const w = world(fib);
  fib.start(w.c);
  w.tick();
  assert.equal(w.g.phase, 'lie');
  return w;
}
const options = w => {
  const [en, other] = w.tv().map(v => v.options.map(o => o.text));
  return Object.fromEntries(en.map((x, i) => [x, other[i]]));
};
const TRUE = /too close to the REAL/,
  TAKEN = /already wrote that/;

// One round, seen in both languages
{
  const w = asking(fact);
  assert.deepEqual(
    w.tv().map(v => v.title),
    [fact.q, 'Ang sagot ay ____']
  );
  assert.deepEqual(
    w.phone(w.ann).map(v => v.title),
    [fact.q, 'Ang sagot ay ____']
  );
  assert.equal(...w.phone(w.ann).map(v => v.input.key));
  // The truth, in any language and any of its ways, whoever types it
  for (const p of [w.ann, w.bob, w.bot])
    for (const x of [fact.a, ...fact.alts, 'Totoo', 'ang  TALAGA!']) assert.match(w.act(p, { text: x }), TRUE, x);
  assert.deepEqual(w.g.r.lies, {});
  assert.equal(w.act(w.ann, { text: 'sariling gawa' }), undefined);
  assert.match(w.act(w.bob, { text: 'Sariling gawa' }), TAKEN);
  w.tick();
  assert.deepEqual(fib.showing(w.c), [fact.q]);
  const seen = options(w),
    texts = { [fact.a]: 'Totoo', [fact.decoys[0]]: 'Una', [fact.decoys[1]]: 'Ikalawa', [fact.decoys[2]]: 'Ikatlo' };
  assert.equal(Object.keys(seen).length, 4);
  assert.equal(seen[up('sariling gawa')], up('sariling gawa'));
  assert.equal(seen[up(fact.a)], 'TOTOO');
  for (const x in seen)
    if (x !== 'SARILING GAWA')
      assert(
        Object.keys(texts).some(t => up(t) === x && up(texts[t]) === seen[x]),
        x
      );
  for (const p of [w.bob, w.ann])
    assert.deepEqual(
      w.phone(p).map(v => v.options.map(o => o.label)),
      w.tv().map(v => v.options.map(o => o.text))
    );
  w.act(w.bob, { pick: w.g.r.options.findIndex(o => o.truth) });
  w.tick();
  assert.equal(w.bob.score, 1000);
}

// A decoy that somebody typed, in either language, isn't added again
for (const typed of [fact.decoys[1], 'ikalawa'])
  for (let i = 0; i < 10; i++) {
    const w = asking(fact);
    w.act(w.ann, { text: typed });
    w.tick();
    const mine = w.g.r.options.filter(o => !o.by && !o.truth).map(o => o.text);
    assert.deepEqual(mine.sort(), [fact.decoys[0], fact.decoys[2]].sort(), typed);
    assert.equal(options(w)[up(typed)], up(typed), 'as typed');
  }

// A bot that uses one of our decoys looks like a decoy; a person who writes the same doesn't
for (const who of ['ann', 'bot']) {
  const w = asking(fact);
  assert.equal(w.act(w[who], { text: fact.decoys[0] }), undefined);
  w.tick();
  assert.equal(options(w)[up(fact.decoys[0])], who === 'bot' ? 'UNA' : up(fact.decoys[0]), who);
}
{
  const w = asking(fact);
  w.act(w.bot, { text: fact.decoys[0] });
  assert.match(w.act(w.ann, { text: 'una' }), TAKEN, 'the same on a Taglish screen');
}

// Without a translation: everything in English
{
  const w = asking(bare);
  assert.equal(...w.tv().map(v => v.title));
  w.act(w.ann, { text: 'my own' });
  w.tick();
  const seen = options(w);
  assert.equal(Object.keys(seen).length, 4);
  for (const x in seen) assert.equal(seen[x], x);
}

// Rounds saved by the code from before translations, in each phase
for (const phase of ['lie', 'vote', 'reveal']) {
  only(FACTS, fact);
  const lies = phase === 'lie' ? {} : { Ann: 'ann fib' },
    list = [{ text: 'ann fib', by: 'Ann' }, { text: fact.a, truth: true }, { text: fact.decoys[0] }],
    r = {
      ...{ key: fact.q, kicker: 'Fact 1 of 6', title: fact.q, truth: fact.a, alts: fact.alts, decoys: fact.decoys },
      ...{ mult: 1, lies, votes: phase === 'reveal' ? { Bob: 1 } : {}, options: phase === 'lie' ? null : list },
      ...(phase === 'reveal' ? { gain: { Bob: 1000 } } : {}),
    },
    w = world(fib, { ids: ['Ann', 'Bob', 'Bot Ada'], n: 1, phase, deadline: 0, uid: 'u', r });
  assert.deepEqual(...w.tv());
  assert.deepEqual(fib.showing(w.c), [fact.q]);
  if (phase === 'lie') {
    assert.match(w.act(w.ann, { text: fact.a }), TRUE);
    w.act(w.ann, { text: 'ann fib' });
    w.tick();
  }
  assert(options(w)['ANN FIB'] && options(w)[up(fact.a)]);
  if (phase !== 'reveal') {
    assert.equal(w.act(w.bob, { pick: w.g.r.options.findIndex(o => o.truth) }), undefined);
    w.tick();
    assert.equal(w.bob.score, 1000);
  }
  for (let i = 0; !w.over; i++) {
    assert(i < 50, 'never ends');
    for (const p of w.c.players) w.phone(p);
    w.tv();
    w.tick();
  }
  assert.equal(w.g.n, 6);
}

// Doodle Bluff: secret titles, and the others that join them
{
  const w = world(doodle);
  doodle.start(w.c);
  w.tick();
  const secret = { ...w.g.secret },
    theirs = x => 'guhit ' + titles.indexOf(x);
  assert.deepEqual(
    w.phone(w.ann).map(v => v.title),
    ['Draw: ' + secret.Ann, say.render('tl', say('Draw: {thing}', { thing: theirs(secret.Ann) }))]
  );
  w.act(w.ann, { drawing: [{ c: 0, p: [1, 1, 9, 9] }] });
  w.tick();
  assert.equal(w.g.r.artist, 'Ann');
  assert.match(w.act(w.bob, { text: secret.Ann }), TRUE);
  assert.match(w.act(w.bob, { text: theirs(secret.Ann) }), TRUE);
  w.act(w.bob, { text: 'bob made this' });
  w.tick();
  const seen = options(w);
  assert.equal(seen['BOB MADE THIS'], 'BOB MADE THIS');
  for (const x of titles) if (seen[up(x)]) assert.equal(seen[up(x)], up(theirs(x)));
  assert.equal(seen[up(secret.Ann)], up(theirs(secret.Ann)));
  const shown = doodle.showing(w.c, w.bob);
  assert(shown.includes(secret.Ann) && shown.every(x => titles.includes(x)), 'English, for who has seen what');
}

// Doodle Telephone: our idea when nobody typed one. A person who types the same words keeps them.
{
  const w = world(telephone);
  telephone.start(w.c);
  w.tick();
  const { idea } = w.g;
  w.act(w.ann, { key: w.phone(w.ann)[0].input.key, text: idea.Ann });
  w.tick();
  w.tick();
  w.tick();
  while (w.g.phase !== 'vote') w.tick();
  for (let i = 0; i < 3; i++) {
    const [first] = w.g.chains[w.g.i],
      [en, other] = w.tv().map(v => v.options.map(o => o.text));
    assert.equal(en[0], '“' + idea[first.by] + '”');
    assert.equal(other[0], first.by === 'Ann' ? en[0] : '“guhit ' + titles.indexOf(idea[first.by]) + '”');
    assert.deepEqual(telephone.showing(w.c, w.bob), [idea[first.by]]);
    do w.tick();
    while (!w.over && w.g.phase !== 'vote');
  }
  assert(w.over);
}

// Comeback: a prompt with a name in it, also in a room from before
{
  const w = world(comeback);
  comeback.start(w.c);
  w.tick();
  const [{ who, prompt }] = w.g.matches.filter(m => m.ids.includes('Ann')),
    [en, other] = w.phone(w.ann);
  assert.deepEqual([en.title, other.title], [person.replace('{P}', who), 'Ano ang sabi ni ' + who + '?']);
  assert.equal(en.title, prompt);
  assert.equal(en.input.key, 'cb1' + prompt);
  assert.equal(other.input.key, en.input.key);
  for (const m of w.g.matches) delete m.who;
  const old = w.phone(w.ann);
  assert.deepEqual([old[0].title, old[1].title, old[0].input.key], [prompt, prompt, en.input.key]);
  w.act(w.ann, { key: en.input.key, text: 'ha' });
  w.tick();
  assert.equal(w.g.phase, 'vote');
}
tl.pools = real;
console.log('PASS');
