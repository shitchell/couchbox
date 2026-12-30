// What a pack brings besides games: scripts and pictures for the pages, texts in other languages, what its games share, and how bots play
// them. With a made-up pack in a folder of its own, and real pages: the first time, in the middle of a game, when a script doesn't come,
// and when there's a new version.
const { assert, browserTest, join, ROOT, until, PHONE, sleep, TV } = require('./helpers'),
  { spawnSync } = require('child_process'),
  fs = require('fs'),
  http = require('http'),
  os = require('os'),
  path = require('path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-pages-'));
process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
const write = (name, text) => {
  const to = path.join(dir, name);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to + '.new', text);
  fs.renameSync(to + '.new', to);
};
// The TV draws the pond in one color, and says how often it was made ready. glide and PADS are names that other scripts may have too.
const TV_JS = color => `// The pond
var PADS = '${color}';
function glide(z) {
  window.ponds = (window.ponds || []).concat(PADS + ' ' + z.deep);
  return { color: PADS };
}
PAINTERS.pond = {
  prep: glide,
  paint: function (A) {
    A.x.fillStyle = A.pond.color;
    A.x.fillRect(0, 0, 960, 540);
    window.seen = A.b.at;
  }
};
DEMOS.pond = { secs: 5, start: function () { return {}; }, paint: function (x) { x.fillStyle = 'var(--accent)'; x.fillRect(0, 0, 960, 300); } };
window.packAt = PACK;
SCREENS.raft = {
  show: function (v, m) { put(m, el('div', 'raft', PADS + pondWater.name + v.raft.n)); },
  gone: function () { window.sunk = (window.sunk || []).concat(PADS); },
  frame: function (f) { window.rafting = PADS + (f.at > 0); },
  wide: true
};
`;
const PLAY_JS = word => `
function form(m, v) {
  put(m, btn('splash', T('Jump in!') + pondWater.gap + '${word}', function () { act({ jump: v.n }); }));
}
CONTROLS.lily = { form: form };
CONTROLS.fly = { form: function (m, v) { put(m, el('p', 'fly', v)); }, first: true };
`;
const CSS = color => `.raft { color: var(${color}); letter-spacing: 5px; }`;
const GAME = `const deep = require('../lib/deep');
module.exports = ({ say, enter, breathe, late }) => ({
  name: 'Toad Pond', min: 1, shot: true, demo: 'pond', icon: '<path d="M1 1h9"/>',
  rules: [say('Jump, toad!'), say('Again')],
  answers: { lily: (v, { act, next }) => act({ jump: v.n + 0 * next() }) },
  brain: ({ clock }) => ({ steers: b => !!clock, steer: () => ({ tap: deep }) }),
  start: c => { c.g.t = 0; c.g.jumps = 0; enter(c, 'intro', 600); },
  tick: c => { if (late(c)) c.g.phase === 'intro' ? enter(c, 'play', 600) : c.finish(); },
  frame: (c, dt) => c.g.phase === 'play' ? { at: (c.g.t += dt) } : null,
  tv: c => c.g.raft ? { kicker: say('Again'), raft: { n: c.g.raft }, chips: [] } : ({ kicker: say('Jump, toad!'), arena: true, pond: { deep }, who: [] }),
  phone: c => ({ title: say('Jump, toad!'), lily: { n: 7 }, fly: 'bzz', buttons: [{ label: 'ok', send: {} }] }),
  action: (c, p, a) => { if (a.jump === 7) c.g.jumps++; if ('raft' in a) c.g.raft = a.raft; }
});`;
write('pond/pack.json', '{ "name": "Pond", "about": "Wet feet" }');
write('pond/games/toad.js', GAME);
write('pond/lib/deep.js', 'module.exports = 3;');
write(
  'pond/lang/tl.js',
  "module.exports = { 'Jump, toad!': 'Talon, palaka!', 'Wet feet': 'Basang paa', Paused: 'mine' };"
);
write('pond/public/tv-pond.js', TV_JS('#00ff00'));
write('pond/public/play-pond.js', PLAY_JS('one'));
// Both need this one. PADS isn't what they have.
write('pond/public/water.js', "var PADS = 'none'; window.pondWater = { name: ' raft ', gap: ' ' };");
write('pond/public/tv-pond.css', CSS('--accent'));
write('pond/public/play-pond.css', '.splash { letter-spacing: 7px; }');
write('pond/public/lang-tl.js', "addWords('tl', { 'Jump in!': 'Talon!' });");
fs.copyFileSync(path.join(ROOT, 'packs/playground/public/shot-tag.jpg'), path.join(dir, 'pond/public/shot-toad.jpg'));
write('secret.js', 'secret');
fs.symlinkSync(path.join(dir, 'secret.js'), path.join(dir, 'pond/public/link.js'));
fs.mkdirSync(path.join(dir, 'pond/public/more'));

