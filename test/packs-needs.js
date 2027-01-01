// Packs that need others, or a version of Couchbox: which are set aside, what the owner and the host read, and that nothing else notices.
const { tempDir } = require('./temp');
const { assert, english, ROOT, run, startServer, until } = require('./helpers'),
  connect = require('../bots/client'),
  needs = require('../needs'),
  parts = require('../games'),
  { version } = require('../package.json'),
  { spawnSync } = require('child_process'),
  fs = require('fs'),
  path = require('path');

// ---- versions
const ALL = ['0.0.3', '0.2', '0.2.9', '0.3', '1.2', '1.2.3', '1.2.3.4', '1.2.10', '1.10', '2', '3.0.1'];
for (const [wanted, fine, words] of [
  ['*', ALL.join(' '), ''],
  ['1.2', '1.2 1.2.3 1.2.3.4 1.2.10', '1.2'],
  ['1.2.3', '1.2.3 1.2.3.4', '1.2.3'],
  ['1.2.3.4', '1.2.3.4', '1.2.3.4'],
  ['1', '1.2 1.2.3 1.2.3.4 1.2.10 1.10', '1'],
  ['^1.2.3', '1.2.3 1.2.3.4 1.2.10 1.10', '1.2.3 or newer, but older than 2'],
  ['^0.2', '0.2 0.2.9', '0.2 or newer, but older than 0.3'],
  ['^0.0.3', '0.0.3', '0.0.3 or newer, but older than 0.0.4'],
  ['^0', '0.0.3 0.2 0.2.9 0.3', '0 or newer, but older than 1'],
  ['>=1.10', '1.10 2 3.0.1', '1.10 or newer'],
  ['> 1.2 <= 2', '1.2.3 1.2.3.4 1.2.10 1.10 2', 'newer than 1.2, but 2 or older'],
  ['<0.3', '0.0.3 0.2 0.2.9', 'older than 0.3'],
]) {
  assert.equal(ALL.filter(v => !needs.differs(v, wanted)).join(' '), fine, wanted);
  assert.equal(needs.words(wanted), words);
}
assert.deepEqual([needs.differs('1.1', '^1.2'), needs.differs('2', '^1.2'), needs.differs(undefined, '1')], ['old', 'new', 'old']); // prettier-ignore
assert.equal(needs.differs(undefined, '*'), null);
for (const bad of ['', 'latest', '1.x', '~1.2', '1.2 || 2', '>=', 'v1', '1.2.3.4.5', 5, null, ['1']])
  assert.throws(() => needs.range(bad), /isn’t a/, String(bad));

// ---- who is set aside, and why
{
  const p = (version, its) => ({ name: 'X', version, needs: its }),
    out = needs.unmet(
      {
        base: p('1.0'),
        fine: p('1', { base: '^1', couchbox: '>=0.2' }),
        old: p('1', { base: '>=1.1' }),
        gone: p('1', { nowhere: '*' }),
        self: p('1', { self: '*' }),
        ring: p('1', { rong: '*' }), // each other: both can be used
        rong: p('1', { ring: '1' }),
        chain: p('1', { old: '*' }),
        chain2: p('1', { chain: '*', nowhere: '*' }), // what has to be done first counts
        future: p('1', { couchbox: '^9' }),
      },
      '0.2.5'
    );
  assert.deepEqual(Object.fromEntries(Object.entries(out).map(([id, x]) => [id, x.why + ' ' + x.id])), {
    old: 'old base',
    gone: 'missing nowhere',
    chain: 'aside old',
    chain2: 'missing nowhere',
    future: 'old couchbox',
  });
}

// ---- What packs are given (games/kit.js). If this fails: packs elsewhere rely on it. For something new, or something they'd notice, raise
// the version in package.json, the second number while the first is 0. Then the list here.
assert.deepEqual([version.split('.').slice(0, 2).join('.'), Object.keys(parts.kit).sort().join(' ')], KIT()); // prettier-ignore
// The same for how bots play them (bots/kit.js)
assert.equal(
  Object.keys(require('../bots/kit')).sort().join(' '),
  'area between claude clock doodles feel forms gauss imagine picture pool sign words'
);
assert.deepEqual(parts.kit.pool('doodle'), require('../games/doodle-prompts'));
assert.deepEqual(
  ['items', 'units'].map(k => Object.keys(parts.kit[k]).join(' ')),
  ['mark oldest pick rotate unasked', 'distance radius']
);
assert.throws(() => parts.kit.pool('jokes'), /no questions called jokes, only trivia/);

const GAME = title => `module.exports = ({ rounds, say }) => ({
  ...rounds({ total: 1, secs: 2, tv: () => ({ title: '${title}' }), phone: () => ({ title: '${title}' }) }), name: '${title}', rules: [say('Wait')] });`; // prettier-ignore
