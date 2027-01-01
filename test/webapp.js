// Installed as an app: Chromium finds nothing wrong with it, it comes back into its room, says so when the server is away and is back by
// itself, gets every update at once, and leaves no trace when it's switched off. At home on plain http there's none of it.
const { tempDir } = require('./temp');
const {
    assert,
    copyOfUs,
    findChrome,
    join,
    menu,
    PHONE,
    run,
    sleep,
    spills,
    startServer,
    until,
  } = require('./helpers'),
  { chromium } = require('playwright-core'),
  fs = require('fs'),
  net = require('net'),
  path = require('path');
// In front of the server, as nginx is on a hosted one. mode: 'up', 'down' (nobody there), '502' (nginx is, we aren't) or 'silent'
async function proxy(port) {
  const p = { mode: 'up', open: new Set() },
    web = net.createServer(a => {
      a.on('error', () => {});
      if (p.mode === 'down') return a.destroy();
      // It ends with this mode, though. Or a check for a newer sw.js that begins now hangs forever, and until it's over Chrome does nothing
      // more about the worker: that was "the old offline page stays", 15 times in 100 on a busy computer.
      if (p.mode === 'silent') return void (p.open.add(a), a.on('close', () => p.open.delete(a)));
      if (p.mode === '502')
        return a.once('data', () =>
          a.end('HTTP/1.1 502 Bad Gateway\r\nContent-Length: 3\r\nConnection: close\r\n\r\n502')
        );
      const b = net.connect(port, '127.0.0.1');
      p.open.add(a);
      a.on('close', () => p.open.delete(a) && b.destroy());
      b.on('error', () => a.destroy());
      b.on('close', () => a.destroy());
      a.pipe(b).pipe(a);
    });
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  p.url = 'http://127.0.0.1:' + web.address().port;
  p.set = mode => {
    p.mode = mode;
    for (const a of p.open) a.destroy(); // sockets too
  };
  p.stop = () => {
    p.set('down');
    web.close();
  };
  return p;
}
run(async cleanup => {
  const copy = copyOfUs(),
    config = path.join(copy.dir, 'test-config.json'),
    write = more => fs.writeFileSync(config, JSON.stringify({ url: null, ...more }));
  cleanup.push(copy.remove);
  write({});
  const s = await startServer({ CONFIG: config }, copy.dir);
  cleanup.push(s.stop);
  const web = await proxy(s.port);
  cleanup.push(web.stop);
  const code = await s.openRoom(),
    profile = tempDir('profile'); // installing doesn't work in a private window
  const browser = await chromium.launchPersistentContext(profile, {
    executablePath: findChrome(),
    args: ['--no-sandbox', '--host-resolver-rules=MAP couchbox.test 127.0.0.1'],
    ...PHONE,
  });
  cleanup.push(() => fs.rmSync(profile, { recursive: true, force: true }));
  cleanup.push(() => browser.close());
  const errors = [],
    p = browser.pages()[0];
  p.on('pageerror', e => errors.push(e.message));
  const cdp = await browser.newCDPSession(p),
    ready = () => p.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise(r => setTimeout(r, 300)))),
    controlled = () => p.evaluate(() => !!navigator.serviceWorker.controller),
    inRoom = () => p.waitForSelector('#me:not(:empty)');

  // ---- can it be installed?
  await p.goto(web.url + '/?c=' + code);
  await ready();
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  assert.deepEqual(installabilityErrors, []);
  const { data, errors: wrong } = await cdp.send('Page.getAppManifest');
  assert.deepEqual(wrong, []);
  const manifest = JSON.parse(data),
    page = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  assert.deepEqual([manifest.start_url, manifest.id, manifest.scope, manifest.display], ['/', '/', '/', 'standalone']);
  for (const color of [
    manifest.theme_color,
    manifest.background_color,
    await p.getAttribute('[name=theme-color]', 'content'),
  ])
    assert.equal(
      'rgb(' +
        color
          .match(/\w\w/g)
          .map(x => parseInt(x, 16))
          .join(', ') +
        ')',
      page,
      'not the page’s color'
    );
  const pictures = [...manifest.icons.map(i => [i.src, i.sizes]), ['/icon-apple.png', '180x180']];
  for (const [src, size] of pictures) {
    const answer = await fetch(web.url + src);
    assert.equal(answer.headers.get('content-type'), 'image/png');
    const got = await p.evaluate(async src => {
      const i = await createImageBitmap(await (await fetch(src)).blob()),
        c = new OffscreenCanvas(i.width, i.height).getContext('2d');
      c.drawImage(i, 0, 0);
      return [i.width + 'x' + i.height, c.getImageData(1, 1, 1, 1).data[3]];
    }, src);
    // iPhones and Android cut these themselves, and paint what's see-through black or white.
    assert.deepEqual(got, [size, /mask|apple/.test(src) ? 255 : 0], src);
  }
  assert.deepEqual(
    manifest.icons.map(i => i.purpose),
    ['any', 'any', 'maskable']
  );
  for (const where of ['/tv', '/offline.html'])
    assert(!(await (await fetch(web.url + where)).text()).includes('manifest'), where + ' offers to be installed');

  // ---- the settings mention it when the browser offers it, and nothing pops up
  await join(p, 'Mom');
  const { state } = s;
  await menu(p, 'Settings');
  const offer = () => p.locator('.sheet button:has-text("Install Couchbox")').count();
  await p.evaluate(() => window.dispatchEvent(new Event('appinstalled'))); // as if it was
  assert.equal(await offer(), 0);
  assert(
    await p.evaluate(() => {
      const e = new Event('beforeinstallprompt', { cancelable: true });
      e.prompt = () => (window.asked = true);
      window.dispatchEvent(e);
      return e.defaultPrevented;
    }),
    'the browser asks in the middle of a game'
  );
  assert.equal(await offer(), 1);
  assert.deepEqual(await spills(p), []);
  await p.tap('.sheet button:has-text("Install Couchbox")');
  assert.deepEqual([await p.evaluate(() => window.asked), await offer()], [true, 0]);

  // ---- opened from the home screen: back in the room
  await p.goto(web.url + manifest.start_url);
  await inRoom();
  assert(await controlled());
  assert.equal(state().players.length, 1);

  // ---- the server is away, in each way it can be. Then it's back, without a tap.
  for (const mode of ['down', '502', 'silent']) {
    web.set(mode);
    if (mode !== 'silent') {
      await p.waitForSelector('#over:visible'); // the open page says "Reconnecting…"
      assert(await p.isVisible('#me'));
    }
    await p.goto(web.url + '/?c=' + code, { timeout: 25000 });
    assert.equal(await p.textContent('h1:nth-child(2)'), 'Can’t reach Couchbox right now', mode);
    assert.equal(await p.evaluate(() => getComputedStyle(document.body).backgroundColor), page, 'no style');
    assert.deepEqual(await spills(p), []);
    await sleep(500);
    web.set('up');
    await inRoom();
    assert.equal(new URL(p.url()).pathname, '/');
  }
  // Without a network at all, and in Taglish
  await p.evaluate(() => net.send({ t: 'prefer', id: 'lang', value: 'tl' }));
  await p.waitForFunction(() => JSON.parse(localStorage.me).prefs.lang === 'tl');
  await browser.setOffline(true);
  await p.goto(web.url);
  assert.equal(await p.textContent('h1:nth-child(2)'), 'Hindi maabot ang Couchbox ngayon');
  await browser.setOffline(false);
  await inRoom();
  await p.evaluate(() => net.send({ t: 'prefer', id: 'lang', value: 'en' }));

  // ---- what goes by the service worker: everything but our own page and the one it keeps
  const cached = () =>
    p.evaluate(async () => {
      const all = [];
      for (const name of await caches.keys())
        for (const r of await (await caches.open(name)).keys()) all.push(r.url.replace(location.origin, ''));
      return all.sort();
    });
  const KEPT = [
    '/common.css?kept',
    '/common.js?kept',
    '/lang-tl.js?kept',
    '/lang-zh.js?kept',
    '/offline.html',
    '/offline.js?kept',
    '/play.css?kept',
  ];
  assert.deepEqual(await cached(), KEPT);
  const through = [];
  p.on('response', r => r.fromServiceWorker() && through.push(new URL(r.url()).pathname));
  await p.reload();
  await inRoom();
  await p.evaluate(() => fetch('/geo/map-none.json'));
  assert.deepEqual(through, ['/']);
  const status = await p.evaluate(async () => (await fetch('/tv')).status);
  assert.equal(status, 200);

  // ---- an update arrives while the app is open, and one while it's closed. Never the old page, and new copies are kept.
  const change = (file, from, to) => {
    const f = path.join(copy.dir, 'public', file),
      text = fs.readFileSync(f, 'utf8');
    assert(text.includes(from));
    fs.writeFileSync(f, text.replace(from, to));
  };
  const heading = () =>
    p.evaluate(async () => (await (await caches.match('/offline.js?kept')).text()).match(/logo', '(\w+)/)[1]);
  assert.equal(await heading(), 'Couchbox');
  change('play.js', 'var lastTitle', 'var isNew = 1;\nvar lastTitle');
  change('offline.js', "'Couchbox'", "'Newbox'");
  await p.waitForFunction(() => window.isNew === 1);
  await inRoom();
  for (let i = 0; (await heading()) !== 'Newbox'; i++) {
    assert(i < 200, 'the old offline page stays');
    await sleep(100);
  }
  await p.goto('about:blank');
  change('play.js', 'var isNew = 1', 'var isNew = 2');
  await until(() => s.log().split('client code changed').length > 2, 'the server to notice');
  await p.goto(web.url);
  assert.equal(await p.evaluate(() => window.isNew), 2, 'the first page after an update is an old one');
  await inRoom();

  // ---- and off again
  write({ webapp: false });
  await s.restart();
  await p.goto(web.url);
  await inRoom();
  for (
    let i = 0;
    (await cached()).length ||
    (await p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length));
    i++
  ) {
    assert(i < 50, 'something stays behind');
    await sleep(100);
  }
  await p.reload();
  await inRoom();
  assert(!(await controlled()));

  // ---- at home, on plain http: as it always was
  await p.goto('http://couchbox.test:' + s.port + '/?c=' + code);
  assert.deepEqual(
    await p.evaluate(() => [
      isSecureContext,
      'serviceWorker' in navigator,
      document.querySelectorAll('.webapp').length,
    ]),
    [false, false, 0]
  );
  await join(p, 'Dad');
  await menu(p, 'Settings');
  assert.equal(await offer(), 0);
  assert.deepEqual(errors, []);
  assert(!s.log().includes('!!'), s.log());
}, 110);
