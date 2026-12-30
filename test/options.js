// Options with types, conditions and rules: games/types.js, options.js, setup.js and options-check.js. What people see and can change, what a
// game gets, and that no mistake in games/options.json ever keeps a game from being played.
const { assert, copyOfUs, english, ROOT } = require('./helpers'),
  { dir, logs, open, parts, TOWN } = require('./pretend-room'),
  { execFileSync } = require('child_process'),
  fs = require('fs'),
  path = require('path'),
  setup = require('../games/setup'),
  say = require('../games/say'),
  types = require('../games/types');
const { options } = parts,
  { use } = options._,
  { problems } = parts.optionsCheck,
  shipped = options.file().raw;

// ---- the file that's in the repo makes sense, and so does every option that games have
assert.deepEqual(problems(parts.games), []);
assert(!parts.games.room && !parts.games.rules, 'those names mean something else in options.json');
for (const [scope, defs] of Object.entries(options.known))
  for (const [key, def] of Object.entries(defs))
    assert.notEqual(
      types.check(def, types.standard(def)),
      undefined,
      scope + '.' + key + ' starts with something it can’t be'
    );
// Everything conditions can look at is described, there and in the notes.
{
  const { room, options: _, ...all } = options.look({}),
    names = Object.entries(all).flatMap(([k, o]) => Object.keys(o).map(x => k + '.' + x)),
    notes = fs.readFileSync(path.join(ROOT, 'docs/NOTES.md'), 'utf8');
  assert.deepEqual(names.sort(), Object.keys(options.ABOUT).sort());
  for (const name of names) assert(notes.includes('`' + name + '`'), name + ' isn’t in NOTES.md');
}

// ---- a game with one of each, made up
const FLAVORS = { mild: say('Easy'), strong: { label: say('Hard'), when: 'options.coffee' }, odd: say('Normal') };
const before = setup('brew', {
  coffee: { type: 'switch', label: say('Horns'), default: false },
  spill: { type: 'number', min: 1, max: 9, step: 2, unit: n => n + ' rounds', default: 3, when: 'options.coffee' },
  taste: { type: 'choice', values: FLAVORS, default: 'mild', refuse: (c, v) => (v === 'odd' ? say('No') : null) },
  extras: { type: 'many', values: { milk: say('Easy'), sugar: say('Hard') }, default: ['milk', 'sugar'], least: 1 },
  late: { type: 'switch', when: 'options.spill > 4' },
});
parts.games.brew = {
  ...parts.games.snake,
  name: 'Brew',
  options: before.options,
  start: c => before.open(c),
  action: (c, p, a) => c.g.phase === 'setup' && before.action(c, p, a),
  tick: c => c.g.phase === 'setup' && before.tick(c),
  tv: () => ({ title: 'Brew' }),
  phone: (c, p) =>
    c.lead === p && c.g.phase === 'setup' ? { title: 'Brew', picks: before.picks(c) } : { title: 'Brew' },
};
// More values than fit on a phone. Two of them have a name that's translated.
let looked = 0; // how often a city's other names were asked for
const CITIES = Object.fromEntries('Oslo Bern Rome Lima Riga Cork Kyiv Bonn Nice Baku Doha'.split(' ').map(x => [x, x])),
  packing = setup('pack', {
    where: {
      type: 'many',
      values: { ...CITIES, mild: say('Easy'), strong: { label: say('Hard'), when: 'room.horns' } },
      default: ['Rome', 'mild'],
      least: 1,
      likely: () => [{ v: 'Oslo', note: say('Our guess') }, { v: 'nowhere' }],
      also: v => (looked++, v === 'Rome' ? ['Roma'] : []),
    },
  });
