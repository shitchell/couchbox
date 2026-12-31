// By touch: change your name and icon mid-game, heart some games, and see both on the TV.
const { assert, browserTest, crookedRows, join, menu, shot, sleep, until } = require('./helpers');
browserTest(async ({ state, tv, phone, bot }) => {
  await join(phone, 'Mom');
  const other = bot('Zoe');
  await until(() => other.view, 'the bot');
  const me = () => state().players[0];
  assert.deepEqual(await crookedRows(phone), []);
  // Words can't be selected, by accident or not: Android would offer to search the web for them.
  const selected = () => phone.evaluate(() => String(getSelection()));
  for (const where of ['#points', '#main']) {
    const { x, y } = await phone.locator(where).boundingBox();
    await phone.mouse.dblclick(x + 12, y + 10);
    assert.equal(await selected(), '', 'selected by two taps on ' + where);
  }
  await phone.evaluate(() => getSelection().selectAllChildren(document.body));
  assert.equal((await selected()).trim(), '', 'something on the page can be selected');
  await phone.evaluate(() => getSelection().removeAllRanges());
  await phone.tap('#main >> text=Change my name, icon or color');
  const center = () =>
    phone.evaluate(() => {
      const r = document.getElementById('horn').getBoundingClientRect();
      return Math.abs(r.left + r.width / 2 - innerWidth / 2);
    });
  assert((await center()) < 1, 'the horn is off center');
  assert.equal(await phone.locator('.faces button').count(), 25);
  await phone.fill('[role=dialog] input', 'zoe');
  other.say({ t: 'fav', game: 'maze', on: true }); // something changes while we type
  await sleep(300);
  assert.equal(await phone.inputValue('[role=dialog] input'), 'zoe', 'a redraw wiped the name');
  assert.equal(
    await phone.locator('[role=dialog] input').evaluate(e => getComputedStyle(e).userSelect),
    'text',
    'iPhones wouldn’t let you type'
  );
  await shot(phone, 'profile');
  await phone.tap('text=Save');
  await phone.waitForSelector('text=Somebody already has that name');
  assert.equal(me().name, 'Mom');

  await phone.tap('text=Choose a game');
  await phone.waitForSelector('.gcard');
  await sleep(300);
  assert.deepEqual(await crookedRows(phone), []);
  const order = () => phone.locator('.gcard b').allTextContents(),
    before = await order();
  assert.equal(before[0], 'Lights Out', 'the hearted game should come first');
  const heart = phone.locator('[aria-label="Favorite Points Poker"]');
  await heart.tap();
  assert(
    await heart.evaluate(e => e.classList.contains('pop') && e.querySelector('.heart').classList.contains('full'))
  );
  await sleep(400);
  assert(await heart.evaluate(e => e.classList.contains('pop')), 'a redraw cut the animation short');
  assert.equal(await heart.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(me().favs, ['poker']);
  assert.deepEqual(state().menu.votes, {}, 'hearting also voted');
  assert.deepEqual(await order(), before, 'cards jumped');
  other.say({ t: 'fav', game: 'poker', on: true });
  await until(() => state().players[1].favs.length === 2, 'the second heart');
  await sleep(300);
  // There are more games than fit on the TV. From its next page on it's there, and stays.
  for (let i = 0; i < 3; i++) {
    await tv.evaluate(() => turnPage());
    const there = await tv.locator('.card .name').allTextContents();
    assert(there.includes('Points Poker') && there.includes('Lights Out'), 'hearted games left the TV: ' + there);
  }
  const first = tv.locator('.card:has-text("Points Poker")');
  assert.equal(await first.locator('.fans b').count(), 0, 'numbers are off in config.json');
  assert.equal(await first.locator('.fans .face').count(), 2);
  const [a, b] = await first.locator('.fans .face').evaluateAll(l => l.map(e => e.getBoundingClientRect().toJSON()));
  assert(b.left < a.right && b.left > a.left, 'faces should overlap');
  // the TV's columns line up with its heading
  const lefts = await tv.evaluate(() => [
    document.getElementById('kicker').getBoundingClientRect().left,
    document.querySelector('.card').getBoundingClientRect().left,
  ]);
  assert(Math.abs(lefts[0] - lefts[1]) < 2, 'menu starts at ' + lefts[1] + ', heading at ' + lefts[0]);
  await shot(tv, 'menu-hearts');
  await shot(phone, 'menu-hearts-phone');
  await heart.tap();
  await until(() => !me().favs.length, 'the heart to come off');

  for (const m of [{ game: '__proto__', on: true }, { game: 'nope', on: true }, {}]) other.say({ t: 'fav', ...m });
  other.say({ t: 'profile', name: 'Zoe', icon: '<img>' });
  await sleep(300);
  assert.deepEqual(state().players[1].favs, ['maze', 'poker']);
  assert.notEqual(state().players[1].icon, '<img>');

  await phone.tap('.gcard:has-text("Bumper Brawl")');
  await phone.tap('text=Skip ahead');
  await until(() => state().screen === 'game', 'the game');
  await menu(phone, 'Change my name, icon or color');
  await phone.fill('[role=dialog] input', 'Mama');
  await phone.tap('[aria-label="crown"]');
  assert.equal(await phone.locator('.swatches button:disabled').count(), 1, "Zoe's color is taken");
  await phone.tap('.swatches button >> nth=6');
  await shot(phone, 'profile-color');
  await phone.tap('text=Save');
  await until(() => me().name === 'Mama' && me().icon === 'crown', 'the new name');
  await sleep(300);
  assert.equal(await phone.textContent('#me'), 'Mama');
  assert.equal(me().color, '#e83e9c');
  assert((await center()) < 1, 'the horn is off center in a game');
  assert.equal(await phone.evaluate(() => JSON.parse(localStorage.me).color), '#e83e9c');
  other.say({ t: 'profile', name: 'Zoe', color: '#e83e9c' });
  other.say({ t: 'profile', name: 'Zoe', color: 'red' });
  await sleep(200);
  assert.equal(state().players[1].color, '#2f7fff', 'two people with one color');
  await menu(phone, 'Change my name, icon or color');
  assert.equal(await phone.inputValue('[role=dialog] input'), 'Mama');
  await phone.tap('text=Cancel');
  await phone.evaluate(() => net.send({ t: 'menu' }));
  await tv.waitForSelector('.chip:has-text("Mama")');
});