// ---- a bot plays it with the game's own brain
{
  const script = `const b = require('./bots/brains').of('toad'), sent = [];
      require('./bots/random').answers({ v: { lily: { n: 7 } }, send: m => sent.push(m) });
      console.log('RESULT' + JSON.stringify([b.length, b[1].games, b[1].steers({}), b[1].steer({}), sent]));`,
    { stdout } = spawnSync('node', ['-e', script], {
      cwd: ROOT,
      env: { ...process.env, PACKS: dir },
      encoding: 'utf8',
    });
  assert.deepEqual(JSON.parse(/RESULT(.*)/.exec(stdout)[1]), [
    2,
    ['toad'],
    true,
    { tap: 3 },
    [{ t: 'act', a: { jump: 7 } }],
  ]);
}

// ---- npm run packs says what's there, and what an old TV couldn't read
{
  const check = () =>
    spawnSync('node', ['check-packs.js', path.join(dir, 'pond')], { cwd: ROOT, encoding: 'utf8' }).stdout;
  assert.match(
    check(),
    /for the TV and phones: lang-tl.js, play-pond.css, play-pond.js, shot-toad.jpg, tv-pond.css, tv-pond.js, water.js\n[^]*READY\.$/m
  );
  write('pond/public/tv-new.js', 'const x = 1;');
  assert.match(check(), /NOT READY:\n- .*tv-new.js is too modern for an old TV/);
  fs.rmSync(path.join(dir, 'pond/public/tv-new.js'));
  write('pond/public/tv-new.css', '.pond { display: flex; gap: 1vw; color: var(--accent); }');
  assert.match(check(), /NOT READY:\n- .*tv-new.css is too modern for an old TV: gap:/);
  fs.rmSync(path.join(dir, 'pond/public/tv-new.css'));
}

const ask = (server, where) =>
  new Promise((resolve, reject) =>
    http
      .get({ port: server.port, path: where }, res => {
        let body = '';
        res.on('data', d => (body += d));
        res.on('end', () => resolve({ code: res.statusCode, keep: res.headers['cache-control'], type: res.headers['content-type'], body })); // prettier-ignore
      })
      .on('error', reject)
  );