parts.games.pack = {
  ...parts.games.brew,
  options: packing.options,
  start: c => packing.open(c),
  action: (c, p, a) => c.g.phase === 'setup' && packing.action(c, p, a),
  tick: c => c.g.phase === 'setup' && packing.tick(c),
  phone: (c, p) =>
    c.lead === p && c.g.phase === 'setup' ? { title: 'Pack', picks: packing.picks(c) } : { title: 'Pack' },
};
let n = 0;
const code = () => 'PT' + 'BCDFGHJKLMNPQRSTVWXZ'[(n / 20) | 0] + 'BCDFGHJKLMNPQRSTVWXZ'[n++ % 20];
// A room with Ann as the host, and Bob. start() begins the game with this options.json.
function room(game, file = {}, id = code()) {
  use(file);
  const r = open(id, { geo: TOWN }),
    ann = r.join('Ann'),
    bob = r.join('Bob'),
    x = {
      r,
      ann,
      bob,
      id,
      opt: () => r.g().opt,
      keys: () => (ann.view.picks || []).map(p => p.key).join(),
      pick: key => english((ann.view.picks || []).find(p => p.key === key)),
      setting: key => english(ann.view.settings.room.find(p => p.id === key)),
      set: (set, v) => ann.act({ set, v }),
      start(file) {
        if (file) use(file);
        if (r.state().screen === 'game') ann.say({ t: 'menu' });
        ann.say({ t: 'start', game });
        return x;
      },
    };
  return x;
}

// ---- "when coffee is selected, we expose settings for it"
{
  const x = room('brew').start();
  assert.equal(x.keys(), 'coffee,taste,extras');
  assert.deepEqual([x.opt().coffee, x.opt().spill, x.opt().late], [false, null, null]);
  x.set('spill', 5);
  x.set('coffee', true);
  assert.equal(x.keys(), 'coffee,spill,taste,extras', 'at once');
  assert.equal(x.opt().spill, 3, 'a phone changed what it couldn’t see');
  assert.deepEqual(x.pick('spill'), {
    key: 'spill',
    under: true, // the coffee
    type: 'number',
    value: '3 rounds',
    text: '3 rounds',
    less: true,
    more: true,
  });
  // The + of a phone, three quick taps, and it stops at the end
  for (let i = 0; i < 3; i++) x.set('spill', { by: 1 });
  assert.deepEqual([x.opt().spill, x.pick('spill').more], [9, false]);
  x.set('spill', { by: 1 });
  assert.equal(x.opt().spill, 9);
  assert(x.keys().endsWith('late'), 'one that depends on one that depends on one');
  for (const bad of [4, 11, -1, '3', NaN, null, [3], { by: 0.5 }, { by: '1' }, { toString: 1 }]) x.set('spill', bad);
  assert.equal(x.opt().spill, 9);
  // A value that's only there sometimes, and one that's there but refused
  const tastes = () => x.pick('taste').options.map(o => o.v).join(); // prettier-ignore
  assert.equal(tastes(), 'mild,strong,odd');
  x.set('taste', 'strong');
  x.ann.error = null;
  x.set('taste', 'odd');
  assert.equal(x.ann.error, 'No');
  assert.equal(x.opt().taste, 'strong');
  x.set('coffee', false);
  assert.deepEqual(
    [x.keys(), tastes(), x.opt().taste, x.opt().spill, x.opt().late],
    ['coffee,taste,extras', 'mild,odd', 'mild', null, null]
  );
  x.set('coffee', true);
  assert.deepEqual([x.opt().taste, x.opt().spill], ['strong', 9], 'what was chosen comes back');
  // Lists
  x.set('extras', ['milk']);
  x.ann.error = null;
  x.set('extras', []);
  assert.equal(x.ann.error, 'Keep at least one');
  for (const bad of ['sugar', { 0: 'sugar' }, null, [['sugar']]]) x.set('extras', bad);
  assert.deepEqual(x.opt().extras, ['milk']);
  // One tap, as phones send it: that one is switched, in our order. A whole list is from a page from before that
  x.set('extras', { toggle: 'sugar' });
  assert.deepEqual(x.opt().extras, Object.keys(parts.games.brew.options.extras.values));
  assert.deepEqual(x.r.state().chosen.brew.extras, { not: [] });
  x.set('extras', { toggle: 'sugar' });
  for (const bad of ['nope', 'toString', ['sugar'], null]) x.set('extras', { toggle: bad });
  assert.deepEqual(x.opt().extras, ['milk']);
  x.ann.error = null;
  x.set('extras', { toggle: 'milk' });
  assert.deepEqual([x.ann.error, x.opt().extras], ['Keep at least one', ['milk']]);
  for (const key of ['toString', '__proto__', ['coffee'], null, 'nope']) x.set(key, true);
  x.bob.act({ set: 'coffee', v: false });
  assert.equal(x.opt().coffee, true, 'somebody else changed it');
  // Another room file, the same choices. And only what was tapped is kept.
  const { chosen } = x.r.state();
  assert.deepEqual(chosen.brew, { coffee: true, spill: 9, taste: 'strong', extras: { not: ['sugar'] } });
  x.ann.act({ go: 1 });
  assert.equal(x.r.g().phase, 'intro');
  assert.equal(x.opt().spill, 9);
}

