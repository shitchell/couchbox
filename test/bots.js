// Usage: [KIND=blackjack] node test/bots.js <game>. One person (who presses things at random) and three bots play a whole game.
// Checks that the bots answer every kind of question the game asks, with nothing refused over and over and no errors.
const { assert, run, startServer, switchOn, TOWN, until } = require('./helpers'),
  connect = require('../bots/client'),
  play = require('../bots/random'),
  startBots = require('../bots/bots'),
  brains = require('../bots/brains');
const { games } = require('./games'),
  SPEED = +process.env.SPEED || 12,
  id = process.argv[2];
assert(Object.hasOwn(Object(games), id), 'usage: node test/bots.js ' + Object.keys(games).join('|'));
// Poker's cards and the room's buttons are there with nothing to do too.
const ASKS = play.CONTROLS.filter(k => k !== 'poker' && k !== 'buttons');
run(async cleanup => {
  const server = await startServer({ SPEED });
  cleanup.push(server.stop);
  const url = server.url,
    code = await server.openRoom(),
    me = connect({
      url,
      code,
      name: 'Ann',
      on: {
        view(m) {
          if (m.v.locate) me.send(TOWN);
          const button = (m.v.buttons || []).find(x => x.send && x.send.a && x.send.a.go);
          if (button && (!process.env.KIND || server.state().g.opt.kind === process.env.KIND)) me.send(button.send);
          else play(me, SPEED);
        },
      },
    });
  await until(() => me.me, 'the person');
  const bots = startBots({ url, code, n: +process.env.BOTS || 3, speed: SPEED });
  cleanup.push(() => bots.stop());
  const list = [...bots.players];
  await until(() => list.every(p => p.client.me) && bots.board.v, 'the bots');
  // Which brains answered during the game. One that isn't for it could be right by accident, and hide that nobody plays it.
  const strangers = new Set();
  for (const brain of brains.filter(x => x.games.length && !x.games.includes(id)))
    for (const how of ['answer', 'steer']) {
      const real = brain[how];
      if (real)
        brain[how] = b => {
          if (server.state().screen === 'game') strangers.add(brain.games.join(' and '));
          return real(b);
        };
    }
  const shown = {},
    sent = {};
  for (const { client } of list) {
    const { send } = client;
    client.send = m => {
      const kind = (m.t === 'j' && Object.keys(play.THUMBS).find(k => client.v[k])) || m.t;
      sent[kind] = (sent[kind] || 0) + 1;
      if (m.t === 'act') for (const k of ASKS) if (client.v[k]) sent[k] = (sent[k] || 0) + 1;
      return send(m);
    };
  }
  if (switchOn(id)) me.send(switchOn(id));
  me.send({ t: 'menu' });
  await until(() => me.v.cards, 'the menu');
  me.send({ t: 'vote', game: id }); // the bots should agree right away, not after the 20 second countdown
  await until(() => server.state().screen === 'game', 'the bots to go along with the vote', 5000);
  assert.equal(server.state().gameId, id);
  if (process.env.KIND) me.send({ t: 'act', a: { set: 'kind', v: process.env.KIND } });
  while (server.state().screen === 'game') {
    for (const { client } of list) for (const k of ASKS) if (client.v[k]) shown[k] = true;
    await new Promise(r => setTimeout(r, 10));
  }
  assert(!strangers.size, 'answered by the brain for another game: ' + [...strangers]);
  for (const k of Object.keys(shown)) assert(sent[k], 'the bots never answered: ' + k);
  assert(id === 'poker' || Object.keys(shown).length, 'the bots were never asked anything');
  if (process.env.KIND === 'blackjack') {
    const { usual } = server.state().g;
    assert(
      list.every(p => usual[p.client.me.id]),
      'a bot never bet'
    );
  }
  assert(!server.log().includes('!!'), server.log());
  const { players } = server.state();
  console.log(id, players.map(p => p.name + ' ' + p.score).join(', '), JSON.stringify(sent));
}, 110);
