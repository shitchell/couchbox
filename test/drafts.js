// Draft games (drafts.js) on a real server: they come, change and go while it runs, a bad one hurts nobody, and points don't change.
const { tempDir } = require('./temp');
const { assert, run, sleep, startServer, until } = require('./helpers'),
  connect = require('../bots/client'),
  fs = require('fs'),
  path = require('path');
const GAME = (title, more = '') => `module.exports = ({ rounds, say, award }) => ({
  ...rounds({ total: 1, secs: 4, ready: 0, end: c => c.here.forEach(p => award(c, c.g.gain, p.id, ${'{score}'})),
    tv: () => ({ title: '${title}' }), phone: () => ({ title: '${title}' }) }),
  name: '${title}', rules: [say('Wait')], ${more} });`;
const game = (title, more, score = '70') => GAME(title, more).replace('{score}', score);
run(async cleanup => {
  const dir = tempDir('drafts'),
    file = name => path.join(dir, name + '.js'),
    // As they should be put there: whole, or not at all.
    write = (name, text) => {
      fs.writeFileSync(file(name) + '.new', text);
      fs.renameSync(file(name) + '.new', file(name));
    };
  cleanup.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  write('ducks', game('Ducks'));
  write('trivia', game('Not trivia')); // the name of a real one
  write('broken', 'module.exports = {');
  write('forever', 'for (;;);');
  const server = await startServer({ DRAFTS: dir, SPEED: 10 });
  cleanup.push(server.stop);
  const url = server.url,
    code = await server.openRoom(),
    ann = connect({ url, code, name: 'Ann' }),
    tv = connect({ url, code, tv: true });
  cleanup.push(ann.close, tv.close);
  await until(() => ann.v && tv.v, 'Ann');
  ann.send({ t: 'menu' });
  await until(() => ann.v.cards, 'the menu');
  const cards = () => ann.v.cards.map(x => x.id),
    names = () => ann.v.cards.map(x => x.name),
    logged = re => until(() => re.test(server.log()), re);

  // ---- there from the start: marked, and no real game is touched. On phones they have their own part, after the others; the TV starts with them
  assert.deepEqual(cards().slice(-3).sort(), ['draft-ducks', 'draft-trivia', 'random']);
  assert.deepEqual(
    ann.v.cards.filter(x => x.section).map(x => x.id),
    [cards().at(-3)],
    'one heading, where they begin'
  );
  const onTv = tv.v.menu.map(x => x.id);
  assert.deepEqual(onTv.slice(0, 2).sort(), ['draft-ducks', 'draft-trivia']);
  assert(
    ann.v.cards.every(x => !!x.fresh === x.id.startsWith('draft-')) && ann.v.cards.at(-2).icon,
    'marked, with an icon'
  );
  assert(names().includes('Brain Freeze') && cards().includes('trivia'), 'the real one is still there');
  assert(/!! draft-broken doesn’t load/.test(server.log()));
  assert(/!! draft-forever is left out/.test(server.log()), 'a loop while it loads');

  // ---- a new one, a changed one, one that goes
  write('later', game('Later'));
  await until(() => names().includes('Later'), 'the new one');
  assert.equal(cards()[0], 'draft-later', 'first, also while the menu is up');
  write('ducks', game('More ducks'));
  await until(() => names().includes('More ducks'), 'the change');
  write('ducks', 'module.exports = kit => ({ name: ');
  await logged(/draft-ducks doesn’t load, so the one from before stays/);
  assert(names().includes('More ducks'));
  fs.writeFileSync(file('later'), game('Even later')); // not in one go, but it's read when it's whole
  await until(() => names().includes('Even later'), 'one that was written to');
  fs.rmSync(file('later'));
  await until(() => !cards().includes('draft-later'), 'it to go');
  assert(!/games loaded[^]*games loaded/.test(server.log()), 'the real games were loaded again for a draft');

  // ---- points, wins and history stay as they are, also with a score that makes no sense
  const ends = async id => {
    ann.send({ t: 'start', game: id });
    await until(() => server.state().screen === 'game', id);
    await until(() => ann.m.game === id, 'the phone to hear which game it is, for bots');
    await until(() => server.state().screen === 'final', 'the end of ' + id);
    await until(() => tv.v.party, 'the winner');
    const p = server.state().players[0];
    assert.deepEqual([p.bank, p.wins], [2000, 0], id);
    assert(!fs.existsSync(path.join(server.dir, code + '.games.json')), 'it’s in the history');
    assert(
      tv.v.lines.some(l => /brand-new game, just for fun/.test(l)),
      'the TV says why'
    );
    ann.send({ t: 'menu' });
    await until(() => ann.v.cards, 'the menu again');
  };
  await ends('draft-ducks');
  write('odd', game('Odd', '', 'undefined'));
  await until(() => cards().includes('draft-odd'), 'the odd one');
  await ends('draft-odd');

  // ---- its file goes while it's on: back to the menu, and still no points
  write('ducks', game('Ducks', 'secs: 1').replace('secs: 4', 'secs: 400'));
  await until(() => names().includes('Ducks'), 'a long one');
  ann.send({ t: 'start', game: 'draft-ducks' });
  await until(() => server.state().screen === 'game', 'it');
  fs.rmSync(file('ducks'));
  await until(() => server.state().screen === 'menu', 'the menu, as it’s gone');
  assert.equal(server.state().players[0].bank, 2000);
  await until(() => ann.v.cards, 'the menu on the phone');

  // ---- one that never returns: only that game stops, and it stays away until its file changes
  write('stuck', game('Stuck', 'tick() { for (;;); }'));
  await until(() => cards().includes('draft-stuck'), 'the stuck one');
  const bob = connect({ url, code: await server.openRoom(), name: 'Bob' });
  cleanup.push(bob.close);
  await until(() => bob.v, 'another room');
  ann.send({ t: 'start', game: 'draft-stuck' });
  await logged(/!! draft-stuck is left out until its file changes: tick\(\): it didn’t return/);
  bob.send({ t: 'menu' });
  await until(() => bob.v.cards, 'the other room to go on');
  assert(!bob.v.cards.some(x => x.id === 'draft-stuck'));
  await server.restart();
  await until(() => bob.up && bob.v.cards, 'Bob to be back');
  assert(!bob.v.cards.some(x => /stuck|forever/.test(x.id)), 'back after a restart');
  write('stuck', game('Not stuck'));
  await until(() => bob.v.cards.some(x => x.name === 'Not stuck'), 'the better one');

  // ---- one that takes too long to load, once, without doing anything: as when this computer is busy with something else, or sleeps. That isn't
  // the game's fault, and it would be missing for good: Hay Hop was, until its file changed, after one busy moment.
  const once = path.join(dir, 'once.txt');
  write(
    'sleepy',
    `const fs = require('fs'), once = ${JSON.stringify(once)};
    if (!fs.existsSync(once)) { fs.writeFileSync(once, ''); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 4000); }
    ` + game('Sleepy')
  );
  await logged(/draft-sleepy wasn’t busy itself/);
  await until(() => bob.v.cards.some(x => x.name === 'Sleepy'), 'another try');

  // ---- the folder goes and comes back
  fs.renameSync(dir, dir + '-away');
  await until(() => !bob.v.cards.some(x => x.fresh), 'no drafts');
  fs.renameSync(dir + '-away', dir);
  await until(() => bob.v.cards.some(x => x.fresh), 'all of them again');
  await sleep(50);
}, 90);
