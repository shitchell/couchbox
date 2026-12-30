// Tonight: one tap for what kind of evening it is, which decides several settings and packs, and is over when everybody has gone.
const { assert, english } = require('./helpers'),
  { open, parts } = require('./pretend-room'),
  { EVENINGS } = require('../games/evenings');
const { options } = parts;
let n = 0;
function party() {
  const r = open('EV' + String.fromCharCode(65 + n++) + 'E'),
    [ann, bob] = [r.join('Ann'), r.join('Bob')],
    say = (who, m) => (who.say(m), r.wait());
  say(ann, { t: 'menu' });
  return {
    r,
    ann,
    bob,
    say,
    set: (id, value, who = ann) => say(who, { t: 'set', id, value }),
    now: () => options.decide({ S: r.state() }),
    form: id => ann.view.settings.room.find(o => o.id === id),
    row: who => ((who || ann).view.more || []).find(m => m.open === 'tonight'),
  };
}
const HOUR = 3600000;

{
  const x = party();
  // On the host's menu, until the first game, and first in Settings
  assert.equal(english(x.row().label), 'Tonight: As usual');
  assert(!x.row(x.bob), 'only the host');
  assert.equal(x.ann.view.settings.sections[0].id, 'tonight');
  // One tap
  x.set('evening', 'kids', x.bob);
  assert.equal(x.now().room.level, 'PG', 'somebody who isn’t the host');
  x.set('evening', 'kids');
  assert.deepEqual([x.now().room.level, x.now().room.bets, x.now().packs.farm], ['G', false, true]);
  assert(x.bob.view.cards.some(c => c.id === 'farm'));
  assert.equal(english(x.row().label), 'Tonight: Small children too');
  assert.equal(x.form('level').usual, undefined, 'nobody chose that by hand');
  // What the host taps afterwards counts more...
  x.set('packs.farm', false);
  x.set('level', 'PG');
  assert.deepEqual([x.now().room.level, x.now().packs.farm], ['PG', false]);
  x.set('packs.usa', 'only');
  x.set('horns', false);
  // ...until another evening begins. What evenings don't decide stays.
  x.set('evening', 'party');
  assert.deepEqual([x.now().room.level, x.now().packs.usa, x.now().room.horns], ['PG-13', 'only', false]);
  assert.deepEqual(x.r.state().chosen.packs, { usa: 'only' });
  x.set('level', 'R');
  x.set('evening', 'kids');
  assert.equal(x.now().room.level, 'G', 'children, with the level for grown-ups');
  x.set('evening', 'usual');
  assert.deepEqual([x.now().room.level, x.now().packs.farm], ['PG', false]);
  for (const junk of ['nope', '__proto__', null, true, ['kids'], { v: 'kids' }]) x.set('evening', junk);
  assert.equal(x.now().room.evening, 'usual');

  // The button goes with the first game
  x.say(x.ann, { t: 'start', game: 'trivia' });
  x.say(x.ann, { t: 'menu' });
  assert(!x.row());
  assert(x.form('evening'), 'still in Settings');
}

// ---- it's over once everybody has been gone for a while
{
  const x = party();
  x.set('evening', 'grownups');
  assert.equal(x.now().room.level, 'R');
  assert(x.form('evening').options.find(o => o.v === 'grownups').confirm, 'the phone asks first');
  x.say(x.ann, { t: 'start', game: 'trivia' });
  x.say(x.ann, { t: 'menu' });
  for (const who of [x.ann, x.bob]) who.leave();
  x.r.wait(HOUR);
  const cy = x.r.join('Cy');
  x.r.wait();
  assert.equal(x.now().room.level, 'R', 'after dinner');
  cy.leave();
  x.r.wait(7 * HOUR);
  const di = x.r.join('Di');
  x.say(di, { t: 'menu' });
  assert.deepEqual([x.now().room.level, x.now().room.evening], ['PG', 'usual']);
  assert(x.row(di), 'a new evening');
}

// ---- options.json: more of them, changed or taken away
{
  const using = (file, fn) => {
      options._.use(file);
      try {
        fn(party());
      } finally {
        options._.use({});
      }
    },
    wrong = () => parts.optionsCheck.problems(parts.games);
  const office = { name: 'Office party', about: 'No poker', default: { 'packs.cards': false, 'room.horns': false } };
  using({ evenings: { office, party: false, kids: { name: 'The cousins' }, late: { default: { 'room.level': 'R' } } }, rules: [{ when: 'room.evening == "office"', default: { 'room.horns': true } }] }, x => {
    assert.deepEqual(wrong(), []);
    const all = x.form('evening').options.map(o => english(o.label));
    assert(all.includes('Office party') && all.includes('The cousins') && !all.includes('Party'), all + '');
    assert(x.form('evening').options.find(o => o.v === 'late').confirm);
    x.set('evening', 'office');
    assert.deepEqual([x.now().packs.cards, x.now().room.horns], [false, true], 'a rule in the file counts more');
    x.set('evening', 'kids');
    assert.equal(x.now().room.level, 'G', 'only its name was changed');
  }); // prettier-ignore
  using({ room: { evening: { show: false } } }, x => assert(!x.row() && !x.form('evening'), 'hidden by the server'));
  using({ rules: [{ set: { 'room.evening': 'kids' } }] }, x => assert(!x.row() && x.now().room.level === 'G', 'fixed'));
  options._.use({ evenings: { 'Bad One': {}, a: 5, b: { sound: 1, name: 7, when: 'time.moon == 3', default: { 'room.level': 'X', 'packs.nope': true } } } }); // prettier-ignore
  const text = wrong().join('\n');
  for (const what of [/evening Bad One should have/, /evening a should be/, /evening b has "sound"/, /evening b, name/, /time\.moon/, /room\.level can’t be "X"/, /no option "nope"/]) assert.match(text, what); // prettier-ignore
  party().set('evening', 'b'); // and it does no harm
  options._.use({ evenings: ['kids'] });
  assert.match(wrong().join('\n'), /"evenings" should be/);
  options._.use({});
}

// ---- ours: only what there is. A pack may be missing, but not misspelled: those that aren't here are listed
for (const [id, { name, default: its, when }] of Object.entries(EVENINGS)) {
  assert(name, id);
  if (when) require('../games/when/expr').parse(when);
  for (const [at, v] of Object.entries(its)) {
    const [scope, key] = at.split('.'),
      def = options.known[scope][key];
    if (def) assert.notEqual(require('../games/types').check(def, v), undefined, id + ': ' + at);
    else assert(['packs.afterdark'].includes(at), id + ': there’s no ' + at);
  }
}
console.log('PASS');
