// The join page: code appears when the TV opens, can be deleted and replaced, and never overwrites what you typed or scanned.
const { spawn } = require('child_process'),
  fs = require('fs'),
  os = require('os'),
  assert = require('assert'),
  { chromium } = require('playwright-core');
const PORT = 8168,
  STATE = os.tmpdir() + '/couchbox-near.json',
  U = 'http://127.0.0.1:' + PORT;
fs.rmSync(STATE, { force: true });
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, STATE } }),
  sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  while (!fs.existsSync(STATE)) await sleep(50);
  await sleep(300);
  const code = JSON.parse(fs.readFileSync(STATE)).code,
    b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] }),
    errs = [];
  const phone = async q => {
      const p = await (
        await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true })
      ).newPage();
      p.on('pageerror', e => errs.push(e.message));
      await p.goto(U + '/' + (q || ''));
      await p.waitForSelector('.codein');
      return p;
    },
    val = p => p.inputValue('.codein');
  const early = await phone(),
    typing = await phone(),
    scanned = await phone('?c=QQQQ');
  assert.equal(await val(early), '');
  await typing.fill('.codein', 'AB');
  await early.fill('input:not(.codein)', 'Half a na');
  const tv = await b.newPage();
  await tv.goto(U + '/tv');
  await tv.waitForSelector('.code');
  await sleep(400);
  assert.equal(await val(early), code);
  assert(await early.isVisible('text=Found a game on your network!'));
  assert.equal(await early.inputValue('input:not(.codein)'), 'Half a na', 'name wiped');
  assert.equal(await val(typing), 'AB', 'overwrote typing');
  assert.equal(await val(scanned), 'QQQQ', 'overwrote a scanned code');
  const p = await phone();
  await sleep(300);
  assert.equal(await val(p), code);
  await p.screenshot({ path: os.tmpdir() + '/couchbox-near.png' });
  await p.fill('.codein', '');
  await sleep(500);
  assert.equal(await val(p), '', 'came back after deleting');
  await p.fill('.codein', 'ZZZZ');
  await p.fill('input:not(.codein)', 'Mom');
  await p.tap('text=Join');
  await p.waitForSelector('text=Wrong code');
  assert.equal(await val(p), 'ZZZZ');
  await early.tap('text=Join');
  await early.waitForSelector('text=You’re in!');
  assert(!errs.length, errs.join());
  console.log('PASS');
  await b.close();
  srv.kill();
  process.exit(0);
})().catch(e => {
  console.error('FAIL', e.message);
  srv.kill();
  process.exit(1);
});
setTimeout(() => {
  console.log('FAIL timeout');
  srv.kill();
  process.exit(1);
}, 45000);
