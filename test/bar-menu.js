// The menu under your name in the bar at the bottom: what's in it, how it opens and closes, and what the bar does for the keyboard,
// sheets and pop-up messages.
const { assert, browserTest, join, menu, PHONE, sleep, spills, toucher, until } = require('./helpers');
browserTest(
  async ({ phone: p, bot, state, open, code }) => {
    await join(p, 'Mom');
    const zoe = bot('Zoe'),
      touch = await toucher(p),
      isOpen = () => p.evaluate(() => !!document.querySelector('.menu')),
      items = () => p.locator('.menu button').evaluateAll(l => l.map(b => b.firstChild.nodeValue)),
      focused = () => p.evaluate(() => document.activeElement.id || document.activeElement.firstChild.nodeValue),
      box = q => p.evaluate(q => document.querySelector(q).getBoundingClientRect().toJSON(), q);
    await until(() => zoe.view, 'Zoe');

    // ---- what's in it, and where
    assert.equal(await p.getAttribute('#me', 'aria-expanded'), 'false');
    await p.tap('#me');
    assert.deepEqual(await items(), [
      'Change my name, icon or color',
      'Where I’m from',
      'Sit out',
      'Child lock',
      'History',
      'Settings',
      'Leave this room',
    ]);
    assert(!(await p.isVisible('.sheet')), 'a sheet as well');
    assert.equal(await p.getAttribute('#me', 'aria-expanded'), 'true');
    assert.equal(await p.getAttribute('#me', 'aria-label'), 'Mom: your menu');
    assert.deepEqual(
      await p.evaluate(() => [
        document.querySelectorAll('[role=menu][aria-label] > [role=menuitem]').length,
        !!document.querySelector('hr + [role=menuitem]:last-child'),
      ]),
      [7, true]
    );
    assert.deepEqual(await spills(p), []);
    const list = await box('.menu'),
      bar = await box('#bar');
    assert(list.bottom <= bar.top && list.top >= 0 && list.left >= 0, JSON.stringify([list, bar]));
    assert.equal(bar.bottom, 664, 'the bar isn’t at the bottom');
    for (const h of await p.locator('.menu button').evaluateAll(l => l.map(b => b.offsetHeight))) assert(h >= 44, h);

    // ---- closing it. The tap does nothing else: "Choose a game" is right there.
    const go = await box('#main button');
    await p.touchscreen.tap(go.right - 20, go.top + 20);
    assert(!(await isOpen()), 'a tap next to it');
    await sleep(300);
    assert.equal(state().screen, 'lobby', 'the tap went through');
    await p.tap('#me');
    const me = await box('#me');
    await p.touchscreen.tap(me.left + 20, me.top + 20);
    assert(!(await isOpen()), 'your name again');

    // ---- with a keyboard
    await p.focus('#me');
    await p.keyboard.press('Enter');
    assert.equal(await focused(), 'Change my name, icon or color');
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('ArrowDown');
    assert.equal(await focused(), 'Sit out');
    await p.keyboard.press('End');
    assert.equal(await focused(), 'Leave this room');
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('ArrowUp');
    await p.keyboard.press('ArrowUp');
    assert.equal(await focused(), 'Settings');
    await p.keyboard.press('Enter');
    assert(!(await isOpen()) && (await p.isVisible('[aria-label="Settings"]')));
    await p.keyboard.press('Escape');
    assert.equal(await focused(), 'me', 'back where you were, after a sheet');
    for (const key of ['Escape', 'Tab']) {
      await p.keyboard.press('Enter');
      assert(await isOpen());
      await p.keyboard.press(key);
      assert.deepEqual([await isOpen(), await focused()], [false, 'me'], key);
    }

    // ---- what each of them does
    for (const [item, title] of [
      ['Change my name, icon or color', 'You'],
      ['Where I’m from', 'Where I’m from'],
      ['Child lock', 'Child lock'],
      ['History', 'History'],
      ['Settings', 'Settings'],
      ['Leave this room', 'Leave this room?'],
    ]) {
      await menu(p, item);
      assert.equal(await p.textContent('.sheet h1'), title);
      if (title === 'You')
        for (const gone of ['Leave this room', 'Where I’m from'])
          assert.equal(await p.locator('.sheet >> text=' + gone).count(), 0, gone + ' is still on the name sheet');
      await p.tap('.sheet > button:last-child');
    }
    assert.equal(state().players.length, 2);
    await menu(p, 'Sit out');
    await until(() => state().players[0].sit, 'sitting out');
    await p.waitForFunction(() => menuItems[2].label === 'Jump back in');
    await menu(p, 'Jump back in');
    await until(() => !state().players[0].sit, 'coming back');
    assert.equal(await p.locator('#ctl button').count(), 0, 'buttons at the end that are in the menu now');

    // ---- it closes when it offers something else, and the tap that was coming doesn't land
    await p.tap('#me');
    const sit = await box('.menu button:nth-child(3)');
    zoe.say({ t: 'profile', name: 'Zoey' });
    await sleep(300);
    assert(await isOpen(), 'closed for nothing');
    await p.evaluate(() => net.send({ t: 'start', game: 'maze' }));
    await p.waitForFunction(() => !document.querySelector('.menu'));
    await p.touchscreen.tap(sit.left + 20, sit.top + 20);
    assert(!(await p.isVisible('.sheet')), 'that tap was for Sit out');
    await sleep(500);
    assert.deepEqual(await p.locator('#ctl button').allTextContents(), ['Pause', 'Skip ahead', 'End game']);
    await p.tap('#me');
    assert.equal((await items())[2], 'Leave game');
    await p.tap('.menu >> text=Leave game');
    assert.equal(await p.textContent('.sheet h1'), 'Leave this game?');
    // The question goes away with the game.
    await p.evaluate(() => net.send({ t: 'menu' }));
    await p.waitForSelector('.sheet', { state: 'detached' });

    // ---- swiping on it, or next to it, leaves the page alone, also when it's taller than the screen
    await p.waitForSelector('.gcard');
    const at = () => p.evaluate(() => [Math.round(scrollY), document.querySelector('.menu').scrollTop]),
      swipe = async (x, from, to) => {
        await touch('touchStart', [x, from]);
        for (let i = 1; i <= 8; i++) {
          await touch('touchMove', [x, from + ((to - from) * i) / 8]);
          await sleep(16);
        }
        await touch('touchEnd');
        await sleep(400);
      };
    await p.evaluate(() => scrollTo(0, 150));
    await p.tap('#me');
    for (const [x, from, to] of [
      [100, 500, 330],
      [100, 330, 500],
      [350, 500, 200],
      [350, 200, 500],
    ]) {
      await swipe(x, from, to);
      assert.deepEqual(await at(), [150, 0], 'a swipe on the menu at ' + x);
    }
    await p.setViewportSize({ width: 568, height: 320 });
    await sleep(200);
    assert((await box('.menu')).top >= 0, 'off the screen');
    const was = (await at())[0];
    await swipe(100, 220, 60);
    const [page, scrolled] = await at();
    assert(scrolled > 5 && page === was, 'it can’t be scrolled: ' + [was, page, scrolled]);
    await swipe(100, 220, 60);
    assert.equal((await at())[0], was, 'at its end the page moved');
    const last = await box('.menu button:last-child');
    assert(last.bottom <= (await box('#bar')).top, 'Leave this room can’t be reached');
    await p.keyboard.press('Escape');
    await p.setViewportSize(PHONE.viewport);

    // ---- sheets and pop-up messages leave room for the bar
    await menu(p, 'Settings');
    for (const size of [{ width: 844, height: 390 }, PHONE.viewport]) {
      await p.setViewportSize(size);
      await sleep(100);
      assert(
        await p.evaluate(() => {
          $('modal').scrollTop = 200; // in the middle of a long one
          const r = $('bar').getBoundingClientRect();
          return [r.top + 2, r.bottom - 2].every(y => $('bar').contains(document.elementFromPoint(innerWidth / 2, y)));
        }),
        'a sheet covers the bar at ' + size.width
      );
    }
    await p.tap('#me');
    assert.deepEqual([await isOpen(), await p.isVisible('.sheet')], [false, false], 'your name, with a sheet open');
    await menu(p, 'Settings');
    await p.evaluate(() => ($('modal').scrollTop = 1e6));
    assert((await box('.sheet')).bottom <= (await box('#bar')).top, 'the bar is on the end of a sheet');
    await p.keyboard.press('Escape');
    await p.evaluate(() => toast('Hello'));
    assert((await box('#toast')).bottom < (await box('#bar')).top - 200, 'a message on the last buttons');

    // ---- the keyboard, for browsers that make the page shorter and for those that lay it over the page
    await p.evaluate(() =>
      draw({
        me,
        you: { from: null, sit: { label: 'Sit out' } },
        score: 0,
        horn: true,
        title: 'Make something up',
        input: { key: 'k', max: 80, placeholder: 'x' },
      })
    );
    const keyboard = {
      'a shorter page': up => p.setViewportSize({ width: 390, height: up ? 370 : 664 }),
      'over the page': up =>
        p.evaluate(up => {
          Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => (up ? 370 : innerHeight) });
          visualViewport.dispatchEvent(new Event('resize'));
        }, up),
    };
    for (const [how, press] of Object.entries(keyboard)) {
      await press(true);
      await sleep(100);
      assert(!(await p.evaluate(() => typing)), how + ': there’s no text box in use');
      await press(false);
      await sleep(100);
      await p.focus('textarea');
      assert.equal((await box('#bar')).bottom, 664, how + ': no keyboard yet');
      await press(true);
      await p.waitForFunction(() => typing);
      const now = { bar: await box('#bar'), text: await box('textarea'), send: await box('#main button') };
      assert.equal(now.bar.top, 0, how + ': the bar is at ' + now.bar.top);
      assert(now.text.top >= now.bar.bottom && now.send.bottom <= 370, how + ': ' + JSON.stringify(now));
      await p.evaluate(() => toast('Hello'));
      assert((await box('#toast')).top >= now.bar.bottom, how + ': a message on the bar');
      // The menu goes the other way then.
      await p.tap('#me');
      assert((await box('.menu')).top >= now.bar.bottom - 1, how + ': the menu is off the screen');
      assert(!(await p.evaluate(() => document.querySelector('textarea') === document.activeElement)));
      await p.keyboard.press('Escape');
      await press(false);
      await p.waitForFunction(() => !typing);
      assert.equal((await box('#bar')).bottom, 664, how + ': the bar didn’t come back');
      await p.focus('#me');
    }
  },
  { env: { BETS: '0' }, secs: 80 }
);
