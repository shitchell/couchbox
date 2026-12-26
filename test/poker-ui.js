// Three players, real taps: bet with the slider and presets, hide cards, reach a showdown; End game refunds the bets.
const { spawn } = require('child_process'),
  WebSocket = require('ws'),
  fs = require('fs'),
  os = require('os'),
  assert = require('assert'),
  { chromium } = require('playwright-core');
const PORT = 8166,
  STATE = os.tmpdir() + '/couchbox-pk.json',
  U = 'http://127.0.0.1:' + PORT,
  D = os.tmpdir() + '/couchbox-pk-';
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
  p.on('dialog', d => d.accept());
  await tv.goto(U + '/tv');
  await p.goto(U + '/?c=' + code);
  await p.fill('input:not(.codein)', 'Mom');
  await p.click('text=Join');
  await p.waitForSelector('text=Choose a game');
  let bots = true;
  ['Zoe', 'Guy'].forEach(name => {
    const w = new WebSocket('ws://127.0.0.1:' + PORT);
    w.on('open', () => w.send(JSON.stringify({ t: 'join', name, code })));
    w.on('message', d => {
      const m = JSON.parse(d);
      if (bots && m.v && m.v.poker && m.v.poker.turn)
        setTimeout(() => w.send(JSON.stringify({ t: 'act', a: { k: m.v.poker.turn.k, do: 'call' } })), 100);
    });
  });
  await sleep(400);
  await p.click('text=Choose a game');
  await p.waitForSelector('.gcard');
  await tv.screenshot({ path: D + 'menu.png' });
  await p.click('.gcard:has-text("Points Poker")');
  await p.click('text=go with the votes');
  await p.waitForSelector('text=Set up the table', { timeout: 9000 });
  await p.screenshot({ path: D + 'setup.png' });
  await p.click('text=Deal the cards!');
  await sleep(300);
  await p.click('text=Skip ahead');
  let shot = false,
    shown = false,
    raised = false,
    steps = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 28000 && !(shown && raised && shot)) {
    const g = S().g;
    if (g.phase === 'show' && g.h.show && !shown) {
      shown = true;
      await sleep(300);
      await tv.screenshot({ path: D + 'show.png' });
      await p.click('text=Skip ahead');
    } else if (g.phase === 'show') await p.click('text=Skip ahead');
    else if (await p.$('.call')) {
      if ((await p.$('.presets')) && g.h.board.length >= 3 && !raised) {
        await p.click('.presets >> text=Half pot');
        const txt = await p.textContent('#main button:has-text("Bet "), #main button:has-text("aise to")');
        const over = await p.evaluate(() => {
          const r = [...document.querySelectorAll('#main > *, #ctl > *')]
              .filter(e => e.textContent && e.offsetHeight)
              .map(e => [e.textContent.slice(0, 20), e.getBoundingClientRect()]),
            o = [];
          r.forEach(([a, x], i) =>
            r.slice(i + 1).forEach(([b, y]) => {
              if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1)
                o.push(a + ' / ' + b);
            })
          );
          return o;
        });
        assert.deepEqual(over, [], 'overlapping');
        assert(/high|air|traight|lush|hree|our/.test(await p.textContent('.best')), 'hint');
        await p.screenshot({ path: D + 'phone.png' });
        await tv.screenshot({ path: D + 'tv.png' });
        shot = true;
        await p.click('text=Hide my cards');
        assert.equal(await p.locator('.mycards .down').count(), 2);
        await p.click('text=Show my cards');
        assert.equal(await p.locator('.mycards .down').count(), 0);
        await p.click('text=' + txt);
        await sleep(150);
        const n = +txt.replace(/\D/g, '');
        assert(S().g.h.high === n || Object.values(S().g.h.put).some(x => x >= n), 'bet did not register ' + txt);
        console.log('bet placed:', txt);
        raised = true;
      } else await p.click('.call');
      steps++;
    }
    await sleep(120);
  }
  assert(shown && raised, 'showdown ' + shown + ' raise ' + raised);
  console.log('showdown reached');
  bots = false;
  await sleep(1500);
  const before = S().players.map(x => x.bank);
  await p.click('text=End game');
  await sleep(400);
  const s = S();
  assert.equal(s.screen, 'menu');
  assert.equal(
    s.players.reduce((t, x) => t + x.bank, 0),
    6000,
    'points vanished'
  );
  console.log(
    'ended early, banks',
    s.players.map(x => x.name + ' ' + x.bank).join(', '),
    '| phone header',
    await p.textContent('#score')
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
