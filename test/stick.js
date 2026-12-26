// Real multi-touch on the phone page at normal speed; reads what the TV is told.
const { spawn } = require('child_process'),
  WebSocket = require('ws'),
  fs = require('fs'),
  os = require('os'),
  { chromium } = require('playwright-core');
const PORT = 8160,
  STATE = os.tmpdir() + '/couchbox-stick.json';
fs.rmSync(STATE, { force: true });
const srv = spawn('node', ['server.js'], { env: { ...process.env, BETS: '0', PORT, STATE } }),
  sleep = ms => new Promise(r => setTimeout(r, ms));
let log = '';
srv.stdout.on('data', d => (log += d));
(async () => {
  while (!fs.existsSync(STATE)) await sleep(50);
  await sleep(200);
  const code = JSON.parse(fs.readFileSync(STATE)).code,
    b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] }),
    U = 'http://127.0.0.1:' + PORT;
  const cx = await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }),
    p = await cx.newPage();
  p.on('pageerror', e => console.log('pageerror', e.message));
  const tv = await (await b.newContext({ viewport: { width: 1280, height: 640 } })).newPage();
  tv.on('pageerror', e => console.log('tv pageerror', e.message));
  await tv.goto(U + '/tv');
  await p.goto(U + '/?c=' + code);
  await p.fill('input:not(.codein)', 'Mom');
  await p.click('text=Join');
  await p.waitForSelector('text=Choose a game');
  const bot = new WebSocket('ws://127.0.0.1:' + PORT);
  bot.on('open', () => bot.send(JSON.stringify({ t: 'join', name: 'Bot', code })));
  await sleep(400);
  const frames = [];
  const w = new WebSocket('ws://127.0.0.1:' + PORT);
  w.on('open', () => w.send('{"t":"tv"}'));
  w.on('message', d => {
    const m = JSON.parse(d);
    if (m.t === 'f') frames.push([Date.now(), m.f, d.length]);
  });
  await p.click('text=Choose a game');
  await p.click('.gcard:has-text("Bumper Brawl")');
  await p.click('text=go with the votes');
  await p.waitForSelector('.gcard', { state: 'detached' });
  await sleep(3900);
  await sleep(300);
  await p.click('text=Skip ahead');
  await p.waitForSelector('.stick');
  const g = () => JSON.parse(fs.readFileSync(STATE)).g;
  while (g().phase !== 'fight') await sleep(100);
  const id = JSON.parse(fs.readFileSync(STATE)).players[0].id,
    me = () => frames[frames.length - 1][1].b.find(x => x[0] === id),
    cdp = await cx.newCDPSession(p);
  const s = await (await p.$('.stick')).boundingBox(),
    d = await (await p.$('.dash')).boundingBox(),
    T = (type, ...pts) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  // steer toward the center so we stay on the platform
  const a = me(),
    l = Math.hypot(a[1], a[2]),
    ux = -a[1] / l,
    uy = -a[2] / l,
    o = [s.x + 150, s.y + 150],
    to = [o[0] + ux * 60, o[1] + uy * 60];
  await T('touchStart', o);
  await T('touchMove', to);
  await sleep(450);
  const m1 = me(),
    i1 = g().b[id];
  console.log(
    'stick:',
    'moved',
    Math.round((m1[1] - a[1]) * ux + (m1[2] - a[2]) * uy),
    'toward thumb direction; input length',
    Math.hypot(i1.ix, i1.iy).toFixed(2)
  );
  await T('touchStart', to, [d.x + 100, d.y + 30]);
  await sleep(120);
  const m2 = me();
  console.log('dash with 2nd thumb while steering:', m2[4] ? 'FIRED' : 'NOT FIRED');
  await tv.screenshot({ path: os.tmpdir() + '/couchbox-arena.png' });
  await T('touchEnd');
  await sleep(300);
  const i2 = g().b[id];
  console.log('released: input', i2.ix, i2.iy);
  const gaps = frames
    .slice(1)
    .map((f, i) => f[0] - frames[i][0])
    .sort((x, y) => x - y);
  console.log(
    'frames',
    frames.length,
    'median gap',
    gaps[gaps.length >> 1] + 'ms',
    'p95',
    gaps[Math.floor(gaps.length * 0.95)] + 'ms',
    'bytes',
    frames[9][2]
  );
  const pass = i1.ix !== 0 && m2[4] && i2.ix === 0;
  console.log(
    pass ? 'PASS' : 'FAIL',
    log
      .split('\n')
      .filter(x => x.includes('!!'))
      .join('\n')
  );
  await b.close();
  srv.kill();
  process.exit(pass ? 0 : 1);
})().catch(e => {
  console.error('FAIL', e, log);
  srv.kill();
  process.exit(1);
});
setTimeout(() => {
  console.log('FAIL timeout', log);
  srv.kill();
  process.exit(1);
}, 50000);
