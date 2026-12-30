// A new page that arrives while a finger or a mouse is on a button: the tap still counts, once, for the button that was pressed, whatever
// that place shows by then. With buttons of several games. And holding on, scrolling and joysticks don't hold up the page.
const { assert, browserTest, PHONE, sleep, toucher } = require('./helpers'),
  { playAll } = require('./pretend-room');
const ME = { name: 'Mom', color: '#e83e9c', icon: 'ghost' };

// ---- screens with buttons, from real games: [game, view, the next view that's different]
const found = {};
playAll(['Ann', 'Bob', 'Cy', 'Dee'], (game, crowd) =>
  crowd.forEach(c => {
    for (const m of c.got.splice(0)) {
      if (m.t !== 'view') continue;
      const v = m.v,
        was = c.was;
      c.was = c.game === game ? v : null;
      c.game = game;
      const tappable = x => (x.options || []).some(o => !o.mine) || (x.poker && (x.poker.turn || x.poker.stake));
      if (!was || !tappable(was) || JSON.stringify(was) === JSON.stringify(v)) continue;
      const list = (found[game] = found[game] || []);
      if (list.length < 4) list.push([was, v]);
    }
  })
);

browserTest(
  async ({ server, browser }) => {
    const p = await (await browser.newContext(PHONE)).newPage(),
      errors = [],
      wrong = []; // every tap that didn't do what it should
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => {
      window.sent = [];
      window.WebSocket = function () {
        window.sock = this;
        this.readyState = 1;
        this.close = () => {};
        this.send = x => window.sent.push(JSON.parse(x));
      };
      window.show = v =>
        window.sock.onmessage({
          data: JSON.stringify({
            t: 'view',
            ver: 1,
            uid: 'g',
            lang: 'en',
            deadline: Date.now() + 9e4,
            now: Date.now(),
            v,
          }),
        });
    });
    await p.goto(server.url);
    const touch = await toucher(p),
      cdp = await p.context().newCDPSession(p),
      show = v => p.evaluate(v => window.show(v), v),
      title = () => p.textContent('#main h1'),
      base = { me: ME, score: '5', title: 'Before' },
      after = { me: ME, score: '6', title: 'After' },
      options = (labels, q) => labels.map((label, pick) => ({ label, pick, q }));
    const fresh = async v => {
      await show({ me: ME, title: 'Nothing yet' });
      await show(v);
      await sleep(30);
      await p.evaluate(() => (window.sent.length = 0));
    };
    const middle = async selector => {
      const e = p.locator(selector).first();
      await e.scrollIntoViewIfNeeded();
      const b = await e.boundingBox();
      return [b.x + b.width / 2, b.y + b.height / 2];
    };
    let finger = 0; // when it was last used: for a second after it, the page takes a mouse for the finger's own events
    // Presses, does something, lets go. Returns what the phone sent.
    const press = {
      finger: async (at, meanwhile) => {
        await touch('touchStart', at);
        await meanwhile();
        await touch('touchEnd');
        finger = Date.now();
      },
      mouse: async (at, meanwhile) => {
        await sleep(Math.max(0, finger + 1100 - Date.now()));
        await p.mouse.move(...at);
        await p.mouse.down();
        await meanwhile();
        await p.mouse.up();
      },
    };
    const tap = async (how, selector, meanwhile) => {
      await press[how](await middle(selector), meanwhile);
      await sleep(60);
      return p.evaluate(() => window.sent.splice(0));
    };
    const check = (sent, want, what) => {
      if (JSON.stringify(sent) !== JSON.stringify(want))
        wrong.push(what + ': sent ' + JSON.stringify(sent) + ' instead of ' + JSON.stringify(want));
    };
    const RED = [{ t: 'act', a: { pick: 0, q: 1 } }],
      before = { ...base, options: options(['Red', 'Blue'], 1) };

    for (const how of ['finger', 'mouse'])
      for (const slow of [1, 6]) {
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
        for (const [what, v] of Object.entries({
          'the same buttons': { ...after, options: before.options },
          'other buttons in their place': { ...after, options: options(['Cat', 'Dog'], 2) },
          'buttons further down': { ...after, note: 'More to read. '.repeat(30), options: before.options },
          'no buttons': after,
        })) {
          await fresh(before);
          check(await tap(how, 'text=Red', () => show(v)), RED, how + ', ' + what + ', slower: ' + slow);
          assert.equal(await title(), 'After', 'the new page never came: ' + what);
        }
        // Two pages during one tap: the newest is what's shown.
        await fresh(before);
        const both = () => show({ ...after, title: 'Between' }).then(() => show(after));
        check(await tap(how, 'text=Red', both), RED, how + ', two new pages');
        assert.equal(await title(), 'After');
        // Below the page: the host's buttons are made anew with every view.
        const ctl = { ...base, ctl: [{ label: 'Pause', send: { t: 'pause' } }] };
        await fresh(ctl);
        check(
          await tap(how, '#ctl button', () => show({ ...ctl, score: '7' })),
          [{ t: 'pause' }],
          how + ', the host’s buttons'
        );
      }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });

    // ---- nothing waits when nobody is tapping
    await fresh(before);
    assert.equal(
      await p.evaluate(v => (window.show(v), document.querySelector('#main h1').textContent), after),
      'After'
    );
    // A finger that stays: the page goes on, and letting go doesn't press what's there now.
    for (const how of ['finger', 'mouse']) {
      await fresh(before);
      const sent = await tap(how, 'text=Red', async () => {
        await show({ ...after, options: options(['Cat', 'Dog'], 2) });
        if ((await title()) !== 'Before') wrong.push('drawn under the ' + how);
        await sleep(800);
        assert.equal(await title(), 'After', 'held up by a ' + how + ' that stays');
      });
      check(sent, [], 'letting go of a button that’s gone, ' + how);
      assert.deepEqual(
        await tap(how, 'text=Cat', async () => {}),
        [{ t: 'act', a: { pick: 0, q: 2 } }],
        'the tap after that'
      );
    }
    // Scrolling that starts on a button.
    const long = {
      ...base,
      options: options(
        Array.from({ length: 30 }, (_, i) => 'Number ' + i),
        1
      ),
    };
    await fresh(long);
    const [x, y] = await middle('text=Number 5');
    await touch('touchStart', [x, y]);
    await show({ ...long, title: 'After' });
    for (let i = 1; i < 8; i++) await touch('touchMove', [x, y - i * 20]);
    assert.equal(await title(), 'After', 'held up by scrolling');
    await sleep(100);
    await touch('touchEnd');
    await sleep(100);
    assert(await p.evaluate(() => scrollY > 50), 'it no longer scrolls');
    assert.deepEqual(await p.evaluate(() => window.sent), [], 'scrolling pressed something');
    await p.evaluate(() => scrollTo(0, 0));
    await sleep(400); // it glides on
    // That button is forgotten: a mouse right after it presses what it's on.
    await fresh(long);
    await touch('touchStart', [x, y]);
    for (let i = 1; i < 8; i++) await touch('touchMove', [x, y - i * 20]);
    await touch('touchEnd');
    await show({ ...after, options: options(['Cat'], 2) });
    await p.click('text=Cat');
    check(
      await p.evaluate(() => window.sent.splice(0)),
      [{ t: 'act', a: { pick: 0, q: 2 } }],
      'a click after scrolling'
    );
    // The click itself brings the new page, not some time after it.
    await fresh(before);
    await sleep(1100);
    const titleAfter = await p.evaluate(v => {
      const red = document.querySelector('.opt'),
        fire = type => red.dispatchEvent(new MouseEvent(type, { bubbles: true }));
      fire('mousedown');
      window.show(v);
      fire('mouseup');
      fire('click');
      return document.querySelector('#main h1').textContent;
    }, after);
    assert.equal(titleAfter, 'After');
    // What acts on touching has no click to wait for.
    await fresh({ ...base, tap: { color: '#e83e9c', icon: 'cat', picture: 'turn' } });
    await touch('touchStart', await middle('.tap'));
    await show(after);
    assert.equal(await title(), 'After', 'held up by the big button');
    await touch('touchEnd');

    // ---- Skip ahead twice in a row: what comes in between isn't skipped as well, until somebody can have seen it
    const skip = of => ({ ...base, ctl: [{ label: 'Skip ahead', send: { t: 'skip', of } }] }),
      skipNow = v => p.evaluate(v => (v && window.show(v), document.querySelector('#ctl button').click()), v);
    await fresh(skip('a'));
    await sleep(400);
    await skipNow();
    await skipNow(skip('b'));
    await skipNow({ ...skip('b'), score: '8' }); // the same one, drawn again
    check(await p.evaluate(() => window.sent.splice(0)), [{ t: 'skip', of: 'a' }], 'a double tap on Skip ahead');
    await sleep(400);
    await skipNow();
    check(await p.evaluate(() => window.sent.splice(0)), [{ t: 'skip', of: 'b' }], 'skipping the next one');

    // ---- real games: every tap is what the button sends when nothing happens around it
    const count = {},
      button = '#main button.opt:enabled, #main .pair button:last-child, #main [type=range] + button',
      cases = [];
    for (const [game, pairs] of Object.entries(found))
      for (const [v, then] of pairs) {
        await fresh(v);
        if (!(await p.locator(button).count())) continue;
        const want = await tap('finger', button, async () => {});
        if (want.length) cases.push({ game, v, then, want }); // otherwise it only changes something on the phone
      }
    for (const how of ['finger', 'mouse'])
      for (const { game, v, then, want } of cases) {
        await fresh(v);
        check(await tap(how, button, () => show(then)), want, game + ', "' + v.title + '", ' + how);
        count[game] = (count[game] || 0) + 1;
      }
    console.log('taps while the page changed:', JSON.stringify(count));
    assert(Object.keys(count).length >= 4, 'too few games to say anything');
    assert.deepEqual(errors, []);
    assert(!wrong.length, wrong.length + ' taps went wrong:\n' + wrong.join('\n'));
  },
  { secs: 200 }
);