// ---- one that's only for whoever runs the server, by itself (show: false), and options.json has the last word on that
{
  const x = room('battle').start();
  assert(x.keys().includes('every') && !/drain|dries/.test(x.keys()), x.keys());
  x.set('drain', 80);
  assert.deepEqual([x.opt().drain, x.opt().dries], [19, 3]);
  x.start({ battle: { drain: { default: 50 } } });
  assert(!x.keys().includes('drain'));
  assert.equal(x.opt().drain, 50);
  x.start({ battle: { drain: { default: 50, show: true } } });
  assert(x.keys().includes('drain'));
  x.set('drain', { by: -1 });
  assert.equal(x.opt().drain, 49);
}
// ---- options.json: a default, which somebody can still change, and the room remembers that
{
  const x = room('snake', { snake: { speed: { default: 'chill' } } }).start();
  assert.deepEqual([x.opt(), x.keys()], [{ speed: 'chill', edges: 'wrap', slipstream: 25 }, 'speed,edges']);
  x.set('edges', 'walls');
  assert.equal(
    x.start({ snake: { speed: { default: 'fast' } } }).opt().speed,
    'fast',
    'one tap fixed the others as well'
  );
  assert.equal(x.opt().edges, 'walls');
  // Chosen by hand, also when that's what it was
  x.set('speed', 'fast');
  assert.equal(x.start({}).opt().speed, 'fast');
  // Hidden: always the default, whatever a room remembers or a phone sends
  x.start({ snake: { speed: { default: 'chill', show: false } } });
  assert.deepEqual([x.opt().speed, x.keys()], ['chill', 'edges']);
  x.set('speed', 'fast');
  assert.equal(x.opt().speed, 'chill', 'a phone changed what’s hidden');
  assert.equal(x.start({}).opt().speed, 'fast', 'and what was chosen isn’t lost');
  // Shown sometimes
  x.start({ snake: { speed: { show: 'options.edges == "wrap"' } } });
  assert.equal(x.keys(), 'edges');
  x.set('edges', 'wrap');
  assert.equal(x.keys(), 'speed,edges');
}
// all of them hidden, or fixed: straight to the rules, in every game that has options, and it plays on from there
for (const id of Object.keys(parts.games)) {
  const defs = parts.games[id].options;
  if (!defs || ['brew', 'pack'].includes(id)) continue;
  const x = room(id, { [id]: Object.fromEntries(Object.keys(defs).map(key => [key, { show: false }])) }).start();
  assert.notEqual(x.r.g().phase, 'setup', id);
  if (id === 'pin') continue; // it needs a place first
  assert.equal(x.r.g().phase, 'intro', id);
  x.r.skipTo(x.ann, S => S.screen !== 'game' || S.g.phase !== 'intro');
  assert.equal(x.r.state().screen, 'game', id);
}
assert.equal(
  room('snake', { rules: [{ set: { 'snake.speed': 'fast', 'snake.edges': 'walls' } }] })
    .start()
    .r.g().phase,
  'intro'
);

