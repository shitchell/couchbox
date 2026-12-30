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
  assert.deepEqual(await names(phone), ['me', 'phone', 'people', 'bets', 'tricks', 'tv', 'bots']);
  assert.deepEqual(await opened(phone), []);
  assert.equal(await phone.locator('.sheet .switch, .sheet .choice').count(), 0);
  const height = await phone.evaluate(() => document.querySelector('.sheet').offsetHeight);
  assert(height < 760, 'long: ' + height);
  assert.equal(await line(phone, 'me'), 'English · United States (a guess) · Distances: Automatic');
  assert.match(await line(phone, 'bets'), /^To spend: All your points · Side bets: On · /);
  assert.equal(await line(phone, 'bots'), 'Nobody yet');
  await shot(phone, 'settings');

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
  await set('level', 'PG');
  await phone.waitForSelector('[data-section=people] .changed');
  assert.deepEqual(await yellow('people'), ['Children from about 8']);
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
  assert.equal(state().settings.level, 'PG', 'somebody else changed the host’s settings');
});
