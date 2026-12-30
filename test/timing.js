// Who was quickest doesn't depend on anybody's connection, or on how slow the TV is: Leap Frog on real pages, with made-up delays between
// each of them and the server. Everybody presses equally long after the frog was really on the TV. Prints a table.
// Usage: node test/timing.js [only]: only prints it, also when it's wrong
const { assert, findChrome, join, PHONE, run, sleep, startServer, TV, until } = require('./helpers'),
  net = require('net');
const ONLY = process.argv[2] === 'only',
  JITTER = 0.3, // of the delay, at most, and now and then a message takes twice as long
  AFTER = [250, 180, 320, 220]; // ms after the frog that everybody presses, for each round
// To port, with everything ms later, each way. In the order it was sent, as in real life.
async function farAway(port, ms, cleanup) {
  const late = () => ms * (1 + Math.random() * JITTER) * (Math.random() < 0.06 ? 2 : 1);
  const carry = (from, to) => {
    const sent = []; // timers for the same ms don't always go in order
    let next = 0;
    from.on('data', data => {
      next = Math.max(next, Date.now() + late());
      sent.push(data);
      setTimeout(() => {
        const first = sent.shift();
        if (to.writable) to.write(first);
      }, next - Date.now());
    });
    from.on('close', () => setTimeout(() => to.destroy(), 3 * ms));
    from.on('error', () => {});
  };
  const server = net.createServer({ noDelay: true }, a => {
    const b = net.connect({ port, host: '127.0.0.1', noDelay: true });
    carry(a, b);
    carry(b, a);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  cleanup.push(() => server.close());
  return 'http://127.0.0.1:' + server.address().port;
}
// slow: ms that this TV is busy drawing. phones: ms to each of them
async function play(browser, cleanup, { name, tv: far, slow, phones: fars }) {
  const server = await startServer(),
    errors = [];
  cleanup.push(server.stop);
  const open = async (options, ms, where) => {
    const page = await (await browser.newContext(options)).newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto((await farAway(server.port, ms, cleanup)) + where);
    return page;
  };
  const tv = await open(TV, far, '/tv');
  await until(() => server.codes().length, 'the room');
  // When the frog was really there, by the clock on the wall
  await tv.evaluate(slow => {
    const real = window.showBig;
    window.showBig = (m, b) => {
      real(m, b);
      if (b.picture !== 'frog') return;
      for (const t = Date.now(); Date.now() - t < slow;);
      requestAnimationFrame(() => requestAnimationFrame(() => (window.frogAt = Date.now())));
    };
  }, slow);
  const phones = [];
  for (const [i, ms] of fars.entries()) {
    const p = await open(PHONE, ms, '/?c=' + server.codes()[0]);
    await join(p, 'Phone' + i);
    phones.push(p);
  }
  const host = m => phones[0].evaluate(m => net.send(m), m),
    g = () => server.state().g || {};
  await host({ t: 'start', game: 'frog' });
  await until(() => g().phase === 'intro', 'the rules');
  await sleep(4500); // everybody's connection has been measured
  await host({ t: 'skip' });
  const rows = [];
  for (const [i, after] of AFTER.entries()) {
    await until(() => g().phase === 'play' && g().n === i + 1, 'round ' + (i + 1));
    await tv.evaluate(() => (window.frogAt = 0));
    await tv.waitForFunction(() => window.frogAt, null, { polling: 10, timeout: 15000 });
    const at = (await tv.evaluate(() => window.frogAt)) + after;
    const was = g().quick ? g().quick.locked : g().locked;
    const pressed = await Promise.all(
      phones.map(p =>
        p.evaluate(at => {
          return new Promise(done =>
            setTimeout(
              () => {
                while (Date.now() < at);
                const b = document.querySelector('.tap');
                if (b)
                  b.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, bubbles: true, cancelable: true }));
                done(!!b);
              },
              at - Date.now() - 15
            )
          );
        }, at)
      )
    );
    assert(Object.keys(was).length === 0, 'somebody was locked before they pressed');
    assert(pressed.every(Boolean), 'a phone without a button: ' + pressed);
    const { players } = server.state(),
      locked = id => ((g().quick || g()).locked || {})[id],
      done = () => players.every(p => p.id in g().ms || locked(p.id));
    await until(done, 'everybody’s press', 4000).catch(() => {});
    const { ms } = g();
    rows.push(players.map(p => (p.id in ms ? ms[p.id] - after : locked(p.id) ? 'too early' : 'lost')));
    await until(() => g().phase === 'reveal' || Object.keys(g().ms).length < phones.length, 'the reveal', 9000);
    if (g().phase === 'play') await host({ t: 'skip' });
    await until(() => g().phase === 'reveal', 'the reveal');
    await host({ t: 'skip' });
  }
  assert.deepEqual(errors, []);
  assert(!server.log().includes('!!'), server.log());
  return { name, rows, fars };
}
run(async cleanup => {
  const { chromium } = require('playwright-core'),
    browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
  cleanup.push(() => browser.close());
  const all = await Promise.all(
    [
      { name: 'TV 20 ms away', tv: 20, slow: 0, phones: [20, 150, 300] },
      { name: 'TV 150 ms away, and takes 400 ms to draw', tv: 150, slow: 400, phones: [20, 150, 300] },
    ].map(x => play(browser, cleanup, x))
  );
  const wrong = [];
  for (const { name, rows, fars } of all) {
    console.log(name + '. How far off each phone was, in ms:');
    for (const [i, ms] of fars.entries()) console.log('  phone', String(ms).padStart(3), 'ms away:', rows.map(r => r[i]).join(', ')); // prettier-ignore
    for (const r of rows)
      if (r.some(x => typeof x === 'string' || Math.abs(x) > 60)) wrong.push(name + ': ' + r.join(', '));
  }
  assert(ONLY || !wrong.length, wrong.join('\n'));
}, 110);