// ---- rules: "set" is stronger than somebody's choice, "default" isn't, and of several the last one that holds counts
{
  const rules = [
      { when: 'players.count > 2', set: { 'brew.spill': 1, 'room.roundBets': false }, why: 'Or it takes all night' },
      { when: 'players.count > 3', set: { 'brew.spill': 7 } },
      { when: 'players.count > 2', default: { 'brew.taste': 'strong', 'brew.extras': ['milk'] } },
    ],
    x = room('brew', { rules });
  x.ann.say({ t: 'set', id: 'roundBets', value: true });
  x.start();
  x.set('coffee', true);
  x.set('spill', 5);
  assert.deepEqual([x.opt().spill, x.opt().taste, x.r.settings().roundBets], [5, 'mild', true]);
  const cy = x.r.join('Cy');
  x.ann.say({ t: 'menu' });
  assert.deepEqual([x.setting('roundBets').on, x.setting('roundBets').fixed], [false, true], 'in the menu too');
  assert.equal(x.setting('roundBets').sub, 'Or it takes all night');
  x.ann.say({ t: 'set', id: 'roundBets', value: true });
  assert.equal(x.setting('roundBets').on, false, 'a phone changed what a rule has set');
  x.start();
  assert.deepEqual([x.opt().spill, x.opt().taste, x.opt().extras], [1, 'strong', ['milk']]);
  assert.deepEqual(
    [x.pick('spill').fixed, x.pick('spill').sub, x.pick('taste').fixed],
    [true, 'Or it takes all night', undefined]
  );
  x.set('spill', 9);
  assert.equal(x.opt().spill, 1);
  x.set('taste', 'mild');
  assert.equal(x.opt().taste, 'mild', 'a default can be changed');
  x.r.join('Dee');
  x.start();
  assert.deepEqual([x.opt().spill, x.pick('spill').sub], [7, 'Set by this server'], 'the last one');
  // Somebody leaves while they're choosing
  cy.say({ t: 'sit' });
  x.r.wait();
  assert.equal(x.opt().spill, 1, 'not looked at again');
  // After the rules are up it stays
  x.ann.act({ go: 1 });
  x.bob.say({ t: 'sit' });
  x.r.wait();
  assert.equal(x.opt().spill, 1);
  x.ann.say({ t: 'menu' });
  assert.deepEqual([x.setting('roundBets').on, x.setting('roundBets').fixed], [true, undefined], 'and back');
}
// A choice is a number in a condition, and in the file, if it looks like one. Rules see what other rules did.
{
  const x = room('scribble', {
    rules: [
      { when: 'options.minutes >= 5', set: { 'scribble.deal': 'pick' } },
      { when: 'options.rounds == 2', set: { 'scribble.minutes': 5 } },
    ],
  }).start();
  assert.equal(x.opt().deal, 'random');
  x.set('rounds', '2');
  assert.deepEqual([x.opt().minutes, x.opt().deal], ['5', 'pick']);
}
// Children are playing: no rule can switch betting on again
{
  const x = room('snake', {
    rules: [{ set: { 'room.bets': true } }, { when: 'room.bets', default: { 'room.horns': false } }],
  });
  assert.deepEqual([x.setting('bets').on, x.setting('bets').fixed, x.setting('horns').on], [true, true, false]);
  assert.equal(x.setting('shake'), undefined, 'no horns, so no shaking either');
  x.ann.say({ t: 'set', id: 'level', value: 'G' });
  assert.deepEqual(
    [x.setting('bets').on, x.setting('bets').sub, x.setting('horns').on],
    [false, 'Off while small children are playing', true]
  );
}
// The room's settings can be hidden and have another default, also in a room that has existed for a while
{
  const file = {
      room: { tvUnits: { default: 'metric', show: false }, horns: { default: false }, botSkill: { default: 'hard' } },
    },
    x = room('snake');
  x.ann.say({ t: 'set', id: 'tvUnits', value: 'imperial' });
  use(file);
  x.ann.say({ t: 'menu' });
  assert.equal(x.setting('tvUnits'), undefined);
  assert.deepEqual([x.r.settings().tvUnits, x.r.settings().horns, x.ann.view.horn], ['metric', false, false]);
  x.ann.say({ t: 'addBot' });
  assert.equal(x.r.state().players.at(-1).run, 'hard');
}
// Two that depend on each other: an answer, always the same one, and no flicker
{
  const x = room('brew', {
    rules: [
      { when: 'options.coffee', set: { 'room.horns': false } },
      { when: '!room.horns', set: { 'brew.coffee': false } },
      { when: 'options.taste == "mild"', set: { 'brew.taste': 'strong' } },
    ],
  }).start();
  x.set('coffee', true);
  const now = () => JSON.stringify([x.opt(), x.setting('horns')]),
    first = now();
  for (let i = 0; i < 6; i++) {
    x.r.wait();
    assert.equal(now(), first);
  }
  assert.match(
    problems(parts.games).join('\n'),
    /room\.horns and brew\.coffee depend on each other|brew\.coffee and room\.horns depend/
  );
}
// With whatever is wrong in the file, everything starts with ours
for (const bad of [
  1,
  [],
  { snake: 1, rules: 7 },
  { snake: { speed: 'fast' }, rules: [null, 1, 'x', [], {}] },
  {
    snake: { speed: { default: 'warp', show: 'options.(' } },
    rules: [{ when: 'x ==', set: { 'snake.speed': 'fast' } }],
  },
  { snake: { speed: { default: ['fast'], show: 7 } }, rules: [{ when: 5, set: { 'snake.speed': 'fast' } }] },
  {
    snake: { speed: { default: 'toString' } },
    rules: [{ set: { 'snake.speed': 'warp', snake: 1, 'x.y': 1, 'snake.__proto__': 1 } }],
  },
  { snake: { speed: { default: null } }, rules: [{ set: 5, default: ['a'], why: 5 }] },
]) {
  const x = room('snake', bad).start();
  assert.deepEqual(
    [x.opt(), x.keys()],
    [{ speed: 'normal', edges: 'wrap', slipstream: 25 }, 'speed,edges'],
    JSON.stringify(bad)
  );
  assert(problems(parts.games).length, 'nobody says what’s wrong with ' + JSON.stringify(bad));
  assert(!problems(parts.games).some(p => p.startsWith('couldn’t be checked')), problems(parts.games).join());
}

