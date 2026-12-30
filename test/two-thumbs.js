// A joystick with a button beside it, with two real fingers: sliding from one box over the other, lifting in either order, a page that's
// drawn again under a thumb, a touch that's cancelled, a phone that's turned. Whatever happens, nothing stays pushed. And with a mouse.
// touch('touchEnd', [x, y, id]) lifts that finger, and without any it lifts them all.
const { assert, browserTest, shot, sleep, toucher } = require('./helpers');
const STICK = { color: '#e83e9c', travel: 60, hint: 'Drag anywhere here to roll', button: { label: 'DASH!' } },
  ME = { name: 'Mom', color: '#e83e9c', icon: 'ghost' },
  BASE = { me: ME, score: '1,250', horn: true, stick: STICK, press: { n: 0, secs: 2, off: false } },
  SMALL = [320, 568];
browserTest(
  async ({ server, browser }) => {
    const problems = [];
    async function open([width, height], touchy = true) {
      const context = await browser.newContext({
          viewport: { width, height },
          hasTouch: touchy,
          isMobile: touchy,
        }),
        p = await context.newPage();
      p.on('pageerror', e => problems.push(e.message));
      await p.addInitScript(() => {
        window.sent = [];
        window.felt = [];
        navigator.vibrate = ms => window.felt.push(ms);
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
      await p.evaluate(() => window.sock.onmessage({ data: '{"t":"me","room":"BCDF","me":{"id":"a","rev":1}}' }));
      p.show = more => p.evaluate(v => window.show(v), { ...BASE, ...more });
      p.push = () => p.evaluate(() => [stick.x, stick.y]);
      p.dashes = () => p.evaluate(() => sent.filter(m => m.t === 'j' && m.d).length);
      // What the server heard last
      p.heard = () =>
        p.evaluate(() => {
          const m = sent.filter(m => m.t === 'j' && !m.d).pop();
          return [m.x, m.y];
        });
      p.boxes = async () => [await p.locator('.stick').boundingBox(), await p.locator('.second').boundingBox()];
      p.has = name => p.evaluate(name => document.querySelector('.second').classList.contains(name), name);
      return p;
    }
    const phone = await open(SMALL),
      touch = await toucher(phone),
      middle = b => [b.x + b.width / 2, b.y + b.height / 2];
    let n = 0;
    // The server says it worked, long ago: the next press counts again.
    const fresh = async () => {
      await phone.show({ press: { n: ++n, secs: 0.001 } });
      await phone.waitForFunction(() => !document.querySelector('.second.waiting'));
      await phone.show({ press: { n, secs: 2 } });
    };
    await phone.show();

    // ---- two boxes that fill what there is
    let [a, b] = await phone.boxes();
    assert(a.x + a.width <= b.x && a.y === b.y && a.height === b.height, 'not side by side');
    assert(a.width >= 150 && b.width >= 110 && a.height > 360, 'small: ' + JSON.stringify([a, b]));
    let [x, y] = middle(a),
      [X, Y] = middle(b);

    // ---- a thumb on the joystick, sliding over the button and off the page
    await touch('touchStart', [x, y, 1]);
    await touch('touchMove', [x + 30, y, 1]);
    assert.deepEqual(await phone.push(), [0.5, 0]);
    for (const at of [b.x + 5, X, 318]) await touch('touchMove', [at, Y, 1]);
    assert.deepEqual(await phone.push(), [1, 0], 'let go over the button');
    await touch('touchMove', [X, 2, 1]);
    assert((await phone.push())[1] < -0.7, 'let go above the box');
    assert.equal(await phone.dashes(), 0, 'sliding over the button pressed it');
    // The center is still where the thumb came down.
    await touch('touchMove', [x, y + 60, 1]);
    assert.deepEqual(await phone.push(), [0, 1]);

    // ---- the other thumb, at once and again and again, while the first one steers
    for (let i = 1; i <= 4; i++) {
      await touch('touchStart', [x, y + 60, 1], [X, Y, 2]);
      assert.equal(await phone.dashes(), i, 'not on touching');
      await touch('touchMove', [x - 60, y, 1], [X - 4, Y, 2]);
      assert.deepEqual(await phone.push(), [-1, 0], 'no steering with the button down');
      await touch('touchEnd', [X - 4, Y, 2]);
      assert.deepEqual(await phone.push(), [-1, 0], 'lifting the button’s thumb let go of the joystick');
    }

    // ---- the joystick's thumb lifts first, comes back, and then the button's
    await touch('touchStart', [x - 60, y, 1], [X, Y, 2]);
    await touch('touchEnd', [x - 60, y, 1]);
    assert.deepEqual(await phone.push(), [0, 0]);
    assert.deepEqual(await phone.heard(), [0, 0]);
    // The button's thumb slides over the joystick: nothing.
    await touch('touchMove', [x + 20, y, 2]);
    assert.deepEqual(await phone.push(), [0, 0], 'the button’s thumb steers');
    await touch('touchStart', [x + 20, y, 2], [x, y + 40, 3]);
    await touch('touchMove', [x + 20, y, 2], [x, y + 100, 3]);
    assert.deepEqual(await phone.push(), [0, 1], 'a thumb that came back');
    await touch('touchEnd', [x + 20, y, 2]);
    assert.deepEqual(await phone.push(), [0, 1]);
    // A third finger on the joystick changes nothing.
    await touch('touchStart', [x, y + 100, 3], [x - 40, y, 4]);
    await touch('touchMove', [x, y + 100, 3], [x - 40, y - 60, 4]);
    assert.deepEqual(await phone.push(), [0, 1], 'another finger took over');
    await touch('touchEnd');
    assert.deepEqual(await phone.push(), [0, 0]);
    assert.equal(await phone.dashes(), 5);

    // ---- cancelled, both at once
    await touch('touchStart', [x, y, 1]);
    await touch('touchMove', [x + 60, y, 1]);
    await touch('touchStart', [x + 60, y, 1], [X, Y, 2]);
    await touch('touchCancel');
    assert.deepEqual([await phone.push(), await phone.heard()], [[0, 0], [0, 0]], 'stuck after a cancelled touch'); // prettier-ignore
    await sleep(200);
    assert(!(await phone.has('down')), 'the button stays down');

    // ---- something in front of the page, such as a call: no more pushing, and the thumb goes on if it's still there
    await touch('touchStart', [x, y, 1]);
    await touch('touchMove', [x + 60, y, 1]);
    await phone.evaluate(() => window.dispatchEvent(new Event('blur')));
    assert.deepEqual(await phone.heard(), [0, 0], 'pushing during a call');
    await touch('touchMove', [x, y - 60, 1]);
    assert.deepEqual(await phone.push(), [0, -1]);

    // ---- the page is drawn again under both thumbs
    await touch('touchStart', [x, y - 60, 1], [X, Y, 2]);
    const before = await phone.dashes();
    await phone.evaluate(() => (window.was = document.querySelector('.stick')));
    await phone.show({ press: { n, secs: 2 }, news: 'Something happened' });
    assert(!(await phone.evaluate(() => document.contains(window.was))), 'it wasn’t drawn again');
    await sleep(100);
    assert.deepEqual(await phone.heard(), [0, 0]);
    await touch('touchMove', [x + 60, y, 1], [X, Y, 2]);
    assert.deepEqual(await phone.push(), [1, 0], 'the thumb no longer steers');
    assert.equal(await phone.dashes(), before);
    await touch('touchEnd', [x + 60, y, 1]);
    assert.deepEqual([await phone.push(), await phone.heard()], [[0, 0], [0, 0]], 'stuck after the page was drawn again'); // prettier-ignore
    await touch('touchEnd');
    // Lifted while there was no joystick: the next one is as good as new.
    await touch('touchStart', [x, y, 1]);
    await touch('touchMove', [x + 60, y, 1]);
    await phone.show({ stick: null, title: 'SPLAT!' });
    await touch('touchEnd');
    await phone.show();
    assert.deepEqual(await phone.push(), [0, 0]);
    await touch('touchStart', [x, y, 1]);
    await touch('touchMove', [x, y + 60, 1]);
    assert.deepEqual(await phone.push(), [0, 1]);
    // Even when the page never hears that a thumb was lifted
    await phone.evaluate(() => {
      window.addEventListener('pointerup', e => window.deaf && e.stopImmediatePropagation(), true);
      document.addEventListener('touchend', e => window.deaf && e.stopImmediatePropagation(), true);
    });
    await phone.evaluate(() => (thumb = { id: 999, o: [0, 0], sure: true })); // one that's long gone
    await touch('touchEnd');
    await touch('touchStart', [x, y, 1]);
    await touch('touchMove', [x - 60, y, 1]);
    assert.deepEqual(await phone.push(), [-1, 0], 'a thumb that’s gone keeps the joystick');
    await touch('touchEnd');

    // ---- waiting and ready. Every number is the server's: n is how often it worked.
    await fresh();
    await phone.evaluate(() => (window.felt.length = 0));
    await touch('touchStart', [X, Y, 1]);
    await touch('touchEnd');
    assert(await phone.has('waiting'), 'the phone doesn’t show it at once');
    const color = () => phone.evaluate(() => getComputedStyle(document.querySelector('.second')).backgroundColor),
      dark = await color();
    await phone.show({ press: { n: ++n, secs: 0.8 } }); // turbo
    await touch('touchStart', [X, Y, 1]); // too soon: it's sent, as the server decides, but nothing says it worked
    await touch('touchEnd');
    assert.deepEqual(await phone.evaluate(() => window.felt), [25]);
    await phone.waitForFunction(() => !document.querySelector('.second.waiting'), null, { timeout: 1500 });
    assert.deepEqual(await phone.evaluate(() => window.felt), [25, 12], 'no buzz when it’s ready');
    await sleep(400);
    assert.notEqual(await color(), dark, 'looks the same');
    // It hadn't worked: ready again after a second, not after two.
    await phone.show({ press: { n, secs: 2 } });
    await touch('touchStart', [X, Y, 1]);
    await touch('touchEnd');
    const from = Date.now();
    await phone.waitForFunction(() => !document.querySelector('.second.waiting'), null, { timeout: 3000 });
    assert(Date.now() - from < 1700, 'waits for a dash that never was');
    // Not yet: 3-2-1
    await phone.show({ press: { n: 0, secs: 2, off: true } });
    await touch('touchStart', [X, Y, 1]);
    await touch('touchEnd');
    assert((await phone.has('off')) && !(await phone.has('waiting')));
    await phone.show();
    assert(!(await phone.has('off')));

    // ---- turned on its side with the thumb down: it starts from where it is
    await touch('touchStart', [x, y, 1]);
    await touch('touchMove', [x + 60, y, 1]);
    await phone.setViewportSize({ width: 568, height: 320 });
    await phone.waitForFunction(() => stick.x === 0);
    await touch('touchMove', [150, 200, 1]);
    assert.deepEqual(await phone.push(), [0, 0]);
    await touch('touchMove', [210, 200, 1]);
    assert.deepEqual(await phone.push(), [1, 0]);
    await touch('touchEnd');
    [a, b] = await phone.boxes();
    assert(a.x < 20 && b.x + b.width > 548, 'not at the ends of the phone: ' + JSON.stringify([a, b]));
    assert(a.height >= 180, 'low: ' + a.height);
    await shot(phone, 'two-thumbs-side');
    await phone.setViewportSize({ width: SMALL[0], height: SMALL[1] });

    // ---- left-handed: a switch for this phone
    await phone.show({
      you: { from: 'Canada', sit: { label: 'Leave game', send: { t: 'sit' } } },
      settings: { mine: [], room: null },
    });
    await phone.tap('#me');
    await phone.tap('#menu >> text=Settings');
    const name = '.switch:has-text("Joystick on the right")';
    if (!(await phone.isVisible(name))) await phone.tap('.sheet >> text=This phone');
    await phone.tap(name);
    assert.equal(await phone.getAttribute(name, 'aria-checked'), 'true');
    [a, b] = await phone.boxes();
    assert(b.x + b.width <= a.x, 'not swapped');
    await phone.reload();
    await phone.show();
    [a, b] = await phone.boxes();
    assert(b.x + b.width <= a.x, 'forgotten');
    [x, y] = middle(a);
    [X, Y] = middle(b);
    await touch('touchStart', [x, y, 1]);
    await touch('touchMove', [X, y, 1]);
    assert.deepEqual([await phone.push(), await phone.dashes()], [[-1, 0], 0]);
    await touch('touchStart', [X, y, 1], [X, Y - 60, 2]);
    assert.equal(await phone.dashes(), 1);
    await touch('touchEnd');

    // ---- the same switch below the boxes, with a thumb down on the joystick: that one goes on steering
    const swap = '.swap',
      on = () => phone.evaluate(() => [leftHanded(), store('lefty') === '1']);
    await phone.show({ shop: [{ id: 'x', label: 'Edge', cost: '100', bad: true, who: [] }] });
    let s = await phone.locator(swap).boundingBox();
    const shop = await phone.locator('#shop button').boundingBox();
    [a] = await phone.boxes();
    assert(s.y >= a.y + a.height + 8 && s.y + s.height <= shop.y, 'not between the boxes and the shop');
    assert(a.height >= 260, 'low: ' + a.height);
    let at = [...middle(s), 2];
    await touch('touchStart', [x, y, 1]);
    await touch('touchMove', [x + 60, y, 1]);
    const n0 = await phone.dashes();
    await touch('touchStart', [x + 60, y, 1], at);
    await touch('touchEnd', at);
    assert.deepEqual(await on(), [false, false], 'didn’t swap with a thumb down');
    [a, b] = await phone.boxes();
    assert(a.x + a.width <= b.x, 'the boxes didn’t');
    assert.deepEqual(await phone.push(), [1, 0], 'let go by swapping');
    await touch('touchMove', [x, y + 60, 1]);
    assert.deepEqual([await phone.push(), await phone.dashes()], [[0, 1], n0]);
    await touch('touchEnd');
    assert.deepEqual([await phone.push(), await phone.heard()], [[0, 0], [0, 0]], 'stuck after swapping'); // prettier-ignore
    // The button's thumb down, and on with the game on the new sides
    [x, y] = middle(a);
    [X, Y] = middle(b);
    await touch('touchStart', [X, Y, 1]);
    await touch('touchStart', [X, Y, 1], at);
    await touch('touchEnd', at);
    await touch('touchStart', [X, Y, 1], at);
    await touch('touchEnd', at);
    await touch('touchEnd');
    assert.deepEqual([await on(), await phone.dashes()], [[false, false], n0 + 1]);
    await touch('touchStart', [x, y, 1]);
    await touch('touchMove', [x - 60, y, 1]);
    assert.deepEqual(await phone.push(), [-1, 0]);
    // A playing thumb that slides over it, and one that slides off it, change nothing.
    await touch('touchMove', [at[0], at[1], 1]);
    await touch('touchEnd');
    await touch('touchStart', at);
    await touch('touchMove', [at[0], at[1] - 80, 2]);
    await touch('touchEnd');
    assert.deepEqual(await on(), [false, false]);
    // On its side there's no room for it, nor is it there for a small child.
    await phone.setViewportSize({ width: 568, height: 320 });
    await phone.waitForFunction(() => !document.querySelector('.swap').offsetHeight);
    await phone.setViewportSize({ width: SMALL[0], height: SMALL[1] });
    await phone.waitForFunction(() => document.querySelector('.swap').offsetHeight);
    const roomy = (await phone.boxes())[0].height;
    await phone.evaluate(() => {
      document.documentElement.classList.add('locked');
      refit();
    });
    assert(!(await phone.isVisible(swap)), 'with the child lock');
    assert((await phone.boxes())[0].height > roomy + 20, 'an empty place where it was');
    await phone.evaluate(() => {
      document.documentElement.classList.remove('locked');
      refit();
    });

    // ---- without a button the joystick has all of the width
    await phone.show({ stick: { ...STICK, button: undefined }, press: null });
    assert((await phone.locator('.stick').boundingBox()).width > 280);
    assert(!(await phone.$('.second')));

    // ---- a laptop: the mouse steers and the space bar is the button
    const laptop = await open([1024, 768], false);
    await laptop.show({ ctl: [{ label: 'Skip ahead', send: { t: 'skip' } }] });
    [a, b] = await laptop.boxes();
    assert(await laptop.isVisible('.second small'), 'nothing says that the space bar does it');
    await laptop.click('text=Skip ahead'); // it has the focus now
    [x, y] = middle(a);
    await laptop.mouse.move(x, y);
    await laptop.mouse.down();
    await laptop.mouse.move(x + 60, y);
    await laptop.keyboard.press(' ');
    await laptop.keyboard.press(' ');
    assert.deepEqual([await laptop.push(), await laptop.dashes()], [[1, 0], 2]);
    assert.equal(await laptop.evaluate(() => sent.filter(m => m.t === 'skip').length), 1, 'the space bar skipped');
    await laptop.mouse.up();
    await laptop.mouse.move(x, y);
    assert.deepEqual(await laptop.push(), [0, 0], 'steers without a button held');
    await laptop.mouse.click(...middle(b));
    assert.equal(await laptop.dashes(), 3, 'a click is one press');
    assert.deepEqual(problems, []);
  },
  { secs: 90 }
);
