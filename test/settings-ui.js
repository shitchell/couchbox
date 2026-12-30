// Settings in sections, by touch: short when it opens, what's set in each on one line, what isn't as usual, and the way back.
const { assert, browserTest, join, PHONE, shot, spills, until } = require('./helpers');
browserTest(async ({ phone, open, state, code }) => {
  const kid = await open({ ...PHONE, viewport: { width: 320, height: 568 } }, '/?c=' + code),
    show = p => p.evaluate(() => openModal(settingsModal)),
    names = p => p.locator('.section h3 button').evaluateAll(all => all.map(b => b.getAttribute('data-section'))),
    opened = p =>
      p.locator('.head[aria-expanded=true]').evaluateAll(all => all.map(b => b.getAttribute('data-section'))),
    line = (p, id) => p.locator('[data-section=' + id + '] small').textContent(),
    yellow = id => phone.locator('[data-section=' + id + '] .changed').allTextContents(),
    tap = (p, id) => p.tap('[data-section=' + id + ']'),
    set = (id, value) => phone.evaluate(m => net.send(m), { t: 'set', id, value });
  await join(phone, 'Mom');
  await join(kid, 'Kid');

  // ---- the host's: all closed, and hardly more than one screen
  await show(phone);
  assert.deepEqual(await names(phone), ['me', 'phone', 'tonight', 'people', 'packs', 'bets', 'tricks', 'tv', 'bots']);
  assert.deepEqual(await opened(phone), []);
  assert.equal(await phone.locator('.sheet .switch, .sheet .choice').count(), 0);
  const height = await phone.evaluate(() => document.querySelector('.sheet').offsetHeight);
  assert(height < 890, 'long: ' + height);
  assert.equal(await line(phone, 'me'), 'English · United States (a guess) · Distances: Automatic');
  assert.match(await line(phone, 'bets'), /^To spend: All your points · Side bets: On · /);
  assert.equal(await line(phone, 'bots'), 'Nobody yet');
  await shot(phone, 'settings');

  // ---- games for small children, from the menu: two taps, and they're there. The button goes when there's nothing more
  await phone.tap('text=Close');
  await phone.evaluate(() => net.send({ t: 'menu' }));
  await phone.waitForSelector('.cards');
  assert.equal(await kid.locator('.more').count(), 0);
  assert.equal(await phone.locator('.gcard:has-text("Tractor Time")').count(), 0);
  // Tonight: one tap on the menu, and one for what it is
  const night = phone.locator('.more:has-text("Tonight")');
  assert.match(await night.textContent(), /^Tonight: As usual/);
  await night.tap();
  assert.deepEqual(await opened(phone), ['tonight']);
  await shot(phone, 'settings-tonight');
  await phone.locator('.sheet .picks button:has-text("Party")').tap();
  await phone.locator('.head[data-section=tonight] small:has-text("Party")').waitFor({ state: 'attached' });
  assert.match(await line(phone, 'people'), /Teenagers and up/);
  assert.equal(await line(phone, 'tonight'), 'Party');
  await phone.evaluate(() => net.send({ t: 'unset', section: 'tonight' }));
  await phone.locator('.head[data-section=tonight] small:has-text("As usual")').waitFor({ state: 'attached' });
  assert(!('evening' in state().settings));
  await tap(phone, 'tonight');
  await phone.tap('text=Close');
  assert.match(
    await phone.locator('.more:has-text("More games")').textContent(),
    /^More gamesFarm: Tractor Time, Hay Hop$/
  );
  const above = await phone.evaluate(() => {
    const at = s => document.querySelector(s).getBoundingClientRect();
    return [at('.more').bottom <= at('.gcell').top, at('.more').bottom < innerHeight, at('.more').height >= 44];
  });
  assert.deepEqual(above, [true, true, true], 'it isn’t easy to find');
  await phone.tap('.more:has-text("More games")');
  assert.deepEqual(await opened(phone), ['packs']);
  const farm = phone.locator('.sheet .switch:has-text("Farm")');
  assert(
    await farm.evaluate(b => b.getBoundingClientRect().top > 0 && b.getBoundingClientRect().bottom < innerHeight),
    'the switch isn’t to be seen'
  );
  await shot(phone, 'settings-packs');
  await farm.tap();
  await phone.waitForSelector('.item.changed:has-text("Farm")');
  assert.deepEqual(state().chosen.packs, { farm: true });
  await phone.tap('text=Close');
  await kid.waitForSelector('.gcard:has-text("Tractor Time")');
  assert.match(await phone.locator('.gcell').first().textContent(), /Tractor Time|Hay Hop/);
  assert.equal(await phone.locator('.more:has-text("More games")').count(), 0);
  await show(phone);

  // ---- questions: off, on, lots or only, next to each other also on a small phone and in every language
  const usa = phone.locator('.sheet .choice:has(> b:text("USA"))'),
    size = phone.viewportSize();
  await phone.setViewportSize({ width: 320, height: 568 });
  for (const [lang, only] of Object.entries({ tl: 'Ito lang', zh: '只要这个', en: 'Only' })) {
    await phone.evaluate(value => net.send({ t: 'prefer', id: 'lang', value }), lang);
    await usa.locator('button:text-is("' + only + '")').waitFor();
    const rows = await usa
      .locator('button')
      .evaluateAll(all => all.map(b => [b.offsetTop, b.scrollWidth <= b.clientWidth, b.offsetHeight >= 44]));
    assert.equal(rows.length, 4);
    assert(
      rows.every(([top, fits, high]) => top === rows[0][0] && fits && high),
      lang + ': ' + JSON.stringify(rows)
    );
  }
  await usa.locator('button:text-is("Only")').tap();
  await usa.locator('button[aria-pressed=true]:text-is("Only")').waitFor();
  assert.match(await usa.locator('small').first().textContent(), /\nStill new here: Brain Freeze \d+/);
  assert.match(await line(phone, 'packs'), /^Farm: On · USA: Only · /);
  assert.deepEqual(await spills(phone), []);
  await usa.scrollIntoViewIfNeeded();
  await shot(phone, 'settings-only');
  await set('packs.usa', 'on');
  await phone.setViewportSize(size);
  await tap(phone, 'packs');
  assert.deepEqual(await opened(phone), []);

  // ---- what isn't as usual comes first, in color. Something chosen that's as usual anyway doesn't
  await set('roundBets', false);
  await set('bets', true);
  await phone.waitForSelector('[data-section=bets] .changed');
  assert.deepEqual(await yellow('bets'), ['Round bets: Off']);
  assert.match(await line(phone, 'bets'), /^Round bets: Off · To spend/);
  await tap(phone, 'bets');
  assert.deepEqual(await opened(phone), ['bets']);
  assert.equal(await phone.evaluate(() => document.activeElement.getAttribute('data-section')), 'bets');
  assert.deepEqual(await phone.locator('.item.changed').allTextContents(), [
    'Round betsBet on who gets the most points in a roundOFFUsually: On',
  ]);

  // Back to usual: only this section
  await set('horns', false);
  await until(() => state().settings.horns === false, 'no horns');
  await phone.tap('text=All of these back to usual');
  await phone.waitForSelector('.item.changed', { state: 'detached' });
  assert.deepEqual(state().settings, { horns: false });
  assert.equal(await phone.locator('text=All of these back to usual').count(), 0);

  // ---- what's open stays open, also after a reload, and several can be
  await tap(phone, 'tricks');
  assert.equal(await phone.locator('.item.under').count(), 0, 'no horns, so no question about shaking');
  await phone.tap('.switch:has-text("Horns")');
  await phone.waitForSelector('.item.under:has-text("Screen shake")');
  await phone.reload();
  await phone.waitForSelector('#me:not(:empty)');
  await show(phone);
  assert.deepEqual(await opened(phone), ['bets', 'tricks']);
  // That children are playing is somebody's choice, but what it switches off isn't
  await set('level', 'G');
  await phone.waitForSelector('[data-section=people] .changed');
  assert.deepEqual(await yellow('people'), ['Small children too']);
  assert.equal(await phone.locator('.item.changed').count(), 0);
  await tap(phone, 'people');
  await phone.waitForSelector('.rival:has-text("Kid")');
  await tap(phone, 'bots');
  assert.equal(await phone.locator('text=Add a bot').count(), 1);

  // ---- somebody else, on a small phone, in the longest language: their own is open at once
  await kid.evaluate(() => net.send({ t: 'prefer', id: 'lang', value: 'tl' }));
  await kid.waitForFunction(() => document.documentElement.lang === 'tl');
  await show(kid);
  assert.deepEqual([await names(kid), await opened(kid)], [['me', 'phone'], ['me']]);
  await tap(kid, 'me');
  assert.deepEqual(await opened(kid), []);
  await tap(kid, 'phone');
  assert.deepEqual(await opened(kid), ['phone']);
  await phone.setViewportSize({ width: 320, height: 568 });
  for (const p of [phone, kid]) {
    assert.deepEqual(await spills(p), []);
    const small = await p.evaluate(() =>
      [].filter
        .call(document.querySelectorAll('.sheet button'), b => b.offsetHeight < 44 || b.offsetWidth < 44)
        .map(b => b.textContent)
    );
    assert.deepEqual(small, []);
  }
  await kid.evaluate(() => net.send({ t: 'unset', section: 'people' }));
  await kid.evaluate(() => net.send({ t: 'set', id: 'horns', value: false }));
  assert.equal(state().settings.level, 'G', 'somebody else changed the host’s settings');

  // ---- a phone that can't keep anything any more: they open and close all the same
  await kid.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error('full');
    };
  });
  assert.deepEqual(await opened(kid), ['phone']);
  await tap(kid, 'me');
  assert.deepEqual(await opened(kid), ['me', 'phone']);
  await tap(kid, 'phone');
  assert.deepEqual(await opened(kid), ['me']);
});
