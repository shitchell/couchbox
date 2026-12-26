// Address rules, then real sockets through a pretend proxy: same network gets the code, others don't.
const { assert, run, sleep, startServer } = require('./helpers'),
  { network: N, pickAddress: P } = require('../net'),
  WebSocket = require('ws'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
assert.equal(N('::ffff:192.168.1.5'), 'lan');
assert.equal(N('10.0.0.3'), N('172.18.0.4'));
assert.equal(N('::ffff:203.0.113.7'), '203.0.113.7');
assert.notEqual(N('203.0.113.7'), N('203.0.113.8'));
assert.equal(N('172.32.0.1'), '172.32.0.1');
assert.equal(N('100.64.0.1'), '100.64.0.1');
assert.equal(N('::1'), 'lan');
assert.equal(N('fe80::1%wlan0'), 'lan');
assert.equal(N('2001:db8:1:6a0:1::2'), N('2001:0db8:0001:06a0:ffff:1:2:3'));
assert.notEqual(N('2001:db8:1:6a0::1'), N('2001:db8:1:6a1::1'));
assert.equal(N('2001::1'), '2001:0:0:0::/64');
for (const x of ['', null, undefined, 'junk', 'unknown']) assert.equal(N(x), null);
const I = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [{ family: 'IPv4', address: v }]]));
assert.equal(
  P('192.168.1.20', I({ lo: '127.0.0.1', wlan0: '192.168.1.20', docker0: '172.17.0.1', tailscale0: '100.64.0.1' })),
  '192.168.1.20'
); // laptop
assert.equal(P('192.168.0.24', I({ wlan0: '192.168.0.24', rmnet_data0: '10.44.1.2' })), '192.168.0.24'); // phone on wifi
assert.equal(P('10.44.1.2', I({ rmnet_data2: '10.44.1.2', swlan0: '192.168.43.1', lo: '127.0.0.1' })), '192.168.43.1'); // phone as a hotspot
assert.equal(P(null, I({ lo: '127.0.0.1', wlan0: '192.168.43.1', docker0: '172.17.0.1' })), '192.168.43.1');
assert.equal(P('203.0.113.9', I({ eth0: '203.0.113.9' })), '203.0.113.9');
assert.equal(P(null, {}), '127.0.0.1'); // offline; server; nothing
console.log('address rules ok');

const visit = (server, ip, hello) => {
  const w = new WebSocket('ws://127.0.0.1:' + server.port, { headers: ip ? { 'x-forwarded-for': ip } : {} });
  w.on('error', () => {});
  w.on('open', () => hello && w.send(JSON.stringify(hello)));
  w.on('message', d => {
    const m = JSON.parse(d);
    if (m.t === 'view') w.v = m.v;
  });
  return w;
};
const HOME = '203.0.113.7',
  AWAY = '198.51.100.3';
run(async cleanup => {
  const CONFIG = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-config-')), 'config.json');
  fs.writeFileSync(CONFIG, '{"url":"https://games.example.com","trustProxy":true}');
  const hosted = await startServer({ CONFIG });
  cleanup.push(hosted.stop);
  const home = visit(hosted, HOME),
    away = visit(hosted, AWAY);
  await sleep(400);
  assert.deepEqual(home.v.near, [], 'no TV yet');
  const tv = visit(hosted, '1.1.1.1, ' + HOME, { t: 'tv' });
  await sleep(500);
  assert.deepEqual(home.v.near, [{ code: tv.v.code, players: 0 }], 'same address: filled in when the TV opens');
  assert.deepEqual(away.v.near, [], 'a stranger got the code');
  const liar = visit(hosted, HOME + ', ' + AWAY);
  await sleep(400);
  assert.deepEqual(liar.v.near, [], 'faked address accepted');
  tv.close();
  await sleep(500);
  assert.deepEqual(home.v.near, [], 'TV closed');

  const local = await startServer();
  cleanup.push(local.stop);
  const phone = visit(local),
    screen = visit(local, null, { t: 'tv' }),
    faker = visit(local, AWAY);
  await sleep(500);
  assert.equal(phone.v.near[0].code, local.state().code, 'at home');
  assert.equal(faker.v.near[0].code, local.state().code, 'the header must be ignored without a proxy');
  assert.match(screen.v.url, /^\d+\.\d+\.\d+\.\d+:\d+$/);
});
