// Packs: which games are on the menu, the host's switches, what the server's file says, and packs that come and go while it runs.
const { assert, english, run, startServer, until } = require('./helpers'),
  { open } = require('./pretend-room'),
  connect = require('../bots/client'),
  parts = require('../games'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const { options } = parts;

let n = 0;
function party(more) {
  const r = open('PA' + String.fromCharCode(65 + Math.floor(n / 26), 65 + (n++ % 26)), more),
    tv = r.tv(),
    ann = r.join('Ann'),
    bob = r.join('Bob');
  const x = {
    r,
    tv,
    ann,
    bob,
    say: (who, m) => (who.say(m), r.wait()),
    set: (id, value, who = ann) => x.say(who, { t: 'set', id, value }),
    menu: (who = bob) => who.view.cards.map(c => c.id),
    onTv: () => tv.view.menu.map(c => c.id),
    has: id => {
      const all = [x.menu(ann), x.menu(bob), x.onTv()].map(list => list.includes(id));
      assert(
        all.every(v => v === all[0]),
        id + ' isn’t the same on all screens: ' + all
      );
      return all[0];
    },
    form: id => ann.view.settings.room.find(o => o.id === 'packs.' + id),
    more: () => ann.view.more && english(ann.view.more.sub),
  };
  x.say(ann, { t: 'menu' });
  return x;
}

// ---- a new room: everything for ordinary people, and what's for small children is two taps away
{
  const x = party();
  assert(
    ['farm', 'hop'].every(id => !x.has(id)),
    'games for small children'
  );
  for (const id of Object.keys(parts.games)) if (!['farm', 'hop'].includes(id)) assert(x.has(id), id);
  assert.equal(x.more(), 'Farm: Tractor Time, Hay Hop');
  assert.equal(x.ann.view.more.open, 'packs');
  assert(!x.bob.view.more, 'only the host can switch them');
  assert.equal(english(x.form('farm').sub), 'For small children · Tractor Time, Hay Hop');
  assert.equal(x.form('farm').on, false);
  // Small children are playing: they're there by themselves, and first on phones, as nothing jumps to the end of a long list
  x.set('level', 'G');
  assert(x.has('farm') && x.has('hop'));
  assert.deepEqual(x.menu().slice(0, 2).sort(), ['farm', 'hop']);
  assert.equal(x.form('farm').usual, undefined, 'nobody chose that');
  assert.equal(x.more(), null);
  x.set('level', 'PG');
  assert(!x.has('farm'));
  // By hand, for everybody
  x.set('packs.farm', true, x.bob);
  assert(!x.has('farm'), 'somebody who isn’t the host');
  x.set('packs.farm', true);
  assert(x.has('farm') && x.has('hop'));
  assert.equal(english(x.form('farm').usual), 'Off');
  x.say(x.ann, { t: 'unset', section: 'packs' });
  assert(!x.has('farm'), 'back to usual');
  x.set('packs.farm', true);
  x.say(x.ann, { t: 'unset', id: 'packs.farm' });
  assert(!x.has('farm'));
  // The host's word counts more than who's playing
  x.set('packs.farm', false);
  x.set('level', 'G');
  assert(!x.has('farm'));
  for (const junk of ['packs.', 'packs.nope', 'packs.__proto__', 'packs', ['packs.farm'], null]) x.set(junk, true);
  assert.deepEqual(x.r.state().chosen.packs, { farm: false });
}

// ---- what a room has played stays, also with bots or cut short, and until the host says otherwise
{
  const x = party();
  x.set('level', 'G');
  x.say(x.ann, { t: 'start', game: 'hop' });
  assert.equal(x.r.state().gameId, 'hop');
  x.say(x.ann, { t: 'menu' });
  x.set('level', 'PG');
  assert(x.has('farm') && x.has('hop'));
  x.set('packs.farm', false);
  assert(!x.has('hop'));
  assert.deepEqual(options.decide({ S: { plays: { farm: 0 } } }).packs.farm, true, 'only with bots');
  assert.deepEqual(options.decide({ S: { plays: { fib: 3 } } }).packs.farm, false);
}

// ---- off in the middle of its game: that goes on, and then it's gone
{
  const x = party();
  x.say(x.ann, { t: 'start', game: 'snake' });
  x.set('packs.arcade', false);
  assert.deepEqual([x.r.state().screen, x.r.state().gameId], ['game', 'snake']);
  x.r.skipTo(x.ann, s => s.screen === 'final');
  assert.deepEqual(
    x.ann.view.buttons.map(b => english(b.label)),
    ['Back to menu']
  );
  x.say(x.ann, { t: 'menu' });
  assert(!['snake', 'maze', 'blast'].some(x.has));
  assert.match(x.more(), /^Arcade: Snake Pit, .*Farm/);
}

// ---- votes for what goes don't count, and there's nothing to wait for. One that has won already is played.
{
  const x = party();
  x.say(x.bob, { t: 'vote', game: 'snake' });
  assert(x.r.state().menu.deadline);
  x.set('packs.arcade', false);
  assert.deepEqual([x.r.state().menu.votes, x.r.state().menu.deadline], [{}, 0]);
  x.say(x.bob, { t: 'vote', game: 'snake' });
  assert.deepEqual(x.r.state().menu.votes, {}, 'from a page that’s behind');
  x.say(x.bob, { t: 'vote', game: 'tag' });
  x.say(x.ann, { t: 'vote', game: 'tag' });
  assert.equal(x.r.state().menu.result.id, 'tag');
  x.set('packs.playground', false);
  assert(
    x.tv.view.menu.some(c => c.id === 'tag'),
    'the TV shows what won'
  );
  x.r.wait(4000);
  assert.deepEqual([x.r.state().screen, x.r.state().gameId], ['game', 'tag']);
}
// A surprise is never one that's off.
{
  const x = party();
  for (const id of Object.keys(options.known.packs)) x.set('packs.' + id, false);
  const left = x.menu();
  assert.deepEqual(left.slice().sort(), ['brawl', 'comeback', 'doodle', 'fib', 'mindreader', 'oddone', 'random', 'trivia']); // prettier-ignore
  for (let i = 0; i < 25; i++) {
    for (const who of [x.ann, x.bob]) x.say(who, { t: 'vote', game: 'random' });
    assert(left.includes(x.r.state().menu.result.id), x.r.state().menu.result.id);
    x.r.wait(4000);
    x.say(x.ann, { t: 'menu' });
  }
}

// ---- the server's file: where a switch starts, and locks
{
  const using = (file, fn) => {
    options._.use(file);
    try {
      fn(party());
    } finally {
      options._.use({});
    }
  };
  const wrong = () => parts.optionsCheck.problems(parts.games);
  using({ packs: { cards: { default: false }, farm: { default: true } } }, x => {
    assert(!x.has('poker') && x.has('farm'));
    x.set('packs.cards', true);
    assert(x.has('poker'), 'the host counts more');
    assert.deepEqual(wrong(), []);
  });
  using({ packs: { cards: { default: false, show: false }, farm: { show: false } } }, x => {
    assert(!x.form('cards') && !x.form('farm') && x.more() === null, 'to see on the phone');
    x.set('packs.cards', true);
    x.say(x.ann, { t: 'start', game: 'poker' });
    assert(!x.has('poker') && x.r.state().screen === 'menu', 'it’s locked');
  });
  using({ rules: [{ when: 'players.count > 1', set: { 'packs.arcade': false }, why: 'Too loud' }, { when: 'packs.arcade', default: { 'room.horns': false } }] }, x => {
    assert(!x.has('snake') && !/Arcade/.test(x.more()));
    assert.deepEqual([x.form('arcade').fixed, x.form('arcade').sub], [true, 'Too loud']);
    x.say(x.ann, { t: 'start', game: 'snake' });
    assert.equal(x.r.state().screen, 'menu', 'a rule locks it too');
    assert.equal(options.decide({ S: x.r.state() }).room.horns, false, 'alone: Arcade is on, so the rule about it holds');
    assert.deepEqual(wrong(), []);
  }); // prettier-ignore
  options._.use({ packs: { nope: { default: true }, farm: { default: 'yes' } } });
  assert.match(wrong().join('\n'), /packs has no option "nope"[^]*packs\.farm can’t be "yes"/);
  options._.use({});
}

// ---- hearts for a game that isn't here stay with the person
{
  const { r } = party(),
    { me } = party().ann,
    cy = r.join('Cy', { me: { ...me, id: undefined, ...keys(), rev: 9, name: 'Cy', favs: ['fib', 'crab', 'fib', '__proto__', 5, 'x'.repeat(99)] } }); // prettier-ignore
  r.wait();
  assert.deepEqual(r.p('Cy').favs, ['fib', 'crab']);
}
function keys() {
  const token = 'ab'.repeat(12);
  return { token, id: require('../keys').idOf(token) };
}

// ---- on a real server: a pack from another folder comes, changes and goes while it runs, and a bad one hurts nobody
const GAME = (title, more = '') => `module.exports = ({ rounds, say }) => ({
  ...rounds({ total: 1, secs: 4, tv: () => ({ title: '${title}' }), phone: () => ({ title: '${title}' }) }), name: '${title}', rules: [say('Wait')], ${more} });`;
run(async cleanup => {
  // A pack that's replaced is away for a moment, and its game may be on: nothing is gone until it stays away. Looked at as often as we like.
  {
    const packs = require('../packs'),
      all = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-away-')),
      [dir, file] = [path.join(all, 'pond'), path.join(all, 'pond/pack.json')],
      there = () => {
        const { packs: list, games } = packs.load(parts.kit);
        return ['pond' in list, 'toad' in games];
      };
    cleanup.push(() => fs.rmSync(all, { recursive: true, force: true }));
    process.env.PACKS = all;
    fs.mkdirSync(path.join(dir, 'games'), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ name: 'Pond', kit: 1 }));
    fs.writeFileSync(path.join(dir, 'games/toad.js'), GAME('Toad'));
    there();
    assert.deepEqual(there(), [true, true]);
    fs.renameSync(file, file + '-old');
    for (let i = 0; i < 3; i++) assert.deepEqual(there(), [true, true], 'gone at once');
    fs.renameSync(file + '-old', file);
    assert.deepEqual(there(), [true, true]);
    fs.renameSync(dir, all + '-pond');
    cleanup.push(() => fs.rmSync(all + '-pond', { recursive: true, force: true }));
    assert.deepEqual(there(), [true, true], 'the whole folder, gone at once');
    open('PAWY').wait(1000); // the clock only moves with a made-up room
    there();
    assert.deepEqual(there(), [false, false], 'still there');
    delete process.env.PACKS;
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-packs-')),
    write = (name, text) => {
      const to = path.join(dir, name);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.writeFileSync(to + '.new', typeof text === 'string' ? text : JSON.stringify(text));
      fs.renameSync(to + '.new', to);
    };
  cleanup.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  write('beach/pack.json', { name: 'Beach', about: 'Sand', kit: 1, games: ['fib', 'poker', 'gone'] });
  write('beach/games/crab.js', GAME('Crab Run'));
  write('beach/games/trivia.js', GAME('Not trivia'));
  write('beach/games/loop.js', 'for (;;);');
  write('later/pack.json', { name: 'Later', kit: 2 });
  write('Bad One/pack.json', { name: 'Bad', kit: 1 });
  write('torn/pack.json', '{ "name": ');
  write('off/pack.json', { name: 'Off', kit: 1, on: false });
  write('off/games/owl.js', GAME('Owl'));
  const server = await startServer({ PACKS: dir });
  cleanup.push(server.stop);
  const code = await server.openRoom(),
    ann = connect({ url: server.url, code, name: 'Ann' });
  cleanup.push(ann.close);
  await until(() => ann.v, 'Ann');
  ann.send({ t: 'menu' });
  await until(() => ann.v.cards, 'the menu');
  const names = () => ann.v.cards.map(x => x.name),
    form = id => ann.v.settings.room.find(o => o.id === 'packs.' + id),
    set = (id, value) => ann.send({ t: 'set', id: 'packs.' + id, value });
  assert(names().includes('Crab Run') && names().includes('Brain Freeze') && !names().includes('Not trivia'));
  assert.equal(form('beach').sub, 'Sand · Fib Factory, Crab Run'); // poker is in the Card Table already;
  assert(!names().includes('Owl') && ann.v.more.sub.includes('Off: Owl'));
  for (const what of [
    /Bad One.*small letters/,
    /later.*kit 2/,
    /torn.*can’t be used/,
    /called trivia already/,
    /isn’t there: gone/,
    /poker is in two packs/,
    /loop is left out/,
  ])
    // prettier-ignore
    assert.match(server.log(), what);
  set('beach', false);
  await until(() => !names().includes('Crab Run') && !names().includes('Fib Factory'), 'it to be off');
  set('beach', true);
  await until(() => names().includes('Crab Run'), 'it to be on');

  write('beach/games/crab.js', GAME('Crab Race'));
  await until(() => names().includes('Crab Race'), 'the new version');
  write('beach/games/crab.js', 'module.exports = {');
  await until(() => /crab doesn’t load, so the one from before stays/.test(server.log()), 'the log');
  assert(names().includes('Crab Race'));
  write('off/pack.json', { name: 'Night', kit: 1 });
  await until(() => names().includes('Owl') && form('off').label === 'Night', 'the pack that changed');
  write('off/pack.json', '{');
  await until(() => /off.pack.json can’t be used/.test(server.log()), 'the log');
  assert(names().includes('Owl'), 'the one from before stays');

  // Gone in the middle of its game, and back: the room is as it was
  ann.send({ t: 'start', game: 'owl' });
  await until(() => server.state().screen === 'game' && !ann.v.cards, 'the owls');
  fs.renameSync(path.join(dir, 'off'), dir + '-off');
  cleanup.push(() => fs.rmSync(dir + '-off', { recursive: true, force: true }));
  await until(() => ann.v.cards, 'the menu');
  assert(!names().includes('Owl') && !form('off'));
  set('beach', false);
  await until(() => !form('beach').on, 'the beach');
  fs.renameSync(path.join(dir, 'beach'), dir + '-beach');
  cleanup.push(() => fs.rmSync(dir + '-beach', { recursive: true, force: true }));
  await until(
    () => !form('beach') && names().includes('Fib Factory'),
    'a game of ours that was in it is in the core again'
  );
  fs.renameSync(dir + '-beach', path.join(dir, 'beach'));
  await until(() => form('beach') && !form('beach').on, 'what was chosen');
  assert(!names().includes('Fib Factory'));
});