// ---- what's wrong is said in words
for (const [file, ...said] of [
  [{ snek: {} }, 'there’s no game called "snek"'],
  [{ snake: { sped: {} } }, 'snake has no option "sped" (it has speed, edges, slipstream)'],
  [{ snake: { speed: { default: 'warp' } } }, 'snake.speed can’t be "warp", only one of chill, normal, fast'],
  [{ brew: { spill: { default: 4 } } }, 'brew.spill can’t be 4, only a number from 1 to 9, in steps of 2'],
  [{ snake: { speed: { hide: true } } }, 'snake.speed has "hide", which means nothing'],
  [
    { rules: [{ when: 'players.count >', set: { 'room.bets': false } }] },
    'rule 1, when can’t be read: unexpected end at letter 16',
  ],
  [
    { rules: [{ when: 'players.cuont > 6', set: { 'room.bets': false } }] },
    'rule 1, when: there’s no players.cuont, so that’s always null',
  ],
  [
    { rules: [{ when: 'horns', set: { 'room.bets': false } }] },
    'there’s no horns, so that’s always null. Did you mean room.horns?',
  ],
  [{ rules: [{ when: 'coffee', set: { 'brew.spill': 3 } }] }, 'Did you mean options.coffee?'],
  [{ rules: [{ when: 'options.speed', set: { 'brew.spill': 3 } }] }, 'there’s no options.speed in brew'],
  [{ rules: [{ when: 'options.rounds == "2"', set: { 'scribble.deal': 'pick' } }] }, 'options.rounds is never "2"'],
  [{ rules: [{ when: 'game.id in ["snek", "snake"]', set: { 'room.bets': false } }] }, 'game.id is never "snek"'],
  [
    { rules: [{ when: 'true', set: { bets: false } }] },
    '"bets" should be "game.option", "room.setting" or "packs.pack"',
  ],
  [{ rules: [{ when: 'true' }] }, 'rule 1 has no "set" or "default"'],
  [{ rules: [{ when: 'true', sett: {} }] }, 'rule 1 has "sett"'],
]) {
  use(file);
  const found = problems(parts.games).join('\n');
  for (const text of said) assert(found.includes(text), text + '\nbut it said: ' + found);
}
// and nothing about what's fine
use({
  snake: { speed: { default: 'chill', show: 'players.locked == 0' } },
  room: { horns: { show: false } },
  rules: [
    { when: 'players.count in 3..6 && "tl" in players.languages && tv.on', set: { 'brew.spill': 5 }, why: 'x' },
    { when: 'options.rounds == 2 || options.rounds == "all"', default: { 'scribble.minutes': 2 } },
    { when: 'options.taste != null && options.coffee == true && "milk" in options.extras', set: { 'brew.spill': 5 } },
    { when: 'options.spill > 4', set: { 'brew.spill': 3 } },
    { when: 'time.hour >= 22 && time.day in ["sat", "sun"] && game.id == "snake"', set: { 'room.shake': false } },
  ],
});
assert.deepEqual(problems(parts.games), []);

