// Full screen for real, over plain http as at home: the TV's button, a real TV's remote, and the switch on phones. Leaving,
// reloading, browsers that only have the old names or refuse, and iPhones, which have none of it.
const { assert, bringTo, browserTest, join, menu, PHONE, sleep, spills, toucher, TV } = require('./helpers');
const SAMSUNG =
    'Mozilla/5.0 (SMART-TV; LINUX; Tizen 3.0) AppleWebKit/538.1 (KHTML, like Gecko) Version/3.0 TV Safari/538.1',
  IPAD =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15';
const isFull = page => page.evaluate(() => !!(document.fullscreenElement || document.webkitFullscreenElement));
const becomes = async (page, want, what) => {
  for (let i = 0; i < 60; i++) {
    if ((await isFull(page)) === want) return sleep(150); // the resize comes a little later
    await sleep(50);
  }
  throw Error(what + ': full screen should be ' + want);
};
// As the browser itself sees the key: Playwright's own goes only to the page.
const escape = async page => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchKeyEvent', {
    type: 'rawKeyDown',
    key: 'Escape',
    windowsVirtualKeyCode: 27,
    nativeVirtualKeyCode: 9,
  });
};
const button = page => page.isVisible('#full');
// Only what's inside the full screen element shows, so it has to be the whole page.
const whole = page => page.evaluate(() => full.on() && document.fullscreenElement === document.documentElement);
// A browser that lacks things, from the first line of the page on.
const crippled = async (browser, port, options, where, init, arg) => {
  const page = await (await browser.newContext(options)).newPage();
  await page.addInitScript(init, arg);
  await page.goto('http://couchbox.test:' + port + where);
  await page.waitForFunction(() => window.full);
  return page;
};
const none = () => {
    delete Element.prototype.requestFullscreen;
    delete Element.prototype.webkitRequestFullscreen;
    delete Element.prototype.webkitRequestFullScreen;
    for (const k of ['fullscreenEnabled', 'webkitFullscreenEnabled']) delete Document.prototype[k];
  },
  oldNames = () => {
    delete Element.prototype.requestFullscreen;
    for (const k of ['fullscreenEnabled', 'fullscreenElement', 'exitFullscreen']) delete Document.prototype[k];
    window.asked = 0;
    const real = Element.prototype.webkitRequestFullscreen;
    Element.prototype.webkitRequestFullscreen = function () {
      window.asked++;
      real.call(this); // and like Chrome 47, no promise
    };
  };

