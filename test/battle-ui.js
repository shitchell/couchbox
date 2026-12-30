// Paper Army's page on the phone, with made-up sheets: the buttons, switching pieces from close by, and what can't be done.
const { assert, browserTest, PHONE, shot, sleep, toucher } = require('./helpers');
const ME = { name: 'Mom', color: '#e83e9c', icon: 'cat' },
  ZOE = { name: 'Zoe', color: '#2f7fff', icon: 'bear' },
  PAPER = {
    w: 1440,
    h: 900,
    r: 28,
    dash: 64,
    shot: [150, 820],
    flick: [0.3, 2.6],
    line: 1900,
    doodle: 700,
    map: true,
    base: 0,
  },
  INK = [
    ['c', 0, 0, 500, 400],
    ['c', 1, 1, 1000, 420],
    ['c', 0, 2, 380, 460],
    ['c', 0, 3, 620, 460],
  ],
  SHEET = { e: 0, k: 1, ink: INK, who: [ME, ZOE], do: 'turn', turn: 0, me: 0, left: 5, shot: false, coffee: null },
  BOX = ['b', 0, 2];
browserTest(
  async ({ server, browser }) => {
    const p = await (await browser.newContext(PHONE)).newPage(),
      errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => {
      localStorage.flicked = '1';
      window.sent = [];
      window.buzz = [];
      navigator.vibrate = x => window.buzz.push(x);
      window.WebSocket = function () {
        window.sock = this;
        this.readyState = 1;
        this.close = () => {};
        this.send = x => window.sent.push(JSON.parse(x));
      };
      window.show = v => {
        const m = { t: 'view', ver: 1, uid: 'g', lang: 'en', deadline: Date.now() + 9e4, now: Date.now(), v };
        window.sock.onmessage({ data: JSON.stringify(m) });
      };
    });
    await p.goto(server.url);
    const show = (sheet = {}, paper = {}, more = {}) =>
      p.evaluate(v => window.show(v), { me: ME, score: '5', paper: { ...PAPER, ...paper }, sheet: { ...SHEET, ...sheet }, ...more }); // prettier-ignore
    await show();
    const touch = await toucher(p),
      box = await (await p.$('.paper')).boundingBox(),
      line = () => p.textContent('.paperline'),
      on = () => p.textContent('.pens .on'),
      grey = async () => (await p.$$eval('.pens button', all => all.filter(b => b.disabled).map(b => b.textContent))).join(), // prettier-ignore
      which = () => p.evaluate(() => sheetForm.chosen()),
      acts = () => p.evaluate(() => window.sent.filter(m => m.t === 'act').map(m => m.a)),
      arrived = () => p.waitForFunction(() => sheetForm.view() && !sheetForm.view().gliding),
      tap = async (x, y) => {
        await touch('touchStart', [x, y]);
        await touch('touchEnd');
      },
      arrow = async i => {
        const a = await p.evaluate(i => sheetForm.arrows()[i], i);
        return [box.x + a.x, box.y + a.y];
      },
      // Where a place on the paper is in the view from close by. x: the middle of it
      close = async (x, y) => {
        const { v, a, w } = await p.evaluate(() => ({
          v: sheetForm.view(),
          a: sheetForm.close(),
          w: innerWidth,
        }));
        return [box.x + a.x + a.w / 2 + (x - v.x) * a.k, box.y + a.y + a.h / 2 + (y - v.y) * a.k];
      },
      flick = async (x, y, dx, dy) => {
        const t = Date.now();
        await touch.at(t, 'touchStart', [x, y]);
        for (let i = 1; i <= 5; i++) await touch.at(t + i * 16, 'touchMove', [x + (dx * i) / 5, y + (dy * i) / 5]);
        await touch.at(t + 90, 'touchEnd');
      };

    // ---- it starts with moving, without a number; what's used up is grey
    assert.deepEqual([await on(), await grey(), await line()], ['Move', '', 'Flick to move, dash by dash']);
    assert.equal(await p.textContent('.pens'), 'MoveFireDone');
    await show({ left: 0 });
    assert.deepEqual([await on(), await grey()], ['Fire', 'Move'], 'the dashes are used up');
    await show({ left: 2, shot: true });
    assert.deepEqual([await on(), await grey()], ['Move', 'Fire'], 'fired');
    await show();

    // ---- a tie of many with long names, on a narrow phone: all of it can be read, and the sheet hardly moves
    {
      const names = ['Maria Angela', 'Christopher', 'Bernadette', 'Alexandria', 'Wwwwwwwwwwww', 'Mmmmmmmmmmmm'],
        was = p.viewportSize(),
        high = () => p.evaluate(() => [document.querySelector('.paper').getBoundingClientRect().top, document.documentElement.scrollHeight]); // prettier-ignore
      await p.setViewportSize({ width: 320, height: 568 });
      await show({ do: 'reveal', said: 'Ann wins the battle!' });
      const [top, page] = await high();
      for (const n of [2, 3, 6])
        for (const said of ['Tabla sina {names}!', '{names}打平！', '{names} tie!']) {
          await show({ do: 'reveal', said: said.replace('{names}', names.slice(0, n).join(' & ')) });
          const at = await p.$eval('.paperline', e => ({
            wide: e.scrollWidth - e.clientWidth,
            high: e.scrollHeight - e.clientHeight,
            size: parseFloat(getComputedStyle(e).fontSize),
            gap: document.querySelector('.paper').getBoundingClientRect().top - e.getBoundingClientRect().bottom,
          }));
          const [top2, page2] = await high();
          assert(at.wide <= 0 && at.high <= 1 && at.gap >= 0 && at.size >= 11, said + n + JSON.stringify(at));
          assert(top2 - top <= (n < 4 ? 8 : 60) && page2 <= page, 'it jumps: ' + [said, n, top, top2, page, page2]);
        }
      await p.setViewportSize(was);
      await show();
    }

    // ---- the arrows: from left to right on the paper, round and round
    await arrived();
    assert.equal(await which(), 0);
    for (const [i, to] of [
      [1, 3],
      [1, 2],
      [1, 0],
      [0, 2],
      [0, 3],
      [0, 0],
    ]) {
      // prettier-ignore
      await tap(...(await arrow(i)));
      assert.equal(await which(), to, 'arrow ' + i);
      await arrived();
    }
    const [small] = await p.evaluate(() => sheetForm.arrows());
    assert(small.r * 2 >= 44, 'too small for a thumb');
    // ---- a tap on another of our own pieces close by, but not on an enemy or on nothing
    await tap(...(await close(620, 460)));
    assert.equal(await which(), 3);
    await arrived();
    await tap(...(await close(500, 400)));
    assert.equal(await which(), 0);
    await arrived();
    await tap(...(await close(500, 560)));
    assert.equal(await which(), 0);
    assert(/^Longer/.test(await line()));
    assert.deepEqual(await acts(), [], 'a tap did something');
    // ---- what's flicked while the view is still on its way counts for the new piece, also when it starts on an arrow
    const [x, y] = await arrow(1);
    await tap(x, y);
    await flick(x - 10, y - 5, -120, -60);
    let all = await acts();
    assert.equal(all.length, 1, 'that flick got lost: ' + (await line()));
    assert.equal(all[0].dash.m, 3);
    assert(Math.abs(all[0].dash.a - Math.atan2(-60, -120)) < 0.1);
    await shot(p, 'battle-arrows');

    // ---- a phone that's busy: our code runs late, but the finger was quick, and that's what counts
    await show({ k: 2 });
    await p.evaluate(() => {
      window.slow = () => {
        const t = performance.now();
        while (performance.now() - t < 150);
      };
      document.addEventListener('pointermove', window.slow, true);
    });
    const [mx, my] = await close(...(await p.evaluate(() => [sheetForm.view().x, sheetForm.view().y])));
    await flick(mx, my, 100, 40);
    await p.evaluate(() => document.removeEventListener('pointermove', window.slow, true));
    all = await acts();
    assert.equal(all.length, 2, 'a slow phone doesn’t see a quick flick: ' + (await line()));
    assert(all[1].dash.v > 1 && all[1].dash.v < 1.8, 'at ' + all[1].dash.v + ' px per ms');
    await p.evaluate(() => (window.sent = []));

    // ---- a boxed-in piece: a warning and a buzz, and nothing is sent. It can fire.
    await show({ ink: [...INK, BOX], k: 9 });
    await sleep(100);
    while ((await which()) !== 2) await tap(...(await arrow(1)));
    await arrived();
    await p.evaluate(() => (window.buzz = []));
    const [cx, cy] = await close(380, 460);
    await flick(cx, cy, 100, 40);
    assert.equal(await line(), 'It’s boxed in! It can fire, but not move');
    assert(await p.isVisible('.paperline.warn'));
    assert.equal(await p.evaluate(() => window.buzz.length), 1);
    assert.equal((await acts()).length, 0);
    await shot(p, 'battle-boxed');
    await p.tap('.pens >> text=Fire');
    assert(!(await p.$('.paperline.warn')));
    await flick(cx, cy, 100, 40);
    all = await acts();
    assert(all.length === 1 && all[0].fire.m === 2, 'it can’t fire');
    // ---- a new turn starts with a piece that can move; when none can, with firing. One piece alone needs no arrows
    await show({ ink: [...INK, BOX], k: 3 });
    assert.deepEqual([await which(), await on()], [0, 'Move']);
    await show({ ink: [...INK, BOX, ['b', 0, 0], ['b', 0, 3]], k: 4 });
    assert.deepEqual([await on(), await grey()], ['Fire', 'Move']);
    await show({ ink: [...INK, ['x', 0, 2], ['x', 0, 3]], k: 5, e: 1 });
    await p.waitForFunction(() => sheetForm.arrows().length === 0);

    // ---- the rows below the paper: the same space above each, wherever, and they stay where they are, grey while there's nothing to do
    const HOSTS = ['Pause', 'Skip ahead', 'End game'].map(label => ({ label, send: { t: label } })),
      SHOP = [{ id: 'steady', label: 'Ruler: a dead straight shot', cost: '250', who: null }],
      rows = () =>
        p.evaluate(() => {
          const top = e => e.getBoundingClientRect().top + scrollY,
            end = e => e.getBoundingClientRect().bottom + scrollY,
            all = ['.paper', '.pens button', '#shop button', '#ctl button'].map(q => document.querySelector(q)).filter(Boolean),
            bar = document.querySelector('#bar');
          return {
            gaps: all.slice(1).map((e, i) => Math.round((top(e) - end(all[i])) * 10) / 10),
            at: all.map(top),
            hidden: all.filter(e => getComputedStyle(e.parentNode).visibility === 'hidden').length,
            under: end(document.querySelector('.pens')) > innerHeight - bar.offsetHeight + 0.5,
          };
        }); // prettier-ignore
    let sheets = 100;
    for (const [width, height] of [
      [390, 664],
      [320, 568],
      [844, 390],
      [667, 320],
    ])
      // prettier-ignore
      for (const map of [false, true])
        for (const more of [{ ctl: HOSTS }, { ctl: HOSTS, shop: SHOP }, {}, { shop: SHOP }]) {
          const how = JSON.stringify({ width, height, map, ...more });
          await p.setViewportSize({ width, height });
          let first = null;
          for (const [now, off] of [
            [{ do: 'place', turn: 1, near: 200 }, 'Move,Fire,Done'],
            [{}, ''],
            [{ shot: true }, 'Fire'],
            [{ do: 'look', turn: -1, said: 'Missed!' }, 'Move,Fire,Done'], // a shot flies, or the splash
            [{ turn: 1 }, 'Move,Fire,Done'],
            [{ turn: 1, doodles: 3, ink: [INK[1]] }, 'Move,Fire,Done'],
            [{ do: 'reveal', turn: -1, said: 'Mom wins the battle!' }, 'Move,Fire,Done'],
          ]) {
            await show({ k: ++sheets, e: 'rows', ...now }, { map }, more);
            const r = await rows();
            assert.equal(await grey(), off, how + JSON.stringify(now));
            assert.equal(await p.textContent('.pens'), 'MoveFireDone');
            assert(!r.hidden && !r.under, how + JSON.stringify(r));
            assert(r.gaps[0] >= 8 && r.gaps.every(x => Math.abs(x - r.gaps[0]) < 0.6), how + ': spaces of ' + r.gaps);
            first = first || r;
            assert.deepEqual(r.at, first.at, how + ' jumps with ' + JSON.stringify(now));
          }
        }
    // Greyed out means that a tap does nothing. While drawing it's the same with rubbing out.
    const was = (await acts()).length;
    await show({ k: ++sheets, e: 'rows', turn: 1 });
    for (const name of ['Move', 'Fire', 'Done'])
      await p.locator('.pens button', { hasText: name }).tap({ force: true });
    await show({ k: ++sheets, e: 'rows', do: 'draw', turn: -1, draws: 1, drawn: 0, ink: [] });
    await p.waitForSelector('.pens >> text=Rub it out'); // what comes right after a tap waits a moment: see play-taps.js
    assert.deepEqual([await p.textContent('.pens'), await grey()], ['Rub it out', 'Rub it out']);
    await p.locator('.pens button').tap({ force: true });
    assert.equal((await acts()).length, was);
    await show({ k: sheets + 1, e: 'rows', do: 'draw', turn: -1, draws: 1, drawn: 1, ink: [] });
    await p.waitForSelector('.pens button:enabled');
    await p.setViewportSize(PHONE.viewport);

    // ---- without the map: your piece has all the room, also while somebody else has their turn, and then you can look around
    await show({ k: 6, e: 2 }, { map: false });
    const all1 = await p.evaluate(() => sheetForm.close()),
      now = await (await p.$('.paper')).boundingBox();
    assert(Math.abs(all1.w - now.width) < 2 && Math.abs(all1.h - now.height) < 2, JSON.stringify(all1));
    await arrived();
    await shot(p, 'battle-nomap');
    const first = await which();
    // Nothing there: how to do it. One of our own there: that one, and nothing else. A flick is a flick, wherever it starts.
    const spot = (await p.evaluate(() => sheetForm.view())), // prettier-ignore
      others = INK.filter(t => t[1] === 0 && t[2] !== first),
      sent = (await acts()).length;
    await tap(...(await close(spot.x, spot.y + 250)));
    assert(/^Longer/.test(await line()), await line());
    await tap(...(await close(others[0][3], others[0][4])));
    assert.equal(await which(), others[0][2]);
    await flick(...(await close(others[0][3], others[0][4])), 100, 40);
    assert.equal((await acts()).length, sent + 1, 'a flick got lost: ' + (await line()));
    assert.equal((await acts()).at(-1).dash.m, others[0][2]);
    await arrived();
    await show({ k: 7, e: 2, turn: 1 }, { map: false });
    const before7 = await which(),
      count = (await acts()).length;
    await tap(...(await arrow(1)));
    assert.notEqual(await which(), before7);
    await flick(cx, cy, 100, 40);
    assert.equal((await acts()).length, count, 'out of turn');
    // To draw and to place, all of it is there. A base shows about where everybody goes.
    await show(
      { k: 8, e: 2, do: 'place', near: 200, todo: 1, base: true, ink: INK.slice(1, 2) },
      { map: false, base: 5 }
    );
    assert.equal(await p.evaluate(() => sheetForm.close()), null);
    assert.equal(await line(), 'Tap where your base goes');
    await touch('touchStart', [now.x + 100, now.y + 90]);
    await sleep(150);
    await shot(p, 'battle-base');
    await touch('touchEnd');
    assert((await acts()).at(-1).at);
    assert.deepEqual(errors, []);
  },
  { secs: 60 }
);