browserTest(
  async ({ server, state, open, tv, phone, code }) => {
    const color = page =>
        page.evaluate(() => {
          const cv = document.querySelector('.arena');
          return cv && [...cv.getContext('2d').getImageData(5, 5, 1, 1).data].slice(0, 3).join();
        }),
      GREEN = '0,255,0',
      BLUE = '0,0,255',
      button = page => page.$$eval('.splash', list => list.map(e => e.textContent).join()),
      soon = async (what, fn, ms = 8000) => {
        const t = Date.now();
        while (!(await fn())) {
          if (Date.now() - t > ms) throw Error('timed out waiting for ' + what);
          await sleep(30);
        }
      };
    const send = m => phone.evaluate(m => window.net.send(m), m);
    await join(phone, 'Ann');
    await until(() => state().players.length, 'Ann');
    await send({ t: 'prefer', id: 'lang', value: 'tl' });

    // ---- a server that knows nothing of a game's scripts, as it's older than they are: the TV says so, and never just stays empty
    const odd = await tv.evaluate(() => {
      draw({ kicker: 'x', arena: true, worms: {}, who: [], chips: [] });
      return [!!arena, $('main').children.length, $('main').querySelectorAll('.later').length];
    });
    assert.deepEqual(odd, [false, 2, 2]);
    // The same for a whole screen of a pack's, such as poker's table
    const table = await tv.evaluate(() => {
      draw({ kicker: 'x', shells: { seats: [] }, chips: [] });
      return $('main').querySelectorAll('.later').length;
    });
    assert.equal(table, 2);

    // ---- the menu has its icon before any script is here
    await send({ t: 'menu' });
    await soon('the icon', () => phone.$$eval('.gcard svg', l => l.some(e => e.innerHTML.includes('M1 1h9'))));
    assert.equal(await tv.evaluate(() => window.packAt), undefined, 'loaded before anybody needs it');

    // ---- the first time, and the TV can't get its script: everything else goes on, and it tries again
    let failing = true,
      tries = 0;
    await tv.route('**/tv-pond.js', r => (failing ? (tries++, r.abort()) : r.continue()));
    await send({ t: 'start', game: 'toad' });
    await soon('the rules', () => tv.$('.sp-rule'));
    assert.equal(await tv.$eval('#kicker', e => e.textContent), 'Paano laruin');
    const at = await tv.$eval('.sp-shot img', e => e.src);
    assert.match(at, /\/p\/pond\/[0-9a-f]{12}\/shot-toad\.jpg$/);
    await soon('the picture', () => tv.$eval('.sp-shot img', e => e.naturalWidth === 480));
    await send({ t: 'skip', of: undefined });
    await until(() => state().g.phase === 'play', 'the pond');
    await soon('the button on the phone', async () => (await button(phone)) === 'Talon! one');
    await soon('the TV to say so', () => tv.$eval('.later', e => getComputedStyle(e).opacity > 0.9).catch(() => false));
    assert.equal(await tv.$eval('#kicker', e => e.textContent), 'Talon, palaka!');
    const order = await phone.$eval('#main', m => m.innerText.split(/\n+/).filter(Boolean));
    assert.deepEqual(order.slice(-3), ['bzz', 'ok', 'Talon! one'], 'the order of the controls');
    await until(() => tries > 1, 'another try');
    await phone.click('.splash');
    await until(() => state().g.jumps === 1, 'the jump');
    failing = false;
    await soon('the pond', async () => (await color(tv)) === GREEN);
    assert.equal(await tv.$('.later'), null);
    // Its names are its own
    assert.deepEqual(await tv.evaluate(() => [typeof window.PADS, typeof window.PACK, window.glide.toString().includes('PADS')]), ['undefined', 'undefined', false]); // prettier-ignore

    // ---- who comes in the middle of the game
    const [tv2, bob] = [await open(TV, '/tv?c=' + code), await open(PHONE, '/?c=' + code)];
    await soon('the other TV', async () => (await color(tv2)) === GREEN);
    await join(bob, 'Bob');
    await until(() => state().players.length === 2, 'Bob');
    await bob.evaluate(() => window.net.send({ t: 'sit' }));
    await soon('Bob’s button', async () => /^Jump in! one$/.test(await button(bob)));

    // ---- a new version is loaded over the old one. Nobody's page starts again, and the game goes on
    const base = await tv.evaluate(() => window.packAt);
    for (const p of [tv, phone]) await p.evaluate(() => (window.same = true));
    const before = await tv.evaluate(() => window.seen);
    write('pond/public/tv-pond.js', TV_JS('#0000ff'));
    write('pond/public/play-pond.js', PLAY_JS('two'));
    await soon('the new pond', async () => (await color(tv)) === BLUE);
    assert.notEqual(await tv.evaluate(() => window.packAt), base);
    assert.equal(await tv.evaluate(() => window.same), true, 'the page was loaded again');
    assert((await tv.evaluate(() => window.seen)) >= before && state().g.phase === 'play');
    // What games share: they're loaded again too
    write('pond/lib/deep.js', 'module.exports = 4;');
    await soon('the deeper pond', () => tv.evaluate(() => window.ponds.at(-1) === '#0000ff 4'));

    // ---- a whole screen of its own, that's no arena
    const raft = page => page.$$eval('.raft', l => l.map(e => e.textContent).join()),
      sunk = () => tv.evaluate(() => (window.sunk || []).join()),
      chips = () => tv.$eval('#chips', e => getComputedStyle(e).display);
    assert.notEqual(await chips(), 'none');
    await send({ t: 'act', a: { raft: 1 } });
    await soon('the raft', async () => (await raft(tv)) === '#0000ff raft 1');
    assert.equal(await chips(), 'none');
    await soon('it to hear what moves', () => tv.evaluate(() => window.rafting === '#0000fftrue'));
    const look = page => page.$eval('.raft', e => [getComputedStyle(e).color, getComputedStyle(e).letterSpacing]),
      color1 = await look(tv);
    assert.deepEqual([color1[0] === 'rgb(0, 0, 0)', color1[1]], [false, '5px'], 'its styles');
    assert.equal(await phone.$eval('.splash', e => getComputedStyle(e).letterSpacing), '7px');
    await send({ t: 'act', a: { raft: 2 } });
    await soon('the change', async () => (await raft(tv)) === '#0000ff raft 2');
    assert.equal(await sunk(), '', 'it’s still the same one');
    write('pond/public/tv-pond.css', CSS('--page'));
    await soon('new styles', async () => (await look(tv))[0] !== color1[0]);
    assert.equal(await tv.evaluate(() => document.querySelectorAll('link[href*="tv-pond.css"]').length), 1, 'the old ones are gone'); // prettier-ignore
    // Everything of the pack has a new address then, so the script came again too
    await soon('the raft of the new version', async () => (await sunk()) === '#0000ff');
    await tv.evaluate(() => (window.sunk = []));
    write('pond/public/tv-pond.js', TV_JS('#ff0000'));
    await soon('the new raft', async () => (await raft(tv)) === '#ff0000 raft 2');
    assert.equal(await sunk(), '#0000ff', 'the old one had to clean up');
    // One that comes now, and can't get the script yet
    failing = true;
    const tv3 = await open(TV, '/offline.html');
    await tv3.route('**/tv-pond.js', r => (failing ? r.abort() : r.continue()));
    await tv3.goto(server.url + '/tv?c=' + code);
    await soon('the third TV to say so', () => tv3.$('.later'));
    failing = false;
    await soon('its raft', async () => (await raft(tv3)) === '#ff0000 raft 2' && !(await tv3.$('.later')));
    await tv3.close();
    // The same when it's only what that script needs, on a phone too: it waits, and nothing breaks
    for (const [size, url, what, there] of [
      [TV, '/tv?c=' + code, '.raft', '#ff0000 raft 2'],
      [PHONE, '/?c=' + code, '.splash', 'Jump in! two'],
    ]) {
      failing = true; // for the other pages too, so not for longer than this
      const page = await open(size, '/offline.html'),
        came = [],
        wrong = [];
      page.on('pageerror', e => wrong.push(e.message));
      page.on('requestfinished', r => came.push(r.url()));
      await page.route('**/water.js', r => (failing ? r.abort() : r.continue()));
      await page.goto(server.url + url);
      if (what === '.splash') {
        await join(page, 'Cy');
        await page.evaluate(() => window.net.send({ t: 'sit' }));
      }
      await soon('its other script', () => came.some(u => /\/(tv|play)-pond\.js$/.test(u)));
      await soon('it to say so', () => page.$('.later'));
      await sleep(300);
      assert.equal(await page.$(what), null);
      failing = false;
      await soon(
        'all of it',
        async () => (await page.$(what)) && (await page.$eval(what, e => e.textContent)) === there
      );
      assert.equal(await page.$('.later'), null);
      assert.deepEqual(wrong, []);
      await page.close();
    }
    await send({ t: 'act', a: { raft: 0 } });
    await soon('the pond again', async () => (await color(tv)) === '255,0,0');
    assert.equal(await sunk(), '#0000ff,#ff0000');
    assert.notEqual(await chips(), 'none');
    write('pond/public/tv-pond.js', TV_JS('#0000ff'));
    await soon('the blue pond', async () => (await color(tv)) === BLUE);

    // ---- what may be asked for, and for how long it may be kept
    const now = await tv.evaluate(() => window.packAt),
      script = await ask(server, now + 'tv-pond.js');
    assert.deepEqual([script.code, script.keep], [200, 'public, max-age=31536000, immutable']);
    assert.match(script.type, /javascript/);
    assert(script.body.split('\n')[1] === "var PADS = '#0000ff';", 'line numbers aren’t those of the file');
    assert(!/var\(--/.test(script.body));
    const old = await ask(server, base + 'tv-pond.js');
    assert.deepEqual([old.code, old.keep, old.body], [200, 'no-store', script.body]);
    for (const bad of ['nope.js', 'link.js', 'more', '', '../pack.json', '..%2fpack.json', '%2e%2e/pack.json', 'more/../tv-pond.js', '__proto__', 'constructor', 'tv-pond.js/'].map(f => now + f).concat('/p/', '/p/pond', '/p/__proto__/x/y', '/p/nope/x/tv-pond.js', '/p//' + dir + '/secret.js')) {
      const it = await ask(server, bad);
      assert.deepEqual([it.code, it.keep], [404, 'no-store'], bad + ': ' + it.body.slice(0, 80));
    } // prettier-ignore

    // ---- another game doesn't ask for them, and an update of ours is nothing to them
    await send({ t: 'menu' });
    await until(() => state().screen === 'menu', 'the menu');
    await send({ t: 'start', game: 'brawl' });
    await until(() => state().gameId === 'brawl', 'the other game');
    await soon('nothing to be wanted', () => tv.evaluate(() => !Object.keys(window.wanted).length));

    // The texts of a pack are for its games: ours stay as they are
    assert(!/mine/.test(await phone.evaluate(() => document.body.innerText)));
  },
  { env: { PACKS: dir }, secs: 80 }
);
