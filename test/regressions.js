// Bugs found in review, kept fixed. Each block says what used to happen.
const { assert, run, sleep, startServer, until } = require('./helpers'),
  WebSocket = require('ws');
const { games, bets } = require('../games');
run(async cleanup => {
  const s = await startServer({ BETS: '0' });
  cleanup.push(s.stop);
  const code = await s.openRoom();
  const phone = name => {
    const c = { name, say: m => c.ws.readyState === 1 && c.ws.send(JSON.stringify(m)) };
    (function open() {
      c.ws = new WebSocket('ws://127.0.0.1:' + s.port);
      c.ws.on('error', () => {});
      c.ws.on('close', () => c.stay !== false && setTimeout(open, 1500)); // slow to come back, like a real phone
      c.ws.on('open', () => c.say(c.token ? { t: 'join', auto: true, token: c.token } : { t: 'join', name, code }));
      c.ws.on('message', d => {
        const m = JSON.parse(d);
        if (m.t === 'me') c.token = m.me.token;
        if (m.t === 'view') c.view = m.v;
      });
    })();
    return c;
  };
  const host = phone('Ann');
  await until(() => host.token, 'the host');
  const others = ['Bob', 'Cy', 'Dee'].map(phone);
  await until(() => others.every(c => c.token), 'everyone');
  const g = () => s.state().g,
    id = c => s.state().players.find(p => p.name === c.name).id;
  const play = async (game, phase) => {
    host.say({ t: 'menu' });
    await until(() => s.state().screen === 'menu', 'the menu');
    host.say({ t: 'start', game });
    await until(() => g() && s.state().gameId === game, game);
    for (let i = 0; g().phase !== phase; i++) {
      assert(i < 40, game + ' never got to ' + phase + ', stuck in ' + g().phase);
      const was = g().phase;
      if (was === 'setup') host.say({ t: 'act', a: { go: 1 } });
      else host.say({ t: 'skip' });
      await until(() => g().phase !== was, 'the skip to land', 5000); // or a second one would skip the next phase too
    }
  };

  // A restart used to look like everyone had left, so poker folded them all.
  await play('poker', 'bet');
  await s.restart();
  await sleep(900);
  assert.equal(Object.keys(g().h.folded).length, 0, 'folded by a restart');
  assert.equal(g().n, 1);
  await until(() => host.ws.readyState === 1 && others.every(c => c.ws.readyState === 1), 'phones to return');

  // Text typed but not sent when the clock ran out arrived too late.
  await play('fib', 'lie');
  host.say({ t: 'skip' }); // skipping means now
  await until(() => g().phase === 'vote', 'the vote after skipping');
  for (const [game, phase] of [
    ['fib', 'lie'],
    ['comeback', 'write'],
  ]) {
    const m = games[game];
    let now = 0;
    const players = ['a', 'b', 'c'].map(i => ({ id: i, name: i, color: '#000', score: 0, prefs: { units: 'auto' } })),
      S = { used: {} },
      state = { ids: ['a', 'b', 'c'], phase: 'intro', deadline: 0 },
      c = {
        S,
        g: state,
        players,
        here: players,
        speed: 1,
        settings: {},
        isOn: () => true,
        byId: i => players.find(p => p.id === i),
        finish() {},
      };
    Object.defineProperty(c, 'now', { get: () => now });
    m.start(c);
    now = 20000;
    m.tick(c);
    assert.equal(state.phase, phase);
    now = state.deadline + 400;
    m.tick(c);
    const { input } = m.phone(c, players[0]);
    assert(input, game + ' closed the moment time ran out');
    m.action(c, players[0], { text: 'just in time', key: input.key });
    assert(JSON.stringify(state).includes('just in time'));
    now += 3000;
    m.tick(c);
    assert.notEqual(state.phase, phase, 'never closes');
  }

  // With the host sitting out, nobody could set up the table.
  host.say({ t: 'menu' });
  host.say({ t: 'sit' });
  await sleep(200);
  host.say({ t: 'start', game: 'poker' });
  await until(() => others.some(c => c.view.picks), 'someone else to get the options');
  assert(!host.view.picks);
  others.find(c => c.view.picks).say({ t: 'act', a: { go: 1 } });
  await until(() => g().phase === 'intro', 'their choice to count');
  host.say({ t: 'sit' });

  // Letting go of the stick while paused was missed, so the ball rolled off after resuming.
  await play('brawl', 'fight');
  others[0].say({ t: 'j', x: 1, y: 0 });
  await until(() => g().b[id(others[0])].ix === 1, 'the stick');
  host.say({ t: 'pause' });
  await sleep(100);
  others[0].say({ t: 'j', x: 0, y: 0 });
  await sleep(100);
  host.say({ t: 'pause' });
  await sleep(300);
  assert.equal(g().b[id(others[0])].ix, 0, 'still rolling');
  // Infinity turned into NaN positions that spread to everyone.
  others[0].ws.send('{"t":"j","x":1e999,"y":0}');
  await sleep(500);
  for (const b of Object.values(g().b)) assert(Number.isFinite(b.x) && Number.isFinite(b.y), 'broken position');

  // 'length' as a choice froze the game, and as a bet emptied the bank.
  await play('trivia', 'choose');
  for (const c of [host, ...others]) c.say({ t: 'act', a: { pick: 'length' } });
  await sleep(300);
  assert.equal(g().choice, null);
  // A double tap on the last category used to place a wager.
  const { trivia, blast, oddone } = games;
  const mini = (state, n = 3) => {
    const players = Array.from({ length: n }, (_, i) => ({
      id: 'p' + i,
      name: 'N' + i,
      color: '#0',
      score: 0,
      bank: 1000,
    }));
    return {
      S: { used: {}, gameId: 'fib', screen: 'game' },
      g: { ids: players.map(p => p.id), ...state },
      players,
      all: players,
      near: players,
      here: players,
      settings: { bets: true, wagers: true },
      games,
      speed: 1,
      now: 1000,
      isOn: () => true,
      byId: i => players.find(p => p.id === i),
      finish() {},
    };
  };
  let c = mini({ phase: 'wager', n: 10, wager: {}, cats: ['Food'] });
  trivia.action(c, c.players[0], { pick: 2 });
  assert.deepEqual(c.g.wager, {});
  const option = trivia.phone(c, c.players[0]).options[2];
  trivia.action(c, c.players[0], { pick: option.pick, q: option.q });
  assert.deepEqual(c.g.wager, { p0: 500 });
  c = mini({ phase: 'intro', deadline: 9e9 });
  bets.open(c);
  bets.action(c, c.players[0], { set: 'who', v: 'p1' });
  bets.action(c, c.players[0], { set: 'amt', v: 'length' });
  bets.action(c, c.players[0], { place: 1 });
  assert.deepEqual(c.S.bet.done.p0, { who: 'p1', amt: 50 });

  // The odd one out was paid for "fooling" people who had left.
  c = mini({ phase: 'vote', n: 1, odd: 'p0', votes: { p1: 'p0', p2: 'p0' }, gain: {}, deadline: 0, past: [] }, 4);
  c.players[3].sit = true;
  oddone.tick(c);
  assert.deepEqual(
    c.players.map(p => p.score),
    [0, 500, 500, 0]
  );

  // Leaving on Blast Radius's results screen gave everyone else points in the next battle.
  c = mini({ phase: 'intro', deadline: 0 });
  blast.start(c);
  blast.tick(c);
  c.g.phase = 'reveal';
  blast.leave(c, c.players[0]);
  c.g.deadline = 0;
  blast.tick(c);
  c.g.phase = 'aim';
  blast.frame(c, 0.03);
  assert.deepEqual(
    c.players.map(p => p.score),
    [0, 0, 0]
  );

  // Pin Drop giving up on a location kept everyone's bets.
  c = mini({ phase: 'locate', deadline: 0 });
  let quit = 0;
  Object.assign(c, { geo: { guessNow() {}, fresh: () => false, state: 'none' }, quit: () => quit++ });
  games.pin.tick(c);
  assert.equal(quit, 1);
  for (const x of [host, ...others]) x.stay = false;
}, 58);
