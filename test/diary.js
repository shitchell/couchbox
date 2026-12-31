// The diary of connections: with clocks of our own first, then a real server that is stopped for a while, killed and updated.
const { assert, run, sleep, startServer, until } = require('./helpers'),
  { execFileSync } = require('child_process'),
  { open, tell } = require('../diary'),
  WebSocket = require('ws'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const read = dir => JSON.parse(fs.readFileSync(path.join(dir, 'diary.json'), 'utf8')).lines;

function made(cleanup, env = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-diary-'));
  cleanup.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  const t = { now: 1.8e12, awake: 0, up: 5e6, worked: 0 },
    nets = { wlan0: [{ family: 'IPv4', address: '192.168.1.7' }], swlan0: [{ family: 'IPv4', address: '10.9.8.1' }] };
  const start = more =>
    open({
      dir,
      who: ws => ws.who,
      env: { ...env, ...more },
      now: () => t.now,
      awake: () => t.awake,
      up: () => Math.floor(t.up / 1000) * 1000,
      worked: () => t.worked,
      networks: () => nets,
    });
  // ms pass. How: all is well, the device sleeps, somebody sets the clock, we aren't let, or we're busy
  const pass = (d, ms, how) => {
    if (!how) {
      for (let n = 0; n < ms; n += 500) {
        for (const k of ['now', 'awake', 'up']) t[k] += 500;
        d.look();
      }
      return;
    }
    t.now += ms;
    if (how !== 'set') t.up += ms;
    if (how === 'frozen' || how === 'busy') t.awake += ms;
    if (how === 'busy') t.worked += ms;
    for (const k of ['now', 'awake', 'up']) t[k] += 500;
    d.look();
  };
  const screen = (who, at = '192.168.1.7') => ({ who, net: 'lan', at });
  const come = (d, ws, page, more = '') =>
    d.came(ws, {
      url: '/?p=' + page + more,
      socket: { localAddress: '::ffff:' + ws.at, remoteAddress: '192.168.1.50' },
    });
  return { dir, t, nets, start, pass, screen, come, text: () => tell(read(dir), { now: t.now }) };
}

run(async cleanup => {
  {
    const m = made(cleanup, { TERMUX: '1', WAKE_LOCK: 'yes' }),
      d = m.start(),
      tv = m.screen({ is: 'tv' }),
      tablet = m.screen({ is: 'tv' }, '10.9.8.1'),
      ana = m.screen({ is: 'phone', name: 'Ana' });
    m.come(d, tv, 'aa');
    m.come(d, tablet, 'bb');
    m.come(d, ana, 'cc');
    m.pass(d, 60000);
    assert.equal(d.lines.length, 1, 'nothing happens');
    // It sleeps, and all drop: one is noticed by us, one by its page, one comes back before we know
    for (const ws of [tv, tablet, ana]) d.heard(ws);
    m.pass(d, 14000, 'asleep');
    d.gone({ ...tv }, 1006); // not one of ours: ignored
    m.pass(d, 1000);
    tv.why = 'silent';
    d.gone(tv, 1006);
    d.gone(tablet, 4001);
    m.come(d, m.screen({ is: 'tv' }), 'aa', '&n=1&why=silent&away=15500');
    m.come(d, m.screen(null), 'cc', '&n=1&why=silent&away=15100'); // one she never got to hear from
    const ana2 = m.screen({ is: 'phone', name: 'Ana' });
    m.come(d, ana2, 'cc', '&n=1&why=silent&away=15800');
    d.gone(ana, 1006);
    m.pass(d, 25000);
    const drops = d.lines.filter(e => e.kind === 'drop');
    assert.equal(drops.length, 1, JSON.stringify(d.lines));
    assert.equal(drops[0].screens.length, 3);
    assert.equal(drops[0].all, true);
    assert.deepEqual(drops[0].screens.map(s => s.on), ['wifi', 'hotspot', 'wifi']); // prettier-ignore
    assert.deepEqual(drops[0].screens.map(s => s.back), [15500, undefined, 15800]); // prettier-ignore
    let text = m.text();
    assert.match(
      text,
      /ALL SCREENS AT ONCE, while this phone slept: TV on wifi \(no answer any more, back after 16 s\)/
    );
    assert.match(text, /This phone slept 1 time, 14 s in all/);
    assert.match(text, /wake lock\)/);
    // Setting the clock isn't sleep. Not being let, and being busy
    const n = d.lines.length;
    m.pass(d, 40000, 'set');
    assert.equal(d.lines.length, n);
    m.pass(d, 60000);
    m.pass(d, 3000, 'frozen');
    m.pass(d, 60000);
    m.pass(d, 4000, 'busy');
    m.pass(d, 60000);
    for (let i = 0; i < 3; i++) m.pass(d, 5000, 'asleep');
    assert.deepEqual(d.lines.slice(n).map(e => [e.kind, e.ms, e.times]), [['frozen', 3000, 1], ['busy', 4000, 1], ['asleep', 15000, 3]]); // prettier-ignore
    // The wifi goes, and one screen with it: somebody was spared
    m.pass(d, 60000);
    const other = m.screen({ is: 'phone', name: 'Bo\u001b[31m' });
    m.come(d, other, 'dd');
    m.pass(d, 30000);
    const wifi = m.nets.wlan0;
    delete m.nets.wlan0;
    d.gone(ana2, 1006);
    m.pass(d, 3000);
    m.nets.wlan0 = wifi;
    m.pass(d, 25000);
    const one = d.lines.findLast(e => e.kind === 'drop');
    assert.equal(one.all, false);
    text = m.text();
    assert.match(
      text,
      /Dropped, when this phone’s networks changed: Ana’s phone on wifi \(the connection broke off, not back since\)/
    );
    assert.match(text, /This phone’s wifi went off/);
    d.gone(other, 1001);
    m.pass(d, 3000);
    text = m.text();
    assert.match(text, /Bo\[31m’s phone on wifi: page closed or loaded again/);
    assert(!/192\.168|10\.9/.test(text + fs.readFileSync(path.join(m.dir, 'diary.json'))), 'no addresses');
    console.log(text);
    // Why it started again
    const why = env => m.start(env).lines.at(-1).why;
    assert.equal(why({ ENDED: '137' }), 'killed');
    assert.equal(why({ ENDED: '1' }), 'failed');
    assert.equal(why({}), 'gone', 'Termux is gone, and nobody stopped it');
    fs.writeFileSync(path.join(m.dir, 'stopped'), '');
    assert.equal(why({}), 'hand');
    m.start({}).end(75);
    m.t.now += 3000;
    const last = m.start({ ENDED: '75' }).lines.at(-1);
    assert.deepEqual([last.why, last.off], ['update', 3000]);
    // It stays short, and nothing in the file can stop it
    const long = m.start({});
    for (let i = 0; i < 1000; i++) m.pass(long, 20000, i % 2 ? 'frozen' : 'busy');
    assert.equal(long.lines.length, 250);
    assert(fs.statSync(path.join(m.dir, 'diary.json')).size < 50000);
    for (const junk of [
      '',
      '{',
      '[]',
      '{"lines":[null,{"kind":"drop","at":1},{"kind":"net","at":5}]}',
      '{"lines":7}',
    ]) {
      fs.writeFileSync(path.join(m.dir, 'diary.json'), junk);
      m.start({});
      m.text();
    }
  }
  console.log('its rules ok');

  const server = await startServer({ WAKE_LOCK: 'no', TERMUX: '1' });
  cleanup.push(server.stop);
  const visit = (page, hello, more = '') => {
    const ws = new WebSocket('ws://127.0.0.1:' + server.port + '/?p=' + page + more);
    ws.on('error', () => {});
    ws.on('open', () => ws.send(JSON.stringify(hello)));
    ws.on('message', d => (ws.got = (ws.got || '') + d));
    return ws;
  };
  const code = await server.openRoom(),
    ana = visit('ana', { t: 'join', name: 'Ana', code });
  await until(() => ana.got && ana.got.includes('"me"'), 'Ana to be in');
  ana.terminate();
  await sleep(500);
  const again = visit('ana', { t: 'join', name: 'Ana', code }, '&n=1&why=closed&away=700');
  await until(
    () => read(server.dir).some(e => e.kind === 'drop' && e.screens[0].back === 700),
    'her to be back in it',
    8000
  );
  // Stopped for a while, as Android does with apps it doesn't like
  server.signal('SIGSTOP');
  await sleep(3000);
  server.signal('SIGCONT');
  await until(
    () => read(server.dir).some(e => e.kind === 'frozen' && e.ms > 1500 && e.ms < 5000),
    'that to be in it',
    8000
  );
  const { id, token: secret } = server.state().players[0],
    me = { id, token: secret, name: 'Ana' };
  assert(secret);
  await server.restart();
  visit('ana', { t: 'join', code, me }, '&n=2&why=closed&away=1200');
  await until(
    () => read(server.dir).some(e => e.kind === 'drop' && e.screens[0].how === 'restart'),
    'the restart',
    10000
  );
  const out = execFileSync('bash', ['termux.sh', 'diary'], { cwd: path.join(__dirname, '..'), env: { ...process.env, ROOMS: server.dir }, encoding: 'utf8' }); // prettier-ignore
  console.log(out);
  assert.match(
    out,
    /as Couchbox started again: Ana’s phone on this device itself \(as Couchbox stopped, back after 1\.2 s\)/
  );
  assert.match(out, /This phone didn’t let Couchbox run/);
  assert.match(out, /NOT asked to keep it awake/);
  assert(!out.includes(code) && !out.includes(secret), 'no room code, no token');
  assert(!server.log().includes('!!'), server.log());
}, 50);
