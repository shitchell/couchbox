// games/options.json: what each game's options are until somebody chooses, and which of them people see.
const { assert, copyOfUs } = require('./helpers'),
  { logs, open, parts, TOWN } = require('./pretend-room'),
  { execFileSync } = require('child_process'),
  fs = require('fs'),
  path = require('path'),
  setup = require('../games/setup');
const { fits, known, standards, use } = setup._;
let n = 0;
const start = (game, options, before) => {
  use(options);
  const r = open('PT' + 'BCDFGHJKLMNPQRSTVWXZ'[(n / 20) | 0] + 'BCDFGHJKLMNPQRSTVWXZ'[n++ % 20], { geo: TOWN }),
    ann = r.join('Ann');
  r.join('Bob');
  if (before) before(r, ann);
  use(options);
  ann.say({ t: 'start', game });
  return { r, ann, keys: () => (ann.view.picks || []).map(x => x.key).join() };
};

// ---- the file that's in the repo makes sense: real games, options and values
const file = JSON.parse(fs.readFileSync(path.join(__dirname, '../games/options.json'), 'utf8'));
for (const id of Object.keys(parts.games)) start(id, {});
for (const [id, options] of Object.entries(file)) {
  assert(known[id], id + ' in options.json has no options');
  for (const [key, it] of Object.entries(options)) {
    const { groups, defaults } = known[id];
    assert(groups[key], id + ' has no option ' + key);
    assert.deepEqual(
      Object.keys(it).filter(k => !['default', 'show'].includes(k)),
      [],
      id + ' ' + key
    );
    if ('default' in it)
      assert(fits(groups[key], defaults[key], it.default), id + ' ' + key + ' can’t be ' + it.default);
    if ('show' in it) assert.equal(typeof it.show, 'boolean');
  }
}

// ---- another default, which somebody can still change, and the room remembers that
{
  const { r, ann, keys } = start('snake', { snake: { speed: { default: 'chill' } } });
  assert.equal(r.g().opt.speed, 'chill');
  assert.equal(r.g().opt.edges, 'wrap');
  assert.equal(keys(), 'speed,edges');
  ann.act({ set: 'speed', v: 'fast' });
  assert.equal(r.g().opt.speed, 'fast');
  ann.say({ t: 'menu' });
  ann.say({ t: 'start', game: 'snake' });
  assert.equal(r.g().opt.speed, 'fast');
}
// ---- hidden: always the default, whatever a room remembers or a phone sends
{
  const { r, ann, keys } = start('snake', { snake: { speed: { default: 'chill', show: false } } }, (r, ann) => {
    use({});
    ann.say({ t: 'start', game: 'snake' });
    ann.act({ set: 'speed', v: 'fast' });
    ann.say({ t: 'menu' });
  });
  assert.equal(r.g().opt.speed, 'chill');
  assert.equal(keys(), 'edges');
  ann.act({ set: 'speed', v: 'fast' });
  assert.equal(r.g().opt.speed, 'chill', 'a phone changed what’s hidden');
}
// ---- all of them hidden: straight to the rules. In every game that has options, and it plays on from there.
for (const id of Object.keys(known).filter(id => parts.games[id])) {
  const all = Object.fromEntries(Object.keys(known[id].groups).map(key => [key, { show: false }])),
    { r, ann } = start(id, { [id]: all });
  assert.notEqual(r.g().phase, 'setup', id);
  if (id === 'pin') continue; // it needs a place first
  assert.equal(r.g().phase, 'intro', id);
  r.skipTo(ann, S => S.screen !== 'game' || S.g.phase !== 'intro');
  assert.equal(r.state().screen, 'game', id);
}
// a list where any number can be on
{
  const [some] = known.mindreader.defaults.cats.map(x => [x]),
    { r } = start('mindreader', { mindreader: { cats: { default: some } } });
  assert.deepEqual(r.g().opt.cats, some);
}
// ---- nonsense gets the built-in default
{
  const { groups, defaults } = known.snake;
  for (const bad of [
    { snake: 1 },
    { snake: { speed: 'fast' } },
    { snake: { speed: { default: 'warp' } } },
    { snake: { speed: { default: ['fast'] } } },
    { snake: { speed: { default: 'toString' } } },
  ])
    assert.deepEqual(standards('snake', groups, defaults, bad), defaults, JSON.stringify(bad));
}
use({});
assert(!logs.some(l => l.includes('!!')), logs.join('\n'));

// ---- a file that isn't JSON, or isn't there: everything starts, with the built-in ones
{
  const copy = copyOfUs(),
    options = path.join(copy.dir, 'games/options.json'),
    list = () => execFileSync('node', ['options.js'], { cwd: copy.dir, encoding: 'utf8' });
  try {
    fs.writeFileSync(options, '{"snake": {"speed": {"default": "chill",}}}');
    const text = list();
    assert(/!! options\.json/.test(text) && /speed +shown +chill +\[normal\]/.test(text), text);
    fs.writeFileSync(options, '{"snake": {"speed": {"default": "chill", "show": false}}}');
    assert(/speed +hidden +\[chill\]/.test(list()));
    fs.rmSync(options);
    assert(/\[normal\]/.test(list()));
  } finally {
    copy.remove();
  }
}
console.log('PASS');
