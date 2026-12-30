// Bots joining a room that people already use: they take no one's name, and stay out of a game that was started without them.
const { assert, run, sleep, startServer, until } = require('./helpers'),
  connect = require('../bots/client'),
  startBots = require('../bots/bots'),
  voting = require('../bots/brains/room'),
  { WebSocketServer } = require('ws');
const SPEED = 5;
run(async cleanup => {
  const server = await startServer({ SPEED, BETS: '0' });
  cleanup.push(server.stop);
  const { url } = server,
    named = (code, name) => server.state(code).players.find(p => p.name === name),
    playing = code => {
      const { g, players } = server.state(code);
      return players.filter(p => /^Bot /.test(p.name) && g && g.ids.includes(p.id) && !p.sit).length;
    };
  const room = async (...names) => {
    const code = await server.openRoom(),
      people = [];
    for (const name of names) {
      const p = connect({ url, code, name });
      await until(() => p.v, name);
      people.push(p);
    }
    return { code, people };
  };
  const invite = async (code, options) => {
    const group = startBots({ url, code, n: 2, speed: SPEED, ...options });
    cleanup.push(() => group.stop());
    await until(() => group.players.size === 2 && [...group.players].every(p => p.client.me), 'two bots');
    return group;
  };

  // Several people playing: only with jumpIn.
  const { code, people } = await room('Ann', 'Bea');
  people[0].send({ t: 'start', game: 'maze' });
  await until(() => people[0].v.stick, 'the maze');
  const first = await invite(code);
  await sleep(2500);
  assert.equal(playing(code), 0, 'bots joined a game of two people');
  first.stop();
  await sleep(300);
  const second = await invite(code, { jumpIn: true });
  await until(() => playing(code) === 2, 'the invited bots to join in', 20000);
  second.stop();

  // One person alone is glad of the company.
  const solo = await room('Cy');
  solo.people[0].send({ t: 'start', game: 'maze' });
  await until(() => solo.people[0].v.stick, 'another maze');
  await invite(solo.code);
  await until(() => playing(solo.code) === 2, 'company', 20000);

  // A bot-like name that belongs to a person, who has been away for longer than the 15 seconds a phone may be gone.
  const old = await room('Dee', 'Bot Ada'),
    { id } = old.people[1].me;
  old.people[1].close();
  await sleep(16000);
  const group = await invite(old.code),
    mine = named(old.code, 'Bot Ada');
  assert.equal(mine.id, id, 'their player is gone');
  await until(() => named(old.code, 'Bot Bolt'), 'the bots under other names');
  if (named(old.code, 'Bot Bolt').bot) {
    // This server tells bots from people, so it refuses the name and the bots go on to the next.
    assert(!mine.bot);
    assert.deepEqual([...group.players].map(p => p.client.me.name).sort(), ['Bot Bolt', 'Bot Chip']);
  }

  // They agree with the only person's vote, and again when that changes.
  const menu = (person, bot) => ({
    v: { cards: ['maze', 'snake'].map(id => ({ id, on: id === bot })) },
    board: {
      v: {
        chips: [{ name: 'Eve  2,000' }, { name: 'Bot Ada  2,000' }],
        menu: ['maze', 'snake'].map(id => ({
          id,
          votes: [...(id === person ? [{ name: 'Eve' }] : []), ...(id === bot ? [{ name: 'Bot Ada' }] : [])],
        })),
      },
    },
  });
  assert.equal(voting.asks(menu(null, null)), undefined);
  assert.equal(voting.asks(menu('maze', null)), 'vote maze');
  assert.equal(voting.asks(menu('maze', 'maze')), undefined);
  assert.equal(voting.asks(menu('snake', 'maze')), 'vote snake');

  // Somebody who sits out is still somebody.
  await sleep(300);
  const watched = await room('Eve');
  let went = null;
  await invite(watched.code, { idle: 0.05, done: why => (went = why || 'asked') });
  watched.people[0].send({ t: 'sit' });
  await sleep(5000);
  assert.equal(went, null, 'the bots left somebody who was watching');
  assert(!server.log().includes('!!'), server.log());

  // What the server hears: every phone says it's a bot, and the look at the TV never comes before a phone is in, or it could
  // make a new room. This pretend server forgets the room halfway.
  const heard = [];
  let known = true;
  const wss = new WebSocketServer({ port: 0 });
  cleanup.push(() => wss.close());
  await until(() => wss.address(), 'the pretend server');
  wss.on('connection', ws => {
    ws.on('message', data => {
      const m = JSON.parse(data);
      heard.push({ ...m, known });
      if (m.t !== 'join') return;
      if (!known) return ws.send('{"t":"gone"}');
      ws.send(JSON.stringify({ t: 'me', me: { id: m.name, name: m.name, token: 'x' } }));
      ws.send(JSON.stringify({ t: 'view', uid: null, deadline: 0, now: 0, v: { title: 'Hi' } }));
    });
  });
  startBots({ url: 'http://127.0.0.1:' + wss.address().port, code: 'BCDF', n: 2, done: () => (went = 'forgotten') });
  await until(() => heard.some(m => m.t === 'tv'), 'the look at the TV');
  assert.equal(heard[0].t, 'join');
  known = false;
  for (const ws of wss.clients) ws.terminate();
  await until(() => went === 'forgotten', 'the bots to give up');
  await sleep(500);
  assert(
    heard.filter(m => m.t === 'join' && !m.known).length === 2 && heard.every(m => m.bot === true),
    JSON.stringify(heard)
  );
  assert(!heard.some(m => m.t === 'tv' && !m.known), 'asked for a TV in a room that is gone');
}, 80);
