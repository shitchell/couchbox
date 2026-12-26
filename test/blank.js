// The blank is one unbroken underline, keeps its period, and no raw underscores are left, on both screens and for every fact.
const { spawn } = require('child_process'),
  assert = require('assert'),
  { chromium } = require('playwright-core'),
  F = require('../games/fib-facts'),
  os = require('os');
const PORT = 8163,
  srv = spawn('node', ['server.js'], {
    env: { ...process.env, PORT, STATE: os.tmpdir() + '/couchbox-blank-' + process.pid + '.json' },
  });
(async () => {
  await new Promise(r => setTimeout(r, 700));
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
  for (const [path, w, h, tag, cls] of [
    ['/tv', 1280, 640, 'div', 'title long'],
    ['/', 390, 664, 'h1', ''],
  ]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto('http://127.0.0.1:' + PORT + path);
    await p.waitForTimeout(300);
    const r = await p.evaluate(
      ({ qs, tag, cls }) =>
        qs.map(q => {
          const e = el(tag, cls, q),
            m = document.getElementById('main');
          m.appendChild(e);
          const s = e.querySelector('.blank'),
            rects = s.getClientRects(),
            n = s.nextSibling;
          let glued = true;
          if (n && /^[.,!?]/.test(n.textContent)) {
            const g = document.createRange();
            g.setStart(n, 0);
            g.setEnd(n, 1);
            glued = Math.abs(g.getBoundingClientRect().bottom - rects[rects.length - 1].bottom) < 8;
          }
          const out = {
            q,
            one: rects.length === 1,
            glued,
            raw: /_/.test(e.textContent),
            w: rects[0].width,
            line: parseFloat(getComputedStyle(s).borderBottomWidth),
            over: e.scrollWidth > e.clientWidth + 1,
          };
          e.remove();
          return out;
        }),
      { qs: F.map(f => f.q), tag, cls }
    );
    const bad = r.filter(x => !x.one || !x.glued || x.raw || x.w < 40 || x.line < 1 || x.over);
    console.log(
      path,
      r.length,
      'facts, blank',
      Math.round(r[0].w) + 'px wide,',
      r[0].line + 'px line, bad:',
      JSON.stringify(bad.slice(0, 3))
    );
    assert(!bad.length);
    if (path === '/tv') {
      await p.evaluate(
        q => draw({ kicker: 'Fact 1 of 6', title: q, note: 'Make up a fake answer on your phone' }),
        F[0].q
      );
      await p.screenshot({ path: os.tmpdir() + '/couchbox-blank.png' });
    }
  }
  await b.close();
  srv.kill();
  console.log('PASS');
  process.exit(0);
})().catch(e => {
  console.log('FAIL', e.message);
  srv.kill();
  process.exit(1);
});
