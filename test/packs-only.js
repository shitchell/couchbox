// Packs with questions can be off, on, lots or only. What "only" does when a pack is small, when there are two, and what the host reads.
const { assert, english } = require('./helpers'),
  { open, parts } = require('./pretend-room'),
  { fakeGame } = require('./fake'),
  { itemId } = require('../seen'),
  { POOLS } = require('../games/pools'),
  labels = require('../games/labels');
const { options, items } = parts,
  { pick, topics, fromTopic } = items,
  PACKS = ['philippines', 'usa', 'christmas'],
  packsAre = more => ({ ...Object.fromEntries(PACKS.map(id => [id, true])), ...more }),
  bank = name => [require('../games/' + POOLS[name].file), POOLS[name].key];
const FROM = ['PH', 'US'];
// Somebody from both, so that no label is in the way. seen: {person: {item: minute}}
const at = (packs, { seen = {}, n = 1, from = FROM } = {}) =>
  fakeGame({
    players: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, prefs: { lang: 'en', from } })),
    settings: { places: 'mix', level: 'PG' },
    packs: packsAre(packs),
    memory: { of: id => seen[id] || {} },
  }).c;
const packsOf = (c, name, times) => {
  const [all, key] = bank(name);
  return Array.from({ length: times }, () => labels.packOf(key(pick(c, all, key))));
};

// ---- what it's called where
{
  const by = chosen => options.decide({ S: { chosen: { packs: { usa: chosen } } } }).packs.usa;
  assert.deepEqual(['off', 'on', 'lots', 'only', false, true, 'x', undefined].map(by), [false, true, 'lots', 'only', false, true, true, true]); // prettier-ignore
  // In the server's file: yes and no will do, and conditions see the same.
  const using = (file, S = {}) => {
    options._.use(file);
    const out = options.decide({ S });
    assert.deepEqual(parts.optionsCheck.problems(parts.games), []);
    options._.use({});
    return out;
  };
  assert.equal(using({ packs: { usa: { default: false } } }).packs.usa, false);
  assert.equal(using({ packs: { usa: { default: 'lots' } } }).packs.usa, 'lots');
  // What can never be is said, and what can isn't
  options._.use({
    rules: ['true', "'lots'", "'on'"].map(v => ({ when: 'packs.usa == ' + v, set: { 'room.horns': false } })),
  });
  assert.deepEqual(parts.optionsCheck.problems(parts.games).map(t => /packs\.usa is never .*/.exec(t)[0]), ['packs.usa is never "on"']); // prettier-ignore
  options._.use({});
  const rules = [
    { when: "packs.usa == 'only'", set: { 'room.horns': false } },
    { when: 'packs.usa', set: { 'packs.farm': true } },
    { when: '!packs.usa', set: { 'packs.christmas': 'only' } },
  ];
  const those = usa => {
    const { room, packs } = using({ rules }, { chosen: { packs: { usa } } });
    return [room.horns, packs.farm, packs.christmas === 'only'];
  };
  assert.deepEqual(['off', 'on', 'only'].map(those), [[true, false, true], [true, true, false], [false, true, false]]); // prettier-ignore
}

// ---- a room from when "Lots of them" was a switch of its own
{
  const r = open('POLD');
  r.join('Ann');
  r.wait();
  const S = r.state();
  S.chosen = {
    packs: { usa_lots: true, usa: true, philippines: false, philippines_lots: true, christmas_lots: false },
  };
  r.save(S);
  const again = open('POLD');
  again.join('Bob');
  again.wait();
  assert.deepEqual(again.state().chosen.packs, { usa: 'lots', philippines: false });
}

