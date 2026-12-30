// The drawing pad with a start on it, and turning the page, with real touches. Then the TV's cards for two and for twelve people, from
// made-up data: they stay on the TV, all leave it at the bottom, and the picture ends the way the artist left it.
const { assert, browserTest, shot, sleep } = require('./helpers'),
  STARTS = require('../games/scribble-starts');
const COLORS = ['#e6194b', '#2f7fff', '#14a44d', '#f58231', '#9b30d9', '#00a5a5'],
  who = i => ({ name: 'Person ' + i, color: COLORS[i % 6], icon: ['cat', 'ghost', 'owl', 'robot'][i % 4] }),
  START = [{ c: 0, p: [100, 100, 100, 600] }];
const fake = () => {
  window.sent = [];
  window.WebSocket = function () {
    window.sock = this;
    this.readyState = 1;
    this.send = m => window.sent.push(JSON.parse(m));
    this.close = () => {};
  };
  window.show = v => {
    const m = { t: 'view', ver: 1, uid: 'g', lang: 'en', deadline: Date.now() + 9e4, now: Date.now(), v };
    window.sock.onmessage({ data: JSON.stringify(m) });
  };
};
browserTest(
  async ({ server, tv, phone: p }) => {
    for (const page of [tv, p]) {
      await page.addInitScript(fake);
      await page.goto(server.url + (page === tv ? '/tv' : '/'));
    }
    // ---- the pad
    const me = who(1),
      view = { me, title: 'Go', draw: { key: 'scr m1', start: { drawing: START }, turns: true, save: 1 } },
      acts = () => p.evaluate(() => window.sent.filter(m => m.t === 'act').map(m => m.a)),
      // Is there something of the start at this place?
      purple = (x, y) =>
        p.evaluate(
          ([x, y]) => {
            const [r, g, b] = document
              .querySelector('.pad')
              .getContext('2d')
              .getImageData(x * 0.8, y * 0.8, 1, 1).data;
            return r === 0x9b && g === 0x30 && b === 0xd9;
          },
          [x, y]
        ),
      line = async (...at) => {
        const box = await p.locator('.pad').boundingBox(),
          on = ([x, y]) => [box.x + (x / 1000) * box.width, box.y + (y / 1000) * box.height];
        await p.mouse.move(...on(at[0]));
        await p.mouse.down();
        await p.mouse.move(...on(at[1]), { steps: 5 });
        await p.mouse.up();
      };
    await p.evaluate(v => window.show(v), view);
    await sleep(900);
    assert(await purple(100, 300), 'the start is there');
    await line([50, 300], [400, 300]);
    assert(await purple(100, 300), 'and can’t be drawn away');
    await p.click('text=Turn');
    await sleep(600);
    assert((await purple(700, 100)) && !(await purple(100, 300)), 'it turned to the right, with the page');
    await p.waitForFunction(() => window.sent.some(m => m.a && m.a.part));
    await p.reload();
    await p.evaluate(v => window.show(v), view);
    await sleep(300);
    assert(await purple(700, 100), 'still turned after a reload');
    await p.click('text=Undo');
    await p.click('text=Undo');
    assert(await purple(700, 100), 'the start can’t be undone');
    await line([200, 500], [200, 900]);
    await p.click('text=Turn');
    await p.click('text=Turn');
    await p.click('text=Done!');
    const done = (await acts()).at(-1),
      near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 8);
    assert.equal(done.turn, 3);
    assert(!done.part && done.drawing.length === 1);
    assert(
      near([...done.drawing[0].p.slice(0, 2), ...done.drawing[0].p.slice(-2)], [800, 500, 800, 100]),
      'turned too'
    );
    // ---- picking, and a heart
    const list = STARTS.slice(0, 12).map((drawing, i) => ({ i, start: { drawing }, off: i === 0 }));
    await p.evaluate(v => window.show(v), { me, title: 'Pick one!', pictures: { k: 4, list } });
    await shot(p, 'scribble-pick');
    await p.click('.pictures button >> nth=2');
    assert.deepEqual((await acts()).at(-1), { take: 2, k: 4 });
    await p.evaluate(v => window.show(v), { me, title: 'x', heart: { k: 1, on: false } });
    await p.click('.bigheart');
    assert.deepEqual((await acts()).at(-1), { heart: 1 });
    assert(await p.isDisabled('.bigheart'));

    // ---- the cards
    for (const n of [1, 2, 4, 12]) {
      const deal = step => ({
        kicker: 'Round 1 of 4',
        title: 'What could these become?',
        deal: {
          key: 'k' + n,
          step,
          cards: Array.from({ length: n }, (_, i) => ({ start: { drawing: STARTS[i] }, who: who(i), to: null })),
        },
      });
      await tv.evaluate(v => window.show(v), deal(0));
      await sleep(500);
      await shot(tv, 'scribble-cards-' + n);
      const state = () =>
        tv.evaluate(() => {
          const c = document.querySelector('.cardtable'),
            d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let ink = 0,
            edge = 0;
          for (let i = 3; i < d.length; i += 4)
            if (d[i]) {
              ink++;
              const x = ((i - 3) / 4) % c.width;
              if (x < 2 || x > c.width - 3) edge++;
            }
          return { ink, edge, tables: document.querySelectorAll('.cardtable').length };
        });
      const before = await state();
      assert(before.ink > 60000 && !before.edge && before.tables === 1, JSON.stringify(before));
      await tv.evaluate(v => {
        window.frames = 0;
        window.show(v);
        (function f() {
          window.frames++;
          requestAnimationFrame(f);
        })();
      }, deal(2));
      await sleep(1800);
      await shot(tv, 'scribble-shuffle-' + n);
      await sleep((4.1 + 0.22 * n) * 1000 - 1800); // what games/scribble.js gives it
      assert.equal((await state()).ink, 0, 'cards are still there, with ' + n);
    }
    // One goes to somebody, the others stay; after a reload it's gone at once.
    const picking = {
      title: 'x',
      deal: {
        key: 'q',
        step: 1,
        cards: [0, 1, 2].map(i => ({ start: { drawing: STARTS[i] }, to: i ? null : who(1) })),
      },
    };
    await tv.evaluate(v => window.show(v), picking);
    await sleep(300);
    await tv.evaluate(v => window.show(v), {
      ...picking,
      deal: { ...picking.deal, cards: picking.deal.cards.map((c, i) => ({ ...c, to: i < 2 ? who(i) : null })) },
    });
    await sleep(1700);
    // ---- the finished drawing: turned, and hearts that don't start it again
    const art = {
      drawing: [{ c: 1, p: [500, 500, 600, 600] }],
      turn: 1,
      secs: 0.3,
      start: { drawing: START },
      who: who(2),
    };
    await tv.evaluate(v => window.show(v), { title: 'Person 2 made this', art, hearts: [] });
    assert.equal(await tv.evaluate(() => document.querySelectorAll('.cardtable').length), 0);
    await sleep(2800);
    const pixel = (x, y) =>
      tv.evaluate(
        ([x, y]) => [...document.querySelector('.half canvas').getContext('2d').getImageData(x, y, 1, 1).data].join(),
        [x * 0.8, y * 0.8]
      );
    assert.equal(await pixel(700, 100), '155,48,217,255');
    await tv.evaluate(v => window.show(v), {
      title: 'Person 2 made this',
      art,
      hearts: Array.from({ length: 11 }, (_, i) => who(i)),
    });
    assert.equal(await tv.evaluate(() => document.querySelectorAll('.fan').length), 11);
    assert.equal(await pixel(700, 100), '155,48,217,255', 'it began again');
    await sleep(500);
    await shot(tv, 'scribble-hearts');
  },
  { secs: 90 }
);