// ---- a room from before: one tap saved all of a game's options, and every setting was there. Only what differs from ours was a choice
{
  const x = room('snake', { snake: { speed: { default: 'chill' } }, room: { horns: { default: false } } }),
    S = x.r.state(),
    file = path.join(dir, x.id + '.json');
  delete S.chosen;
  S.prefs = {
    snake: { speed: 'normal', edges: 'walls' },
    mindreader: { cats: ['Food'], not: { cats: ['Travel'] } },
    battle: { coffee: 'off', every: '1', map: 'on', pieces: '4' },
  };
  S.settings = { horns: true, bets: false, tvUnits: 'host', gone: 5 };
  fs.writeFileSync(file, JSON.stringify(S));
  const r = open(x.id, { geo: TOWN }),
    ann = r.join('', { me: x.ann.me });
  r.join('', { me: x.bob.me });
  assert.deepEqual(r.state().settings, { bets: false });
  ann.say({ t: 'start', game: 'snake' });
  assert.deepEqual(r.g().opt, { speed: 'chill', edges: 'walls', slipstream: 25 });
  ann.act({ set: 'speed', v: 'fast' });
  assert.deepEqual(r.state().chosen.snake, { edges: 'walls', speed: 'fast' });
  // A restart while they're choosing: it goes on
  const again = open(x.id, { geo: TOWN }),
    host = again.join('', { me: ann.me });
  host.act({ set: 'edges', v: 'wrap' });
  assert.deepEqual(again.g().opt, { speed: 'fast', edges: 'wrap', slipstream: 25 });
  host.say({ t: 'menu' });
  host.say({ t: 'start', game: 'mindreader' });
  const cats = again.g().opt.cats;
  host.say({ t: 'menu' });
  host.say({ t: 'start', game: 'battle' });
  assert.deepEqual([again.g().opt.coffee, again.g().opt.every, again.g().opt.pieces], [false, null, 4]);
  assert(!cats.includes('Travel') && cats.includes('Food'));
}
// ---- a game may refuse something because of a setting
{
  const { taste } = options.known.brew,
    { refuse } = taste;
  taste.refuse = (c, v) => (v === 'odd' && !c.settings.horns ? say('No') : null);
  const x = room('brew').start();
  x.set('taste', 'odd');
  assert.equal(x.opt().taste, 'odd');
  x.ann.say({ t: 'set', id: 'horns', value: false });
  x.r.wait();
  assert.equal(x.opt().taste, 'mild');
  x.ann.error = null;
  x.set('taste', 'odd');
  assert.equal(x.ann.error, 'No');
  taste.refuse = refuse;
}
use(shipped);
delete parts.games.brew;
assert(!logs.some(l => l.includes('!!')), logs.join('\n'));

