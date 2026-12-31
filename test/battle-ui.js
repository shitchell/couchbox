// Paper Army's page on the phone, with made-up sheets: the buttons, switching pieces from close by, and what can't be done.
const { assert, browserTest, PHONE, shot, sleep, toucher, TV } = require('./helpers'),
  G = require('../games/battle');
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
  BOX = ['b', 0, 2],
  // What only we get about our army while everybody places at once
  HIDE = { men: [], no: null, kept: 0, when: 1, on: true, todo: 3 },
  MEN = [
    [300, 300],
    [400, 330],
    [330, 430],
  ];
browserTest(
  async ({ server, browser }) => {
    const errors = [],
      open = async (kind, path = '') => {
        const page = await (await browser.newContext(kind)).newPage();
        page.on('pageerror', e => errors.push(e.message));
        await page.addInitScript(pretend);
        await page.goto(server.url + path);
        return page;
      };
    // No server: the test says what comes from it.
    const pretend = () => {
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
      window.show = (v, more) => {
        const m = { t: 'view', ver: 1, uid: 'g', lang: 'en', deadline: Date.now() + 9e4, now: Date.now(), v, ...more };
        window.sock.onmessage({ data: JSON.stringify(m) });
      };
    };
    const p = await open(PHONE);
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
    // Nothing switches by itself: "I have accidentally fired multiple times now thinking I had one more move left"
    const EMPTY = 'No moves left. Tap Fire or Done',
      sheetAt = [box.x + box.width / 2, box.y + box.height * 0.7],
      did = async () => (await acts()).length,
      buzzes = () => p.evaluate(() => window.buzz.length);
    assert.deepEqual([await on(), await grey(), await line()], ['Move', 'Move', EMPTY]);
    let n = await did(),
      b = await buzzes();
    for (let i = 1; i < 3; i++) {
      await flick(...sheetAt, 100, 40);
      assert.deepEqual([await did(), await on(), await line()], [n, 'Move', EMPTY], 'it fired');
      assert(await p.isVisible('.paperline.warn.shaken'));
      assert.equal(await buzzes(), b + i, 'nothing to feel');
    }
    await shot(p, 'battle-no-moves');
    // Another piece doesn't switch either
    await tap(...(await arrow(1)));
    await arrived();
    assert.deepEqual([await on(), await line()], ['Move', EMPTY]);
    await p.tap('.pens >> text=Fire');
    assert.deepEqual([await on(), await line(), await p.isVisible('.paperline.warn')], ['Fire', 'No moves left. Flick to fire!', false]); // prettier-ignore
    await flick(...sheetAt, 100, 40);
    assert.equal(await did(), n + 1);
    assert((await acts()).at(-1).fire);
    // Fired, with moves left: it stays with Fire until somebody taps Move, also with another piece
    await show({ left: 2, shot: true, ink: [...INK, ['s', 0, 500, 400, 700, 300]] });
    assert.deepEqual([await on(), await grey(), await line()], ['Fire', 'Fire', 'Already fired. Tap Move or Done']);
    n = await did();
    await flick(...sheetAt, 100, 40);
    assert.equal(await did(), n);
    await p.tap('.pens >> text=Move');
    assert.equal(await on(), 'Move');
    assert.equal(await line(), 'You’ve fired. You can still move');
    // The next turn starts with moving again
    await show({ k: 2, e: 7 });
    await p.tap('.pens >> text=Fire');
    await show({ k: 2, e: 7, left: 3 });
    assert.equal(await on(), 'Fire');
    await show({ k: 2, e: 7, left: 3, turn: 1 });
    await show({ k: 9, e: 7 });
    assert.equal(await on(), 'Move');
    await show({ k: 1, e: 8 });
    await tap(...(await arrow(0)));
    await arrived();
    // The very first turn of a battle is a move or a shot. After the first dash Fire is grey: the line says why, and until when.
    await show({ half: true });
    assert.deepEqual([await grey(), await line()], ['', 'Very first turn: move or fire, not both']);
    await show({ half: true, left: 4, shot: true });
    assert.deepEqual([await grey(), await line()], ['Fire', 'First turn: move or fire. Next turn, both!']);
    // On one line, also on a narrow phone and in the longest language
    {
      const was = p.viewportSize();
      await p.setViewportSize({ width: 320, height: 568 });
      for (const lang of ['en', 'tl', 'zh'])
        for (const half of [true, false]) {
          await p.evaluate(([v, lang]) => window.show(v, { lang }), [{ me: ME, score: '5', paper: PAPER, sheet: { ...SHEET, half, left: 4, shot: true } }, lang]); // prettier-ignore
          if (lang !== 'en')
            await p.waitForFunction(() => !/fire/.test(document.querySelector('.paperline').textContent));
          const at = await p.$eval('.paperline', e => [e.className, e.scrollWidth - e.clientWidth, getComputedStyle(e).fontSize]); // prettier-ignore
          assert(!/names/.test(at[0]) && at[1] <= 0, lang + ': ' + at);
        }
      await p.setViewportSize(was);
    }
    // A hint about flicking doesn't hide the reason for long
    await show({ k: 4, half: true, left: 4, shot: true });
    await flick(...sheetAt, 4, 14);
    assert.notEqual(await line(), 'First turn: move or fire. Next turn, both!');
    await p.waitForFunction(() => /^First turn: move or fire/.test(document.querySelector('.paperline').textContent), null, { timeout: 5000 }); // prettier-ignore
    // Nobody can move any more
    await show({ k: 5, left: 3, ink: [...INK, ['b', 0, 0], ['b', 0, 2], ['b', 0, 3]] });
    await p.tap('.pens >> text=Fire');
    assert.deepEqual([await grey(), await line()], ['Move', 'All boxed in. Flick to fire!']);
    // Tapped just before the answer to the first dash came: nobody has fired yet, so it doesn't say so
    await show({ k: 3, half: true });
    await p.tap('.pens >> text=Fire');
    await show({ k: 3, half: true, left: 4, shot: true });
    n = await did();
    await flick(...sheetAt, 100, 40);
    assert.deepEqual(
      [await did(), await on(), await line()],
      [n, 'Fire', 'First turn: move or fire. Next turn, both!']
    );
    await show({ k: 1, e: 8 });
    await arrived();
    await p.evaluate(() => {
      window.sent = [];
      window.buzz = [];
    });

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
    // ---- a new turn starts with a piece that can move, and with moving, also when none can. One piece alone needs no arrows
    await show({ ink: [...INK, BOX], k: 3 });
    assert.deepEqual([await which(), await on()], [0, 'Move']);
    await show({ ink: [...INK, BOX, ['b', 0, 0], ['b', 0, 3]], k: 4 });
    assert.deepEqual(
      [await on(), await grey(), await line()],
      ['Move', 'Move', 'It’s boxed in! It can fire, but not move']
    );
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
            [{ do: 'place', turn: -1, near: 200, base: true, hide: HIDE }, 'Move,Fire,Done'],
            [{ do: 'place', turn: -1, near: 200, base: true, hide: { ...HIDE, men: MEN, todo: 0 } }, 'Move,Fire'],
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

    // ---- everybody places at once
    {
      const hide = (more = {}, sheet = {}, lang = 'en') =>
          p.evaluate(([v, lang]) => window.show(v, { lang }), [
            {
              me: ME, score: '5', paper: { ...PAPER, map: false, base: 3 },
              sheet: { ...SHEET, k: 9, e: 'hide', do: 'place', turn: -1, near: 200, base: true, ink: [], moved: false, hide: { ...HIDE, ...more }, ...sheet },
            },
            lang,
          ]), // prettier-ignore
        done = () => p.locator('.pens button').nth(2),
        // Is there anything of our color around that place?
        there = ([x, y]) =>
          p.evaluate(
            ([x, y]) => {
              const cv = document.querySelector('.paper'),
                k = Math.min(cv.width / 1440, cv.height / 900),
                d = cv.getContext('2d').getImageData((cv.width - 1440 * k) / 2 + x * k - 2, (y + 23) * k - 2, 4, 4).data; // prettier-ignore
              return Math.abs(d[0] - 0xe8) + Math.abs(d[1] - 0x3e) + Math.abs(d[2] - 0x9c) < 90;
            },
            [x, y]
          );
      await hide();
      assert.equal(await line(), 'Tap where your base goes');
      assert(await done().isDisabled());
      assert(!(await there(MEN[0])));
      await hide({ men: MEN, todo: 0, when: 2 });
      await sleep(100);
      assert.equal(await line(), 'Tap Done, or somewhere else to change it');
      for (const m of MEN) assert(await there(m), 'our own piece isn’t there');
      assert.equal(await p.textContent('.pens .on'), 'Done');
      await shot(p, 'battle-hide');
      await sleep(400);
      await done().tap();
      assert.deepEqual((await acts()).at(-1), { done: 1, k: 9 });
      // Too close: it says so, in red, and keeps saying it until there's another one
      const buzzed = await p.evaluate(() => window.buzz.length);
      await hide({ no: MEN, when: 2 });
      await sleep(100);
      assert.equal(await line(), 'Too close to somebody! Pick another spot');
      assert(await p.evaluate(() => /warn/.test(document.querySelector('.paperline').className)));
      assert(await done().isDisabled());
      assert.equal(await p.evaluate(() => window.buzz.length), buzzed + 1);
      assert(!(await there(MEN[0])));
      await shot(p, 'battle-again');
      await hide({ no: MEN, when: 2 });
      assert.equal(await p.evaluate(() => window.buzz.length), buzzed + 1, 'said twice');
      await hide({ no: MEN, men: MEN, todo: 0, when: 3 });
      assert.equal(await line(), 'Tap Done, or somewhere else to change it');
      // After Done a tap does nothing.
      await hide({ men: MEN, todo: 0, when: 3, on: false });
      assert.equal(await line(), 'Nice! Waiting for the others…');
      const n = (await acts()).length;
      await tap(now.x + 100, now.y + 90);
      assert.equal((await acts()).length, n);
      await hide({ men: undefined, on: undefined, todo: undefined }); // who has no army
      assert.equal(await line(), 'Place your army in secret! Everybody at once');
      await hide({}, { do: 'look', hide: undefined, moved: true, said: 'Ready or not, here they are!' });
      assert.equal(await line(), 'Too close to somebody, so yours moved a bit');
      // The words fit in one line in every language.
      for (const lang of ['tl', 'zh', 'en'])
        for (const [what, sheet] of [
          [{ men: MEN, todo: 0 }],
          [{ no: MEN }],
          [{ men: undefined, on: undefined }],
          [{}, { do: 'look', hide: undefined, moved: true }],
        ]) {
          await hide(what, sheet, lang);
          const r = await p.$eval('.paperline', e => [e.scrollWidth - e.clientWidth, parseFloat(getComputedStyle(e).fontSize), e.textContent, e.className]); // prettier-ignore
          assert(r[0] <= 0 && r[1] >= 14 && !/names/.test(r[3]), lang + ' ' + r);
        }
      await hide();
    }

    // ---- a piece in coffee: its ring runs out by itself, and stands still while the game does
    const DOWN = 0.3 / 1000,
      health = (at, men) => ({ at, down: DOWN, up: 0.05 / 1000, men }),
      left = () => p.evaluate(i => healthOf(sheetForm.sheet(), i).h, 3),
      moves = () => p.evaluate(() => healthMoves(sheetForm.sheet()));
    await show({ k: 20, e: 3, health: health(Date.now(), [[3, 1, 1, 0]]) });
    assert.equal(await line(), 'Out of the coffee, quick!');
    assert.equal(await which(), 3, 'the one that’s in danger comes first');
    const a = [await left(), await sleep(700), await left()];
    assert(a[0] - a[2] > 0.19 && a[0] - a[2] < 0.5, 'its ring: ' + a);
    assert(await moves());
    const seen = () => p.evaluate(() => document.querySelector('.paper').toDataURL()),
      then = await seen();
    await sleep(300);
    assert.notEqual(await seen(), then, 'the ring stands still');
    await shot(p, 'battle-soaking');
    // Not before its moment is over; and dry it comes back, slower
    await show({ k: 20, e: 3, health: health(Date.now(), [[3, 1, 1, 60000]]) });
    assert.equal(await left(), 1);
    await show({ k: 20, e: 3, health: health(Date.now() - 4000, [[3, 0.4, 0, 0]]) });
    const back = await left();
    assert(back >= 0.6 && back < 0.7, 'dry: ' + back);
    assert.equal(await line(), 'Flick to move, dash by dash');
    assert(await moves());
    // Unless the server says that it never does: then there's nothing to draw again and again
    await show({ k: 20, e: 3, health: { ...health(Date.now(), [[3, 0.4, 0, 0]]), up: 0 } });
    assert(!(await moves()), 'redrawn for nothing');
    // Between turns, and paused
    await show({ k: 20, e: 3, health: health(0, [[3, 0.4, 1, 0]]) });
    assert.deepEqual([await left(), await moves()], [0.4, false]);
    await p.evaluate(v => {
      const now = Date.now() - 5000;
      v.sheet.health.at = now - 1000;
      window.show(v, { paused: true, now });
    }, { me: ME, score: '5', paper: PAPER, sheet: { ...SHEET, k: 20, e: 3, health: health(1, [[3, 1, 1, 0]]) } }); // prettier-ignore
    const paused = [await left(), await moves()];
    assert(Math.abs(paused[0] - 0.7) < 1e-6 && !paused[1], 'paused: ' + paused);
    // It's gone while a finger is about to flick it: that flick isn't for another piece.
    await show({ k: 21, e: 4 });
    await arrived();
    const before = (await acts()).length,
      victim = await which(),
      at = Date.now();
    await touch.at(at, 'touchStart', [cx, cy]);
    await touch.at(at + 16, 'touchMove', [cx + 20, cy]);
    await show({ k: 21, e: 4, ink: [...INK, ['x', 0, victim]] });
    for (let i = 2; i < 6; i++) await touch.at(at + i * 16, 'touchMove', [cx + 20 * i, cy]);
    await touch.at(at + 100, 'touchEnd');
    assert.equal((await acts()).length, before, 'another piece flicked');
    assert.notEqual(await which(), victim);

    // ---- the coffee, on the TV: it only has the border it has now, also where two stains meet, and after a reload it's the same
    const A = r => ['c', 500, 450, r, 1],
      B = r => ['c', 860, 450, r, 2],
      steps = [
        [['t', -1, null, A(150)]],
        [['t', -1, A(150), A(220)], ['t', -1, null, B(170)]], // prettier-ignore
        [['t', -1, A(220), A(290)]],
      ],
      sides = m => ['b', m, m, 1440 - m, 900 - m],
      boxes = [[['t', -1, null, sides(85)]], [['t', -1, sides(85), sides(170)]]], // prettier-ignore
      men = [['c', 0, 0, 640, 300], ['c', 1, 1, 1200, 200], ['c', 0, 2, 500, 560], ['c', 1, 3, 1250, 700]]; // prettier-ignore
    const tv = await open(TV, '/tv'),
      onTv = (page, ink, more = {}) =>
        page.evaluate(v => window.show(v), {
          kicker: 'Paper Army', arena: true, paper: PAPER, who: [ME, ZOE], look: G.look, chips: [],
          sheet: { e: 0, k: 1, ink, who: [ME, ZOE], do: 'turn', turn: 1, me: -1, coffee: null, health: null, ...more },
        }), // prettier-ignore
      ready = page => page.waitForFunction(() => arena && arena.battle.S.wet && !arena.battle.S.B.todo.length && !arena.battle.S.soaking && arena.battle.still), // prettier-ignore
      // How much coffee there is along a line on the sheet, 0 to 255
      along = (page, x0, y0, x1, y1) =>
        page.evaluate(
          ([x0, y0, x1, y1]) => {
            const { wet, B } = arena.battle.S,
              n = 400;
            return Array.from(
              { length: n },
              (_, i) =>
                wet.x.getImageData((x0 + ((x1 - x0) * i) / n) * B.scale, (y0 + ((y1 - y0) * i) / n) * B.scale, 1, 1)
                  .data[3]
            );
          },
          [x0, y0, x1, y1]
        ),
      borders = list => list.filter((a, i) => a > 130 && !(list[i - 1] > 130)).length; // how often it gets as dark as a border
    for (const [name, list, lines] of [
      ['spills', steps, [[500, 450, 1160, 450, 1], [500, 450, 60, 450, 1], [500, 450, 500, 880, 1]]], // prettier-ignore
      ['edges', boxes, [[2, 450, 720, 450, 1], [720, 2, 720, 450, 1]]], // prettier-ignore
      // With a splash in the middle, and one that the edge has reached: still one puddle
      ['splash', [...boxes, [['t', -1, sides(170), sides(200)], ['t', -1, null, ['c', 720, 450, 110, 3]]], [['t', -1, sides(200), sides(230)], ['t', -1, null, ['c', 300, 450, 100, 3]]]], [[1200, 450, 720, 450, 1], [2, 450, 560, 450, 1]]], // prettier-ignore
    ]) {
      const ink = men.slice();
      await onTv(tv, ink, { e: name });
      let wide = 0;
      for (const step of list) {
        ink.push(...step);
        await onTv(tv, ink, { e: name });
        // It grows
        await tv.waitForFunction(() => arena.battle.S.soaking && arena.battle.S.soaking.part > 0.2);
        const some = (await along(tv, ...lines[1])).filter(a => a > 0).length;
        assert.equal(await tv.evaluate(() => arena.battle.S.soaking.steps.length), step.length, 'one after the other');
        await ready(tv);
        const all = (await along(tv, ...lines[1])).filter(a => a > 0).length;
        assert(some < all && some > wide, name + ' grew from ' + [wide, some, all]);
        wide = all;
      }
      for (const l of lines) assert.equal(borders(await along(tv, ...l)), l[4], name + ': old borders along ' + l);
      const picture = page => page.evaluate(() => arena.battle.S.wet.cv.toDataURL()),
        fresh = await open(TV, '/tv');
      await onTv(fresh, ink, { e: name });
      await ready(fresh);
      assert.equal(await picture(fresh), await picture(tv), name + ' looks different after a reload');
      await fresh.close();
      // With where it goes next, and pieces in it
      await onTv(tv, ink, {
        e: name,
        coffee: { next: name === 'spills' ? [[B(170), B(260)], [null, ['c', 1150, 620, 110, 3]]] : name === 'splash' ? [[sides(230), sides(260)], [null, ['c', 1050, 500, 90, 4]]] : [[sides(170), sides(255)]], soon: true }, // prettier-ignore
        health: { at: 0, down: DOWN, up: 0, men: [[0, 0.72, 1, 0], [1, 0.35, 0, 0], [2, 0.3, 1, 0], [3, 0.9, 0, 0]] }, // prettier-ignore
      });
      await sleep(400);
      await shot(tv, 'battle-coffee-' + name);
    }
    // Drip: it grows by itself on every screen, the same on one that has just come, and stands still with everybody's health
    {
      const DROP = ['c', 700, 450, 100, 1, 3],
        ink = [...men, ['t', -1, null, DROP], ['t', -1, null, ['c', 1100, 600, 80, 4, 5]]],
        brew = { at: Date.now(), t: 10, speed: 12, per: 1 / 1000 },
        health = { at: brew.at, down: DOWN, up: 0, men: [[0, 1, 2, 1500]] },
        large = page => page.evaluate(() => stainsNow(arena.battle.S, arena.battle.S.stains).map(s => s[3])),
        dark = async page => (await along(page, 700, 450, 1430, 450)).filter(a => a > 0).length,
        fresh = await open(TV, '/tv');
      await onTv(tv, ink, { e: 'drip', brew, health });
      await tv.waitForFunction(() => arena.battle.S.wet && arena.battle.S.wet.key && arena.battle.rings);
      const [r0, d0] = [await large(tv), await dark(tv)];
      assert(r0[0] >= 184 && r0[1] >= 140, r0.join());
      assert(!(await tv.evaluate(() => healthOf(arena.battle.S, 0).wet)));
      await sleep(2500);
      const [r1, d1] = [await large(tv), await dark(tv)];
      assert(r1[0] - r0[0] >= 28 && r1[0] - r0[0] < 90 && d1 > d0, [r0, r1, d0, d1].join());
      assert(await tv.evaluate(() => healthOf(arena.battle.S, 0).wet), 'it got to a piece');
      await onTv(fresh, ink, { e: 'drip', brew: { ...brew, at: 0, t: 14 }, health: { ...health, at: 0 } });
      await onTv(tv, ink, { e: 'drip', brew: { ...brew, at: 0, t: 14 }, health: { ...health, at: 0 } });
      for (const page of [tv, fresh]) await ready(page);
      const picture = page => page.evaluate(() => arena.battle.S.wet.cv.toDataURL());
      assert.equal(await picture(tv), await picture(fresh), 'it looks different after a reload');
      const still = await large(tv);
      await sleep(500);
      assert.deepEqual([still, await large(tv)], [[232, 188], [232, 188]]); // prettier-ignore
      await onTv(tv, ink, { e: 'drip', brew: { ...brew, at: 0, t: 14 }, coffee: { next: [[null, ['c', 420, 640, 90, 3]]], soon: true }, health: { at: 0, down: DOWN, up: 0, men: [[0, 0.72, 1, 0]] } }); // prettier-ignore
      await sleep(400);
      await shot(tv, 'battle-coffee-drip');
      await fresh.close();
    }
    // Small and large paper: on the phone a piece is as large from close by, on the TV it isn't
    const near = {};
    for (const size of ['small', 'medium', 'large']) {
      const { R, DASH, SHOT } = G._.dims({ opt: { size } }),
        paper = { ...PAPER, r: R, dash: DASH, shot: SHOT },
        q = await open(PHONE);
      await q.evaluate(v => window.show(v), { me: ME, score: '5', paper, sheet: { ...SHEET, health: { at: 0, down: DOWN, up: 0, men: [[0, 0.6, 1, 0]] } } }); // prettier-ignore
      await q.waitForFunction(() => sheetForm.close());
      near[size] = (await q.evaluate(() => sheetForm.close().k)) * R;
      await sleep(400);
      await shot(q, 'battle-paper-' + size + '-phone');
      await q.close();
      const t = await open(TV, '/tv');
      await t.evaluate(v => window.show(v), {
        kicker: 'Paper Army', arena: true, paper, who: [ME, ZOE], look: G.look, chips: [],
        sheet: { ...SHEET, me: -1, turn: 1, ink: [...men, ['b', 1, 1], ['s', 0, 640, 300, 640 + SHOT[1], 500]], health: { at: 0, down: DOWN, up: 0, men: [[0, 0.6, 1, 0]] } },
      }); // prettier-ignore
      await sleep(600);
      await shot(t, 'battle-paper-' + size);
      await t.close();
    }
    assert(Math.abs(near.small - near.medium) < 0.5 && Math.abs(near.large - near.medium) < 0.5, JSON.stringify(near));

    // Giving up: a small button below everything, that asks first. The paper and its buttons stay where they are, and the TV crosses the
    // pieces out one after the other.
    {
      const send = { t: 'act', a: { quit: 1 } },
        confirm = { title: 'Give up?', note: 'All your pieces get crossed out.', yes: 'Give up' },
        host = ['Pause', 'Skip ahead', 'End game'].map(label => ({ label, send: { t: label } })),
        own = { label: 'Give up', send, own: true, confirm },
        q = await open(PHONE),
        places = () => q.evaluate(() => ['.paperline', '.paper', '.pens'].map(s => JSON.stringify(document.querySelector(s).getBoundingClientRect()))), // prettier-ignore
        put = ctl => q.evaluate(v => window.show(v), { me: ME, score: '5', paper: PAPER, sheet: SHEET, ctl });
      for (const others of [[], host]) {
        await put(others);
        const before = await places();
        await put([...others, own]);
        assert.deepEqual(await places(), before, 'the paper or its buttons moved');
        const far = await q.evaluate(() => {
          const b = document.querySelector('.own button').getBoundingClientRect();
          return {
            gap: b.top - document.querySelector('.pens').getBoundingClientRect().bottom,
            w: b.width,
            h: b.height,
          };
        });
        assert(far.gap >= 20 && far.h >= 44 && far.w < 200, JSON.stringify(far));
        await shot(q, 'battle-give-up' + (others.length ? '-host' : ''));
      }
      await q.tap('.own button');
      assert.match(await q.textContent('.sheet'), /Give up\?All your pieces get crossed out\./);
      await shot(q, 'battle-give-up-asks');
      const gave = () => q.evaluate(() => window.sent.filter(m => m.a && m.a.quit).length);
      await q.tap('.sheet >> text=Cancel');
      assert.equal(await gave(), 0);
      await q.tap('.own button');
      await sleep(450);
      await q.tap('.sheet .danger');
      assert.equal(await gave(), 1);
      await q.tap('.own button');
      await put([{ label: 'Giving up…', send, own: true, off: true }]);
      await q.waitForSelector('.sheet', { state: 'detached' });
      assert(await q.isDisabled('.own button'));
      await q.close();
      await onTv(tv, men, { e: 'up' });
      await ready(tv);
      await tv.evaluate(() => {
        window.poofs = [];
        const was = poofSound;
        poofSound = function () {
          window.poofs.push(Date.now());
          return was.apply(null, arguments);
        };
      });
      await onTv(tv, [...men, ['x', 0, 0], ['x', 0, 2]], { e: 'up', said: 'Mom gives up. Well fought!' });
      await tv.waitForFunction(() => window.poofs.length === 2);
      const [one, two] = await tv.evaluate(() => window.poofs);
      assert(two - one > 300, 'both at once: ' + (two - one));
    }

    // When the coffee comes that's announced: after whose turn. Two of the longest names fit next to the clock, in every language.
    {
      const LONG = ['Wwwwwwwwwwww', 'Mmmmmmmmmmmm'].map((name, i) => ({ ...[ME, ZOE][i], name })),
        next = [[null, ['c', 500, 400, 120, 3]]],
        say = (who, more) => onTv(tv, men, { e: 'when', who, health: null, ...more }),
        title = () => tv.textContent('#kicker');
      await say([ME, ZOE], { turn: 1, coffee: { next, after: 0, soon: false } });
      assert.equal(await title(), 'Zoe’s turn. Coffee after Mom’s!');
      await say([ME, ZOE], { turn: 0, coffee: { next, after: 0, soon: true } });
      assert.equal(await title(), 'Mom’s turn, then coffee!');
      await say([ME, ZOE], { turn: 1, coffee: null });
      assert.equal(await title(), 'Zoe’s turn');
      await say(LONG, { turn: 1, coffee: { next, after: 0, soon: false } });
      const room = () =>
        tv.evaluate(() => {
          const a = $('kicker').getBoundingClientRect(),
            b = $('timer').getBoundingClientRect();
          return { top: a.top, right: a.right, clock: b.left, high: a.height };
        });
      const r = await room();
      await shot(tv, 'battle-coffee-when');
      assert(r.top >= 0 && r.right < r.clock && r.high < 60, JSON.stringify(r));

      // On the phone: who watches reads the same. Whose turn it is hears that their pieces are where it goes.
      const WARN = 'Coffee is coming to your pieces: move them!';
      await show({ k: 900, e: 90, turn: 1, coffee: { next, after: 0, soon: false } });
      assert.equal(await line(), 'Zoe’s turn. Coffee after Mom’s!');
      await show({ k: 901, e: 90, coffee: { next, after: 0, soon: true } });
      assert.equal(await line(), WARN);
      await p.tap('.guns >> text=Fire');
      assert.equal(await line(), 'Flick to fire!');
      await show({ k: 902, e: 90, coffee: { next: [[null, ['c', 1000, 800, 60, 3]]], after: 0, soon: true } });
      assert.equal(await line(), 'Flick to move, dash by dash');
      await show({ k: 903, e: 90, coffee: { next: [[null, ['b', 450, 100, 1300, 800]]], after: 1, soon: false } });
      assert.equal(await line(), WARN, 'coming in from the edges');
      await show({ k: 904, e: 90, coffee: { next, after: 1, soon: false }, left: 0 });
      assert.notEqual(await line(), WARN, 'there are no moves left');
      await show({ k: 905, e: 91 });
    }

    // Who places something and who's next, on the TV and on phones; and that whoever is first plays last
    {
      const LONG = ['Wwwwwwwwwwww', 'Mmmmmmmmmmmm'].map((name, i) => ({ ...[ME, ZOE][i], name })),
        TIM = { name: 'Tim', color: '#1a9c46', icon: 'dog' },
        put = { do: 'place', near: 200, todo: 1, base: true, back: true, end: 0, coffee: null, ink: [] },
        on = async more => {
          await onTv(tv, [], { e: 'put', who: [ME, ZOE, TIM], health: null, ...put, ...more });
          return tv.textContent('#kicker');
        };
      assert.equal(await on({ turn: 1, next: 2, end: 1 }), 'Zoe places first, plays last. Next: Tim');
      assert.equal(await on({ turn: 1, next: 2 }), 'Zoe sets up an army. Next: Tim');
      assert.equal(await on({ turn: 1, next: 2, base: false }), 'Zoe places a piece. Next: Tim');
      assert.equal(await on({ turn: 1, next: 1, base: false }), 'Zoe places a piece');
      assert.equal(await on({ turn: 1, next: -1, end: 2 }), 'Zoe places last, plays first');
      assert.equal(await on({ turn: 1, next: undefined, back: undefined, end: undefined }), 'Zoe sets up an army');
      for (const lang of ['en', 'tl', 'zh']) {
        await tv.evaluate(([v, lang]) => window.show(v, { lang }), [
          {
            kicker: 'Paper Army', arena: true, paper: PAPER, who: LONG, look: G.look, chips: [],
            sheet: { e: 0, k: 1, who: LONG, me: -1, ...put, turn: 0, next: 1, end: 1 },
          },
          lang,
        ]); // prettier-ignore
        const r = await tv.evaluate(() => {
          const a = $('kicker').getBoundingClientRect();
          return { top: a.top, right: a.right, clock: $('timer').getBoundingClientRect().left, high: a.height };
        });
        await shot(tv, 'battle-place-' + lang);
        assert(r.top >= 0 && r.right < r.clock && r.high < 60, lang + JSON.stringify(r));
      }
      // Everybody at once: all of them land in the same moment, after a drum, and none is drawn before
      for (const lang of ['tl', 'zh', 'en']) {
        await tv.evaluate(([v, lang]) => window.show(v, { lang }), [
          {
            kicker: 'Paper Army', arena: true, paper: PAPER, who: LONG, look: G.look, chips: [],
            sheet: { e: 'drop', k: 1, who: LONG, me: -1, ...put, back: undefined, turn: -1, hide: {} },
          },
          lang,
        ]); // prettier-ignore
        const r = await tv.evaluate(() => [$('kicker').getBoundingClientRect().right, $('timer').getBoundingClientRect().left, $('kicker').getBoundingClientRect().height]); // prettier-ignore
        assert(r[0] < r[1] && r[2] < 60, lang + r);
        await shot(tv, 'battle-secret-tv-' + lang);
      }
      await onTv(tv, [], { ...put, back: undefined, e: 'drop', turn: -1, hide: {} });
      const dropped = [...INK, ['c', 1, 4, 1100, 520], ['c', 1, 5, 1120, 300]];
      await tv.evaluate(() => {
        window.seen = [];
        const old = paintMan;
        paintMan = (x, S, m, o) => {
          if (m.grown) window.seen.push([m.x, m.high || 0]);
          return old(x, S, m, o);
        };
      });
      await onTv(tv, dropped, { e: 'drop', do: 'look', turn: -1, said: 'Ready or not, here they are!' });
      await sleep(500);
      assert.equal(await tv.evaluate(() => window.seen.length), 0, 'they’re there before the drum is over');
      await tv.waitForFunction(() => window.seen.some(s => s[1] > 0 && s[1] < 0.8), null, { timeout: 4000 });
      await shot(tv, 'battle-drop');
      await tv.waitForFunction(() => arena.battle.still, null, { timeout: 5000 });
      const at = await tv.evaluate(() => window.seen.slice(0, 6).map(s => s[0]));
      assert.equal(new Set(at).size, 6, 'not all of them in the first picture: ' + at);
      assert.equal(await tv.evaluate(() => arena.battle.S.men.filter(m => m && m.grown === 1 && !m.high).length), 6);
      await show({ k: 910, e: 92, who: [ME, ZOE, TIM], ...put, turn: 1, next: 0 });
      assert.equal(await line(), 'Zoe sets up an army. You’re next!');
      await shot(p, 'battle-next');
      await show({ k: 911, e: 92, who: [ME, ZOE, TIM], ...put, turn: 1, next: 2 });
      assert.equal(await line(), 'Zoe sets up an army. Next: Tim');
      await show({ k: 912, e: 92, who: [ME, ZOE, TIM], ...put, turn: 0, next: 2, end: 1 });
      assert.equal(await line(), 'Tap where your base goes');
      await shot(p, 'battle-first');
      await show({ k: 913, e: 93 });
    }

    // Rings that run don't keep an old TV busy: a few pictures a second, and none once they're done
    await onTv(tv, men, { e: 'x', health: health(Date.now(), [[0, 1, 1, 0]]) });
    await tv.waitForFunction(() => arena.battle.rings);
    await tv.waitForFunction(() => arena.battle.still, null, { timeout: 6000 });
    assert.deepEqual(errors, []);
  },
  { secs: 120 }
);
