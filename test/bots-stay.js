// The host's bots stay until they're told to go, and come back when something else made them leave.
const { assert, run, sleep, startServer, until } = require('./helpers'),
  startBots = require('../bots/bots'),
  { fork } = require('child_process'),
  path = require('path'),
  { WebSocketServer } = require('ws');
run(async cleanup => {
  // The clock moving on between two looks at it isn't "nobody has been here for 0 minutes". Here it always does; for real, it did every
  // few minutes, and more on a busy computer.
  {
    const server = await startServer({ BETS: '0' });
    cleanup.push(server.stop);
    const code = await server.openRoom(),
      { now } = Date;
    let ticks = 0,
      ended = null;
    Date.now = () => now() + ticks++;
    const group = startBots({ url: server.url, code, n: 1, idle: 0, done: why => (ended = why) });
    await until(() => [...group.players].some(p => p.client.up), 'the bot');
    await sleep(2500);
    Date.now = now;
    assert.equal(ended, null, 'the bot went home by itself');
    group.stop();
  }

  // The real program, with a server that sends bots away while they still have a seat, or never lets them in.
  const web = new WebSocketServer({ port: 0, host: '127.0.0.1' }),
    joins = [];
  let answer = null;
  cleanup.push(() => web.close());
  web.on('connection', ws =>
    ws.on('message', d => {
      const m = JSON.parse(d);
      if (m.t !== 'join') return;
      joins.push({ token: m.token, ws });
      if (answer) ws.send(JSON.stringify(answer));
    })
  );
  await until(() => web.address(), 'our server');
  const crew = fork(path.join(__dirname, '../bots/crew.js'), ['http://127.0.0.1:' + web.address().port]),
    left = [],
    bot = (id, more) => ({ id, token: 'key of ' + id, name: 'Bot ' + id, skill: 'normal', ...more }),
    want = (...bots) => crew.send(bots.length ? [{ code: 'BBBB', bots }] : []),
    of = id => joins.filter(j => j.token === 'key of ' + id);
  cleanup.push(() => crew.kill());
  crew.on('message', m => m.left && left.push(m.left));
  want(bot('a'), bot('b'));
  await until(() => joins.length === 2, 'both bots');
  // One of them, and then all of them: with nobody left, their group ends too.
  of('a')[0].ws.send('{"t":"gone","m":"Ada made room for Grandma"}');
  await until(() => of('a').length === 2, 'the first one to come back', 8000);
  assert.equal(of('b').length, 1, 'the other one had to come back too');
  for (const id of ['a', 'b']) of(id).at(-1).ws.send('{"t":"gone"}');
  await until(() => of('a').length === 3 && of('b').length === 2, 'both to come back', 8000);
  await until(() => left.length === 3, 'the reasons');
  assert.deepEqual(left[0], { code: 'BBBB', why: 'the room sent it away' }); // without names
  // The server waited too long for one that thinks all is well.
  want(bot('a', { again: 1 }), bot('b'));
  await until(() => of('a').length === 4, 'a fresh one', 8000);
  await sleep(2500);
  assert.equal(of('a').length, 4, 'a fresh one all the time');
  assert.equal(of('b').length, 2);
  // Sent away on purpose: the list follows a moment later.
  of('b').at(-1).ws.send('{"t":"gone"}');
  await sleep(300);
  want(bot('a', { again: 1 }));
  await sleep(3500);
  assert.equal(of('b').length, 2, 'came back after the host removed it');
  assert.equal(left.length, 3);
}, 60);
