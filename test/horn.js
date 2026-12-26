// Renders all horns offline (audible? distinct?), then honks from a real phone page while typing.
const { spawn } = require('child_process'),
  WebSocket = require('ws'),
  fs = require('fs'),
  os = require('os'),
  assert = require('assert'),
  { chromium } = require('playwright-core');
const PORT = 8161,
  STATE = os.tmpdir() + '/couchbox-horn.json',
  U = 'http://127.0.0.1:' + PORT;
fs.rmSync(STATE, { force: true });
const srv = spawn('node', ['server.js'], { env: { ...process.env, BETS: '0', PORT, STATE } }),
  sleep = ms => new Promise(r => setTimeout(r, ms));
let log = '';
srv.stdout.on('data', d => (log += d));
srv.stderr.on('data', d => (log += d));
(async () => {
  while (!fs.existsSync(STATE)) await sleep(50);
  await sleep(200);
  const code = JSON.parse(fs.readFileSync(STATE)).code,
    errs = [];
  const b = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
  });
  const tv = await (await b.newContext({ viewport: { width: 1280, height: 640 } })).newPage(),
    p = await (await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true })).newPage();
  for (const x of [tv, p]) x.on('pageerror', e => errs.push(e.message));
  await tv.goto(U + '/tv');
  const r = await tv.evaluate(async () => {
    const out = [];
    for (let i = 0; i < HORNS.length; i++) {
      const c = new OfflineAudioContext(1, 44100 * 1.3, 44100);
      playHorn(c, c.destination, i);
      const d = (await c.startRendering()).getChannelData(0);
      let pk = 0,
        e = 0,
        z = 0;
      for (let k = 1; k < d.length; k++) {
        pk = Math.max(pk, Math.abs(d[k]));
        e += d[k] * d[k];
        if (d[k] * d[k - 1] < 0) z++;
      }
      out.push([HORNS[i].name, +pk.toFixed(2), +Math.sqrt(e / d.length).toFixed(3), z]);
    }
    return out;
  });
  r.forEach(x => console.log(x.join('  ')));
  assert.equal(r.length, 12);
  assert(
    r.every(x => x[1] > 0.15 && x[2] > 0.03),
    'too quiet'
  );
  assert.equal(new Set(r.map(x => x[3])).size, 12, 'two horns alike');
  await tv.evaluate(() => {
    window.played = [];
    const f = playHorn;
    playHorn = (a, d, i) => {
      played.push(i);
      return f(a, d, i);
    };
  });
  await p.goto(U + '/?c=' + code);
  assert(!(await p.isVisible('#horn')), 'horn before joining');
  await p.fill('input:not(.codein)', 'Mom');
  await p.click('text=Join');
  await p.waitForSelector('text=Choose a game');
  const bot = new WebSocket('ws://127.0.0.1:' + PORT),
    hs = () => bot.send('{"t":"horn"}');
  bot.on('open', () => bot.send(JSON.stringify({ t: 'join', name: 'Bot', code })));
  await sleep(400);
  await p.click('text=Choose a game');
  await p.click('.gcard:has-text("Fib Factory")');
  await p.click('text=go with the votes');
  await p.waitForSelector('.gcard', { state: 'detached' });
  await sleep(3900);
  await sleep(300);
  await p.click('text=Skip ahead');
  await p.waitForSelector('textarea');
  await p.tap('textarea');
  await p.keyboard.type('half a th');
  await p.tap('#horn');
  await sleep(150);
  let s = await tv.evaluate(() => [
    document.querySelectorAll('.honk').length,
    document.querySelectorAll('.fleck').length,
  ]);
  console.log('one tap: names', s[0], 'confetti', s[1]);
  assert.deepEqual(s, [1, 0]);
  await p.keyboard.type('ought');
  assert.equal(await p.inputValue('textarea'), 'half a thought', 'honking stole the keyboard');
  await sleep(1500);
  await p.tap('#horn');
  await sleep(130);
  await p.tap('#horn');
  await sleep(150);
  s = await tv.evaluate(() => document.querySelectorAll('.fleck').length);
  console.log('double tap: confetti', s);
  assert(s >= 20);
  for (let i = 0; i < 25; i++) {
    hs();
    await sleep(125);
  }
  s = await tv.evaluate(() => [document.querySelectorAll('#fx *').length, document.getElementById('main').className]);
  console.log('25 fast taps: pieces on screen', s[0], '| shake:', /shake/.test(s[1]));
  assert(s[0] <= 160 && /shake/.test(s[1]));
  await sleep(1500);
  s = await tv.evaluate(() => [document.querySelectorAll('#fx *').length, [...new Set(played)]]);
  console.log('left over:', s[0], ' sounds used:', s[1]);
  assert(s[0] === 0 && s[1].length === 2);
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
