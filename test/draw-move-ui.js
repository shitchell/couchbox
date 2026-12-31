// Paper Army with "Moving: Draw", with a real finger: a dash is there while it's drawn, on the TV too, and becomes one that fits; misses say why
// and cost nothing; Yes and No to a suggested one; drawing goes on while the line is slow; the page never scrolls; and there's room
// around the piece to draw on, on every phone.
const { assert, browserTest, choose, join, PHONE, shot, sleep, toucher, until } = require('./helpers');
browserTest(
  async ({ state, tv, phone, bot, server, browser }) => {
    const errors = [];
    for (const p of [phone, tv]) p.on('pageerror', e => errors.push(e.message));
    await join(phone, 'Mom');
    const zoe = bot('Zoe');
    await sleep(400);
    await choose(phone, 'Paper Army');
    await phone.tap('text=Place each piece');
    await phone.tap('button:text-is("One after the other")'); // flick.js does it the usual way
    await phone.tap('text=1 shape each');
    await phone.tap('.switch:has-text("Coffee Royale")');
    await phone.tap('button:text-is("Draw")');
    await until(() => state().g.opt.moving === 'draw' && !state().g.opt.coffee, 'the options');
    await phone.tap('text=Let’s go!');
    await tv.waitForSelector('text=one at a time'); // the rules
    await shot(tv, 'draw-rules');
    await phone.tap('text=Skip ahead');
    await phone.waitForSelector('.paper', { timeout: 9000 });
    const { id } = state().players[0],
      g = () => state().g,
      men = () => g().men.filter(m => g().who[m.w] === id),
      say = a => phone.evaluate(a => act(a), a);
    await say({ line: [900, 100, 900, 700] });
    await until(() => g().left[id] === 0, 'the wall');
    await sleep(1500); // or it's a double tap with the one before
    await phone.tap('#ctl >> text=Skip ahead');
    const spots = [[840, 400], [400, 200], [400, 700]]; // prettier-ignore
    for (let i = 0; i < 900 && !(g().phase === 'turn' && g().t.id === id && !g().t.half); i++) {
      const { phase, n } = g();
      if (phase === 'place') {
        const mine = g().turns[0] === id,
          at = mine ? spots[men().length] : [1250, 150 + 270 * (g().men.length - men().length)];
        await (mine ? say({ k: n, at }) : zoe.say({ t: 'act', a: { k: n, at } }));
      } else if (phase === 'turn')
        await (g().t.id === id ? say({ k: n, done: 1 }) : zoe.say({ t: 'act', a: { k: n, done: 1 } }));
      await sleep(100);
    }
    assert(
      g().phase === 'turn' && g().t.id === id,
      'not our turn: ' + JSON.stringify([g().phase, g().round, g().t, g().turns, men().length, id])
    );
    const touch = await toucher(phone),
      line = () => phone.textContent('.paperline'),
      on = () => phone.evaluate(() => sheetForm.state()),
      settled = () =>
        phone.waitForFunction(() => {
          const s = sheetForm.state(),
            v = sheetForm.view();
          return v && !v.gliding && !s.ghost &&
            !s.zooming && !s.waiting && !sheetForm.sheet().B.todo.length && !sheetForm.sheet().easing.length;
        }), // prettier-ignore
      // Where a place on the paper is on the screen
      where = async (x, y) =>
        phone.evaluate(
          ([x, y]) => {
            const b = document.querySelector('.paper').getBoundingClientRect(),
              v = sheetForm.view(),
              a = sheetForm.close(),
              { zoom } = sheetForm.state();
            return [b.left + a.x + a.w / 2 + (x - v.x) * zoom, b.top + a.y + a.h / 2 + (y - v.y) * zoom];
          },
          [x, y]
        ),
      // points: places on the paper
      draw = async (points, { lift = true, ms = 16 } = {}) => {
        const at = [];
        for (const p of points) at.push(await where(...p));
        await touch('touchStart', at[0]);
        for (let i = 1; i < at.length; i++)
          for (let k = 1; k <= 6; k++) {
            await touch('touchMove', at[i - 1].map((v, j) => v + ((at[i][j] - v) * k) / 6)); // prettier-ignore
            await sleep(ms);
          }
        if (lift) await touch('touchEnd');
      },
      dashes = () => g().ink.filter(t => t[0] === 'd'),
      first = () => g().men[g().men.findIndex(m => g().who[m.w] === id)];
    await phone.waitForSelector('text=Draw one dash, from your piece');
    await phone.waitForFunction(() => sheetForm.teaching(), null, { timeout: 5000 });
    await settled();
    assert.equal((await phone.textContent('.pens')).trim(), 'MoveFireDone');

    // ---- one dash, bent, downwards: a direction in which a page would scroll
    // state() is a copy: m is how it was before
    let m = first();
    const [x, y] = [m.x, m.y];
    await draw([[x, y], [x - 12, y + 30], [x - 4, y + 58]], { lift: false }); // prettier-ignore
    await tv.waitForFunction(() => Object.values(arena.battle.live).some(l => l.dash && l.p.length >= 6), null, { timeout: 5000 }); // prettier-ignore
    await touch('touchEnd');
    await until(() => dashes().length === 1, 'the dash');
    m = first();
    assert(Math.hypot(m.x - (x - 4), m.y - (y + 58)) < 6, 'it went to ' + [m.x, m.y] + ' from ' + [x, y]);
    assert(dashes()[0].length > 7, 'its bend is gone: ' + dashes()[0]);
    await settled();
    assert(!(await phone.evaluate(() => sheetForm.teaching())), 'still teaching');
    // Every screen has it in the same place, and nothing of the finger's line stays.
    for (const page of [phone, tv]) {
      const has = () => page.evaluate(() => { const S = window.arena ? arena.battle.S : sheetForm.sheet(); return { men: S.men.map(q => [q.x, q.y]), easing: S.easing.length, strokes: Object.keys(S.strokes).length, todo: S.B.todo.length }; }); // prettier-ignore
      await until(async () => (await has()).todo === 0, 'the ink');
      const s = await has();
      assert.deepEqual([s.easing, s.strokes], [0, 0]);
      s.men.forEach(([X, Y], i) => assert(Math.hypot(X - g().men[i].x, Y - g().men[i].y) < 1, i + ' is elsewhere'));
    }
    assert.deepEqual(await phone.evaluate(() => [scrollX, scrollY, document.querySelector('.paper').parentNode.scrollTop]), [0, 0, 0], 'it scrolled'); // prettier-ignore

    // ---- on a slow line the next one can be drawn at once
    await phone.evaluate(() => {
      const real = net.send;
      net.fast = () => (net.send = real);
      net.send = m => (m.t === 'act' ? (setTimeout(() => real.call(net, m), 700), true) : real.call(net, m));
    });
    const [a, b] = [m.x, m.y];
    await draw([[a, b], [a - 30, b], [a - 60, b]], { ms: 5 }); // prettier-ignore
    assert.equal((await on()).ghost, 'dash', 'nothing to see until the answer comes');
    await draw([[a - 60, b], [a - 60, b - 58]], { ms: 5 }); // prettier-ignore
    // The answer to the first comes while the third is under the finger.
    await draw([[a - 60, b - 58], [a - 118, b - 58]], { ms: 150 }); // prettier-ignore
    await until(() => dashes().length === 4, 'three dashes');
    m = first();
    assert(Math.hypot(m.x - (a - 118), m.y - (b - 58)) < 12, 'they went to ' + [m.x, m.y] + ' from ' + [a, b]);
    await phone.evaluate(() => net.fast());
    await settled();

    // ---- three that aren't dashes: from beside the piece, and far too long
    const { left } = g().t,
      stay = [m.x, m.y];
    await draw([[m.x - 75, m.y], [m.x - 110, m.y]]); // prettier-ignore
    await phone.waitForSelector('.paperline.warn >> text=Start at your piece');
    await draw([[m.x, m.y + 110], [m.x - 90, m.y], [m.x, m.y - 110]]); // prettier-ignore
    await until(() => g().t.miss.n === 2, 'the second');
    assert(!(await on()).offer);
    await draw([[m.x - 75, m.y], [m.x - 115, m.y]]); // prettier-ignore
    await phone.waitForSelector('text=Trying to go here?');
    assert.equal(await phone.textContent('.pens'), 'NoYes');
    assert.deepEqual([g().t.left, first().x, first().y], [left, ...stay], 'a miss cost something');
    await sleep(700); // the finger's line has faded
    await shot(phone, 'draw-offer');
    const boxes = () => phone.$eval('.pens', e => [e.getBoundingClientRect().top, e.offsetHeight]),
      asking = await boxes();
    await phone.tap('.pens >> text=No');
    await phone.waitForSelector('.pens >> text=Fire');
    assert.deepEqual(await boxes(), asking, 'the buttons jump');
    assert.equal(g().t.left, left);
    for (let i = 0; i < 3; i++) {
      await draw([[m.x - 75, m.y], [m.x - 115, m.y]]); // prettier-ignore
      await until(() => g().t.miss.n === 4 + i, 'a miss');
    }
    await phone.waitForSelector('text=Trying to go here?');
    const to = g().t.miss.offer.slice(-2);
    await phone.tap('.pens >> text=Yes');
    await until(() => g().t.left === left - 1, 'yes');
    m = first();
    assert.deepEqual([m.x, m.y], to);
    await settled();
    assert.equal(await phone.textContent('.pens'), 'MoveFireDone');

    // ---- all five are used up: that's said, and the next turn has five again
    assert.equal(g().t.left, 0);
    await draw([[m.x, m.y], [m.x, m.y - 60]]); // prettier-ignore
    await phone.waitForSelector('.paperline.warn >> text=No moves left');
    await phone.tap('.pens >> text=Done');
    await until(() => {
      const { phase, t, n } = g();
      if (phase === 'turn' && t.id !== id) zoe.say({ t: 'act', a: { k: n, done: 1 } });
      return phase === 'turn' && t.id === id && t.left === 5;
    }, 'our next turn', 20000); // prettier-ignore
    await phone.waitForSelector('text=Draw one dash, from your piece');
    await settled();

    // ---- a tap is no dash; an arrow goes to the next piece, and from there it's that one that moves
    const n = g().ink.length,
      misses = g().t.miss,
      which = () => phone.evaluate(() => sheetForm.chosen()),
      was = await which(),
      spot = await where(g().men[was].x, g().men[was].y);
    await touch('touchStart', spot);
    await touch('touchEnd');
    const [ax, ay] = await phone.evaluate(() => { const b = document.querySelector('.paper').getBoundingClientRect(), a = sheetForm.arrows()[1]; return [b.left + a.x, b.top + a.y]; }); // prettier-ignore
    await touch('touchStart', [ax, ay]);
    await touch('touchEnd');
    await phone.waitForFunction(w => sheetForm.chosen() !== w, was);
    await settled();
    assert.deepEqual([g().ink.length, g().t.miss], [n, misses], 'a tap did something');
    const next = await which(),
      old = [g().men[next].x, g().men[next].y];
    await draw([old, [old[0] + 55, old[1]]]);
    await until(() => g().men[next].x > old[0] + 45, 'the other piece');
    await settled();

    // ---- a curve far longer than a dash becomes a dash that's just as curved, and that's what both screens have ink of
    const start = [g().men[next].x, g().men[next].y],
      arc = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 2.6; return [start[0] + 60 * Math.sin(a), start[1] - 60 + 60 * Math.cos(a)]; }), // prettier-ignore
      count = dashes().length;
    await draw(arc, { ms: 4 });
    await until(() => dashes().length === count + 1, 'the long curve');
    const way = dashes().at(-1).slice(3),
      [ex, ey] = [way.at(-2) - way[0], way.at(-1) - way[1]],
      bow = Math.max(...way.map((v, i) => (i % 2 ? 0 : Math.abs((v - way[0]) * ey - (way[i + 1] - way[1]) * ex) / (ex * ex + ey * ey)))); // prettier-ignore
    assert(bow > 0.25, 'it was straightened: ' + bow + ' ' + way); // drawn: 0.37
    await settled();
    for (const page of [phone, tv]) {
      const has = () => page.evaluate(p => {
          const S = window.arena ? arena.battle.S : sheetForm.sheet(), k = S.B.scale;
          if (S.B.todo.length) return -1;
          let n = 0;
          for (let i = 0; i < p.length; i += 2) {
            const d = S.B.x.getImageData(p[i] * k - 2, p[i + 1] * k - 2, 5, 5).data;
            for (let j = 0; j < d.length; j += 4) if (Math.max(d[j], d[j + 1], d[j + 2]) - Math.min(d[j], d[j + 1], d[j + 2]) > 90) { n++; break; }
          }
          return n / (p.length / 2);
        }, way); // prettier-ignore
      await until(async () => (await has()) >= 0, 'the ink of the curve');
      assert((await has()) > 0.85, 'no ink along the curve: ' + (await has()));
    }
    await shot(phone, 'draw-curve');
    await shot(tv, 'draw-curve-tv');

    // ---- firing is still a flick, and the view stays as it is
    const close = (await on()).zoom;
    await phone.tap('.pens >> text=Fire');
    await phone.waitForSelector('text=Flick to fire!');
    await settled();
    assert.equal((await on()).zoom, close, 'the view jumps between Move and Fire');
    await phone.tap('.pens >> text=Move').catch(() => {});

    // ---- the TV that reloads has bent dashes too
    await phone.tap('#ctl >> text=Pause');
    await shot(tv, 'draw-tv');
    await tv.reload();
    await tv.waitForFunction(() => window.arena && arena.battle && arena.battle.v);
    const again = await tv.evaluate(() => arena.battle.S.men.map(q => [q.x, q.y].map(Math.round)));
    assert.deepEqual(again, g().men.map(q => [q.x, q.y])); // prettier-ignore

    // ---- room to draw, on small phones and lying ones, with the map and without. No server for this: the test says what comes from it.
    const page = await (await browser.newContext(PHONE)).newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      window.WebSocket = function () {
        window.sock = this;
        this.readyState = 1;
        this.close = this.send = () => {};
      };
    });
    await page.goto(server.url);
    const ME = { name: 'Mom', color: '#e83e9c', icon: 'cat' },
      ink = [['l', 0, 640, 300, 640, 560], ['c', 0, 0, 560, 420], ['c', 1, 1, 1000, 420], ['c', 0, 2, 380, 460]]; // prettier-ignore
    for (const map of [false, true])
      for (const [width, height] of [
        [390, 664],
        [320, 568],
        [844, 390],
        [667, 320],
      ]) {
        // prettier-ignore
        await page.setViewportSize({ width, height });
        const s = await page.evaluate(
          ([v, now]) => {
            window.sock.onmessage({ data: JSON.stringify({ t: 'view', ver: 1, uid: 'g', lang: 'en', deadline: now + 9e4, now, v }) }); // prettier-ignore
            return new Promise(done => setTimeout(() => done({ near: sheetForm.close(), over: document.documentElement.scrollHeight - innerHeight }), 500)); // prettier-ignore
          },
          [
            {
              me: ME,
              score: '5',
              paper: { w: 1440, h: 900, r: 28, dash: 64, shot: [150, 820], flick: [0.3, 2.6], line: 1900, doodle: 700, map, draw: true, base: 0, was: width }, // prettier-ignore
              sheet: { e: 0, k: 1, ink, who: [ME, { ...ME, name: 'Zoe', color: '#2f7fff' }], do: 'turn', turn: 0, me: 0, left: 5, missed: 0, miss: null, shot: false, coffee: null }, // prettier-ignore
            },
            Date.now(),
          ]
        );
        const dash = Math.round(s.near.k * 64);
        console.log(`${width}x${height}${map ? ', map' : ''}: a dash is ${dash} px, the paper around it ${Math.round(s.near.w)}x${Math.round(s.near.h)}, the page ${s.over} too high`); // prettier-ignore
        assert(dash >= 23, 'a dash is too small to draw'); // as small as a flicked one: more paper to see was more important
        assert(Math.min(s.near.w, s.near.h) / 2 >= dash, 'a dash doesn’t fit');
      }
    assert.deepEqual(errors, []);
  },
  { env: { BETS: '0', SPEED: '0.4' }, secs: 200 }
);