run(async cleanup => {
  const dir = tempDir('needs'),
    write = (name, text) => {
      const to = path.join(dir, name);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.writeFileSync(to + '.new', typeof text === 'string' ? text : JSON.stringify(text));
      fs.renameSync(to + '.new', to);
    },
    check = name => {
      const { stdout, status } = spawnSync('node', ['check-packs.js', ...(name ? [path.join(dir, name)] : [])], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, PACKS: dir } }); // prettier-ignore
      return { out: stdout, ok: status === 0 };
    };
  cleanup.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  write('pond/pack.json', { name: 'Pond', version: '1.0' });
  write('pond/lib/ducks.js', 'module.exports = "Duck Race";');
  write('pond/games/toad.js', GAME('Toad'));
  // It uses code of the other one, so without that it can't even load
  write('beach/pack.json', { name: 'Beach', needs: { pond: '^1' } });
  write(
    'beach/games/duck.js',
    `const name = require('../../pond/lib/ducks');\n` + GAME('Duck').replace("name: 'Duck'", 'name')
  );
  // Made for a newer Couchbox
  write('later/pack.json', { name: 'Later', needs: { couchbox: '>=99' } });
  write('later/games/soon.js', `module.exports = kit => kit.fromTheFuture({ name: 'Soon' });`);
  write('later/questions/comeback.txt', 'What people say in the year 3000');
  // It only adds to a game, and that isn't here
  write('extra/pack.json', { name: 'More Crabs' });
  write('extra/questions/crab.txt', 'Why do crabs walk like that?');
  write('odd/pack.json', { name: 'Odd', needs: { pond: 'latest' } });
  write('couchbox/pack.json', { name: 'Us' });

  const server = await startServer({ PACKS: dir });
  cleanup.push(server.stop);
  const code = await server.openRoom(),
    ann = connect({ url: server.url, code, name: 'Ann' });
  cleanup.push(ann.close);
  await until(() => ann.v, 'Ann'); // the first one is the host, so Bob comes later. When both came at once, it was sometimes him
  const bob = connect({ url: server.url, code, name: 'Bob' });
  cleanup.push(bob.close);
  await until(() => bob.v, 'Bob');
  ann.send({ t: 'menu' });
  await until(() => ann.v.cards, 'the menu');
  const names = () => ann.v.cards.map(x => x.name),
    form = id => ann.v.settings.room.find(o => o.id === 'packs.' + id),
    logged = what => server.log().split(what).length - 1;
  assert(names().includes('Duck Race') && names().includes('Toad') && !names().includes('Soon'));
  assert.deepEqual([form('later').on, form('later').fixed, form('later').sub], [false, true, 'Needs a newer Couchbox']);
  assert(!/Later/.test(JSON.stringify(ann.v.more)), 'nobody can switch it on');
  assert.equal(form('extra').sub, 'Some of it is for Crab, which isn’t here');
  ann.send({ t: 'set', id: 'packs.later', value: true });
  ann.send({ t: 'start', game: 'soon' });
  const log = server.log();
  assert.match(log, new RegExp('Later is set aside: it needs Couchbox 99 or newer, and this is ' + version));
  assert.match(log, /\d packs: .*crab\.txt waits for a game called crab, which isn’t here/);
  assert.match(log, /odd.pack\.json can’t be used: “latest” isn’t a version/);
  assert.match(log, /couchbox.pack\.json can’t be used: .*needs another name/);
  assert(!/fromTheFuture|soon doesn’t load/.test(log), 'it was loaded');

  // What it needs goes away in the middle of its game: that's played to the end, and only then it's gone
  ann.send({ t: 'start', game: 'duck' });
  await until(() => server.state().screen === 'game', 'the ducks');
  fs.renameSync(path.join(dir, 'pond'), dir + '-pond');
  cleanup.push(() => fs.rmSync(dir + '-pond', { recursive: true, force: true }));
  await until(
    () => logged('Beach is set aside: it needs Pond 1 or newer, but older than 2, which isn’t here'),
    'the log'
  );
  await until(() => form('beach').sub === 'Needs Pond', 'the host to see why');
  for (let i = 0; i < 3; i++) {
    await new Promise(r => setTimeout(r, 400));
    assert.deepEqual([server.state().screen, server.state().gameId], ['game', 'duck'], 'it was stopped');
  }
  await until(() => server.state().screen === 'final', 'the end of it', 30000);
  await until(() => ann.v.buttons, 'the end of it on the phone');
  assert(!ann.v.buttons.some(b => /again/.test(b.label)));
  ann.send({ t: 'menu' });
  await until(() => ann.v.cards, 'the menu');
  assert(!names().includes('Duck Race') && !names().includes('Toad') && names().includes('Brain Freeze'));
  ann.send({ t: 'start', game: 'duck' });
  // It's back, in a version that's too new, and then the right one
  fs.renameSync(dir + '-pond', path.join(dir, 'pond'));
  write('pond/pack.json', { name: 'Pond', version: '2.0' });
  await until(() => form('beach').sub === 'Needs an older Pond', 'the new version');
  assert.equal(server.state().screen, 'menu');
  write('pond/pack.json', { name: 'Pond', version: '1.4' });
  await until(() => names().includes('Duck Race') && form('beach').on, 'all to be fine');
  assert.equal(logged('Beach has all it needs now'), 1);
  // A script its game uses changes, in the other pack
  write('pond/lib/ducks.js', 'module.exports = "Duck Parade";');
  await until(() => names().includes('Duck Parade'), 'the other pack’s new script');
  // ...into one that never ends, so the game is left out, and into one that's fine again
  write('pond/lib/ducks.js', 'for (;;);');
  await until(() => logged('duck is left out') && !names().includes('Duck Parade'), 'it to be left out', 15000);
  write('pond/lib/ducks.js', 'module.exports = "Duck Dance";');
  await until(() => names().includes('Duck Dance'), 'another chance');
  // Another comes in pieces: first what says it's there, and what the game uses a while later
  write('late/pack.json', { name: 'Late', needs: { base: '1' } });
  write(
    'late/games/newt.js',
    `const name = require('../../base/lib/newts');\n` + GAME('Newt').replace("name: 'Newt'", 'name')
  );
  write('base/pack.json', { name: 'Base', version: '1' });
  await until(() => logged('newt doesn’t load'), 'it to fail');
  write('base/lib/newts.js', 'module.exports = "Newt Hunt";');
  await until(() => names().includes('Newt Hunt'), 'the rest of it');
  assert.equal(logged('Later is set aside'), 1, 'every second');
  assert(!/client code changed/.test(server.log().slice(log.length)), 'pages loaded again');

  // ---- npm run packs
  const all = check();
  assert(all.ok && /^later +Later +set aside/m.test(all.out) && /^pond +Pond 1\.4 +on +Toad/m.test(all.out), all.out);
  assert(/^!! Later is set aside/m.test(all.out) && !/^!! .*crab/m.test(all.out), all.out);
  for (const [name, ok, ...say] of [
    ['pond', true, /^READY\.$/m],
    ['beach', true, /needs pond \^1/, /^READY\.$/m],
    ['extra', true, /waits for a game called crab/, /Nothing in it does anything here yet/, /^READY\.$/m],
    ['later', false, /NOT READY:\n- Later is set aside: it needs Couchbox 99 or newer/],
    ['odd', false, /“latest” isn’t a version/],
  ]) {
    const it = check(name);
    for (const what of say) assert.match(it.out, what);
    assert.equal(it.ok, ok, name + ': ' + it.out);
  }
  write('beach/games/duck.js', 'module.exports = {');
  write('beach/questions/trivia.txt', 'Sea|How deep?|Very\n');
  const bad = check('beach');
  assert(!bad.ok && /- duck doesn’t load/.test(bad.out) && /trivia\.txt, line 1 is left out: it has 3 parts/.test(bad.out), bad.out); // prettier-ignore
  assert(!check('nope').ok);
  // What's left out for other reasons is named too, and none of it stops anybody
  write('bad/pack.json', { name: 'Bad' });
  write(
    'bad/questions/comeback.txt',
    'Hello there [XXX]\nA terrible slogan for a dentist\nToo | many\n  tl: a | b\nThe worst thing to say to a snail\n'
  );
  write('bad/questions/.txt', 'x');
  const { out } = check('bad');
  assert.match(out, /comeback: 1 question,/);
  assert.match(out, /Not a label: \[XXX\], so this is left out: Hello there/);
  assert.match(out, /left out as we have it: A terrible slogan/);
  assert.match(out, /line 3 is left out/);
  assert(!/line 4/.test(out), 'its translation isn’t the problem');
  write('bad/pack.json', { name: 'Bad', share: '0.2' });
  assert.match(check('bad').out, /"share" should be a number/);
});
function KIT() {
  return [
    '0.2',
    'INTRO allDone any arena asking award believed betRound breathe chips choices drawing enter excused items late looks namesOf norm note num pastGrace picked played pool press pressed quick reaction rounds rows say scoreboard secretly setup shop shuffle skipping stick text tooFew units valid votersFor waitFor waiting who whole',
  ];
}
