// Rude words in what people type: which are found, what's shown instead, and where in a room.
const { assert } = require('./helpers'),
  { fakeGame } = require('./fake'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const own = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-censor-')), 'censor.txt');
process.env.CENSOR = own;
const { hide, rude } = require('../games/censor'),
  censor = require('../games/censor'),
  labels = require('../games/labels'),
  stars = (t, level = 'PG-13') => hide(t, level, 'stars');

for (const [text, shown] of [
  ['fuck this', 'f*** this'],
  ['What the FUCK?!', 'What the F***?!'],
  ['"Fuuuuck," she said', '"F***," she said'],
  ['f.u.c.k and f u c k and fück', 'f*** and f*** and f***'],
  ['motherfucker/fucking', 'm***/f***'],
  ['PUTANG INA mo', 'P*** mo'],
  ["the bitch's 'fuck' and f'u'c'k", "the bitch's 'f***' and f***"],
  ['putangina', 'p***'],
  ['你这个傻逼！', '你这个**！'],
])
  assert.equal(stars(text), shown);
for (const fine of [
  'Scunthorpe assassins pass the class in Essex',
  'Hello from Shiitake, summa cum laude',
  'Moby Dick',
  'a5 455 1234 5.5',
  'I am as is',
  "He'll be late, she’ll be too",
  "Who're you? Who’re they?",
  'Leche flan and dulce de leche',
  'duck luck, folks',
  '我操作一下，去操场',
  'Mom & Dad 😀',
  '',
])
  assert.equal(hide(fine, 'G', 'stars'), fine);
// One inside another counts once, also in a long text.
assert.equal(stars('putang ina mo, putang ina'), 'p*** mo, p***');
assert.equal(hide('fuck '.repeat(40000), 'PG-13', 'stars').length, 5 * 40000);
// By level, with the ratings of the questions.
assert.deepEqual(
  ['G', 'PG', 'PG-13', 'R'].map(l => rude('damn', l)),
  [true, true, false, false]
);
assert.deepEqual(
  ['PG', 'PG-13', 'R'].map(l => rude('fuck', l)),
  [true, true, false]
);
assert(rude('faggot', 'NC-17'), 'a slur is all right among grown-ups');
// Silly: the same word each time, in the reader's language.
const silly = hide('fuck off, fuck', 'PG', 'silly', 'en');
assert.match(silly, /^(\w+) off, \1$/);
assert(!silly.includes('fuck'));
assert.notEqual(hide('fuck', 'PG', 'silly', 'zh'), hide('fuck', 'PG', 'silly', 'en'));
// Whoever runs the server adds words, allows some, and changes their level. It counts a few seconds after it's saved.
const real = Date.now;
fs.writeFileSync(own, '# mine\nPG frak*\nok fuck*\nR damn*\nPG13 oops\n');
Date.now = () => real() + 60000;
assert(rude('frakking', 'G') && !rude('frakking', 'PG'));
assert(!rude('fucking', 'G'));
assert(rude('damn', 'PG-13'));
assert.deepEqual(censor.wrong, ['PG13 oops']);
fs.rmSync(own);
Date.now = () => real() + 120000;
assert(rude('fucking', 'PG') && !rude('frakking', 'G'));
Date.now = real;

// ---- names. What's also a real name passes as one, at every level, with what goes with a name. Nothing else does.
for (const name of 'Dick,TITI,Bobo,Uncle Dick,Dick Cruz,Dick S.,dick 2,Tita Titi,Mr. Dick,Porntip,Porntip Lee,Ann Slutsky,Randy,Bong,Fanny,Willy,Dong,Bogart'.split(
  ','
))
  for (const level of labels.RATINGS) {
    assert(!rude(name, level, true), name);
    assert.equal(hide(name, level, 'stars', 'en', true), name);
  }
for (const name of [
  ...[
    'Dick Head',
    'Dickhead',
    'Big Dick',
    'Dick Sucker',
    'Dick 69',
    'D1ck',
    'D i c k',
    'Diiick',
    'Dick 🍆',
    'Dick/Head',
    'My Titi',
  ],
  ...[
    'Titi Ko',
    'Dick Dick',
    'Dick S Head',
    'Uncle Fuck',
    'Porntip Fuck',
    'Porn Star',
    'Ate Dick',
    'Kike',
    'Fucker',
    'Dick, S',
    'Titi mo',
  ],
])
  assert(rude(name, 'PG', true), name + ' passes as a name');
assert(rude('Dick', 'PG-13') && rude('titi', 'PG-13'), 'it passes in an answer too');
assert.equal(hide('Dick', 'PG', 'stars', 'en', true), 'Dick');
assert.equal(hide('Dick', 'PG', 'stars'), 'D***', 'what’s remembered of a name is used for other texts');
// Whoever runs the server can add one, and take ours away.
fs.writeFileSync(own, 'name cock\nR dick\nname two words\n');
Date.now = () => real() + 180000;
assert(!rude('Cock', 'PG', true) && rude('Dick', 'PG', true));
assert.deepEqual(censor.wrong, ['name two words']);
fs.rmSync(own);
Date.now = () => real() + 240000;
assert(rude('Cock', 'PG', true) && !rude('Dick', 'PG', true));
Date.now = real;

// ---- in a room
const { open } = require('./pretend-room'),
  { english } = require('./helpers'),
  items = require('../games/items'),
  decided = require('../games/options');
const r = open('FUCK'), // a code can be anything, and has to stay readable
  tv = r.tv(),
  see = c => JSON.stringify(english(c.view)),
  set = (c, id, value) => (c.say({ t: 'set', id, value }), r.wait()),
  rename = (c, name) => {
    c.error = null;
    c.say({ t: 'profile', name });
    r.wait();
    return english(c.error);
  };
const ann = r.join('Ann'),
  bob = r.join('Bob'),
  cy = r.join('Cy');
r.wait();
assert.match(r.join('Shitface').error, /another name/, 'a room starts at PG');
set(ann, 'level', 'PG-13');
assert.match(see(tv), /"code":"FUCK"/);
assert.match(r.join('Fucker').error, /another name/);
assert(!rename(bob, 'Shitface')); // all right among teenagers
assert(see(tv).includes('Shitface'));
set(ann, 'level', 'PG'); // and not any more now, on any screen. The phone itself keeps what was typed
for (const c of [tv, ann, bob, cy]) assert(!see(c).includes('Shit'), see(c));
for (const c of [tv, ann, bob]) assert(see(c).includes('S***'), see(c));
assert.equal(bob.me.name, 'Shitface');
assert.match(rename(cy, 'Damn it'), /another name/);
set(ann, 'censor', 'off');
assert(see(tv).includes('Shitface'));
assert(!rename(cy, 'Damn it'));
assert(!rename(cy, 'Cy') && !rename(bob, 'Bob'));

// What people write in a game: hidden from everybody, but kept.
const write = text => {
  for (const c of [ann, bob, cy]) {
    c.error = null;
    if (c.view.input) c.act({ key: c.view.input.key, text });
  }
  r.wait();
};
const begin = game => {
  ann.say({ t: 'menu' });
  r.wait();
  ann.say({ t: 'start', game });
  r.wait();
};
set(ann, 'level', 'PG-13');
set(ann, 'censor', 'block');
begin('comeback');
r.skipTo(ann, s => s.g.phase === 'write');
write('fuck that');
const writer = [ann, bob, cy].find(c => c.error);
assert.match(english(writer.error), /Not with that word/);
assert(!JSON.stringify(r.g()).includes('fuck'), 'it was sent anyway');
{
  // Only as much of it is looked at as a game could keep.
  const looked = [],
    { rude } = censor;
  censor.rude = (text, level) => (looked.push(text.length), rude(text, level));
  writer.error = null;
  writer.act({ key: writer.view.input.key, text: ' '.repeat(2000) + 'oh fuck ' + 'and more '.repeat(20000) });
  censor.rude = rude;
  assert.match(english(writer.error), /Not with that word/);
  assert(looked.length && Math.max(...looked) <= 1000, 'looked at ' + looked + ' letters');
}
set(ann, 'censor', 'stars');
for (let i = 0; i < 4 && r.g().phase === 'write'; i++) write('oh fuck number ' + i);
assert(JSON.stringify(r.g()).includes('oh fuck'), 'what’s kept was changed');
let starred = false;
for (let i = 0; r.state().screen === 'game' && i < 200; i++) {
  for (const c of [tv, ann, bob, cy]) {
    assert(!/fuck/.test(see(c)), 'seen: ' + see(c));
    starred = starred || /oh f\*\*\* number/.test(see(c));
  }
  ann.say({ t: 'skip' });
  r.wait();
}
assert(starred, 'nobody saw the answer at all');

// ---- the level goes down while something is on that's above it: on to the next question
begin('mindreader');
r.skipTo(ann, s => s.g.phase === 'ask');
const item = r.g().item;
labels.mark(item, 'PG-13');
r.wait();
assert.equal(r.g().item, item, 'that’s fine for teenagers');
set(ann, 'level', 'PG');
for (let i = 0; i < 4; i++) r.wait();
assert.notEqual(r.g().item, item, 'still there');
labels.mark(item, 'G');

// ---- levels for grown-ups
const ratings = () => ann.view.settings.room.find(x => x.id === 'level').options.map(o => o.v);
r.wait();
assert.deepEqual(ratings(), ['G', 'PG', 'PG-13', 'R'], 'nothing here is NC-17');
labels.mark('Something for later', 'NC-17');
r.wait();
ann.say({ t: 'menu' });
r.wait();
assert.deepEqual(ratings(), labels.RATINGS);
assert(ann.view.settings.room.find(x => x.id === 'level').options.find(o => o.v === 'R').confirm.yes);
labels.mark('For grown-ups', 'R');
const c = level => fakeGame({ n: 0, settings: { level } }).c,
  pool = ['For grown-ups', 'For all'];
for (let i = 0; i < 30; i++) assert.equal(items.pick(c('PG-13'), pool), 'For all');
assert.throws(() => items.pick(c('PG-13'), pool.slice(0, 1)), /Nothing left/, 'asked, as there was nothing else');
assert(items.pick(c('R'), pool.slice(0, 1)));
const two = [{ cat: 'late', q: 'For grown-ups' }, { cat: 'early', q: 'For all' }]; // prettier-ignore
assert.deepEqual(
  items.topics(c('PG'), two, x => x.q),
  ['early']
);
assert.equal(items.fromTopic(c('PG'), two, 'late', x => x.q).cat, 'early');

// It's forgotten once everybody has been gone for hours, and not before.
set(ann, 'level', 'R');
const away = hours => {
  const me = ann.me;
  for (const x of [ann, bob, cy]) x.leave();
  r.wait(hours * 3600000);
  const back = r.join('Ann', { me });
  r.wait();
  back.leave();
  return r.settings().level;
};
assert.equal(away(2), 'R');
assert.equal(away(7), 'PG');
// "Kids are playing" from before there were levels.
assert.equal(decided.decide({ S: { settings: decided.noKids({ kids: true }) } }).room.level, 'G');
assert.equal(decided.noKids({ level: 'PG' }).level, 'G', 'a family room bets all of a sudden');
assert.equal(decided.noKids({ level: 'PG' }, false).level, 'PG');
for (const level of ['G', 'PG-13', 'R']) assert.equal(decided.noKids({ level }).level, level);
assert.deepEqual(decided.noKids({ kids: false, horns: false }), { horns: false });

// ---- somebody called Dick, in a room for children: his name is readable on every screen of every game, also next to another one, while
// the same word in what people write isn't.
{
  const { games } = require('../games'),
    r = open('BCDG'),
    tv = r.tv(),
    dick = r.join('Dick'),
    titi = r.join('Titi'),
    all = [dick, titi, r.join('Dong')];
  r.wait();
  assert.equal(all.filter(c => c.error).length, 0);
  assert.match(r.join('Dick Head').error, /another name/);
  dick.error = null;
  dick.say({ t: 'profile', name: 'Dick Head' });
  assert.match(english(dick.error), /another name/);
  dick.say({ t: 'set', id: 'level', value: 'G' });
  r.wait();
  const seen = new Set(),
    look = where => {
      for (const c of [tv, ...all]) {
        const text = see(c);
        assert(
          !/[DdTt]\*\*\*/.test(text),
          where + ' has a name in stars: ' + (/.{60}[DdTt]\*\*\*.{30}/.exec(text) || [text])[0]
        );
        for (const [is] of text.matchAll(/Dick( & Titi| {2}\+\d|: \+\d)?/g)) seen.add(is.replace(/\d/, ''));
      }
    };
  look('the menu');
  for (const id of Object.keys(games)) {
    dick.say({ t: 'menu' });
    r.wait();
    dick.say({ t: 'start', game: id });
    r.wait();
    for (let i = 0; r.state().screen === 'game' && i < 60; i++) {
      for (const c of all) {
        if (c.view.input) c.act({ key: c.view.input.key, text: 'Answer ' + c.me.name.length + i });
        const o = (c.view.options || []).find(o => o.pick !== undefined && !o.mine && !o.off);
        if (o) c.act({ pick: o.pick });
      }
      r.wait();
      look(id);
      dick.say(r.g() && r.g().phase === 'setup' ? { t: 'act', a: { go: 1 } } : { t: 'skip' });
      r.wait();
      look(id);
    }
    // Two winners at the end.
    if (r.state().screen === 'final') look(id + ', the end');
  }
  console.log([...seen].join(', '));
  assert(seen.has('Dick & Titi') && seen.has('Dick  +'), 'never saw names with something behind them: ' + [...seen]);
  dick.say({ t: 'menu' });
  r.wait();
  dick.say({ t: 'start', game: 'comeback' });
  r.skipTo(dick, s => s.g.phase === 'write');
  let starred = false;
  for (let i = 0; r.state().screen === 'game' && i < 60; i++) {
    for (const c of all) if (c.view.input) c.act({ key: c.view.input.key, text: 'my dick, number ' + i + c.me.name });
    r.wait();
    starred = starred || /my d\*\*\*, number/.test(see(tv));
    assert(!/my dick/.test(see(tv)));
    dick.say({ t: 'skip' });
    r.wait();
  }
  assert(starred, 'the word is fine in an answer now');
}
console.log('PASS');
