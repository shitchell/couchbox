// Paper Army on the phone, as it's seen: is there ink where the finger was, while it draws and when the server's line has taken its place,
// on every size of paper, in both ways to move, on screens of any sharpness, after a reload and after turning the phone? And how much paper
// is there around a piece in our turn? It looks at the canvas' own pixels: what the page thinks where things are is what was wrong.
// No server: the test says what comes from it, and puts the line that was sent on the sheet, as the server does.
const { assert, browserTest, PHONE, shot, sleep, toucher } = require('./helpers'),
  G = require('../games/battle');
const ME = { name: 'Mom', color: '#e83e9c', icon: 'cat' },
  ZOE = { name: 'Zoe', color: '#2f7fff', icon: 'bear' },
  MEN = [
    ['c', 0, 0, 700, 420],
    ['c', 1, 1, 1100, 420],
  ],
  PIECES = 390 / 0.5 / 28; // how many radiuses of a piece the view is wide on a 390 px phone, since the first version
browserTest(
  async ({ server, browser }) => {
    const errors = [],
      wrong = [],
      pretend = () => {
        localStorage.flicked = localStorage.drew = '1';
        window.sent = [];
        window.WebSocket = function () {
          window.sock = this;
          this.readyState = 1;
          this.close = () => {};
          this.send = x => window.sent.push(JSON.parse(x));
        };
        window.show = v =>
          window.sock.onmessage({ data: JSON.stringify({ t: 'view', ver: 1, uid: 'g', lang: 'en', deadline: Date.now() + 9e4, now: Date.now(), v }) }); // prettier-ignore
        // How many of these places on the page have ink of our color within a few px
        window.inked = (places, off = 3) => {
          const cv = document.querySelector('.paper'),
            b = cv.getBoundingClientRect(),
            s = cv.width / b.width,
            x = cv.getContext('2d'),
            n = Math.ceil(off * s);
          return places.filter(([X, Y]) => {
            const d = x.getImageData(Math.round((X - b.left) * s) - n, Math.round((Y - b.top) * s) - n, 2 * n + 1, 2 * n + 1).data; // prettier-ignore
            for (let i = 0; i < d.length; i += 4)
              if (d[i] > 190 && d[i + 1] < 150 && d[i + 2] > 110 && d[i + 2] < 210) return true;
            return false;
          }).length;
        };
      };
    async function check(size, draw, map, dpr, viewport) {
      const name = [size, draw ? 'draw' : 'flick', map ? 'map' : 'no map', 'x' + dpr, viewport.width].join(' '),
        page = await (await browser.newContext({ ...PHONE, viewport, deviceScaleFactor: dpr })).newPage(),
        z = { ...G.sizesOf({ size }), map, draw, base: 0 };
      page.on('pageerror', e => errors.push(name + ': ' + e.message));
      await page.addInitScript(pretend);
      await page.goto(server.url);
      const touch = await toucher(page),
        ok = (good, what) => good || wrong.push(name + ': ' + what),
        show = (sheet = {}) =>
          page.evaluate(v => window.show(v), {
            me: ME,
            score: '5',
            paper: z,
            sheet: { e, k: 1, ink, who: [ME, ZOE], do: 'turn', turn: 0, me: 0, left: 5, missed: 0, miss: null, shot: false, coffee: null, near: 200, draws: 0, todo: 1, ...sheet }, // prettier-ignore
          }),
        calm = async () => {
          await page.waitForFunction(() => {
            const s = sheetForm.state(),
              v = sheetForm.view();
            return !sheetForm.sheet().B.todo.length && !s.ghost && !s.zooming && !(v && v.gliding);
          });
          await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        },
        box = async () => (await page.$('.paper')).boundingBox(),
        sent = key => page.evaluate(k => window.sent.filter(m => m.t === 'act' && m.a[k]).map(m => m.a[k]).pop(), key), // prettier-ignore
        // Draws along these places on the page. seen(places) is asked before the finger is lifted.
        stroke = async (at, seen) => {
          await touch('touchStart', at[0]);
          for (const p of at.slice(1)) await touch('touchMove', p);
          await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
          if (seen) await seen();
          await touch('touchEnd');
        },
        ink_ = async (at, when) => {
          const n = await page.evaluate(at => window.inked(at), at);
          ok(n >= at.length * 0.9, `${when}: ink at ${n} of ${at.length} places where the finger was`);
        },
        bent = (x, y, X, Y, bend, n = 24) =>
          Array.from({ length: n + 1 }, (_, i) => {
            const t = i / n;
            return [x + (X - x) * t + bend * Math.sin(3.14 * t) * 0.6, y + (Y - y) * t + bend * Math.sin(3.14 * t)];
          });
      let ink = [],
        e = 0; // another sheet, rather than more on this one

      // ---- the battlefield: a line nearly across all of it
      await show({ do: 'draw', turn: -1, draws: 1 });
      await calm();
      let b = await box(),
        k = Math.min(b.width / z.w, b.height / z.h),
        left = b.x + (b.width - z.w * k) / 2,
        top = b.y; // upright: tips are below it
      const on = (x, y) => [left + x * k, top + y * k];
      let at = bent(...on(1330, 820), ...on(200, 760), -20);
      await stroke(at, () => ink_(at, 'drawing the battlefield'));
      ink = [['l', 0, ...(await sent('line'))]];
      await show({ do: 'draw', turn: -1 });
      await calm();
      await ink_(at, 'the battlefield');

      // ---- placing: what's there is where the finger was
      await show({ do: 'place' });
      await calm();
      at = on(1200, 200);
      await touch('touchStart', at);
      await touch('touchEnd');
      const [px, py] = await sent('at');
      ok(Math.hypot(px - 1200, py - 200) < 6, 'placed at ' + [px, py]);
      ink = [...ink, ['c', 0, 0, px, py]];
      await show({ do: 'place', turn: 1 });
      await calm();
      ok((await page.evaluate(at => window.inked(at), [at])) === 1, 'the piece isn’t where it was placed');

      // ---- our turn: how much paper is around our piece, measured by a line in our color, 5 radiuses to its left and right
      ink = [
        ...MEN,
        ['l', 0, 700 - 5 * z.r, 370, 700 - 5 * z.r, 470],
        ['l', 0, 700 + 5 * z.r, 370, 700 + 5 * z.r, 470],
      ];
      if (viewport.width < 330) ink = MEN;
      e++;
      const turn = async () => {
        await show();
        await calm();
        b = await box();
        const a = await page.evaluate(() => sheetForm.close());
        return { x: b.x + a.x + a.w / 2, y: b.y + a.y + a.h / 2, w: a.w, h: a.h, k: a.k };
      };
      let a = await turn();
      const wide = a.w / (z.r * a.k);
      if (viewport.width === 390 && map) ok(Math.abs(wide - PIECES) < 1, `the view is ${wide.toFixed(1)} radiuses wide, not ${PIECES.toFixed(1)}`); // prettier-ignore
      if (ink.length > 2) {
        const far = 5 * z.r * a.k,
          rims = [-far, far].map(d => [a.x + d, a.y]);
        ok((await page.evaluate(at => window.inked(at), rims)) === 2, 'the lines around our piece are elsewhere');
      }
      // ---- moving, in the view from close by. The view follows the piece, so it's the place on the paper that counts.
      const looks = async (line, when) => {
        a = await turn();
        const v = await page.evaluate(() => sheetForm.view());
        const places = [];
        for (let i = 0; i < line.length; i += 2) places.push([a.x + (line[i] - v.x) * a.k, a.y + (line[i + 1] - v.y) * a.k]); // prettier-ignore
        await ink_(
          places.filter(([X, Y]) => Math.hypot(X - a.x, Y - a.y) > z.r * a.k + 3 && Math.abs(X - a.x) < a.w / 2 - 4 && Math.abs(Y - a.y) < a.h / 2 - 4), // prettier-ignore
          when
        );
      };
      let line;
      if (draw) {
        at = bent(a.x, a.y, a.x + z.dash * a.k * 0.75, a.y - z.dash * a.k * 0.2, z.dash * a.k * 0.3, 14);
        // The piece itself covers nothing of a line that's under the finger
        await stroke(at, () => ink_(at, 'drawing a dash'));
        line = (await sent('draw')).p;
        const back = [];
        for (let i = 0; i < line.length; i += 2)
          back.push([a.x + (line[i] - 700) * a.k, a.y + (line[i + 1] - 420) * a.k]);
        ok(Math.hypot(back.at(-1)[0] - at.at(-1)[0], back.at(-1)[1] - at.at(-1)[1]) < 4, 'the dash that was sent ends elsewhere'); // prettier-ignore
      } else {
        await touch.at(Date.now(), 'touchStart', [a.x, a.y]);
        const t = Date.now();
        for (let i = 1; i <= 5; i++) await touch.at(t + i * 16, 'touchMove', [a.x + 16 * i, a.y + 8 * i]);
        await touch.at(t + 90, 'touchEnd');
        const { a: way } = await sent('dash');
        ok(Math.abs(way - Math.atan2(8, 16)) < 0.1, 'the flick went ' + way);
        line = [700, 420, 700 + Math.cos(way) * z.dash, 420 + Math.sin(way) * z.dash];
      }
      ink = [...ink, ['o', 0, 0, 700, 420], ['d', 0, 0, ...line]];
      await looks(line, 'the dash');
      // ---- a shot
      const m = line.slice(-2),
        shotLine = [...m, m[0] + z.r * 3, m[1] + z.r * 1.2, m[0] + z.r * 5, m[1] + z.r * 2.4];
      ink = [...ink, ['s', 0, ...shotLine]];
      await looks(shotLine.slice(2), 'the shot');
      // ---- the same after a reload, and with the phone turned
      await page.reload();
      await looks(line, 'the dash after a reload');
      await looks(shotLine.slice(2), 'the shot after a reload');
      await page.setViewportSize({ width: viewport.height, height: viewport.width });
      await sleep(400);
      await looks(line, 'the dash after turning the phone');
      // Half a screen, as next to the TV's page
      await page.setViewportSize({ width: viewport.width, height: 420 });
      await sleep(400);
      await looks(line, 'the dash in half a screen');
      if (dpr === 2.6 && size === 'large') await shot(page, 'paper-view-' + (draw ? 'draw' : 'flick'));
      // ---- coffee is a picture of its own
      ink = [...ink, ['t', 0, 0, ['c', m[0] + z.r * 4, m[1], z.r * 1.5, 1]]];
      a = await turn();
      const brown = await page.evaluate(
        ([X, Y]) => {
          const cv = document.querySelector('.paper'),
            r = cv.getBoundingClientRect(),
            s = cv.width / r.width;
          return [...cv.getContext('2d').getImageData((X - r.left) * s, (Y - r.top) * s, 1, 1).data];
        },
        [a.x + z.r * 4 * a.k, a.y - z.r * 0.6 * a.k]
      );
      ok(brown[0] < 215 && brown[2] < 150, 'no coffee where it is: ' + brown);
      await page.context().close();
    }
    // Each takes some seconds, so not everything with everything
    const small = { width: 320, height: 568 },
      { viewport } = PHONE;
    for (const draw of [true, false]) {
      await check('large', draw, true, 1, viewport);
      await check('large', draw, true, 2.6, viewport);
      await check('large', draw, false, 3, viewport);
      await check('large', draw, true, 2, small);
      await check('medium', draw, true, 3.75, { width: 384, height: 700 });
      await check('medium', draw, false, 3, { width: 412, height: 420 });
      await check('small', draw, true, 3, viewport);
    }
    assert.deepEqual(errors, []);
    assert(!wrong.length, wrong.length + ' wrong:\n' + wrong.join('\n'));
  },
  { secs: 240 }
);