browserTest(
  async ({ server, browser, phone: first, code }) => {
    const make = (options, where, init = () => {}) => crippled(browser, server.port, options, where, init);
    await first.close();
    // ---- a computer as the TV
    const tv = await make(TV, '/tv?c=' + code);
    await tv.waitForSelector('.qr');
    assert.equal(await tv.evaluate(() => isSecureContext), false, 'this should be plain http');
    assert(await button(tv), 'no button');
    assert.equal(await tv.getAttribute('#full', 'aria-label'), 'Full screen');
    assert(await tv.isVisible('#full svg'), 'no icon');
    await tv.mouse.click(400, 400);
    await tv.keyboard.press('Enter');
    await sleep(300);
    assert(!(await isFull(tv)), 'a click anywhere took over a computer');
    await tv.click('#full');
    await becomes(tv, true, 'the button');
    assert(await whole(tv), 'part of the page is missing');
    assert(!(await button(tv)), 'the button stays in the picture');
    await escape(tv);
    await becomes(tv, false, 'Escape');
    assert(await button(tv), 'no way back after Escape');
    await tv.mouse.click(400, 400);
    await sleep(300);
    assert(!(await isFull(tv)), 'nagging somebody who left');
    // a reload, as after an update: any click goes back
    await tv.click('#full');
    await becomes(tv, true, 'the button again');
    await tv.reload();
    await tv.waitForSelector('.qr');
    await becomes(tv, false, 'a reload');
    assert(await button(tv));
    await tv.mouse.click(400, 400);
    await becomes(tv, true, 'the first click after a reload');
    // a browser that says so while the page is going away
    await tv.evaluate(() => window.dispatchEvent(new Event('beforeunload')));
    await escape(tv);
    await becomes(tv, false, 'going away');
    await tv.reload();
    await tv.waitForSelector('.qr');
    await tv.mouse.click(400, 400);
    await becomes(tv, true, 'the reload took it for leaving');
    await tv.evaluate(() => document.exitFullscreen());
    await becomes(tv, false, 'leaving');
    await tv.reload();
    await tv.waitForSelector('.qr');
    await tv.mouse.click(400, 400);
    await sleep(300);
    assert(!(await isFull(tv)), 'a reload forgot that somebody left');
    // pictures and texts have the right size after going in and out, which only resizes the page
    await bringTo(tv, 'tv', ['pin']);
    for (const [what, v] of Object.entries({
      photo: { photo: '/nothing.jpg', title: 'Where is this?', note: 'Look closely' },
      map: { map: { id: 'none' }, title: 'Where is this?' },
      drawing: { drawing: [{ c: 1, p: [1, 1, 900, 900] }], title: 'What is this?' },
      arena: { arena: 'brawl', who: [] },
    })) {
      await tv.evaluate(v => {
        draw(v);
        fit();
      }, v);
      const look = () =>
        tv.evaluate(
          sel => {
            const p = document.querySelector(sel).getBoundingClientRect(),
              m = $('main').getBoundingClientRect();
            return [Math.round(p.height), Math.round(m.height), p.bottom > m.bottom + 1];
          },
          what === 'drawing' ? '.half canvas' : '.' + what
        );
      const before = await look();
      await tv.setViewportSize({ width: 1280, height: 720 });
      await sleep(150);
      const big = await look();
      await tv.setViewportSize(TV.viewport);
      await sleep(150);
      const after = await look();
      console.log(what, 'picture and room:', before.join(), '->', big.join(), '->', after.join());
      assert(big[1] > before[1] && !big[2] && !after[2], what + ' sticks out');
      if (what !== 'drawing') assert(big[0] === big[1], what + ' leaves room unused');
      assert.deepEqual(after, before, what);
    }
    // The button is in the bottom bar, clear of the address and code, and the top bar's texts are clear of each other.
    for (const [lang, left] of [
      ['en', 45],
      ['en', 'II'],
      ['tl', 45],
      ['tl', 'II'],
    ]) {
      const over = await tv.evaluate(
        ([lang, left]) => {
          setLang(lang);
          draw({
            title: 'x',
            kicker: 'Question 10 of 10',
            foot: { url: 'games.somewhere.example:8080', code: 'WMWM' },
          });
          relabel();
          net.left = () => left;
          showTime();
          $('quiet').style.display = 'block';
          const box = e => e.getBoundingClientRect(),
            hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom,
            full = box($('full')),
            bar = box($('foot'));
          return [
            ...[...$('foot').children].filter(e => hit(full, box(e))).map(e => e.textContent),
            full.top < bar.top - 1 || full.bottom > bar.bottom + 1 ? 'outside the bar' : '',
            hit(box($('quiet')), box($('timer'))) || hit(box($('quiet')), box($('kicker'))) ? 'the sound note' : '',
          ]
            .filter(Boolean)
            .join();
        },
        [lang, left]
      );
      assert.equal(over, '', lang + ' ' + left);
    }
    // fit() runs when it changes, even without a resize
    const fitted = await tv.evaluate(() => {
      let n = 0;
      const real = fit;
      fit = () => {
        n++;
        real();
      };
      document.dispatchEvent(new Event('fullscreenchange'));
      fit = real;
      return n;
    });
    assert.equal(fitted, 1, 'fit() did not run');

    // ---- a real TV, with only arrows and OK, and only the old names
    const samsung = await make({ ...TV, userAgent: SAMSUNG }, '/tv?c=' + code, oldNames);
    await samsung.waitForSelector('.qr');
    assert(await button(samsung));
    await samsung.keyboard.press('ArrowDown');
    await sleep(200);
    assert(!(await isFull(samsung)), 'an arrow is not OK');
    await samsung.keyboard.press('Enter');
    await becomes(samsung, true, 'the first OK');
    assert.equal(await samsung.evaluate(() => window.asked), 1, 'asked the old way, once');
    assert(!(await button(samsung)));
    await escape(samsung);
    await becomes(samsung, false, 'the back button');
    assert(await button(samsung), 'no button after leaving');
    await samsung.keyboard.press('Enter');
    await sleep(300);
    assert(!(await isFull(samsung)), 'OK drags somebody back who left');
    await samsung.focus('#full');
    await samsung.keyboard.press('Enter');
    await becomes(samsung, true, 'OK on the button');
    assert.equal(await samsung.evaluate(() => window.asked), 2);

    // ---- a phone
    const phone = await make(PHONE, '/?c=' + code);
    await join(phone, 'Mom');
    const toggle = () => phone.tap('.switch:has-text("Full screen")'),
      state = () => phone.getAttribute('.switch:has-text("Full screen")', 'aria-checked');
    await menu(phone, 'Settings');
    assert.equal(await state(), 'false');
    await toggle();
    await becomes(phone, true, 'the switch');
    assert.equal(await state(), 'true', 'the switch does not know');
    assert(await whole(phone), 'part of the page is missing');
    assert(await phone.isVisible('.sheet'), 'the sheet is gone');
    assert.deepEqual(await spills(phone), []);
    await toggle();
    await becomes(phone, false, 'switching it off');
    assert.equal(await state(), 'false');
    await toggle();
    await becomes(phone, true, 'on again');
    await escape(phone); // Android's back button does the same
    await becomes(phone, false, 'Escape');
    assert.equal(await state(), 'false', 'the switch does not know that somebody left');
    await toggle();
    await becomes(phone, true, 'on once more');
    await phone.reload();
    await phone.waitForSelector('#me:not(:empty)');
    await becomes(phone, false, 'a reload');
    await menu(phone, 'Settings');
    await becomes(phone, true, 'the first tap after a reload');
    assert.equal(await state(), 'true');
    await phone.tap('text=Close');
    // below the camera, and above where the phone's own swipe up starts
    const cdp = await phone.context().newCDPSession(phone);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', {
      insets: { top: 40, topMax: 40, bottom: 34, bottomMax: 34 },
    });
    const [top, below] = await phone.evaluate(() => [
      document.querySelector('h1').getBoundingClientRect().top,
      innerHeight - $('me').getBoundingClientRect().bottom,
    ]);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: {} });
    assert(top >= 40, 'the title is behind the camera: ' + top);
    assert(below >= 34, 'the name is where you swipe up: ' + below);
    // The controls in full screen, without a server: what they send, and that a drag doesn't end or start anything.
    await phone.evaluate(() => {
      window.out = [];
      net.send = m => window.out.push(m);
      window.show = v => {
        window.out = [];
        shown = '';
        draw({ me: { name: 'Mom', color: '#e6194b', icon: 'cat' }, score: 0, ...v });
      };
    });
    const touch = await toucher(phone);
    const drag = async (v, selector) => {
      await phone.evaluate(v => window.show(v), v);
      const b = await (await phone.$(selector)).boundingBox(),
        [x, y] = [b.x + b.width / 2, b.y + b.height / 3];
      await touch('touchStart', [x, y]);
      for (let i = 1; i < 9; i++) await touch('touchMove', [x, y + i * 10]); // down, which ends it on an iPad
      const during = await phone.evaluate(() => ({ out: window.out, down: stick && stick.y }));
      await touch('touchEnd');
      assert(await isFull(phone), selector + ' ended full screen');
      return during;
    };
    const pushed = await drag({ stick: { travel: 60, full: 1, color: '#e6194b' } }, '.stick');
    assert.equal(pushed.down, 1, 'the joystick');
    const swiped = await drag({ swipe: { color: '#e6194b' } }, '.swipe');
    assert.deepEqual(swiped.out, [{ t: 'j', x: 0, y: 1 }], 'swiping');
    const aim = await drag(
      { sling: { k: 1, hp: 9, color: '#e6194b', weapons: [{ id: 'rocket', name: 'Rocket' }] } },
      '.sling'
    );
    assert(aim.down < -0.5, 'the slingshot: ' + aim.down);
    await drag({ draw: { key: 'k' } }, 'canvas.pad');
    await sleep(500); // sooner, a pretend tap this close to a drag isn't a click
    await phone.tap('text=Done!');
    await sleep(100);
    const art = (await phone.evaluate(() => window.out))[0].a.drawing[0].p;
    assert(art.length > 8 && art[0] > 450 && art[0] < 550, 'drawing: ' + art);
    // typing: a tap on the text box is left alone, and the box is in the half of the page above the keyboard
    await phone.evaluate(() =>
      window.show({ title: 'A question that takes up two lines or so', input: { key: 'k', max: 80 } })
    );
    await phone.tap('textarea');
    await phone.keyboard.type('hello');
    assert.equal(await phone.inputValue('textarea'), 'hello');
    const low = await phone.evaluate(() => document.querySelector('textarea').getBoundingClientRect().bottom);
    assert(low < 664 * 0.55, 'the keyboard would cover the text box: ' + low);

    // ---- where it isn't possible
    const iphone = await make(PHONE, '/?c=' + code, none);
    await join(iphone, 'Ann');
    await menu(iphone, 'Settings');
    await iphone.waitForSelector('.sheet');
    assert.equal(await iphone.locator('.sheet >> text=Full screen').count(), 0, 'offered on an iPhone');
    const poor = await make(TV, '/tv?c=' + code, none);
    await poor.waitForSelector('.qr');
    await poor.mouse.click(400, 400);
    assert(!(await button(poor)), 'a button that does nothing');
    const ipad = { ...PHONE, viewport: { width: 820, height: 1180 }, userAgent: IPAD },
      asIpad = () => {
        Object.defineProperty(Navigator.prototype, 'platform', { get: () => 'MacIntel' });
        Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5 });
      };
    const pad = await make(ipad, '/?c=' + code, asIpad);
    assert.equal(await pad.evaluate(() => full.can()), false, 'swiping down would end it on an iPad');
    const padTv = await make(ipad, '/tv?c=' + code, asIpad);
    await padTv.waitForSelector('.qr');
    assert(await button(padTv), 'an iPad as the TV can have it');

    // ---- the browser says no: really, as nobody has touched this page for a while
    const no = await make(TV, '/tv?c=' + code);
    await no.evaluate(() => {
      setTimeout(full.toggle, 5500);
    });
    await sleep(6000); // without looking: that would count as touching it
    assert.equal(await no.textContent('#full'), 'Full screen doesn’t work here');
    assert(!(await isFull(no)));
    await no.waitForSelector('#full', { state: 'hidden', timeout: 6000 });
    const phoneNo = await make(PHONE, '/?c=' + code, () => {
      Element.prototype.requestFullscreen = () => Promise.reject(new TypeError('no'));
    });
    await join(phoneNo, 'Zoe');
    await menu(phoneNo, 'Settings');
    await phoneNo.tap('.switch:has-text("Full screen")');
    await phoneNo.waitForSelector('#toast:has-text("Full screen doesn’t work here")', { timeout: 3000 });
    assert.equal(await phoneNo.locator('.switch:has-text("Full screen")').count(), 0, 'still offered');
  },
  { args: ['--host-resolver-rules=MAP couchbox.test 127.0.0.1'] }
);
