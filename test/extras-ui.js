// By touch: place a bet, sabotage someone, flip a setting mid-game, leave, watch, and jump back in.
const { spawn } = require('child_process'),
  WebSocket = require('ws'),
  fs = require('fs'),
  os = require('os'),
  assert = require('assert'),
  { chromium } = require('playwright-core');
const PORT = 8167,
  STATE = os.tmpdir() + '/couchbox-ex.json',
  U = 'http://127.0.0.1:' + PORT,
  D = os.tmpdir() + '/couchbox-ex-';
fs.rmSync(STATE, { force: true });
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, STATE } }),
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
  p.on('dialog', d => d.accept());
  await tv.goto(U + '/tv');
  await p.goto(U + '/?c=' + code);
  await p.fill('input:not(.codein)', 'Mom');
  await p.tap('text=Join');
  await p.waitForSelector('text=Choose a game');
  const bots = ['Zoe', 'Guy'].map(name => {
    const w = new WebSocket('ws://127.0.0.1:' + PORT);
    w.s = m => w.send(JSON.stringify(m));
    w.said = [];
    w.on('open', () => w.s({ t: 'join', name, code }));
    w.on('message', d => {
      const m = JSON.parse(d);
      if (m.v) w.v = m.v;
      if (m.t === 'say') w.said.push(m.m);
    });
    return w;
  });
  await sleep(400);
  bots.forEach(w => assert(!w.v.settings, 'only the host gets settings'));
  bots[0].s({ t: 'set', id: 'horns', on: false });
  await sleep(200);
  assert(S().settings.horns, 'non-host changed a setting');
  await p.tap('text=Choose a game');
  await p.tap('.gcard:has-text("Bumper Brawl")');
  await p.tap('text=go with the votes');
  await p.waitForSelector('text=Who’s going to win?', { timeout: 9000 });
  await p.tap('.picks >> text=Zoe');
  await p.tap('.picks >> nth=1 >> button >> nth=2');
  await sleep(200);
  await p.screenshot({ path: D + 'bet.png' });
  await p.tap('text=Place bet');
  await sleep(200);
  bots[0].s({ t: 'act', a: { set: 'who', v: S().players[1].id } });
  bots[0].s({ t: 'act', a: { place: 1 } });
  await sleep(300);
  await tv.screenshot({ path: D + 'bets-tv.png' });
  assert.equal(S().players[0].bank, 2000, 'charged before the start');
  bots[1].s({ t: 'act', a: { pass: 1 } });
  await sleep(500);
  assert.equal(S().screen, 'game', 'everyone answered: start');
  assert.equal(S().players[0].bank, 1500);
  await p.tap('text=Skip ahead');
  await p.waitForSelector('.stick');
  while (S().g.phase !== 'fight') await sleep(80);
  await p.waitForSelector('#shop .bad');
  const low = await p.evaluate(() => document.querySelector('#shop').getBoundingClientRect().bottom);
  console.log('shop bottom edge at', Math.round(low), 'of 664');
  assert(low <= 664);
  await p.screenshot({ path: D + 'shop.png' });
  await p.tap('#shop .bad');
  await p.screenshot({ path: D + 'victim.png' });
  await p.tap('.sheet >> text=Guy');
  await sleep(450);
  await tv.screenshot({ path: D + 'say.png' });
  const s = S();
  assert(s.g.fx.flip[s.players[2].id]);
  assert(bots[1].said.some(x => /backwards/.test(x)));
  assert.equal(await p.locator('#shop .bad').count(), 0);
  console.log('sabotage by touch: ok, bank', s.players[0].bank);
  await p.tap('text=Settings');
  await p.tap('.switch:has-text("Sabotage")');
  await sleep(300);
  assert.equal(S().settings.sabotage, false);
  assert.equal(await p.locator('.switch:has-text("Sabotage") i').textContent(), 'OFF');
  await p.screenshot({ path: D + 'settings.png' });
  assert(!bots[0].v.shop.some(i => i.bad), 'still offered');
  await p.tap('text=Close');
  assert(!(await p.isVisible('#panel')));
  console.log('sabotage switched off mid-game: ok');
  await p.tap('text=Leave game');
  await p.waitForSelector('text=You’re watching');
  assert(S().g.b[S().players[0].id].out);
  await sleep(200);
  assert(await p.isVisible('#horn'));
  await p.tap('#main >> text=Jump back in');
  await sleep(300);
  assert(!S().players[0].sit);
  console.log('left and came back: ok');
  await p.tap('text=End game');
  await sleep(300);
  assert.equal(
    S().players.reduce((t, x) => t + x.bank, 0),
    6000 - 80,
    'ended early: bets back, sabotage spent'
  );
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
}, 55000);
