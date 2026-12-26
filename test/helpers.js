// Shared by the tests: start a real server on a free port, open real pages, and report PASS or FAIL.
const { spawn } = require('child_process'),
  assert = require('assert'),
  fs = require('fs'),
  net = require('net'),
  os = require('os'),
  path = require('path'),
  WebSocket = require('ws');
const ROOT = path.join(__dirname, '..'),
  MAP_DIR = path.join(os.tmpdir(), 'couchbox-test-map'), // a real map of a neutral town, fetched once a day by geo-fetch.js
  TOWN = { t: 'geo', lat: 33.96, lon: -83.38, r: 4 }, // chooses that map without looking anything up
  SHOTS = path.join(os.tmpdir(), 'couchbox-shots');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const freePort = () =>
  new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on('error', reject);
    s.listen(0, () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
async function until(check, what, ms = 60000) {
  const t = Date.now();
  while (!check()) {
    if (Date.now() - t > ms) throw Error('timed out waiting for ' + what);
    await sleep(20);
  }
}

// env: BETS=0 leaves out side bets, SPEED shortens the timers. Rooms survive restart(). state() is the only (or a given) room.
async function startServer(env = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-run-')),
    port = await freePort(),
    codes = () => fs.readdirSync(dir).flatMap(f => (/^[A-Z]{4}\.json$/.test(f) ? [f.slice(0, 4)] : []));
  let proc,
    out = '';
  const boot = async () => {
    const before = out.length;
    proc = spawn('node', ['server.js'], {
      cwd: ROOT,
      env: { ...process.env, GEO_DIR: MAP_DIR, ...env, PORT: port, ROOMS: dir },
    });
    proc.stdout.on('data', d => (out += d));
    proc.stderr.on('data', d => (out += d));
    await until(() => out.slice(before).includes('listening'), 'the server to start', 15000);
  };
  await boot();
  return {
    port,
    url: 'http://127.0.0.1:' + port,
    dir,
    codes,
    state: (code = codes()[0]) => JSON.parse(fs.readFileSync(path.join(dir, code + '.json'), 'utf8')),
    // A pretend TV, which gets a new room.
    async openRoom() {
      const before = codes(),
        ws = new WebSocket('ws://127.0.0.1:' + port);
      ws.on('error', () => {});
      ws.on('open', () => ws.send('{"t":"tv","fresh":true}'));
      await until(() => codes().length > before.length, 'a new room', 5000);
      return codes().find(c => !before.includes(c));
    },
    log: () => out,
    async restart() {
      const gone = new Promise(r => proc.once('exit', r));
      proc.kill();
      await gone;
      await boot();
    },
    stop() {
      proc.kill();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const cache = path.join(os.homedir(), '.cache/ms-playwright'),
    found = (fs.existsSync(cache) ? fs.readdirSync(cache) : [])
      .filter(d => /^chromium-\d+$/.test(d))
      .sort((a, b) => b.split('-')[1] - a.split('-')[1])
      .flatMap(d => ['chrome-linux64/chrome', 'chrome-linux/chrome'].map(f => path.join(cache, d, f)))
      .find(f => fs.existsSync(f));
  if (!found) throw Error('No Chromium found. Set CHROME=/path/to/chrome');
  return found;
}
const PHONE = { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }, // iPhone 12
  TV = { viewport: { width: 1280, height: 640 } };

// Runs fn, prints PASS or FAIL, and always cleans up. cleanup: array of functions.
async function run(fn, secs = 55) {
  const cleanup = [];
  const end = async (code, why) => {
    clearTimeout(timer);
    if (why) console.error('FAIL', why);
    for (const f of cleanup.reverse()) await Promise.resolve(f()).catch(() => {});
    if (!why) console.log('PASS');
    process.exit(code);
  };
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => end(1, 'interrupted'));
  const timer = setTimeout(() => end(1, 'took longer than ' + secs + 's'), secs * 1000);
  try {
    await fn(cleanup);
    await end(0);
  } catch (e) {
    await end(1, e.stack);
  }
}

// A server, a TV page and a phone page. Fails on any page error, server error, or browser pop-up.
function browserTest(fn, { env = {}, args = [], secs } = {}) {
  run(async cleanup => {
    const { chromium } = require('playwright-core'),
      server = await startServer(env);
    cleanup.push(server.stop);
    const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox', ...args] });
    cleanup.push(() => browser.close());
    const errors = [];
    const open = async (options, where = '/') => {
      const page = await (await browser.newContext(options)).newPage();
      page.on('pageerror', e => errors.push(e.message));
      page.on('dialog', d => {
        errors.push('browser pop-up: ' + d.message());
        d.dismiss();
      });
      await page.goto(server.url + where);
      return page;
    };
    const tv = await open(TV, '/tv');
    await until(() => server.codes().length, 'the first room', 10000);
    const { code } = server.state(),
      phone = await open(PHONE, '/?c=' + code);
    // A pretend phone: ws.say(message), ws.view (what it sees), ws.heard (pop-up messages)
    const bot = (name, onView) => {
      const ws = new WebSocket('ws://127.0.0.1:' + server.port);
      ws.heard = [];
      ws.say = m => ws.send(JSON.stringify(m));
      ws.on('open', () => ws.say({ t: 'join', name, code }));
      ws.on('message', d => {
        const m = JSON.parse(d);
        if (m.t === 'say') ws.heard.push(m.m);
        if (m.t !== 'view') return;
        ws.view = m.v;
        if (onView) onView(m.v, ws);
      });
      return ws;
    };
    await fn({ server, state: server.state, browser, open, tv, phone, bot, code });
    assert.deepEqual(errors, []);
    assert(!server.log().includes('!!'), server.log());
  }, secs);
}
async function join(phone, name) {
  await phone.fill('input:not(.codein)', name);
  await phone.click('text=Join');
  await phone.waitForSelector('#me:not(:empty)');
}
// From the join screen to the rules of a game, as the host.
async function choose(phone, game) {
  await phone.click('text=Choose a game');
  await phone.click('.gcard:has-text("' + game + '")');
  await phone.click('text=go with the votes');
  await phone.waitForSelector('.gcard', { state: 'detached' });
  await phone.waitForSelector('text=Here we go…', { state: 'detached' });
}
// The positions streamed to TVs, for games that move.
function watchFrames(port, code) {
  const frames = [],
    ws = new WebSocket('ws://127.0.0.1:' + port);
  ws.on('open', () => ws.send(JSON.stringify({ t: 'tv', code })));
  ws.on('message', d => {
    const m = JSON.parse(d);
    if (m.t === 'f') frames.push({ at: Date.now(), bytes: d.length, ...m.f });
  });
  frames.of = id => frames[frames.length - 1].b.find(x => x[0] === id);
  return frames;
}
// Real multi-touch: touch('touchMove', [x, y], [x2, y2]) with one entry per finger.
async function toucher(phone) {
  const cdp = await phone.context().newCDPSession(phone);
  return (type, ...fingers) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: fingers.map(([x, y], id) => ({ x, y, id })) });
}
const shot = (page, name) => {
  fs.mkdirSync(SHOTS, { recursive: true });
  return page.screenshot({ path: path.join(SHOTS, name + '.png') });
};
// Rows of buttons and fields on a phone that don't reach both edges of the page, as text. Things that are meant to be
// centered (cards, colors, faces) don't count.
const crookedRows = page =>
  page.evaluate(() => {
    const pad = parseFloat(getComputedStyle(document.body).paddingLeft),
      rows = {},
      skip = '.swatches, .inks, .mycards, .zoom, .kick, .fav, .faces, #modal, #bar';
    document
      .querySelectorAll('#main button, #main input, #main textarea, #main .stick, #shop button, #ctl button')
      .forEach(e => {
        const r = e.getBoundingClientRect();
        if (!r.width || e.closest(skip)) return;
        const row = (rows[Math.round(r.top / 4)] = rows[Math.round(r.top / 4)] || { left: 1e9, right: 0, what: [] });
        row.left = Math.min(row.left, r.left);
        row.right = Math.max(row.right, r.right);
        row.what.push((e.textContent || e.className || e.tagName).slice(0, 14));
      });
    const width = document.documentElement.clientWidth;
    return Object.values(rows)
      .filter(r => Math.abs(r.left - pad) > 1 || Math.abs(r.right - (width - pad)) > 1)
      .map(r => Math.round(r.left) + '-' + Math.round(r.right) + ' of ' + width + ': ' + r.what.join(', '));
  });
module.exports = {
  crookedRows,
  assert,
  browserTest,
  choose,
  findChrome,
  join,
  MAP_DIR,
  PHONE,
  ROOT,
  run,
  shot,
  SHOTS,
  sleep,
  startServer,
  toucher,
  TOWN,
  TV,
  until,
  watchFrames,
};
