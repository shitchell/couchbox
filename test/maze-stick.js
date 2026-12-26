// Real multi-touch on the phone page at normal speed; reads what the TV is told.
const { spawn } = require('child_process'),
  WebSocket = require('ws'),
  fs = require('fs'),
  os = require('os'),
  assert = require('assert'),
  { chromium } = require('playwright-core');
const PORT = 8164,
  STATE = os.tmpdir() + '/couchbox-mstick.json';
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
  await p.click('.gcard:has-text("Lights Out")');
  await p.click('text=go with the votes');
  await p.waitForSelector('.gcard', { state: 'detached' });
  await sleep(3900);
  await sleep(300);
  await p.click('text=Skip ahead');
  await p.waitForSelector('.stick');
  const g = () => JSON.parse(fs.readFileSync(STATE)).g;
  while (g().phase !== 'run') await sleep(100);
  const id = JSON.parse(fs.readFileSync(STATE)).players[0].id,
    me = () => frames[frames.length - 1][1].b.find(x => x[0] === id);
  // Follow the shortest route by thumb, using only the phone page.
  assert(!(await p.$('.dash')), 'no dash in the maze');
  const M = require('../games/maze')._,
    s = await (await p.$('.stick')).boundingBox(),
    o = [s.x + 150, s.y + 170],
    T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y, id: 0 }] }),
    cdp = await cx.newCDPSession(p);
  const m = g().m,
    dist = M.distances(m, m.exit),
    t0 = Date.now();
  await T('touchStart', ...o);
  let shot = false,
    lit0 = frames[frames.length - 1][1].lit,
    reads = 0;
  while (Date.now() - t0 < 38000 && !me()[3]) {
    const [, X, Y] = me(),
      x = X / 100,
      y = Y / 100,
      i = Math.floor(y) * m.w + Math.floor(x),
      t = M.neighbors(m, i).sort((a, z) => dist[a] - dist[z])[0],
      cx0 = (i % m.w) + 0.5,
      cy0 = Math.floor(i / m.w) + 0.5,
      tx = (t % m.w) + 0.5,
      ty = Math.floor(t / m.w) + 0.5,
      off = tx === cx0 ? x - cx0 : y - cy0;
    let vx = Math.sign(tx - cx0) || -off * 3,
      vy = Math.sign(ty - cy0) || -off * 3;
    await T('touchMove', o[0] + vx * 60, o[1] + vy * 60);
    await sleep(35);
    if (!shot && Date.now() - t0 > 3500) {
      shot = true;
      await tv.screenshot({ path: os.tmpdir() + '/couchbox-maze.png' });
    }
  }
  await T('touchEnd');
  console.log(
    'walked out by thumb:',
    !!me()[3],
    'in',
    ((Date.now() - t0) / 1000).toFixed(1) + 's of',
    dist[m.starts[0]],
    'steps'
  );
  await sleep(500);
  console.log('phone says:', await p.textContent('h1'));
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
  const pass = !!me()[3];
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
}, 56000);