// ---- npm run options, with a file that's fine, one that isn't JSON, and none
{
  const copy = copyOfUs(),
    file = path.join(copy.dir, 'games/options.json'),
    rooms = path.join(copy.dir, 'rooms'),
    list = (...words) =>
      execFileSync('node', ['options.js', ...words], {
        cwd: copy.dir,
        encoding: 'utf8',
        env: { ...process.env, ROOMS: rooms },
      });
  const write = v => fs.writeFileSync(file, typeof v === 'string' ? v : JSON.stringify(v));
  try {
    write('{"snake": {"speed": {"default": "chill",}}}');
    assert.match(list(), /speed +choice +shown +chill +\[normal\][^]*!! games\/options\.json:\n +- it can’t be read/);
    write({
      snake: { speed: { default: 'chill', show: false } },
      rules: [{ when: 'players.count > 6', set: { 'snake.speed': 'fast' } }, { set: { 'snake.sped': 1 } }],
    });
    assert.match(
      list('snake'),
      /speed +choice +hidden +\[chill\].*<- default in options\.json[^]*snake has no option "sped"/
    );
    assert(!/\npin/.test(list('snake')));
    assert.match(list('snake', 'players.count=7'), /\[fast\].*<- set by rule 1: players\.count > 6/);
    assert.match(list('snake', 'options.edges=walls'), /\[walls\].*<- as if chosen by hand/);
    assert.match(list('room', 'room.level=G'), /bets +switch +shown +on +\[off\].*room\.level/);
    fs.mkdirSync(rooms);
    fs.writeFileSync(
      path.join(rooms, 'BCDF.json'),
      JSON.stringify({
        code: 'BCDF',
        screen: 'menu',
        players: [],
        settings: { bets: false },
        chosen: { snake: { edges: 'walls' } },
      })
    );
    assert.match(list('BCDF'), /bets .*\[off\].*chosen in this room[^]*\[walls\].*chosen in this room/);
    fs.rmSync(file);
    assert.match(list(), /\[normal\][^]*is fine/);
  } finally {
    copy.remove();
  }
}
// ---- a list that's too long for a row of buttons: the phone gets what's chosen, and asks for the rest when it's opened
{
  const x = room('pack').start(),
    form = () => x.pick('where'),
    ask = who => {
      const before = who.got.length;
      who.say({ t: 'values', of: 'pack.where' });
      return who.got.slice(before).find(m => m.t === 'values');
    };
  assert.deepEqual(
    [form().of, form().on, form().text, form().options],
    ['pack.where', ['Rome', 'mild'], 'Rome, Easy', undefined]
  );
  const { list } = ask(x.ann);
  assert.equal(list.length, 13);
  const before = looked;
  assert.deepEqual(ask(x.ann).list, list);
  assert.equal(looked, before, 'the names are worked out once, however often it’s opened');
  assert.deepEqual(list.slice(0, 5).map(o => [o.v, !!o.top, o.note]), [
    ['Rome', true, undefined],
    ['mild', true, undefined],
    ['Oslo', true, 'Our guess'],
    ['Baku', false, undefined],
    ['Bern', false, undefined],
  ]); // prettier-ignore
  assert.deepEqual(list[0].also, ['Roma']);
  assert(list[1].also.includes(say.render('zh', say('Easy'))), 'not to be found in Chinese');
  assert.equal(ask(x.bob), undefined, 'somebody who can’t choose');
  x.set('where', []);
  assert.deepEqual(form().on, ['Rome', 'mild'], 'at least one');
  x.set('where', Object.keys(CITIES));
  assert.equal(form().text, 'Oslo, Bern, Rome, Lima and 7 more');
  x.set('where', [...Object.keys(CITIES), 'mild', 'strong']);
  assert.equal(form().text, 'All of them');
  x.ann.say({ t: 'set', id: 'horns', value: false });
  assert.equal(ask(x.ann).list.length, 12, 'one that isn’t possible now');
}

// ---- a "why" that isn't a text is left out, or it could take the host's page with it
for (const why of [{ $join: 5 }, { $region: 'nowhere' }, { a: 1 }, 5, null]) {
  const at = logs.length,
    x = room('snake', { rules: [{ set: { 'room.horns': false }, why }] });
  assert.equal(x.setting('horns').sub, 'Set by this server');
  assert.deepEqual(logs.slice(at).filter(l => l.startsWith('!!')), []); // prettier-ignore
}

