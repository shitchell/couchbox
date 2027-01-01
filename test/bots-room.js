// The bots as guests, through the real command line: joining, voting, a server restart, being removed, Ctrl-C, and going home
// when nobody else is there.
const { assert, ROOT, run, sleep, startServer, until } = require('./helpers'),
  connect = require('../bots/client'),
  { spawn } = require('child_process');
const SPEED = 5;
run(async cleanup => {
  const server = await startServer({ SPEED, BETS: '0' });
  cleanup.push(server.stop);
  const start = (...args) => {
    const p = spawn('node', ['bots', ...args, server.url], { cwd: ROOT, env: { ...process.env, SPEED } }),
      b = { p, out: '', status: null };
    cleanup.push(() => p.kill('SIGKILL'));
    for (const s of [p.stdout, p.stderr]) s.on('data', d => (b.out += d));
    p.on('exit', status => (b.status = status));
    return b;
  };
  const tv = connect({ url: server.url, tv: true });
  await until(() => tv.v && tv.v.qr, 'the TV');
  const { code } = tv.v,
    person = name => connect({ url: server.url, code, name }),
    ann = person('Ann');
  await until(() => ann.v, 'Ann');
  const names = () => tv.v.chips.filter(x => !x.off).map(x => x.name.split('  ')[0]),
    bots = () => names().filter(x => /^Bot /.test(x));

  // (Waiting for a person to be first is tested at the end.)
  // Without a code it only says what's there, even with a single room to choose from.
  const none = start('--n', '3');
  await until(() => none.status !== null, 'the usage', 5000);
  assert.equal(none.status, 1);
  assert(/Usage/.test(none.out) && none.out.includes(code + ' at ' + server.url), none.out);
  assert.deepEqual(
    server.state().players.map(p => p.name),
    ['Ann']
  );

  // Names that are taken are skipped.
  const adaPerson = person('Bot Ada');
  await until(() => adaPerson.v, 'somebody called Bot Ada');
  const first = start(code, '--n', '3');
  await until(() => bots().length === 4, 'three bots beside the impostor');
  assert(/Joining [A-Z]{4}/.test(first.out), first.out);
  const token = server.state().players.find(p => p.name === 'Bot Bolt').token;
  assert.equal(server.state().hostId, ann.me.id, 'the first person stays host');

  // Two people disagree: the bots stay out of it. Then they agree, and nobody waits for the countdown.
  const bea = person('Bea');
  await until(() => bea.v, 'Bea');
  ann.send({ t: 'menu' });
  await until(() => ann.v.cards && bea.v.cards, 'the menu');
  adaPerson.send({ t: 'vote', game: 'maze' }); // looks like a bot, so it doesn't count
  ann.send({ t: 'vote', game: 'maze' });
  bea.send({ t: 'vote', game: 'brawl' });
  await sleep(1000);
  const votes = Object.keys((server.state().menu || { votes: {} }).votes);
  assert.equal(votes.length, 3, 'bots voted in a tie');
  bea.send({ t: 'vote', game: 'maze' });
  await until(() => server.state().screen === 'game', 'the game', 3000);
  assert.equal(server.state().gameId, 'maze');
  bea.close();
  adaPerson.close();

  // A restart in the middle: the same players come back, not new ones.
  await until(() => tv.v.arena, 'the maze');
  const count = server.state().players.length;
  await server.restart();
  await until(() => ann.v && tv.v.arena && server.log().match(/resumed/), 'the room again');
  await sleep(1500);
  assert.equal(server.state().players.length, count);
  assert.equal(server.state().players.find(p => p.name === 'Bot Bolt').token, token);
  assert(!first.status, 'the bots gave up');

  // Removed by the host: that one stays away and the others stay.
  ann.send({ t: 'menu' });
  await until(() => ann.v.kick, 'the menu');
  ann.send({ t: 'kick', id: ann.v.kick.find(x => x.label === 'Bot Bolt').id });
  await until(() => /Bot Bolt left: The host removed you/.test(first.out), 'the goodbye');
  await sleep(700);
  assert(!server.state().players.some(p => p.name === 'Bot Bolt'));

  // Ctrl-C during a game: they get up, so nobody waits for them.
  ann.send({ t: 'start', game: 'maze' });
  await until(() => server.state().screen === 'game', 'another game');
  await sleep(300);
  first.p.kill('SIGINT');
  await until(() => first.status !== null, 'the bots to stop', 3000);
  assert.equal(first.status, 0);
  // They say so as they go, and the server writes it down a moment later.
  const leaving = () => server.state().players.filter(p => /Chip|Dot/.test(p.name));
  await until(() => leaving().every(p => p.sit), 'them to have got up', 3000);

  // The next ones take over their old seats, and go home when the last person does, even with the TV still on.
  ann.send({ t: 'menu' });
  const second = start(code, '--n', '2', '--idle', '0.1');
  await until(() => /Bot \w+ is in[^]*is in/.test(second.out), 'two more');
  await sleep(1000);
  ann.close();
  await until(() => second.status !== null, 'the bots to go home', 40000);
  assert(/nobody else has been here/.test(second.out), second.out);
  assert(!server.log().includes('!!'), server.log());

  // In an empty room they wait for a person, who becomes the host.
  const empty = await server.openRoom(),
    early = start(empty, '--n', '1');
  await until(() => /Waiting for somebody/.test(early.out), 'the bot to wait');
  await sleep(500);
  assert.equal(server.state(empty).players.length, 0);
  const gus = connect({ url: server.url, code: empty, name: 'Gus' });
  await until(() => server.state(empty).players.length === 2, 'the bot after a person');
  assert.equal(server.state(empty).hostId, gus.me.id);
  early.p.kill('SIGINT');

  const wrong = start('ZZZZ');
  await until(() => wrong.status !== null, 'a wrong code to end it', 5000);
  assert(/Wrong code/.test(wrong.out), wrong.out);
  assert.equal(server.codes().length, 2, 'a wrong code made a room');
}, 80);
