// Shared by the tests: start a real server on a free port, open real pages, and report PASS or FAIL.
const { noRoom, shared, tempDir } = require('./temp');
const { spawn } = require('child_process'),
  assert = require('assert'),
  fs = require('fs'),
  http = require('http'),
  net = require('net'),
  os = require('os'),
  path = require('path'),
  WebSocket = require('ws');
const ROOT = path.join(__dirname, '..'),
  MAP_DIR = shared('couchbox-test-map'), // a real map of a neutral town, fetched once a day by geo-fetch.js
  TOWN = { t: 'geo', lat: 33.96, lon: -83.38, r: 4 }, // chooses that map without looking anything up
  SHOTS = shared('couchbox-shots');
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
async function until(check, what, ms = 20000) {
  const t = Date.now();
  while (!check()) {
    if (Date.now() - t > ms) throw Error('timed out waiting for ' + what);
    await sleep(20);
  }
}

// The host moves a game along: starts it from its setup screen, and skips. target: a phase, or a function of the game (S.g).
// state() reads the room, send(message) is the host's phone. landed(game) runs after each step.
// One at a time: a phase only changes on the next tick, so a second skip sent meanwhile would end the next one too.
async function skipTo(state, send, target, landed = () => {}) {
  const there = typeof target === 'function' ? target : g => g.phase === target,
    step = g => g.phase + ' ' + g.n;
  for (let i = 0, g; !there((g = state().g)); i++) {
    assert(i < 60, 'never got there, stuck in ' + step(g));
    await send(g.phase === 'setup' ? { t: 'act', a: { go: 1 } } : { t: 'skip' });
    await until(() => step(state().g) !== step(g), 'the end of ' + step(g), 5000);
    await landed(state().g);
  }
}

// Where a game's own files are: in its pack, or here
const homeOf = id =>
  fs
    .readdirSync(path.join(ROOT, 'packs'))
    .map(p => path.join(ROOT, 'packs', p))
    .find(dir => fs.existsSync(path.join(dir, 'games', id + '.js'))) || ROOT;
const pictureOf = id => path.join(homeOf(id), 'public', 'shot-' + id + '.jpg');

