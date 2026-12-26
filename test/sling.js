// Real touches on the slingshot: pulling back-left-down must shoot up-right; letting go keeps the aim; walk and fire work.
const { spawn } = require('child_process'),
  WebSocket = require('ws'),
  fs = require('fs'),
  os = require('os'),
  assert = require('assert'),
  { chromium } = require('playwright-core');
const PORT = 8165,
  STATE = os.tmpdir() + '/couchbox-sling.json',
  U = 'http://127.0.0.1:' + PORT;
fs.rmSync(STATE, { force: true });
const srv = spawn('node', ['server.js'], { env: { ...process.env, BETS: '0', PORT, STATE } }),
  sleep = ms => new Promise(r => setTimeout(r, ms));
let log = '';
srv.stdout.on('data', d => (log += d));
srv.stderr.on('data', d => (log += d));
const S = () => JSON.parse(fs.readFileSync(STATE));
(async () => {
  while (!fs.existsSync(STATE)) await sleep(50);
  await sleep(200);
  const code = S().code,
    b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] }),
    errs = [];
  const cx = await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }),
    p = await cx.newPage(),
    tv = await (await b.newContext({ viewport: { width: 1280, height: 640 } })).newPage();
  for (const x of [p, tv]) x.on('pageerror', e => errs.push(e.message));
  await tv.goto(U + '/tv');
  await p.goto(U + '/?c=' + code);
  await p.fill('input:not(.codein)', 'Mom');
  await p.click('text=Join');
  await p.waitForSelector('text=Choose a game');
  const bots = ['Zoe', 'Guy'].map(name => {
    const w = new WebSocket('ws://127.0.0.1:' + PORT);
    w.on('open', () => w.send(JSON.stringify({ t: 'join', name, code })));
    w.on('message', d => {
      const m = JSON.parse(d);
      if (m.v && m.v.sling) w.k = m.v.sling.k;
    });
    return w;
  });
  await sleep(400);
  await p.click('text=Choose a game');
  await p.click('.gcard:has-text("Blast Radius")');
  await p.click('text=go with the votes');
  await p.waitForSelector('.gcard', { state: 'detached' });
  await sleep(3900);
  await p.click('text=Skip ahead');
  await p.waitForSelector('.sling', { timeout: 9000 });
  const cdp = await cx.newCDPSession(p),
    T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y, id: 0 }] }),
    id = S().players[0].id,
    me = () => S().g.b[id],
    r = await (await p.$('.sling')).boundingBox(),
    low = await p.evaluate(() =>
      Math.max(...[].map.call(document.querySelectorAll('.guns button'), e => e.getBoundingClientRect().bottom))
    );
  assert(low <= 664, 'controls off screen ' + low);
  await T('touchStart', r.x + 200, r.y + 60);
  await T('touchMove', r.x + 150, r.y + 120);
  await T('touchMove', r.x + 130, r.y + 130);
  await sleep(350);
  const a = me();
  console.log(
    'pulled left+down -> aims',
    a.ax > 0 ? 'right' : 'left',
    a.ay < 0 ? 'up' : 'down',
    'power',
    Math.hypot(a.ax, a.ay).toFixed(2)
  );
  assert(a.ax > 0.5 && a.ay < -0.5);
  await T('touchEnd');
  await sleep(350);
  assert.equal(me().ax, a.ax, 'aim lost on release');
  await p.tap('text=Grenade');
  await sleep(300);
  assert.equal(me().w, 'grenade');
  assert.equal(me().ax, a.ax, 'aim lost on weapon change');
  const x0 = me().x,
    w = await (await p.$('[aria-label="Walk right"]')).boundingBox();
  await T('touchStart', w.x + 30, w.y + 25);
  await sleep(700);
  await T('touchEnd');
  await sleep(300);
  const x1 = me().x;
  await sleep(400);
  console.log('walked', Math.round(x1 - x0), 'then stopped:', Math.abs(me().x - x1) < 1);
  assert(Math.abs(me().x - x1) < 1);
  bots.forEach((q, i) => q.send(JSON.stringify({ t: 'j', x: i ? -0.5 : 0.5, y: -0.6 })));
  await sleep(300);
  await tv.screenshot({ path: os.tmpdir() + '/couchbox-war-aim.png' });
  await p.screenshot({ path: os.tmpdir() + '/couchbox-war-phone.png' });
  await p.tap('text=FIRE!');
  await sleep(300);
  assert(me().fired);
  console.log('phone:', await p.textContent('h1'));
  bots.forEach((q, i) =>
    q.send(
      JSON.stringify({ t: 'act', a: { fire: 1, k: q.k, weapon: i ? 'big' : 'cluster', x: i ? -0.1 : 0.12, y: -0.4 } })
    )
  );
  let shots = 0;
  for (let i = 0; i < 30 && !shots; i++) {
    await sleep(100);
    if (S().g.shots.length) shots = S().g.shots.length;
  }
  assert(shots);
  const l0 = S().g.land.join();
  for (let i = 0; i < 60 && S().g.land.join() === l0; i++) await sleep(50);
  await sleep(120);
  await tv.screenshot({ path: os.tmpdir() + '/couchbox-war-boom.png' });
  assert(!errs.length && !log.includes('!!'), errs + log);
  console.log('PASS');
  await b.close();
  srv.kill();
  process.exit(0);
})().catch(e => {
  console.error('FAIL', e.message, log);
  srv.kill();
  process.exit(1);
});
setTimeout(() => {
  console.log('FAIL timeout', log);
  srv.kill();
  process.exit(1);
}, 50000);
