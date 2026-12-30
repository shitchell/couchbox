// Usage: node test/crowd.js GAME [how many players, 12] [folder for the pictures]. How a game looks with many people, without a server
// full of bots: plays it in a pretend room with made-up players, and shows what their screens got to a real TV page and a phone page.
// AT=6,45,70 before it: pictures in every round, so many fifths of a second after each phase began, for games where rounds differ.
// GAME: an id from games/index.js, or the name or file of a draft. One TV picture for each kind of screen, and the phone beside it.
const path = require('path'),
  fs = require('fs'),
  drafts = require('../drafts');
const [, , game, n = 12, folder] = process.argv,
  file = game && (/\.js$/.test(game) ? path.resolve(game) : drafts.files()[drafts.idOf(game)]),
  isReal = Object.hasOwn(Object(require('../games').games), game);
if (!isReal && file) process.env.DRAFT = file;
const { chromium } = require('playwright-core'),
  { findChrome, PHONE, run, SHOTS, startServer } = require('./helpers'),
  { games } = require('./games'),
  { logs, open } = require('./pretend-room'),
  play = require('../bots/random');
const id = isReal || !file ? game : drafts.idOf(file),
  NAMES = 'Mom,Grandmother,Zoe,Wwwwwwwwwwww,Al,Christopher,Bea,Li,Maximilian,Jo,Uncle Bob,Kim'.split(','),
  AT = process.env.AT && process.env.AT.split(',').map(Number),
  EACH = AT ? 99 : 2; // pictures of each phase: soon after it began, and later

run(async cleanup => {
  if (!games[id])
    throw Error('usage: node test/crowd.js ' + Object.keys(games).join('|') + ' or a draft, and how many players');
  const r = open('CRWD'),
    tv = r.tv(),
    crowd = NAMES.slice(0, Math.max(1, Math.min(12, +n))).map(name => r.join(name)),
    shown = {}, // phase -> pictures of it
    scenes = [];
  tv.ws.bufferedAmount = 0; // or it gets no movement
  crowd[0].say({ t: 'start', game: id });
  const last = (c, t) => c.got.filter(m => m && m.t === t);
  let key,
    steps = 0,
    done = false;
  for (let i = 0; !done && i < 6000; i++) {
    const S = r.state();
    done = S.screen !== 'game';
    const phase = done ? 'winner' : S.g.phase,
      now = phase + (AT && !done ? S.g.n : '');
    if (key !== now) [key, steps] = [now, 0];
    if (!done) {
      crowd.forEach((c, k) => {
        if ((i + k) % 9) return;
        play.answers({ v: c.view, name: c.me.name, send: c.say });
        // Not all of them at once, or equally quick
        play.thumbs({ v: c.view, send: m => c.say(m.ms ? { ...m, ms: 200 + k * 30 } : m) }, 500);
      });
      for (let f = 0; f < 6; f++) r.frame(0.033);
      if (phase === 'setup') crowd[0].act({ go: 1 });
    }
    steps++;
    if (((AT || [6, 45]).includes(steps) || done) && (shown[phase] || 0) < EACH) {
      shown[phase] = (shown[phase] || 0) + 1;
      scenes.push({
        name: [id, n, scenes.length + 1, phase].join('-'),
        tv: { ...last(tv, 'view').at(-1), now: Date.now() },
        frames: last(tv, 'f').slice(-2),
        phone: { ...last(crowd[crowd.length > 1 ? 1 : 0], 'view').at(-1), now: Date.now() },
      });
    }
    for (const c of [tv, ...crowd]) if (c.got.length > 60) c.got = [last(c, 'view').at(-1), ...c.got.slice(-40)];
    r.wait();
  }
  const failed = logs.find(l => l.startsWith('!!'));
  if (failed) console.log(failed);

  const server = await startServer(),
    browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] }),
    dir = folder || SHOTS;
  cleanup.push(server.stop, () => browser.close());
  fs.mkdirSync(dir, { recursive: true });
  // A page whose server is us.
  async function page(options, where) {
    const p = await (await browser.newContext(options)).newPage();
    p.on('pageerror', e => console.log('error in the page:', e.message));
    await p.addInitScript(() => {
      window.WebSocket = function () {
        window.sock = this;
        this.readyState = 1;
        this.close = this.send = () => {};
      };
      window.show = m => window.sock.onmessage({ data: JSON.stringify(m) });
    });
    await p.goto(server.url + where);
    await p.waitForFunction(() => window.sock && window.sock.onmessage);
    return p;
  }
  // The clocks in here ran ahead of the browser's.
  const show = (p, m) =>
    p.evaluate(m => {
      if (m.deadline) m.deadline += Date.now() - m.now;
      m.now = Date.now();
      m.ver = 1;
      window.show(m);
    }, m);
  const [big, small] = await Promise.all([page({ viewport: { width: 1280, height: 720 } }, '/tv'), page(PHONE, '/')]);
  for (const s of scenes) {
    await show(big, s.tv);
    await show(small, s.phone);
    for (const f of s.frames) await big.evaluate(f => window.show(f), f);
    await big.waitForTimeout(s.tv.v.reveal ? 2900 : 450);
    for (const [p, what] of [
      [big, 'tv'],
      [small, 'phone'],
    ])
      await p.screenshot({ path: path.join(dir, s.name + '-' + what + '.png') });
    console.log(path.join(dir, s.name + '-tv.png'));
  }
}, 60);