// A copy of the whole program, for tests that change files under a running server: every other test's server would notice too.
function copyOfUs() {
  const dir = tempDir('copy');
  for (const f of [
    'bots',
    'games',
    'geo',
    'packs',
    'public',
    ...fs.readdirSync(ROOT).filter(f => /\.(js|json)$/.test(f)),
  ])
    fs.cpSync(path.join(ROOT, f), path.join(dir, f), { recursive: true });
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
  return { dir, remove: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

// env: BETS=0 leaves out side bets, SPEED shortens the timers. Rooms survive restart(). state() is the only (or a given) room.
// root: where the program is, if it's a copy.
async function startServer(env = {}, root = ROOT) {
  const dir = tempDir('run'),
    port = await freePort(),
    codes = () => fs.readdirSync(dir).flatMap(f => (/^[A-Z]{4}\.json$/.test(f) ? [f.slice(0, 4)] : []));
  let proc,
    out = '';
  const boot = async () => {
    const before = out.length;
    proc = spawn('node', ['server.js'], {
      cwd: root,
      env: { ...process.env, GEO_DIR: MAP_DIR, IP_LOOKUP: '', NO_DRAFTS: '1', ...env, PORT: port, ROOMS: dir },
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
    boot,
    alive: () => proc.exitCode === null && proc.signalCode === null,
    died: ms =>
      until(() => proc.exitCode !== null || proc.signalCode !== null, 'the server to stop\n' + out.slice(-500), ms),
    signal: name => proc.kill(name),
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

// Stands in for the services in geo/ip.js: startServer({ IP_LOOKUP: service.url }). asked: the paths it was asked for.
async function ipService(answer, ms = 0) {
  const asked = [],
    web = http.createServer((req, res) => {
      asked.push(req.url);
      setTimeout(() => res.end(JSON.stringify(answer)), ms);
    });
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  return { url: 'http://127.0.0.1:' + web.address().port, asked, stop: () => web.close() };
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
    // A full disk looks like something else: a room that never comes, a server that doesn't start.
    if (why) console.error('FAIL', [noRoom(), why].filter(Boolean).join('\n'));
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

// A server, a TV page and a phone page. PRETEND=1 in env: whoever uses Taglish reads English in brackets. Fails on any page error, server error, or browser pop-up.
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
      if (env.PRETEND === '1') await pretend(page);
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
// The scripts and styles of these games' packs, for a page that shows views without the server. what: 'tv' or 'play'. Without games: all of them
async function bringTo(page, what, ids) {
  const { games, packs } = require('../games');
  await page.evaluate(
    list => bring(list),
    [...new Set((ids || Object.keys(games)).flatMap(id => packs.scripts(id, what) || []))]
  );
  await page.waitForFunction(() => scriptsReady());
  await page.evaluate(() => bring()); // as in a view of a game without any. They stay
}
// Something from the menu under your name. In Settings all sections are open then.
const SECTIONS = ['me', 'phone', ...require('../games/settings').SECTIONS.map(s => s.id)].join(' ');
async function menu(phone, item) {
  await phone.evaluate(all => store('sections', all), SECTIONS);
  await phone.click('#me');
  await phone.click('.menu >> text=' + item);
}
// What the host's phone sends so that this game is on the menu, if it's one that isn't always.
function switchOn(id) {
  const pack = require('../games').packs.of(id);
  return pack && { t: 'set', id: 'packs.' + pack, value: true };
}
// From the join screen to the rules of a game, as the host. game: its name
async function choose(phone, game) {
  const { games } = require('../games'),
    on = switchOn(Object.keys(games).find(id => games[id].name === game));
  if (on) await phone.evaluate(m => net.send(m), on);
  await phone.click('text=Choose a game');
  await phone.click('.gcard:has-text("' + game + '")');
  await phone.click('text=Skip ahead');
  await phone.waitForSelector('.gcard', { state: 'detached' });
  await phone.waitForSelector('text=Here we go…', { state: 'detached' });
}
// For pages that get their views from the test instead of a server: call it before goto(). In the page: sock.onmessage({ data }) is what
// "came from the server", and sent is what the page said to it, without its hello and the questions about the time. It opens and says something
// now and then, as a real one does. To a page whose socket never opens, or is silent, the connection hangs: as soon as /alive answers it
// tries another one, with "Reconnecting…" over whatever is being measured, until the next view. That's how tv-menu failed on a busy computer.
const pretendServer = page =>
  page.addInitScript(() => {
    window.sent = [];
    window.WebSocket = function () {
      window.sock = this;
      this.readyState = 1;
      this.close = () => {};
      this.send = x => {
        const m = JSON.parse(x);
        if (m.t !== 'clock') window.sent.push(m);
      };
      setTimeout(() => {
        const before = window.sent.length;
        this.onopen();
        window.sent.length = before;
      });
    };
    setInterval(() => window.sock && window.sock.onmessage({ data: '{"t":"hb"}' }), 1000);
  });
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
// Real multi-touch: touch('touchMove', [x, y], [x2, y2]) with one entry per finger. Each one waits for the page, so what has to be quick,
// such as a flick, says when it happened: touch.at(ms as in Date.now(), 'touchMove', ...). The page sees that in event.timeStamp.
async function toucher(phone) {
  const cdp = await phone.context().newCDPSession(phone);
  const send = (more, type, ...fingers) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: fingers.map(([x, y, id], i) => ({ x, y, id: id || i })),
        ...more,
      }),
    touch = (...a) => send({}, ...a);
  touch.at = (ms, ...a) => send({ timestamp: ms / 1000 }, ...a);
  return touch;
}
// For tests that call a game directly: what it returns, as somebody using English would see it.
const english = v => require('../games/say').render('en', v);
// Pretend Taglish for what's written in the pages (the server's needs PRETEND=1), from now on and after a reload. Browser
// tests with PRETEND=1 in env do it by themselves.
async function pretend(page) {
  const words = "WORDS.tl = new Proxy({}, { get: (_, text) => '⟦' + String(text).replace(/##.*$/, '') + '⟧' });";
  // Also remembers what's written on canvases, for bare().
  const watch = () => {
    window.painted = {};
    const real = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...where) {
      window.painted[text] = 1;
      return real.call(this, text, ...where);
    };
  };
  await page.route('**/lang-tl.js', route => route.fulfill({ contentType: 'application/javascript', body: words }));
  await page.addInitScript(watch);
  await page.evaluate(watch);
  await page.evaluate("typeof WORDS === 'undefined' || eval(" + JSON.stringify(words) + ')');
}
// With PRETEND=1: every text on a page that uses Taglish but isn't in brackets, so somebody forgot say() or T(). Looks at labels
// for screen readers, placeholders, hidden parts and canvases (since the previous call) too.
// plain: texts that are fine, such as names of players. Names of games, languages and faces always are.
async function bare(page, plain = []) {
  const found = await page.evaluate(() => {
    // The clock's word changes with its next tick, and while it's gone it keeps the last one.
    if (window.showTime) window.showTime();
    const out = [],
      walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode())
      if (!walk.currentNode.parentNode.closest('script, #timer:not(.on)')) out.push(walk.currentNode.nodeValue);
    for (const a of ['aria-label', 'placeholder', 'title', 'alt'])
      document.querySelectorAll('[' + a + ']').forEach(e => out.push(e.getAttribute(a)));
    out.push(...Object.keys(window.painted));
    window.painted = {};
    return out.join('\n');
  });
  const { games, packs } = require('../games'),
    { LANGUAGES } = require('../games/say'),
    whole = [...Object.keys(require('../public/avatars')), 'A', 'K', 'Q', 'J', 'H'], // cards, and the letter tv.js measures
    names = [
      'Couchbox',
      ...Object.values(LANGUAGES),
      ...Object.values(games).map(g => g.name),
      ...packs.names(),
      ...plain,
    ];
  let s = found;
  for (let before; before !== s;) s = (before = s).replace(/⟦[^⟦⟧]*⟧/g, ' '); // one inside another, too
  for (const name of names) s = s.split(name).join(' ');
  return s
    .split('\n')
    .map(x => x.trim())
    .filter(x => /[\p{L}⟦⟧]/u.test(x) && !whole.includes(x));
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
      skip = '.quiet, .swap, .own, .swatches, .inks, .mycards, .zoom, .kick, .fav, .faces, #modal, #bar';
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
// What sticks out of a phone's page or of its own button, as text.
const spills = page =>
  page.evaluate(() => {
    const out = [],
      wide = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > wide) out.push('the page scrolls sideways');
    document.querySelectorAll('#main *, #ctl *, #shop *, #modal *, #bar *').forEach(e => {
      const r = e.getBoundingClientRect(),
        what = (e.className || e.tagName) + ': ' + e.textContent.slice(0, 40);
      if (!r.width || e.closest('svg, .head small')) return; // the line in a section of Settings is cut short on purpose
      if (r.left < -1 || r.right > wide + 1) out.push('off the page: ' + what);
      if (e.matches('button, .sheet, a, h1, p, .fact, .hint') && e.scrollWidth > e.clientWidth + 1)
        out.push('too wide for its box: ' + what);
    });
    return out;
  });
module.exports = {
  bare,
  pretend,
  spills,
  crookedRows,
  english,
  assert,
  bringTo,
  browserTest,
  choose,
  copyOfUs,
  findChrome,
  homeOf,
  ipService,
  join,
  menu,
  MAP_DIR,
  PHONE,
  pictureOf,
  pretendServer,
  ROOT,
  run,
  shot,
  SHOTS,
  skipTo,
  sleep,
  startServer,
  switchOn,
  toucher,
  TOWN,
  TV,
  until,
  watchFrames,
};
