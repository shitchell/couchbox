// Taglish is longer than English. Every kind of screen of every game, the very same moment drawn in each language on a real
// TV and phone page: nothing may stick out of the screen or its button, and the TV's letters may shrink only a little more.
const { assert, english, findChrome, PHONE, run, spills, startServer, TV } = require('./helpers'),
  { parts, playAll } = require('./pretend-room');
const LEAST = 0.8, // of the size in English
  say = parts.say;

// ---- play every game, keeping up to 3 views of each kind, before they're put in a language
const views = {}; // 'TV trivia ask title+options' -> [view]
function record(who, make) {
  return (c, p) => {
    const v = make(c, p),
      { g, screen, gameId } = c.S,
      fields = Object.keys(v).filter(k => !['me', 'score', 'horn', 'colors', 'foot'].includes(k) && v[k]),
      kind = [who, screen === 'game' ? gameId + ' ' + g.phase : screen, fields.join('+')].join(' '),
      list = (views[kind] = views[kind] || []),
      length = english([v.title, v.note, v.kicker]).join().length;
    list.push({ length, v: JSON.parse(JSON.stringify(v)) });
    list.sort((a, b) => b.length - a.length).splice(3); // the longest
    return v;
  };
}
const { tv, phone } = parts.screens;
parts.screens = { tv: record('TV', tv), phone: record('phone', phone) };
playAll(['Maria Angela', 'Christopher', 'Bernadette', 'Alexandria']);

run(async cleanup => {
  const { chromium } = require('playwright-core'),
    server = await startServer();
  cleanup.push(server.stop);
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
  cleanup.push(() => browser.close());
  const page = async (options, where) => {
    const p = await (await browser.newContext(options)).newPage();
    // Instead of the server, we decide what arrives.
    await p.addInitScript(() => {
      window.WebSocket = function () {
        window.sock = this;
        this.readyState = 1;
        this.send = this.close = () => {};
      };
    });
    p.on('pageerror', e => problems.push('page error: ' + e.message));
    await p.goto(server.url + where);
    return p;
  };
  const problems = [],
    sizes = [],
    pages = {
      TV: [await page(TV, '/tv')],
      phone: [await page(PHONE, '/'), await page({ ...PHONE, viewport: { width: 320, height: 568 } }, '/')],
    };
  const draw = (p, lang, v) =>
    p.evaluate(m => window.sock.onmessage({ data: JSON.stringify({ ...m, now: Date.now() }) }), {
      t: 'view',
      ver: 1,
      uid: 'x',
      deadline: 0,
      lang,
      v: say.render(lang, v),
    });
  const offTv = p =>
    p.evaluate(() => {
      const out = [],
        main = document.getElementById('main'),
        box = main.getBoundingClientRect();
      document.querySelectorAll('#main *:not(.bit), .chip, #foot, #kicker').forEach(e => {
        const b = e.getBoundingClientRect(),
          what = (e.className || e.tagName) + ': ' + e.textContent.slice(0, 60);
        if (b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.top < -1 || b.left < -1)
          out.push('off: ' + what);
      });
      for (const e of main.children) {
        const b = e.getBoundingClientRect();
        if (e.className !== 'bit' && Math.max(b.bottom - box.bottom, box.top - b.top) > 2)
          out.push('spills: ' + e.className);
      }
      return { out, size: parseFloat(document.documentElement.style.fontSize) };
    });
  for (const [kind, list] of Object.entries(views))
    for (const { v } of list)
      for (const p of pages[kind.split(' ')[0]]) {
        const at = {};
        for (const lang of Object.keys(say.LANGUAGES)) {
          await draw(p, lang, v);
          at[lang] = kind.startsWith('TV') ? await offTv(p) : { out: await spills(p) };
          const extra = at[lang].out.length - at.en.out.length;
          if (extra > 0) problems.push(lang + ', ' + kind + ': ' + at[lang].out.slice(0, 3).join(' | '));
          if (lang !== 'en' && at.en.size) {
            const ratio = at[lang].size / at.en.size;
            sizes.push([ratio, at.en.size, lang + ' ' + kind + ' "' + english(v.title || '') + '"']);
            if (ratio < LEAST) problems.push('small letters, ' + ratio.toFixed(2) + ' of English: ' + kind);
          }
        }
      }
  sizes.sort((a, b) => a[0] - b[0]);
  console.log(Object.keys(views).length, 'kinds of screens;', sizes.filter(s => s[0] < 1).length, 'of', sizes.length);
  console.log('TV screens with smaller letters than in English. The most:');
  for (const [ratio, size, what] of sizes.slice(0, 6)) console.log(' ', ratio.toFixed(2), 'of', size.toFixed(2), what);
  for (const g of Object.keys(parts.games))
    assert(
      Object.keys(views).some(k => k.startsWith('TV ' + g)),
      'never saw ' + g
    );
  assert(!problems.length, problems.length + ' problems:\n' + [...new Set(problems)].slice(0, 40).join('\n'));
}, 170);
