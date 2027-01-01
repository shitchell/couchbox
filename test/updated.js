// Couchbox is updated while it runs, and one of the files that are only read at the start is among those: nothing new is half taken in.
// The host hears of it, or, where something starts us again, it ends between two games.
const { assert, copyOfUs, english, run, startServer, until } = require('./helpers'),
  connect = require('../bots/client'),
  updated = require('../updated'),
  fs = require('fs'),
  path = require('path');
assert.deepEqual(
  [{}, { RESTARTS: '1' }, { RESTARTS: '0', SYSTEMD_EXEC_PID: process.pid + '' }, { SYSTEMD_EXEC_PID: process.pid + '' }, { SYSTEMD_EXEC_PID: '1' }].map(updated.comesBack), // prettier-ignore
  [false, true, false, true, false]
);
const sleep = ms => new Promise(r => setTimeout(r, ms));
run(async cleanup => {
  const { dir, remove } = copyOfUs();
  cleanup.push(remove);
  const change = (file, from, to) => {
      const at = path.join(dir, file),
        text = fs.readFileSync(at, 'utf8');
      assert(text.includes(from), file + ' has no ' + from);
      fs.writeFileSync(at, text.replace(from, to));
    },
    open = async env => {
      const server = await startServer({ RESTARTS: '0', ...env }, dir),
        code = await server.openRoom(),
        got = [],
        ann = connect({ url: server.url, code, name: 'Ann', on: { say: m => got.push(english(m)) } });
      cleanup.push(server.stop, ann.close);
      await until(() => ann.v, 'Ann'); // the first one is the host, so Bob comes later. When both came at once, it was sometimes him
      const bob = connect({ url: server.url, code, name: 'Bob' });
      cleanup.push(bob.close);
      await until(() => bob.v, 'Bob');
      ann.send({ t: 'menu' });
      await until(() => ann.v.cards, 'the menu');
      return { server, ann, bob, got, page: async f => (await fetch(server.url + '/' + f)).text(), names: () => ann.v.cards.map(c => c.name) }; // prettier-ignore
    },
    updates = server => server.log().split('Couchbox was updated').length - 1;

  // ---- nobody starts it again: it stays whole as it was, until somebody does
  {
    const { server, ann, page, names } = await open(),
      was = await page('tv.js');
    // Written again as it was, as git does, and what may change while it runs
    fs.writeFileSync(path.join(dir, 'room.js'), fs.readFileSync(path.join(dir, 'room.js')));
    change('games/brawl.js', "exports.name = 'Bumper Brawl'", "exports.name = 'Ice Brawl'");
    await until(() => names().includes('Ice Brawl'), 'a new game');
    change('public/tv.js', '//', '// once more');
    await until(async () => (await page('tv.js')) !== was, 'a new page');
    assert.equal(updates(server), 0, server.log());
    // Git is at it, and hasn't come to our own files yet
    fs.mkdirSync(path.join(dir, '.git'));
    fs.writeFileSync(path.join(dir, '.git/index.lock'), '');
    const now = await page('tv.js');
    change('games/brawl.js', "exports.name = 'Ice Brawl'", "exports.name = 'Fire Brawl'");
    change('public/tv.js', '//', '// and again');
    change('packs/arcade/games/snake.js', "'Snake Pit'", "'Worm Pit'");
    await sleep(2500);
    assert(
      names().includes('Ice Brawl') && names().includes('Snake Pit') && (await page('tv.js')) === now,
      'half of it'
    );
    change('room.js', '//', '// new');
    fs.renameSync(path.join(dir, '.git/index.lock'), path.join(dir, '.git/index'));
    await until(() => updates(server) === 1, 'the log', 6000);
    assert.match(server.log(), /Couchbox was updated \(room\.js\)\. Restart it/);
    await until(() => /was updated/.test(ann.v.note), 'the host to know');
    await sleep(2500);
    assert(
      names().includes('Ice Brawl') && names().includes('Snake Pit') && (await page('tv.js')) === now,
      'half of it'
    );
    assert(server.alive() && updates(server) === 1);
    await server.restart();
    await until(
      () => ann.v.cards && names().includes('Fire Brawl') && names().includes('Worm Pit'),
      'all of it',
      15000
    );
    assert.notEqual(await page('tv.js'), now);
    assert(!/was updated/.test(ann.v.note));
    server.stop();
  }
  // ---- something starts it again: it ends by itself, but not in the middle of a game
  {
    const { server, ann } = await open({ RESTARTS: '1' });
    ann.send({ t: 'start', game: 'brawl' });
    await until(() => server.state().screen === 'game', 'the game');
    change('room.js', '//', '// newer');
    await until(() => updates(server) === 1, 'the log', 6000);
    await sleep(3000);
    assert(server.alive() && server.state().screen === 'game', 'it ended in the middle of a game');
    ann.send({ t: 'menu' });
    await server.died(6000);
    assert.match(server.log(), /starting again, with the new version/);
    await server.boot();
    await until(() => ann.v.cards, 'the menu again', 15000);
    assert.equal(server.state().players.length, 2);
  }
});
