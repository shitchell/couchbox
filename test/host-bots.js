// The bots a host adds, for real: the server starts them, they play, and they survive restarts, crashes and getting stuck. Also the
// limits for strangers, that no phone can start claude, and that they know Pin Drop's map.
const { tempDir } = require('./temp');
const { assert, run, sleep, startServer, TOWN, until } = require('./helpers'),
  connect = require('../bots/client'),
  play = require('../bots/random'),
  startBots = require('../bots/bots'),
  { spawnSync } = require('child_process'),
  fs = require('fs'),
  path = require('path'),
  WebSocket = require('ws');
const SPEED = 6;
run(async cleanup => {
  const dir = tempDir('keeper'),
    asked = path.join(dir, 'asked'),
    CONFIG = path.join(dir, 'config.json');
  cleanup.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  // Whoever starts claude leaves a mark.
  fs.writeFileSync(path.join(dir, 'claude'), `#!/bin/sh\necho x >> ${asked}\n`, { mode: 0o755 });
  fs.writeFileSync(CONFIG, '{"url":"https://games.example.com","trustProxy":true}');
  const server = await startServer({ SPEED, BETS: '0', CONFIG, PATH: dir + ':' + process.env.PATH });
  cleanup.push(server.stop);
  const { url } = server,
    crew = () => {
      const found = spawnSync('pgrep', ['-f', 'crew.js ' + url + '$'], { encoding: 'utf8' }).stdout.trim();
      return found.split('\n').filter(Boolean).map(Number);
    },
    replaced = pid => {
      const now = crew();
      return now.length === 1 && now[0] !== pid;
    };
  const person = async (code, name) => {
      const p = connect({ url, code, name });
      p.bots = () => p.v.settings.bots.list;
      p.ready = n =>
        until(() => p.bots().filter(b => /Easy|Normal|Hard/.test(b.note)).length === n, n + ' bots', 15000);
      await until(() => p.v, name);
      return p;
    },
    code = await server.openRoom(),
    ann = await person(code, 'Ann');
  assert.equal(crew().length, 0, 'running without any bots');
  for (let i = 0; i < 2; i++) ann.send({ t: 'addBot', claude: 'haiku', model: 'haiku' });
  await ann.ready(2);
  assert.equal(crew().length, 1);

  // Bots from the command line, beside these: every name once, and all of them really there.
  const guests = startBots({ url, code, n: 2, speed: SPEED });
  await until(() => ann.bots().filter(b => b.note === 'Started on a computer').length === 2, 'two more');
  assert.equal(new Set(ann.bots().map(b => b.name)).size, 4);
  for (const b of ann.bots()) if (b.note === 'Started on a computer') ann.send({ t: 'kick', id: b.id });
  await until(() => !guests.players.size && ann.bots().length === 2, 'the host to remove them');

  // A game where bots write, vote, and could have asked claude. The vote alone gets it going.
  ann.send({ t: 'menu' });
  await until(() => ann.v.cards, 'the menu');
  ann.send({ t: 'vote', game: 'comeback' });
  await until(() => server.state(code).screen === 'game', 'the bots to go along with the vote', 5000);
  const playing = setInterval(() => play(ann, SPEED), 300);
  await until(() => server.state(code).screen === 'final', 'the end', 50000);
  clearInterval(playing);
  assert(
    server.state(code).players.some(p => p.bot && p.score > 0),
    'the bots did nothing'
  );
  assert(!fs.existsSync(asked), 'a phone started claude');

  // In the middle of a game: the server restarts, then the bots' program crashes, then it gets stuck.
  ann.send({ t: 'menu' });
  ann.send({ t: 'start', game: 'maze' });
  await until(() => server.state(code).screen === 'game', 'the maze');
  const bots = () =>
      server
        .state(code)
        .players.filter(p => p.bot)
        .map(({ id, sit }) => ({ id, sit })),
    before = bots();
  let [pid] = crew();
  await server.restart();
  await until(() => ann.up && replaced(pid), 'new bots after a restart');
  await ann.ready(2);
  for (const signal of ['SIGKILL', 'SIGSTOP']) {
    [pid] = crew();
    process.kill(pid, signal);
    await until(() => replaced(pid), 'new bots after ' + signal, 25000);
    await ann.ready(2);
  }
  assert.deepEqual(bots(), before, 'the bots lost their seats');
  const stops = () => server.log().match(/!! the bots stopped/g).length;
  await until(() => stops() === 2, 'the log'); // it comes through a pipe, so maybe a moment later

  // Strangers: 5 for a network, and not too many for all of them together.
  const stranger = async ip => {
    const c = {},
      room = await server.openRoom(),
      ws = new WebSocket(url.replace('http', 'ws'), { headers: { 'x-forwarded-for': ip } });
    ws.on('message', d => {
      const m = JSON.parse(d);
      if (m.t === 'view') c.v = m.v;
      if (m.t === 'err') c.error = m.m;
    });
    cleanup.push(() => ws.close());
    ws.on('open', () => ws.send(JSON.stringify({ t: 'join', name: 'Eve', code: room })));
    await until(() => c.v && c.v.settings, 'a stranger');
    c.add = async n => {
      const size = () => c.v.settings.bots.list.length,
        want = size() + n;
      c.error = null;
      for (let i = 0; i < n; i++) ws.send('{"t":"addBot"}');
      // Each is added or refused, and on a busy computer that takes a while.
      if (n) await until(() => size() >= want || c.error, 'an answer about the bots');
      await sleep(300);
      return size();
    };
    c.say = m => ws.send(JSON.stringify(m));
    c.leave = () => ws.close();
    return c;
  };
  const eve = await stranger('203.0.113.1');
  assert.equal(await eve.add(6), 5);
  assert.equal(eve.error, 'You can have 5 bots here');
  const again = await stranger('203.0.113.1');
  assert.equal(await again.add(1), 0, 'more in a second room');
  eve.leave(); // the bots are still there, with the TV on
  await sleep(300);
  assert.equal(await again.add(1), 0, 'more after closing the phone');
  assert.equal(await (await stranger('203.0.113.2')).add(5), 5);
  const third = await stranger('203.0.113.3');
  assert.equal(await third.add(5), 2);
  assert.equal(third.error, 'All bots are busy in other rooms. Try again later.');
  ann.send({ t: 'addBot' });
  await ann.ready(3); // there's always some left for people at home
  assert.equal(crew().length, 1, 'one program for all rooms');
  // Adding and removing all the time.
  for (let i = 0; i < 60; i++) {
    third.say({ t: 'kick', id: third.v.settings.bots.list[0]?.id });
    await third.add(0);
    third.say({ t: 'addBot' });
    if (/a lot of new bots/.test(third.error)) break; // all may be busy for a moment, as the last one is still leaving
    await sleep(20);
  }
  await until(() => /a lot of new bots/.test(third.error), 'a stop to it');

  // Pin Drop: they know the map. Without it, they'd score like somebody who guesses near the middle.
  const table = await person(await server.openRoom(), 'Pia');
  table.send({ t: 'set', id: 'botSkill', value: 'hard' });
  for (let i = 0; i < 6; i++) table.send({ t: 'addBot' });
  await table.ready(6);
  table.send(TOWN);
  table.send({ t: 'start', game: 'pin' });
  const state = () => server.state(table.code),
    drops = new Map();
  const go = setInterval(() => {
    const b = (table.v.buttons || []).find(x => x.send && x.send.a && x.send.a.go);
    if (b) table.send(b.send);
    if (table.v.map) table.send({ t: 'act', a: { n: table.v.map.n, pin: [0, 0] } }); // or everybody waits for her
    const { g } = state();
    if (g && g.res) for (const [id, r] of Object.entries(g.res)) if (id !== table.me.id) drops.set(g.n + id, r.pts);
  }, 100);
  await until(() => drops.size >= 24, 'four places', 60000).catch(e => {
    throw Error([e.message, drops.size, JSON.stringify(state()), server.log()].join('\n'));
  });
  clearInterval(go);
  const points = [...drops.values()],
    average = points.reduce((a, b) => a + b) / points.length;
  console.log('Pin Drop: hard bots get', Math.round(average), 'points a place');
  assert(average > 300, 'the bots don’t know the map');

  // Gone with the server.
  server.stop();
  await until(() => !crew().length, 'the bots to go with the server', 5000);
  const log = server.log().replace(/!! the bots stopped: SIGKILL/g, '');
  assert(!log.includes('!!'), log);
}, 175);
