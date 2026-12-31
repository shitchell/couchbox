// The pack All About Us: Mind Reader with the people here as the answers, in real rooms: 3, 5 and 8 people, somebody
// who leaves in the middle, and a whole evening on "Only".
const { assert, english } = require('./helpers'),
  { open, parts } = require('./pretend-room'),
  { fakeGame } = require('./fake'),
  { POOLS, of, choices } = require('../games/pools'),
  cast = require('../games/cast'),
  labels = require('../games/labels');
const texts = (of('people').mindreader || []).filter(q => labels.within(labels.of(q), 'PG')),
  theirs = new Set(texts),
  item = q => POOLS.mindreader.items.get(q),
  labelsOn = v => v.options.map(o => o.text || o.label);

// ---- each of them
for (const q of texts) {
  const opts = choices('mindreader', item(q));
  assert(opts.filter(cast.isPerson).length >= 3, 'the people here should be the answers: ' + q);
  // It works with three people, and with five it's full
  for (const [n, most] of [[3, 2], [5, 4]]) {
    const { c } = fakeGame({ n, game: 'mindreader' }),
      { answers } = cast.draw(c, q, opts, c.players[0]);
    assert(answers.length >= most, answers.length + ' answers with ' + n + ' people: ' + q);
  } // prettier-ignore
}

// Plays Mind Reader with these, and calls each(r, crowd) at every new question
const NAMES = ['Ann', 'Wwwwwwwwwwww', 'Ann 2', '小明', 'Lola Baby', 'Bob', 'Cy', 'Di'];
function play(code, n, { games = 1, packs = 'only', each = () => {} } = {}) {
  const r = open(code),
    crowd = NAMES.slice(0, n).map((name, i) => r.join(name, { prefs: { lang: ['en', 'tl', 'zh'][i % 3], from: ['US', 'PH'] } })), // prettier-ignore
    asked = [];
  // Two with the same name never get in, so no two answers can look the same
  assert.equal(r.join('ann').error, 'Somebody already has that name');
  r.wait();
  crowd.forEach(p => p.say({ t: 'prefer', id: 'from', value: ['PH', 'US'] }));
  crowd[0].say({ t: 'set', id: 'packs.people', value: packs });
  for (let i = 0; i < games; i++) {
    crowd[0].say({ t: 'start', game: 'mindreader' });
    for (let k = 0, last; r.state().screen === 'game'; k++) {
      assert(k < 900, 'it hangs');
      const g = r.g();
      if (g.phase === 'ask' && g.n !== last) {
        last = g.n;
        asked.push(g.q);
        each(r, crowd, asked.length);
        for (const p of crowd) if (p.view.options) p.act({ q: g.n, pick: p.view.options.at(-1).pick });
      } else crowd[0].say({ t: g.phase === 'setup' ? 'act' : 'skip', a: { go: 1 } });
      r.wait(1000);
    }
    crowd[0].say({ t: 'menu' });
    r.wait();
  }
  return { r, crowd, asked };
}

if (texts.length > 12)
  for (const n of [3, 5, 8]) {
    let gone = false;
    const { asked } = play('PEO' + 'ABCDEFGH'[n - 1], n, {
      each(r, crowd, k) {
        const g = r.g(),
          here = r.state().players.filter(p => !p.gone),
          people = g.opts.flatMap(o => Object.values(o.people || {}).flat()),
          ids = people.map(p => p.id);
        assert(theirs.has(g.q) || (gone && n === 3), 'nothing else on Only: ' + g.q);
        assert.equal(new Set(ids).size, ids.length, 'somebody is there twice');
        assert(/\{A\}/.test(item(g.q).opts.join()) || !ids.includes(g.about), 'the one it’s about');
        assert(g.opts.length >= Math.max(2, Math.min(4, (gone ? n - 1 : n) - 1)), g.opts.length + ' answers for ' + n);
        // Everybody reads the same people in the same places, in three languages, and no brackets
        for (const p of crowd) {
          if (!p.view.options) continue;
          const shown = labelsOn(p.view);
          assert(!/[{}]|undefined/.test(shown + p.view.title), shown + p.view.title);
          g.opts.forEach((o, i) => {
            const [who] = Object.values(o.people).flat();
            if (who && here.some(x => x.id === who.id)) assert.equal(shown[i], here.find(x => x.id === who.id).name);
          });
        }
        // Somebody who is an answer leaves while the others think. Their name stays, and it goes on
        if (k !== 2) return;
        gone = true;
        const before = labelsOn(crowd[0].view),
          i = crowd.findIndex((p, i) => i && ids.includes(p.me.id));
        crowd[i].say({ t: 'sit' });
        crowd[i].leave();
        crowd.splice(i, 1);
        r.wait();
        assert.deepEqual(labelsOn(crowd[0].view), before);
      },
    });
    assert(gone);
    assert.equal(new Set(asked).size, asked.length, 'twice in one game');
    console.log(n + ' people: ' + asked.length + ' questions');
  }

// ---- an evening on "Only": each of them once at most, and then the usual ones
{
  const { asked } = play('PEVE', 3, { games: 6 }),
    ours = asked.filter(q => theirs.has(q)),
    first = asked.slice(0, texts.length);
  assert(asked.length > texts.length + 10, asked.length + ' asked');
  assert(first.every(q => theirs.has(q)) && new Set(first).size === texts.length, 'not all of them first');
  assert.equal(ours.length, texts.length, 'one came again');
}
// On: about every fifth, as with other small packs
if (texts.length) {
  let n = 0;
  const { c } = fakeGame({ n: 5, game: 'mindreader', settings: { level: 'PG' }, packs: { people: true, usa: true, philippines: true, christmas: true }, memory: { of: () => ({}) } }); // prettier-ignore
  for (let i = 0; i < 600; i++) {
    c.g.asked = [];
    n += theirs.has(parts.items.pick(c, require('../games/mindreader-questions'), x => x.q).q);
  }
  assert(n > 80 && n < 170, n + ' of 600');
}
// ---- what the host reads: only what there are enough people for
{
  const r = open('PHST'),
    ann = r.join('Ann'),
    sub = () => english(ann.view.settings.room.find(o => o.id === 'packs.people').sub),
    left = () => +(/Mind Reader (\d+)/.exec(sub()) || [])[1] || 0,
    more = name => (r.join(name).say({ t: 'prefer', id: 'from', value: ['PH'] }), r.wait());
  ann.say({ t: 'prefer', id: 'from', value: ['PH'] });
  ann.say({ t: 'set', id: 'packs.people', value: 'only' });
  r.wait();
  assert.equal(left(), texts.length, 'alone: whoever comes later');
  more('Bob');
  const works = q => choices('mindreader', item(q)).filter(t => t !== '{O}').length > 0;
  assert.equal(left(), texts.filter(works).length, 'two');
  more('Cy');
  assert.equal(left(), texts.length, 'three');
}
console.log('PASS');
