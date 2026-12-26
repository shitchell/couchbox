// Host sets the location on their phone, then a live map + photo download. Uses a neutral test town (Athens, GA).
const { spawn } = require('child_process'),
  WebSocket = require('ws'),
  fs = require('fs'),
  os = require('os'),
  assert = require('assert'),
  { chromium } = require('playwright-core');
const PORT = 8162,
  STATE = os.tmpdir() + '/couchbox-loc.json',
  D = process.env.GEO_DIR,
  U = 'http://127.0.0.1:' + PORT;
fs.rmSync(STATE, { force: true });
const srv = spawn('node', ['server.js'], { env: { ...process.env, BETS: '0', PORT, STATE, GEO_DIR: D } }),
  sleep = ms => new Promise(r => setTimeout(r, ms));
let log = '';
srv.stdout.on('data', d => (log += d));
srv.stderr.on('data', d => (log += d));
(async () => {
  while (!fs.existsSync(STATE)) await sleep(50);
  await sleep(200);
  const code = JSON.parse(fs.readFileSync(STATE)).code,
    b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
  const cx = await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
  const p = await cx.newPage(),
    errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(U + '/?c=' + code);
  await p.fill('input:not(.codein)', 'Mom');
  await p.click('text=Join');
  await p.waitForSelector('text=Choose a game');
  const bot = new WebSocket('ws://127.0.0.1:' + PORT),
    views = [];
  bot.on('open', () => bot.send(JSON.stringify({ t: 'join', name: 'Bot', code })));
  bot.on('message', d => {
    const m = JSON.parse(d);
    if (m.v) views.push(m.v);
  });
  await sleep(400);
  await p.click('text=Choose a game');
  await p.click('.gcard:has-text("Pin Drop")');
  await p.click('text=go with the votes');
  await p.waitForSelector('.gcard', { state: 'detached' });
  await sleep(3900);
  await p.waitForSelector('text=Parks & fun').catch(() => {});
  if (await p.$('text=Let’s go!')) {
    await p.click('text=Hard');
    await p.click('text=Let’s go!');
    await sleep(300);
    await p.click('text=Skip ahead');
  }
  await p.waitForSelector('text=Where are you?');
  assert(!views.some(v => v.locate), 'only the host sets the location');
  await p.waitForSelector('button:has-text("A guess")', { timeout: 15000 }).then(
    () => console.log('connection guess: offered'),
    () => console.log('connection guess: NOT offered')
  );
  bot.send(JSON.stringify({ t: 'geo', lat: 1, lon: 1, r: 4 }));
  await sleep(300);
  assert(!/geo/.test(log), 'non-host changed location');
  await p.fill('input', 'Athens, GA');
  await p.click('text=Use this place');
  const t = Date.now();
  await p.waitForSelector('canvas.map', { timeout: 45000 });
  console.log('back in game with a map after', (Date.now() - t) / 1000 + 's');
  const c = await p.evaluate(() => {
    const v = document.querySelector('canvas.map'),
      d = v.getContext('2d').getImageData(0, 0, v.width, v.height).data,
      s = new Set();
    for (let i = 0; i < d.length; i += 40) s.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
    return s.size;
  });
  console.log('map colors drawn:', c);
  assert(c > 6);
  assert(!errs.length && !log.includes('!!'), errs + log);
  console.log(
    'PASS\n' +
      log
        .split('\n')
        .filter(x => /geo/.test(x))
        .join('\n')
  );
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
}, 85000);
