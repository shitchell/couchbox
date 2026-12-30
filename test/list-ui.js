// Long lists by touch, by keyboard and for who can't see them: "Where I'm from", in the menu, in Settings and for the host. Measured, not looked at.
const { assert, browserTest, join, menu, PHONE, shot, spills, until } = require('./helpers');
browserTest(
  async ({ phone, open, state, code }) => {
    await join(phone, 'Mom');
    const kid = await open({ ...PHONE, viewport: { width: 320, height: 568 } }, '/?c=' + code),
      player = name => state().players.find(p => p.name === name),
      from = name => player(name).prefs.from.slice().sort().join(),
      rows = p => p.locator('.rows .tick span').allTextContents(),
      find = async (p, text) => {
        await p.fill('.find', text);
        return rows(p);
      },
      tick = (p, name) => p.tap('.rows .tick:has(span:text-is("' + name + '"))'),
      chosen = p => p.locator('.sheet .chosen').textContent();
    await join(kid, 'Kid');

    // ---- opening it. The browser says en-US, so that's our guess
    await menu(phone, 'Where I’m from');
    await phone.waitForSelector('.tick');
    const first = await phone.locator('.rows [role=group] >> nth=0').locator('.tick').allTextContents();
    assert.deepEqual(first.slice(0, 2), ['United StatesOur guess', 'Philippines']);
    const all = await rows(phone),
      rest = all.slice(first.length);
    assert(all.length > 200 && new Set(all).size === all.length, all.length + ' countries');
    assert.deepEqual(rest, [...rest].sort(new Intl.Collator('en').compare));
    assert.equal(await phone.locator('.tick input:checked').count(), 0, 'a guess isn’t a choice');
    assert.equal(await chosen(phone), 'United States (a guess)');
    await shot(phone, 'list');

    // Two quick taps, before the server has answered. Nothing moves, and both count.
    const at = () => phone.locator('.tick >> nth=1').boundingBox(),
      before = await at();
    await phone.evaluate(() => {
      var all = document.querySelectorAll('.tick input');
      all[1].click();
      all[0].click();
    });
    await until(() => from('Mom') === 'PH,US', 'both');
    assert.deepEqual(await at(), before);
    assert.equal(await phone.locator('.tick input:checked').count(), 2);
    assert.equal(await chosen(phone), 'United States, Philippines');

    // ---- searching: accents, other names, other languages, the best first
    for (const [text, ...want] of [
      ['cote divoire', 'Côte d’Ivoire'],
      ['TURKIYE', 'Türkiye'],
      ['turkey', 'Türkiye'],
      ['pilipinas', 'Philippines'],
      ['菲律', 'Philippines'],
      ['日', 'Japan'],
      ['hapon', 'Japan'],
      ['uk', 'United Kingdom'],
      ['u.s.', 'United States'],
      ['america', 'United States', 'American Samoa'],
      ['niger', 'Niger', 'Nigeria'],
      ['korea', 'North Korea', 'South Korea'],
      ['bosnia and'],
      ['  '],
    ]) {
      const found = await find(phone, text);
      if (!text.trim()) assert.equal(found.length, all.length);
      else if (want.length) assert.deepEqual(found.slice(0, want.length), want, text);
    }
    assert.deepEqual(await find(phone, 'xyzzy'), []);
    await phone.waitForSelector('.nothing:has-text("xyzzy")');
    await phone.tap('.wipe');
    assert.equal((await rows(phone)).length, all.length);
    await find(phone, 'norw');
    await tick(phone, 'Norway');
    await until(() => from('Mom') === 'NO,PH,US', 'a third one');
    await phone.tap('.sheet button:text-is("Done"):visible');
    await phone.waitForSelector('.sheet', { state: 'detached' });
    await phone.tap('#me');
    await phone.waitForSelector('.menu small:has-text("Norway")');
    await phone.keyboard.press('Escape');

    // ---- on the smallest phone, in Settings: closed it's one button, and nothing sticks out
    await menu(kid, 'Settings');
    const closed = kid.locator('.dropdown');
    assert.equal(await closed.getAttribute('aria-label'), 'Where I’m from: United States (a guess)');
    assert((await closed.boundingBox()).height < 80);
    await closed.tap();
    await kid.waitForSelector('.tick');
    assert.deepEqual(await spills(kid), []);
    const sizes = () =>
      kid.evaluate(() => {
        var box = q => document.querySelector(q).getBoundingClientRect(),
          rows = box('.rows'),
          one = box('.tick');
        return { row: one.height, tick: one.width, room: rows.height, ends: rows.bottom, page: document.querySelector('.sheet').getBoundingClientRect().bottom, bar: box('#bar').top, scrolls: $('modal').scrollHeight - $('modal').clientHeight }; // prettier-ignore
      });
    let s = await sizes();
    assert(s.row >= 48 && s.tick > 250 && s.room > 190 && s.page <= s.bar && s.scrolls <= 0, JSON.stringify(s));
    // On its side, and with the TV on top: two rows at least, and a way out
    for (const [width, height, tv] of [
      [568, 320],
      [664, 300],
      [667, 375],
      [320, 568, true],
      [375, 553, true],
    ]) {
      await kid.evaluate(on => tvOnTop(on), !!tv);
      await kid.setViewportSize({ width, height });
      await kid.waitForTimeout(150);
      s = await sizes();
      const at = [width, height, tv].join();
      assert(s.room >= 96 && s.scrolls <= 0 && s.ends <= s.page, at + ': ' + JSON.stringify(s));
      assert(await kid.isVisible('.sheet button:text-is("Done"):visible'), at);
      assert.deepEqual(await spills(kid), [], at);
    }
    await kid.evaluate(() => tvOnTop(false));
    await kid.setViewportSize({ width: 320, height: 568 });
    // Full screen on or off, or an answer that comes twice, doesn't lose the place
    const kept = await kid.evaluate(() => {
      var rows = document.querySelector('.rows');
      rows.scrollTop = 1500;
      full.told();
      gotValues({ of: 'mine.from', lang: lang, list: [] });
      return document.querySelector('.rows').scrollTop;
    });
    assert.equal(kept, 1500);
    // With the keyboard laid over the page there are still a few rows above it
    await kid.focus('.find');
    await kid.evaluate(() => {
      Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => 300 });
      visualViewport.dispatchEvent(new Event('resize'));
    });
    s = await sizes();
    assert(s.room >= 48 * 3 && s.ends <= 300, 'under the keyboard: ' + JSON.stringify(s));
    assert(await kid.isVisible('.enough'));
    await shot(kid, 'list-typing');
    await find(kid, 'canada');
    await tick(kid, 'Canada');
    await kid.evaluate(() => {
      delete visualViewport.height;
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await until(() => from('Kid') === 'CA', 'Canada');
    await kid.tap('.sheet button:text-is("Done"):visible');
    assert.equal(await kid.locator('.dropdown').textContent(), 'Canada');
    assert.equal(await kid.evaluate(() => document.activeElement.className), 'dropdown', 'back where you were');

    // ---- the host, for somebody else: it stays in step with what they choose themselves
    await menu(phone, 'Settings');
    const row = phone.locator('.rival button:has-text("Kid")');
    await row.scrollIntoViewIfNeeded();
    const scrolled = await phone.evaluate(() => $('modal').scrollTop);
    await row.tap();
    await phone.waitForSelector('.tick input:checked');
    assert.equal(await chosen(phone), 'Canada');
    await kid.evaluate(() => net.send({ t: 'prefer', id: 'from', value: ['CA', 'JP'] }));
    await phone.waitForSelector('.chosen:has-text("Japan")');
    await tick(phone, 'Philippines');
    await until(() => String(player('Kid').place) === 'CA,JP,PH', 'the host’s choice');
    await phone.tap('text=Back to automatic');
    await until(() => !player('Kid').place, 'the undo');
    await phone.waitForFunction(() => document.querySelectorAll('.tick input:checked').length === 2);
    assert.equal(await phone.locator('text=Back to automatic').count(), 0);
    await phone.tap('.sheet button:text-is("Done"):visible');
    assert.equal(await phone.evaluate(() => $('modal').scrollTop), scrolled, 'Settings jumped to the top');
    await phone.tap('text=Close');

    // ---- by keyboard only
    await menu(phone, 'Where I’m from');
    await phone.waitForSelector('.tick');
    await phone.keyboard.press('Tab');
    await phone.keyboard.type('swed');
    await phone.keyboard.press('Enter');
    await phone.keyboard.press('Space');
    await until(() => from('Mom') === 'NO,PH,SE,US', 'Sweden');
    await phone.keyboard.press('ArrowUp');
    assert.equal(await phone.evaluate(() => document.activeElement.className), 'find');
    await phone.keyboard.press('Escape');
    assert.equal(await phone.evaluate(() => document.activeElement.id), 'me');

    // ---- the language changes while it's open
    await menu(phone, 'Where I’m from');
    await phone.waitForSelector('.tick');
    await phone.evaluate(() => net.send({ t: 'prefer', id: 'lang', value: 'zh' }));
    await phone.waitForSelector('.tick:has-text("菲律宾")');
    assert.equal(await phone.textContent('.sheet h1'), '我来自哪里');

    // ---- only for who can see it
    const asks = of =>
      kid.evaluate(
        of =>
          new Promise(done => {
            waiting = { of, got: list => done(list.length) };
            net.send({ t: 'values', of });
            setTimeout(done, 300, 'nothing');
          }),
        of
      );
    assert(+(await asks('mine.from')) > 200);
    for (const of of [
      'place.' + player('Mom').id,
      'room.places',
      'mine.lang',
      'mine.__proto__',
      '__proto__.x',
      'x',
      7,
      null,
    ])
      assert.equal(await asks(of), 'nothing', String(of));
  },
  { secs: 90 }
);
