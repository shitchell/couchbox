// Usage: node test/ui.js <0-11> (one game each, safe to run in parallel).
// Real pages: 1 TV + 2 iPhone-12-sized phones, plus 10 wordy bots. Checks overflow, input, drafts, console errors as text.
const { spawn } = require('child_process'),
  WebSocket = require('ws'),
  fs = require('fs'),
  os = require('os'),
  { chromium } = require('playwright-core');
const GI = +process.argv[2] || 0,
  PORT = 8138 + GI,
  STATE = os.tmpdir() + '/couchbox-ui' + GI + '.json',
  U = 'http://127.0.0.1:' + PORT;
fs.rmSync(STATE, { force: true });
const srv = spawn('node', ['server.js'], { env: { ...process.env, BETS: '0', PORT, STATE, SPEED: 8 } });
let log = '';
srv.stdout.on('data', d => (log += d));
srv.stderr.on('data', d => (log += d));
const sleep = ms => new Promise(r => setTimeout(r, ms)),
  bad = new Set(),
  shots = new Set(),
  dir = os.tmpdir() + '/couchbox-shots' + GI;
fs.mkdirSync(dir, { recursive: true });
let minFs = 1;
const exe = process.env.CHROME;
let n = 0;
function bot(name, code) {
  let tok;
  const ws = new WebSocket(U.replace('http', 'ws'));
  const s = m => ws.send(JSON.stringify(m));
  ws.on('open', () => s({ t: 'join', name, code }));
  ws.on('message', d => {
    const m = JSON.parse(d),
      v = m.v;
    if (!v) return;
    if (v.stick && !ws.r)
      ws.r = setInterval(() => {
        const a = Math.random() * 6.28;
        s({ t: 'j', x: Math.cos(a), y: Math.sin(a) });
        s({ t: 'j', d: 1 });
      }, 200);
    setTimeout(
      () => {
        if (v.input)
          s({
            t: 'act',
            a: {
              key: v.input.key,
              text: (
                n++ + ' a really wordy answer that just keeps rambling on and on until it hits the limit okay'
              ).slice(0, 80),
            },
          });
        if (v.map) s({ t: 'act', a: { n: v.map.n, pin: [((n * 777) % 8000) - 4000, ((n++ * 1333) % 8000) - 4000] } });
        if (v.poker && v.poker.turn)
          s({ t: 'act', a: { k: v.poker.turn.k, do: n++ % 6 ? 'call' : 'raise', to: v.poker.turn.min } });
        if (v.sling) {
          const a = -Math.PI * Math.random();
          s({
            t: 'act',
            a: {
              fire: 1,
              k: v.sling.k,
              weapon: v.sling.weapons[n++ % 5].id,
              x: Math.cos(a) * 0.7,
              y: Math.sin(a) * 0.7,
            },
          });
        }
        if (v.draw) s({ t: 'act', a: { key: v.draw.key, drawing: [{ c: 1, p: [10, 10, 500, 900, 990, 20] }] } });
        if (v.options) {
          const o = v.options.filter(x => !x.mine);
          s({ t: 'act', a: { pick: o[n % o.length].pick, q: o[n++ % o.length].q } });
        }
      },
      v.poker ? 90 : 900
    );
  });
}
(async () => {
  await sleep(700);
  const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
  const watch = (p, w) => {
    p.on('pageerror', e => bad.add(w + ' pageerror ' + e.message));
    p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && bad.add(w + ' ' + m.text()));
  };
  const tv = await (
    await b.newContext({
      viewport: { width: 1280, height: 640 },
      userAgent: 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 5.0) AppleWebKit/537.36 Version/5.0 TV Safari/537.36',
    })
  ).newPage();
  watch(tv, 'tv');
  await tv.goto(U + '/');
  await tv.waitForSelector('.code');
  const code = await tv.textContent('.code');
  const ph = [];
  for (const nm of ['Mom', 'Sam']) {
    const p = await (
      await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true })
    ).newPage();
    watch(p, nm);
    p.on('dialog', d => d.accept());
    await p.goto(U + '/?c=' + code);
    await p.fill('input:not(.codein)', nm);
    await p.click('text=Join');
    await p.waitForSelector('h1:not(.logo)');
    ph.push(p);
  }
  for (let i = 0; i < 10; i++) bot('Wwwwwwwwww' + i, code);
  await sleep(800);
  const check = async () => {
    const r = await tv.evaluate(() => {
      const o = [];
      document.querySelectorAll('#main *:not(.bit),.chip,#foot,#kicker').forEach(e => {
        if (e.closest('.bit')) return;
        const r = e.getBoundingClientRect();
        if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.top < -1 || r.left < -1)
          o.push('off-screen ' + e.className);
      });
      const m = document.getElementById('main').getBoundingClientRect();
      [].forEach.call(document.getElementById('main').children, e => {
        if (e.className === 'bit') return;
        const r = e.getBoundingClientRect();
        if (r.bottom > m.bottom + 2 || r.top < m.top - 2)
          o.push('spills main: ' + e.className + ' by ' + Math.round(Math.max(r.bottom - m.bottom, m.top - r.top)));
      });
      return {
        a: document.querySelector('.table')
          ? 'arena poker' +
            document.querySelectorAll('.board .pc:not(.ghosted)').length +
            (document.querySelector('.seat.win') ? 'win' : '')
          : document.querySelector('.arena')
            ? 'arena'
            : document.querySelector('.photo')
              ? 'arena photo'
              : document.querySelector('canvas.map')
                ? 'arena map' + document.querySelectorAll('.row').length
                : '',
        k: document.getElementById('kicker').textContent,
        o,
        fs: document.documentElement.style.fontSize,
        cls: document.getElementById('main').className,
        n: document.querySelectorAll('.opt').length,
      };
    });
    r.o.forEach(x => bad.add('tv [' + r.k.replace(/\d+/g, '#') + '|' + r.cls + '|' + r.n + '] ' + x));
    minFs = Math.min(minFs, parseFloat(r.fs) || 1);
    const key = r.cls.trim().replace(/ /g, '-') + r.n + r.a.replace(/ /g, '-');
    if ((r.n || /arena/.test(r.a)) && !shots.has(key)) {
      shots.add(key);
      await tv.waitForTimeout(100);
      await tv.screenshot({ path: dir + '/' + key + '.png' });
    }
    for (const p of ph)
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
        bad.add('phone overflows sideways');
  };
  let bets = 0,
    fired = 0,
    pinned = 0,
    rolled = 0,
    drafts = 0,
    drew = 0;
  for (const g of [
    [
      'Comeback',
      'Doodle Bluff',
      'Fib Factory',
      'Brain Freeze',
      'Bumper Brawl',
      'Doodle Telephone',
      'Odd One Out',
      'Pin Drop',
      'Mind Reader',
      'Lights Out',
      'Blast Radius',
      'Points Poker',
    ][GI],
  ]) {
    await ph[0].click('text=Choose a game');
    await ph[0].waitForSelector('.gcard');
    await sleep(300);
    await check();
    await tv.screenshot({ path: dir + '/menu.png' });
    await ph[1].screenshot({ path: dir + '/menu-phone.png' });
    for (const p of ph) {
      await p.click('.gcard:has-text("' + g + '")');
    }
    await sleep(200);
    await check();
    await ph[0].click('text=go with the votes');
    await sleep(1000);
    const t0 = Date.now();
    await sleep(500);
    while (!(await tv.$('.bit'))) {
      if (Date.now() - t0 > 240000) throw Error(g + ' stuck');
      await check();
      for (const p of ph)
        try {
          if (await p.$('textarea')) {
            const txt = 'typed ' + n++;
            await p.fill('textarea', txt, { timeout: 500 });
            if (!drafts) {
              await p.reload();
              await p.waitForSelector('textarea', { timeout: 1500 });
              if ((await p.inputValue('textarea')) !== txt) bad.add('draft lost');
              drafts++;
            }
            await p.click('text=Send', { timeout: 500 });
          } else if (await p.$('.call')) {
            const z = await p.$$('#main button'),
              q = await z[z.length - 2].boundingBox();
            if (q && q.y + q.height > 664) bad.add('raise below fold ' + Math.round(q.y + q.height));
            if (n++ % 3 && (await p.$('.presets'))) {
              await p.click('.presets button >> nth=' + (n % 3), { timeout: 300 });
              await z[z.length - 2].click({ timeout: 300 });
            } else await p.click('.call', { timeout: 300 });
            bets++;
          } else if (await p.$('.sling')) {
            const r = await (await p.$('.sling')).boundingBox(),
              f = await (await p.$('.fire')).boundingBox();
            if (f.y + f.height > 664) bad.add('fire button below fold');
            await p.click('.arms button:not([disabled]) >> nth=' + (n++ % 3), { timeout: 300 });
            await p.mouse.move(r.x + 180, r.y + 60);
            await p.mouse.down();
            await p.mouse.move(r.x + 120 + (n % 90), r.y + 150, { steps: 3 });
            await p.mouse.up();
            await p.click('text=FIRE!', { timeout: 400 });
            fired++;
          } else if (await p.$('canvas.pad:not(.map)')) {
            const r = await (await p.$('canvas.pad:not(.map)')).boundingBox();
            if (r.y + r.height + 130 > 664)
              bad.add('draw tools below fold by ' + Math.round(r.y + r.height + 130 - 664));
            await p.mouse.move(r.x + 40, r.y + 40);
            await p.mouse.down();
            await p.mouse.move(r.x + 200, r.y + 250, { steps: 6 });
            await p.mouse.up();
            await p.click('text=Done!', { timeout: 500 });
            drew++;
          } else if (await p.$('canvas.map')) {
            const r = await (await p.$('canvas.map')).boundingBox(),
              x = r.x + 60 + ((n++ * 37) % 200),
              y = r.y + 60 + ((n * 53) % 200),
              w = await (await p.$('.mapwrap + button')).boundingBox();
            if (w.y + w.height > 664) bad.add('lock button below fold');
            await p.touchscreen.tap(x, y);
            await p.click('text=Lock it in', { timeout: 500 });
            pinned++;
          } else if (await p.$('.stick')) {
            const r = await (await p.$('.stick')).boundingBox(),
              dash = await p.$('.dash'),
              d = dash ? await dash.boundingBox() : r;
            if (d.y + d.height > 664) bad.add('dash below fold');
            await p.mouse.move(r.x + 150, r.y + 120);
            await p.mouse.down();
            await p.mouse.move(r.x + 210, r.y + 120, { steps: 3 });
            await sleep(150);
            const g = JSON.parse(fs.readFileSync(STATE)).g;
            if (g.b && Object.values(g.b).some(b => b.ix === 1 && b.iy === 0)) rolled++;
            await p.mouse.up();
          } else if (await p.$('.opt:not([disabled])')) await p.click('.opt:not([disabled])', { timeout: 500 });
        } catch (e) {
          if (!/Timeout|of null|of undefined|not attached/.test(e.message)) throw e;
        }
      await sleep(120);
    }
    await check();
    console.log('played', g, Math.round((Date.now() - t0) / 1000) + 's');
  }
  console.log(
    'drafts kept:',
    drafts,
    ' drawings by touch pad:',
    drew,
    'poker bets:',
    bets,
    'slingshots fired:',
    fired,
    'pins by touch:',
    pinned,
    'joystick inputs seen by server:',
    rolled,
    'smallest text scale:',
    minFs,
    '\nPROBLEMS:',
    bad.size ? '\n' + [...bad].join('\n') : 'none',
    '\nserver errors:',
    log
      .split('\n')
      .filter(l => l.includes('!!'))
      .join('\n') || 'none',
    '\nshots',
    dir,
    [...shots].join(' ')
  );
  await b.close();
  srv.kill();
  process.exit(0);
})().catch(e => {
  console.error('FAIL', e, [...bad], log);
  srv.kill();
  process.exit(1);
});
