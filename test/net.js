// Address rules, then real sockets through a pretend proxy: same network gets the code, others don't.
const { network: N, pickAddress: P } = require('../net'),
  assert = require('assert'),
  { spawn } = require('child_process'),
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
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-net-')),
  root = path.join(__dirname, '..');
for (const f of ['server.js', 'geo.js', 'net.js', 'games', 'public', 'node_modules'])
  fs.symlinkSync(path.join(root, f), path.join(D, f));
fs.writeFileSync(path.join(D, 'config.json'), '{"url":"https://games.example.com","trustProxy":true}');
fs.unlinkSync(path.join(D, 'server.js'));
for (const f of ['server.js', 'geo.js', 'net.js']) {
  fs.rmSync(path.join(D, f), { force: true });
  fs.copyFileSync(path.join(root, f), path.join(D, f));
}
fs.rmSync(path.join(D, 'games'));
fs.cpSync(path.join(root, 'games'), path.join(D, 'games'), { recursive: true });
const run = (dir, port) => {
    const s = spawn('node', ['server.js'], {
      cwd: dir,
      env: { ...process.env, PORT: port, STATE: path.join(D, port + '.json'), GEO_DIR: path.join(D, 'geo' + port) },
    });
    s.stderr.on('data', d => process.stderr.write(d));
    return s;
  },
  sleep = ms => new Promise(r => setTimeout(r, ms));
const visit = (port, ip, hello) => {
  const w = new WebSocket('ws://127.0.0.1:' + port, { headers: ip ? { 'x-forwarded-for': ip } : {} });
  w.on('error', () => {});
  w.on('open', () => hello && w.send(JSON.stringify(hello)));
  w.on('message', d => {
    const m = JSON.parse(d);
    if (m.t === 'view') w.v = m.v;
  });
  return w;
};
(async () => {
  const a = run(D, 8181),
    b = run(root, 8182);
  await sleep(1500);
  const code = p => JSON.parse(fs.readFileSync(path.join(D, p + '.json'))).code;
  const home = visit(8181, '203.0.113.7'),
    away = visit(8181, '198.51.100.3');
  await sleep(400);
  assert.equal(home.v.near, null, 'no TV yet');
  const tv = visit(8181, '1.1.1.1, 203.0.113.7', { t: 'tv' });
  await sleep(500);
  assert.equal(home.v.near, code(8181), 'same address: filled in when the TV opens');
  assert.equal(away.v.near, null, 'a stranger got the code');
  const liar = visit(8181, '203.0.113.7, 198.51.100.3');
  await sleep(400);
  assert.equal(liar.v.near, null, 'faked address accepted');
  assert(tv.v.qr);
  tv.close();
  await sleep(500);
  assert.equal(home.v.near, null, 'TV closed');
  const p1 = visit(8182, null),
    t1 = visit(8182, null, { t: 'tv' }),
    f = visit(8182, '198.51.100.3');
  await sleep(500);
  assert.equal(p1.v.near, code(8182), 'at home');
  assert.equal(f.v.near, code(8182), 'header must be ignored without a proxy');
  assert.match(t1.v.url, /^\d+\.\d+\.\d+\.\d+:8182$/);
  a.kill();
  b.kill();
  fs.rmSync(D, { recursive: true, force: true });
  console.log('PASS');
  process.exit(0);
})().catch(e => {
  console.error('FAIL', e.message);
  process.exit(1);
});
