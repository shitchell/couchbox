// The one big button, with real touches: at once, a flat hand is one press, a hand that rests on it doesn't stop the others, it shows
// that it's pressed, and nothing scrolls, zooms or opens. And a TV that reloads in the middle has the same field again.
const { assert, browserTest, join, shot, sleep, toucher, until } = require('./helpers');
browserTest(async ({ state, tv, phone, bot }) => {
  await join(phone, 'Mom');
  const other = bot('Zoe');
  await until(() => other.view, 'the bot');
  const host = m => phone.evaluate(m => net.send(m), m);
  await host({ t: 'start', game: 'farm' });
  await phone.waitForSelector('text=Tractor Time');
  await tv.waitForSelector('canvas.demo');
  await sleep(1500);
  await shot(tv, 'farm-rules');
  await host({ t: 'skip' });
  await phone.waitForSelector('.tap');
  await until(() => state().g.phase === 'play', 'the round');
  await phone.evaluate(() => {
    window.sent = [];
    window.buzz = [];
    const send = net.send;
    net.send = m => (m.t === 'j' && sent.push(m), send(m));
    navigator.vibrate = n => window.buzz.push(n);
  });
  await phone.waitForSelector('.tap');
  const touch = await toucher(phone),
    { x, y, width, height } = await (await phone.$('.tap')).boundingBox(),
    at = (a, b) => [x + width * a, y + height * b],
    count = () => phone.evaluate(() => sent.length),
    look = () => phone.evaluate(() => [scrollY, visualViewport.scale, String(getSelection()), !!modal].join());
  assert(height > 500 && width > 340, 'a small button: ' + width + ' x ' + height);
  const still = await look();
  // On touching, not on letting go.
  await touch('touchStart', at(0.5, 0.5));
  assert.equal(await count(), 1);
  assert.deepEqual(await phone.evaluate(() => [sent[0], window.buzz.length, !!document.querySelector('.tap.down')]), [
    { t: 'j', tap: 1 },
    1,
    true,
  ]);
  await touch('touchEnd');
  await phone.waitForSelector('.tap:not(.down)', { timeout: 1500 });
  // A flat hand.
  await sleep(150);
  await touch('touchStart', at(0.3, 0.3), at(0.5, 0.25), at(0.7, 0.3), at(0.5, 0.7));
  await touch('touchEnd');
  assert.equal(await count(), 2, 'a flat hand is one press');
  // One hand rests while a finger taps.
  await sleep(150);
  await touch('touchStart', at(0.2, 0.8));
  for (let i = 0; i < 3; i++) {
    await sleep(150);
    await touch('touchStart', at(0.2, 0.8), at(0.6, 0.3));
    await touch('touchEnd', at(0.2, 0.8));
  }
  await touch('touchEnd');
  assert.equal(await count(), 6, 'taps beside a resting hand');
  // Dragging, pinching, and holding on.
  await touch('touchStart', at(0.4, 0.5), at(0.6, 0.5));
  for (let i = 1; i < 9; i++)
    await touch('touchMove', at(0.4 - i * 0.04, 0.5 - i * 0.04), at(0.6 + i * 0.04, 0.5 + i * 0.04));
  await sleep(700);
  await touch('touchEnd');
  for (let i = 0; i < 2; i++) {
    await touch('touchStart', at(0.5, 0.5));
    await touch('touchEnd');
  }
  assert.equal(await look(), still, 'scrolled, zoomed, selected or opened something');
  await shot(phone, 'farm-phone');

  // ---- a TV that reloads
  const cells = p => p.evaluate(() => [arena.farm.grown, arena.farm.cells.join('')]);
  await shot(tv, 'farm');
  await tv.reload();
  await tv.waitForFunction(() => arena && arena.farm && arena.farm.now);
  await until(() => state().g.t > 6, 'some more');
  await sleep(1500);
  await host({ t: 'pause' }); // so both stand still
  await sleep(400);
  const [grown, shown] = await cells(tv),
    { g } = state(),
    real = g.rows.join('');
  assert.equal(grown, g.grown);
  assert(/[1-4]/.test(real));
  assert.equal(shown.length, real.length);
  const wrong = [...real].filter((v, i) => v !== shown[i]).length;
  assert(wrong < 5, wrong + ' cells are different after a reload');
  // Somebody changes their color: the TV draws everything again, and keeps the field.
  await host({ t: 'pause' });
  await host({ t: 'profile', name: 'Mom', icon: 'cat', color: '#607d8b' });
  await tv.waitForFunction(() => arena && Object.values(arena.who).some(p => p.color === '#607d8b'));
  assert(/[1-4]/.test((await cells(tv))[1]), 'the field is gone');
});
