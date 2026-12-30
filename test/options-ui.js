// Options by touch: Paper Army's coffee, the forms of each type, and the same ones in Settings. Measured, not looked at.
const { assert, browserTest, choose, join, menu, shot, sleep, spills, until } = require('./helpers');
browserTest(async ({ phone, bot, state }) => {
  await join(phone, 'Mom');
  bot('Sam');
  await phone.waitForSelector('text=Choose a game');
  await choose(phone, 'Paper Army');
  const coffee = phone.locator('.switch:has-text("Coffee Royale")'),
    every = phone.locator('.choice:has-text("More coffee") .stepper'),
    more = every.locator('button[aria-label="More"]'),
    less = every.locator('button[aria-label="Less"]'),
    opt = () => state().g.opt;
  await coffee.waitFor();
  assert.equal(await every.locator('b').textContent(), 'Every round');
  assert(await less.isDisabled());
  assert.deepEqual([opt().coffee, opt().every, opt().pieces], [true, 1, 3]);
  // When it starts, how often, how much: in that order, each with its own name
  const about = ['First coffee', 'More coffee', 'How much each time'],
    labels = async () => (await phone.$$eval('.choice', all => all.map(e => e.textContent))).map(t => about.find(a => t.startsWith(a))).filter(Boolean); // prettier-ignore
  assert.deepEqual(await labels(), about);
  const first = phone.locator('.choice:has-text("First coffee") .stepper');
  assert.equal(await first.locator('b').textContent(), 'Automatic');
  await first.locator('button[aria-label="More"]').tap();
  await phone.waitForSelector('.stepper >> text=After 1 round');
  await first.locator('button[aria-label="More"]').tap();
  await phone.waitForSelector('.stepper >> text=After 2 rounds');
  await phone.locator('.choice:has-text("How much each time") button:has-text("A little")').tap();
  await until(() => opt().amount === 'little', 'the amount');
  assert.equal(opt().first, 2);
  // Three taps, quicker than any answer: all in one go
  await phone.evaluate(() => {
    for (var i = 0; i < 3; i++)
      [].filter
        .call(document.querySelectorAll('.choice'), e => /More coffee/.test(e.textContent))[0]
        .querySelector('.stepper button[aria-label="More"]')
        .click();
  });
  await phone.waitForSelector('.stepper >> text=Every 4 rounds');
  await more.tap();
  await phone.waitForSelector('.stepper >> text=Every 5 rounds');
  assert(await more.isDisabled());
  assert.equal(opt().every, 5);
  await shot(phone, 'options-ui');
  // No coffee: nothing to ask about it, and what was chosen comes back
  await coffee.tap();
  await phone.waitForSelector('.choice:has-text("More coffee")', { state: 'detached' });
  assert.deepEqual(await labels(), []);
  assert.deepEqual([opt().coffee, opt().every], [false, null]);
  await coffee.tap();
  await phone.waitForSelector('.stepper >> text=Every 5 rounds');
  // Everything can be hit with a thumb and fits, on the smallest phone too
  for (const width of [390, 320]) {
    await phone.setViewportSize({ width, height: 568 });
    assert.deepEqual(await spills(phone), []);
    const small = await phone.evaluate(() =>
      [].filter
        .call(document.querySelectorAll('#main button'), b => b.offsetHeight < 44 || b.offsetWidth < 44)
        .map(b => b.textContent + ' ' + b.offsetWidth + 'x' + b.offsetHeight)
    );
    assert.deepEqual(small, []);
  }
  await phone.tap('text=Let’s go!');
  await until(() => state().g.phase === 'intro', 'the rules');
  assert.deepEqual([opt().coffee, opt().every], [true, 5]);

  // The same forms in Settings. No horns, so nothing to say about shaking.
  await menu(phone, 'Settings');
  await phone.waitForSelector('.switch:has-text("Screen shake")');
  await phone.tap('.switch:has-text("Horns")');
  await phone.waitForSelector('.switch:has-text("Screen shake")', { state: 'detached' });
  assert.deepEqual(state().settings, { horns: false });
  await phone.tap('text=Close');

  // Who's playing: grown-ups are asked twice, and nothing is sent before that.
  const level = v => phone.locator('.choice:has-text("Suitable for") button:has-text("' + v + '")');
  await menu(phone, 'Settings');
  await level('Small children too').tap();
  await until(() => state().settings.level === 'G', 'the level');
  await phone.waitForSelector('.switch:disabled:has-text("Side bets")');
  await shot(phone, 'level-ui');
  // Either answer goes back to where that was in Settings.
  const top = () => phone.evaluate(() => $('modal').scrollTop);
  await level('Only grown-ups').evaluate(e => e.scrollIntoView({ block: 'center' })); // at once: it may be drawn anew any moment
  const before = await top();
  assert(before > 50, 'nothing to scroll: ' + before);
  await level('Only grown-ups').tap();
  await phone.waitForSelector('text=Only grown-ups here?');
  await phone.tap('text=Cancel');
  await level('Only grown-ups').waitFor({ timeout: 2000 });
  assert.equal(await top(), before);
  assert.equal(state().settings.level, 'G');
  await level('Only grown-ups').tap();
  await phone.tap('text=Yes, only grown-ups');
  await until(() => state().settings.level === 'R', 'the level for grown-ups');
  await phone.waitForSelector('.choice:has-text("Suitable for") .on:has-text("Only grown-ups")', { timeout: 2000 });
  assert.equal(await top(), before);

  // What a rule has fixed: there to see, greyed out, and no tap does anything. And a list that needs at least one.
  const found = await phone.evaluate(() => {
    const sent = [],
      send = v => sent.push(v),
      list = () => [
        { v: 'a', label: 'A', on: true },
        { v: 'b', label: 'B', on: false },
      ],
      fixed = { label: 'X', sub: 'Or it takes all night', fixed: true },
      forms = [
        { ...fixed, type: 'switch', on: true },
        { ...fixed, type: 'choice', options: list() },
        { ...fixed, type: 'many', options: list() },
        { ...fixed, type: 'number', value: '3 rounds', less: true, more: true },
      ].map(o => optionForm(o, send));
    let dead = 0;
    for (const f of forms)
      for (const b of f.matches('button') ? [f] : f.querySelectorAll('button')) {
        b.click();
        dead += b.disabled;
      }
    const quiet = sent.length,
      some = optionForm({ type: 'many', least: 1, options: list() }, send, 'Which?'),
      [a, b] = some.querySelectorAll('button');
    a.click();
    const kept = [sent.length - quiet, $('toast').textContent];
    b.click();
    a.click();
    return {
      dead,
      quiet,
      kept,
      sent,
      name: some.getAttribute('aria-label'),
      says: forms.map(f => f.textContent).join(),
    };
  });
  assert.deepEqual([found.dead, found.quiet], [7, 0]);
  assert.deepEqual(found.kept, [0, 'Keep at least one']);
  assert.deepEqual(found.sent, [{ toggle: 'b' }, { toggle: 'a' }]);
  assert.equal(found.name, 'Which?');
  assert.equal(found.says.split('Or it takes all night').length, 5);
  await sleep(50);

  // Quick taps with the server far away: every one counts, and what's tapped stays that way while older answers come in
  bot('Kim');
  bot('Lee');
  await until(() => state().players.length === 4, 'four people');
  await phone.evaluate(() => {
    closeModal();
    net.send({ t: 'menu' });
    net.send({ t: 'start', game: 'mindreader' });
  });
  await phone.waitForSelector('.picks.many');
  const { all, back } = await phone.evaluate(async () => {
    const real = net.send,
      wait = ms => new Promise(r => setTimeout(r, ms)),
      buttons = () => [...document.querySelectorAll('.picks.many button')],
      back = [];
    net.send = m => (setTimeout(() => real(m), 250), true);
    const all = buttons().map(b => b.textContent);
    for (let i = 0; i < 6; i++) {
      buttons()[i].click();
      await wait(110);
      buttons().forEach((b, k) => k <= i && b.className.includes(' on') && back.push(all[k] + ' after ' + all[i]));
    }
    await wait(600);
    net.send = real;
    return { all, back };
  });
  assert.deepEqual(back, [], 'jumped back');
  await until(() => opt().cats.length === all.length - 6, 'all six taps: ' + opt().cats);
  assert.equal(await phone.locator('.picks.many .on').count(), all.length - 6);
});
