// Whoever comes later can join from any screen that isn't a game: the QR code in the corner while a game's options are chosen and with its
// results, read from a picture of the screen as a camera would, at the sizes TVs have. Not in a game, and never two of them.
const { assert, findChrome, run, shot, startServer } = require('./helpers'),
  { parts, playAll } = require('./pretend-room'),
  jsqr = require('jsqr'),
  { PNG } = require('pngjs'),
  QR = require('qrcode');
const SIZES = [
    [1920, 1080],
    [1280, 720],
    [1280, 640],
  ],
  ADDRESS = 'https://couchbox-dev.example.com/?c=WMWM', // as long as a real one
  LONG = 'https://a-much-longer-address.example.com:8080/?c=WMWM',
  CODE = 'data:image/svg+xml;base64,AAAA', // what the pretend rooms get, to know it again
  LEAST = 4; // px for each square of the code

// ---- every kind of screen of every game: the views with the most in them
const views = {},
  { tv } = parts.screens;
parts.screens = {
  ...parts.screens,
  tv(c, broken) {
    c.qr = CODE;
    const v = tv(c, broken),
      { screen, gameId, g } = c.S,
      kind = screen === 'game' ? gameId + ' ' + g.phase : screen === 'final' ? gameId + ' final' : screen,
      text = JSON.stringify(v);
    if (!views[kind] || views[kind].length < text.length) views[kind] = text;
    return v;
  },
};
playAll(['Maria Angela', 'Christopher', 'Bernadette', 'Alexandria', 'Wwwwwwwwwwww', 'Li', 'Jo', 'Maximilian']);
const wanted = kind => / (setup|final)$/.test(kind),
  kinds = Object.keys(views);
assert(kinds.filter(k => k.endsWith(' final')).length === Object.keys(parts.games).length, 'results are missing');
assert(kinds.filter(k => k.endsWith(' setup')).length > 4, 'options are missing');
for (const k of kinds) {
  const { qr } = JSON.parse(views[k]);
  assert.equal(!!qr, wanted(k) || k === 'menu' || k === 'lobby', k + (qr ? ' has' : ' has no') + ' code');
}

run(async cleanup => {
  const { chromium } = require('playwright-core'),
    server = await startServer();
  cleanup.push(server.stop);
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
  cleanup.push(() => browser.close());
  const problems = [],
    draw = async url =>
      'data:image/svg+xml;base64,' + Buffer.from(await QR.toString(url, { type: 'svg', margin: 1 })).toString('base64'), // as in server.js
    read = png => {
      const { data, width, height } = PNG.sync.read(png),
        found = jsqr(new Uint8ClampedArray(data), width, height);
      return found && found.data;
    };
  let decoded = 0;
  for (const [width, height] of SIZES) {
    const page = await (await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })).newPage();
    page.on('pageerror', e => problems.push(e.message));
    await page.addInitScript(() => {
      window.WebSocket = function () {
        window.sock = this;
        this.readyState = 1;
        this.send = this.close = () => {};
      };
    });
    await page.goto(server.url + '/tv');
    const show = async (v, url) => {
      if (v.qr) v.qr = await draw(url);
      await page.evaluate(
        v => window.sock.onmessage({ data: JSON.stringify({ t: 'view', ver: 1, now: Date.now(), lang: 'en', v }) }),
        parts.say.render('en', v)
      );
      await page.waitForFunction(() => [...document.images].every(i => i.complete));
    };
    for (const kind of kinds) {
      const where = width + 'x' + height + ' ' + kind,
        v = JSON.parse(views[kind]);
      await show(v, ADDRESS);
      const r = await page.evaluate(() => {
        const all = [...document.querySelectorAll('.scan-small, .scan, .qr')],
          e = document.querySelector('.scan-small'),
          box = e => e.getBoundingClientRect(),
          out = { n: all.length, small: !!e, problems: [] };
        if (!e) return out;
        const q = box(e),
          style = getComputedStyle(e);
        out.inner = q.width - parseFloat(style.paddingLeft) * 2;
        out.clip = { x: q.left, y: q.top, width: q.width, height: q.height };
        if (q.left < 0 || q.bottom > innerHeight) out.problems.push('off the screen');
        // What's drawn, not the boxes around it
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const drawn = [...document.querySelectorAll('#main .row, #main canvas, #main img, #main svg, .pill')].map(e => [
          e.className || e.tagName,
          box(e),
        ]);
        while (walk.nextNode()) {
          const range = document.createRange();
          range.selectNodeContents(walk.currentNode);
          for (const b of range.getClientRects()) drawn.push([walk.currentNode.nodeValue, b]);
        }
        for (const [what, b] of drawn)
          if (b.right > q.left + 1 && b.left < q.right - 1 && b.bottom > q.top + 1 && b.top < q.bottom - 1)
            out.problems.push('it covers ' + what);
        if (document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2) !== e)
          out.problems.push('something is on it');
        return out;
      });
      problems.push(...r.problems.map(p => where + ': ' + p));
      if (r.small !== wanted(kind)) problems.push(where + (r.small ? ' has it' : ' doesn’t have it'));
      if (r.n > 1) problems.push(where + ' has ' + r.n + ' codes');
      if (!r.small) continue;
      const squares = QR.create(ADDRESS).modules.size + 2,
        px = r.inner / squares;
      if (kind === 'fib final') console.log(where, 'code of', Math.round(r.clip.width), 'px,', px.toFixed(1), 'each');
      if (px < LEAST && height > 640) problems.push(where + ': only ' + px.toFixed(1) + ' px each');
      if (read(await page.screenshot()) === ADDRESS) decoded++;
      else problems.push(where + ' can’t be read');
    }
    // An address that needs more squares
    await show(JSON.parse(views['fib final']), LONG);
    if (read(await page.screenshot()) !== LONG) problems.push(width + 'x' + height + ': a long address can’t be read');
    await show(JSON.parse(views['fib final']), ADDRESS);
    await shot(page, 'qr-final-' + height);
    await show(JSON.parse(views['battle setup']), ADDRESS);
    await shot(page, 'qr-setup-' + height);
    await page.context().close();
  }
  console.log(kinds.length, 'kinds of screens, read', decoded, 'times');
  assert(!problems.length, problems.length + ' problems:\n' + [...new Set(problems)].slice(0, 40).join('\n'));
}, 170);
