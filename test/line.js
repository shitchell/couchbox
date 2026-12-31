// Pages on a line that drops out for a while, and on a slow one: how long until they hear from the server again, and that a slow one isn't
// cut. OLD=FILE uses that file as common.js, to compare. ALL=1 tries slower lines too, and TRIES=10 only measures.
const { assert, findChrome, PHONE, run, sleep, startServer, until } = require('./helpers'),
  badLine = require('./bad-line'),
  fs = require('fs');
const PAGES = +process.env.PAGES || 5,
  SLOW = process.env.ALL ? [500, 1500, 3000] : [1500]; // ms each way
run(
  async cleanup => {
    const { chromium } = require('playwright-core'),
      server = await startServer();
    cleanup.push(server.stop);
    const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
    cleanup.push(() => browser.close());
    const line = await badLine(server.port);
    cleanup.push(line.stop);
    const pages = [],
      errors = [];
    for (let i = 0; i < PAGES; i++) {
      const page = await (await browser.newContext(PHONE)).newPage();
      page.on('pageerror', e => errors.push(e.message));
      if (process.env.OLD)
        await page.route('**/common.js', r =>
          r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(process.env.OLD, 'utf8') })
        );
      await page.addInitScript(() => {
        const Real = WebSocket;
        window.saw = { heard: [], opened: [], made: [], sockets: [] };
        window.WebSocket = function (url) {
          const ws = new Real(url);
          window.saw.made.push(Date.now());
          window.saw.sockets.push(ws);
          ws.addEventListener('open', () => window.saw.opened.push(Date.now()));
          ws.addEventListener('message', () => window.saw.heard.push(Date.now()));
          return ws;
        };
      });
      await page.goto('http://127.0.0.1:' + line.port);
      pages.push(page);
      await sleep(700); // each at another moment
    }
    const counts = what => Promise.all(pages.map(p => p.evaluate(w => window.saw[w].length, what)));
    // Resolves with how many seconds after the line was back each page heard something
    const back = async () => {
      line.down = false;
      const from = Date.now();
      for (;;) {
        const at = await Promise.all(pages.map(p => p.evaluate(t => window.saw.heard.find(x => x > t + 5) || 0, from)));
        if (at.every(Boolean)) return at.map(t => (t - from) / 1000);
        assert(Date.now() - from < 40000, 'never came back');
        await sleep(100);
      }
    };
    if (process.env.TRIES) {
      for (const secs of [2, 5, 15]) {
        const took = [];
        for (let i = 0; i < +process.env.TRIES; i++) {
          await sleep(5000 + Math.random() * 4000);
          line.down = true;
          await sleep(secs * 1000);
          took.push(...(await back()));
        }
        took.sort((a, b) => a - b);
        const at = share => took[Math.floor((took.length - 1) * share)].toFixed(1);
        console.log(
          `${secs} s without a line, then back after ${at(0.5)} s, ${at(0.9)} s for the slowest tenth, ${at(1)} s at most`
        );
      }
      return;
    }
    // The line is back when a new connection has just been tried, and its next try is 4 seconds away
    await sleep(3000);
    const before = await counts('made');
    line.down = true;
    let now;
    do {
      await sleep(50);
      now = await counts('made');
    } while (now.some((n, i) => n === before[i]));
    await sleep(3100);
    const took = await back();
    console.log('a connection hung; back after', took.map(x => x.toFixed(1)).join(', '));
    assert(Math.max(...took) < 3, 'it waited for a connection that hung');
    // Connections that are dead while the line is fine
    await sleep(3000);
    await Promise.all(pages.map(p => p.evaluate(() => (window.saw.heard.length = 0))));
    await sleep(5000);
    const were = await counts('opened');
    line.lose();
    do await sleep(50);
    while ((await counts('opened')).some((n, i) => n === were[i]));
    await sleep(500);
    const silent = await Promise.all(
      pages.map(p => p.evaluate(() => Math.max(...window.saw.heard.map((t, i, all) => (i ? t - all[i - 1] : 0)))))
    );
    console.log('dead connections; silent for', silent.map(ms => (ms / 1000).toFixed(1)).join(', '));
    assert(Math.max(...silent) < 10000, 'it waited for a dead connection');
    // A server that starts again
    {
      const n = await counts('opened'),
        from = Date.now();
      await server.restart();
      const up = Date.now();
      let now;
      do now = await counts('opened');
      while (now.some((x, i) => x === n[i]) && Date.now() - up < 20000);
      const at = await Promise.all(pages.map(p => p.evaluate(() => window.saw.opened.at(-1))));
      console.log(
        'server away for ' + (up - from) + ' ms; back after',
        at.map(t => ((t - up) / 1000).toFixed(1)).join(', ')
      );
      assert(at.every(t => t - up < 2500));
    }
    // A slow line: one page opens there from the beginning, the others were there already
    for (const ms of SLOW) {
      await sleep(3000);
      line.delay = ms;
      await sleep(12000);
      const n = await counts('made');
      await sleep(20000);
      assert.deepEqual(await counts('made'), n, 'an open one was cut on a slow line');
      const late = pages[0],
        from = Date.now();
      await late.evaluate(() => {
        window.saw.made.length = window.saw.opened.length = 0;
        window.saw.sockets.at(-1).close();
      });
      await late.waitForFunction(() => window.saw.opened.length, null, { timeout: 40000 });
      console.log(ms * 2 + ' ms there and back: open after', ((Date.now() - from) / 1000).toFixed(1), 's, tries', await late.evaluate(() => window.saw.made.length)); // prettier-ignore
      assert.equal(await late.evaluate(() => window.saw.made.length), 1, 'a new one was cut on a slow line');
      line.delay = 0;
    }
    assert.deepEqual(errors, []);
  },
  process.env.ALL ? 400 : process.env.TRIES ? 700 : 110
);