// ---- a view goes out with every tap, so the settings are worked out once for all of it, and once more for the host's phone. Not for each
// screen or text. And of a long list only what's chosen is looked at.
{
  const x = room('snake'),
    { labels } = parts,
    { ratings } = labels; // asked for once each time
  let times = 0;
  labels.ratings = () => (times++, ratings());
  const count = () => {
    times = 0;
    x.r.room.flush();
    return times;
  };
  x.r.tv();
  assert(count() <= 2, times + ' times');
  x.r.tv();
  for (const name of ['Cy', 'Di', 'Ed']) x.r.join(name);
  assert(count() <= 2, times + ' times with more screens');
  labels.ratings = ratings;

  let read = 0;
  const values = Object.fromEntries(
      Object.keys(CITIES).concat('Graz', 'Cali').map(v => [v, { get label() { return read++, v; } }]) // prettier-ignore
    ),
    form = types.draw({ type: 'many', values }, ['Oslo', 'Cali'], { of: 'x.y' });
  assert.deepEqual([form.on, english(form.text)], [['Oslo', 'Cali'], 'Oslo, Cali']);
  assert(read <= 4, read + ' names read for two');
}

// ---- Settings: which section, what isn't as usual, and back again
{
  const { known } = options,
    x = room('snake', { room: { horns: { default: false } }, rules: [{ when: 'room.level == "R"', default: { 'room.powerups': false } }] }),
    item = id => x.setting(id),
    usual = () => x.ann.view.settings.room.filter(o => o.usual !== undefined).map(o => o.id + ' ' + english(o.usual)).join(); // prettier-ignore
  const set = (id, value) => x.ann.say({ t: 'set', id, value });
  for (const [id, def] of Object.entries(known.room))
    assert(
      parts.settings.SECTIONS.some(s => s.id === def.section),
      id + ' has no section'
    );
  assert.equal(usual(), '');
  set('horns', false);
  assert.equal(usual(), '', 'the same as this server’s own default');
  set('horns', true);
  set('spend', 'game');
  assert.equal(usual(), 'spend All your points,horns Off');
  set('powerups', true);
  assert.equal(usual(), 'spend All your points,horns Off');
  set('shake', false);
  set('horns', false);
  x.ann.say({ t: 'unset', section: 'tricks' });
  set('horns', true);
  assert.equal(usual(), 'spend All your points,horns Off', 'one that wasn’t there just then is still changed');
  set('powerups', true);
  set('level', 'R');
  assert.equal(
    usual(),
    'level Everybody,powerups Off,spend All your points,horns Off',
    'a rule’s default is the usual one'
  );
  x.bob.say({ t: 'unset', section: 'bets' });
  for (const junk of [{}, { section: 'x' }, { section: null, id: '__proto__' }, { id: ['spend'] }])
    x.ann.say({ t: 'unset', ...junk });
  assert.equal(x.r.state().settings.spend, 'game', 'nobody asked for that');
  x.ann.say({ t: 'unset', section: 'bets' });
  assert.equal(usual(), 'level Everybody,powerups Off,horns Off');
  x.ann.say({ t: 'unset', id: 'level' });
  assert.equal(usual(), 'horns Off');
  // One from elsewhere, such as a pack: where it says, or at the end. A section without anything isn't there.
  const sections = () => x.ann.view.settings.sections.map(s => s.id).join();
  assert.equal(sections(), 'tonight,people,packs,bets,tricks,tv,bots');
  known.room.zoo = { type: 'switch', label: say('Horns'), section: 'packs' };
  known.room.odd = { type: 'switch', label: say('Horns'), section: 'nowhere' };
  x.ann.say({ t: 'unset' });
  x.r.wait && x.r.wait();
  assert.equal(sections(), 'tonight,people,packs,bets,tricks,tv,bots,other');
  assert.equal(item('odd').section, 'other');
  delete known.room.zoo;
  delete known.room.odd;
}
console.log('PASS');