// ---- only
for (const name of Object.keys(POOLS)) {
  const [all, key] = bank(name),
    usa = all.filter(x => labels.packOf(key(x)) === 'usa'),
    count = usa.filter(x => labels.within(labels.of(key(x)), 'PG')).length;
  // In one game: all it has, once each, and then others, not the same ones again
  const got = packsOf(at({ usa: 'only' }), name, count + 20);
  assert(got.slice(0, count).every(p => p === 'usa'), name + ': ' + got.slice(0, count)); // prettier-ignore
  assert(!got.slice(count).includes('usa'), name + ' goes round and round');
  // Two of them share
  // (six drawings come from only one of them every 35th time, so all five times once in 50 million)
  const two = [1, 2, 3, 4, 5].flatMap(() => packsOf(at({ usa: 'only', christmas: 'only' }), name, count));
  assert(two.every(p => p === 'usa' || p === 'christmas') && new Set(two).size === 2, name + ': ' + two);
  // Also in the next game: they've seen those
  const seen = { p0: {} };
  for (const x of usa) seen.p0[itemId(key(x))] = 5;
  assert(!packsOf(at({ usa: 'only' }, { seen }), name, 20).includes('usa'), name + ' again');
  // One who knows the pack doesn't keep it from two others; two do.
  assert(packsOf(at({ usa: 'only' }, { seen, n: 3 }), name, 5).every(p => p === 'usa'));
  seen.p1 = seen.p0;
  assert(!packsOf(at({ usa: 'only' }, { seen, n: 3 }), name, 20).includes('usa'));
  // Nobody here is from there
  assert(!packsOf(at({ usa: 'only' }, { from: ['DE'] }), name, 10).includes('usa'), 'nobody would know');
}
{
  // Brain Freeze offers no category without one of theirs, and never gets stuck
  const [all, key] = bank('trivia'),
    c = at({ christmas: 'only' });
  for (let i = 0; i < 70; i++) {
    const cats = topics(c, all, key);
    assert(cats.length && (i >= 40 || cats.every(cat => all.some(x => x.cat === cat && labels.packOf(key(x)) === 'christmas'))), cats + ''); // prettier-ignore
    c.g.cat = cats[0];
    const q = fromTopic(c, all, cats[0], key);
    assert.equal(q.cat, cats[0]);
  }
  assert.equal(new Set(c.g.asked).size, 70);
}

// ---- what the host reads
{
  const r = open('PHOS'),
    [ann, bob] = [r.join('Ann'), r.join('Bob')],
    say = m => (ann.say(m), r.wait()),
    set = (id, value) => say({ t: 'set', id, value }),
    sub = id => english(ann.view.settings.room.find(o => o.id === 'packs.' + id).sub);
  bob.say({ t: 'prefer', id: 'from', value: FROM });
  say({ t: 'prefer', id: 'from', value: FROM });
  assert.match(sub('usa'), /^If you grew up there · \d+ questions$/);
  set('packs.usa', 'lots');
  assert.match(sub('usa'), /\nAbout every second question$/);
  set('packs.usa', 'only');
  assert.match(
    sub('usa'),
    /\nStill new here: Brain Freeze 4\d, Mind Reader \d+, Fib Factory 10, .*\. After that the usual ones$/
  );
  assert.match(sub('christmas'), /\nNot now, as USA is on “Only”$/);
  set('packs.christmas', 'off');
  assert.equal(r.state().chosen.packs.christmas, false, 'so it stays off if the pack has no questions any more');
  set('packs.christmas', 'only');
  assert.match(sub('christmas'), /\nStill new here/);
  // A game of it: nothing else comes, and the host reads that there's less left
  set('packs.christmas', 'on');
  const left = () => +/Brain Freeze (\d+)/.exec(sub('usa'))[1],
    before = left(),
    [all, key] = bank('trivia');
  say({ t: 'start', game: 'trivia' });
  let asked = [];
  for (let n = 0; r.state().screen === 'game'; n++) {
    assert(n < 900, 'it hangs');
    asked = r.g().asked || asked;
    if (ann.view.options) ann.act({ q: ann.view.options[0].q, pick: ann.view.options[0].pick });
    ann.say({ t: 'skip' });
    r.wait(1000);
  }
  const usa = new Set(all.filter(x => labels.packOf(key(x)) === 'usa').map(x => itemId(key(x))));
  assert(asked.length > 5 && asked.every(id => usa.has(id)), asked.length + ' asked');
  assert.equal(left(), before - asked.length);
  bob.say({ t: 'prefer', id: 'from', value: ['DE'] });
  say({ t: 'prefer', id: 'from', value: ['DE'] });
  assert.match(sub('usa'), /\nNothing new here for you, so the usual ones come$/);
}
console.log('PASS');
