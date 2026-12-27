// By touch: place a bet, sabotage someone, flip a setting mid-game, leave, watch, and jump back in.
const { assert, browserTest, join, shot, sleep, until } = require('./helpers');
browserTest(async ({ state, tv, phone, bot }) => {
  await join(phone, 'Mom');
  const bots = ['Zoe', 'Guy'].map(name => bot(name));
  await sleep(400);
  bots.forEach(w => assert(w.view.settings.mine.length && !w.view.settings.room, 'room settings are for the host'));
  bots[0].say({ t: 'set', id: 'horns', value: false });
  bots[0].say({ t: 'set', id: 'tvUnits', value: 'metric' });
  bots[0].say({ t: 'prefer', id: 'units', value: 'metric' });
  bots[1].say({ t: 'prefer', id: 'units', value: '__proto__' });
  bots[1].say({ t: 'prefer', id: 'horns', value: false });
  await sleep(200);
  assert(state().settings.horns && state().settings.tvUnits === 'host', 'non-host changed a room setting');
  assert.deepEqual(
    state().players.map(p => ({ units: p.prefs.units })),
    [{ units: 'auto' }, { units: 'metric' }, { units: 'auto' }]
  );
  await phone.tap('text=Choose a game');
  const skip = '#ctl button:has-text("Skip ahead")';
  await phone.waitForSelector(skip);
  assert(await phone.isDisabled(skip), 'there’s nothing to skip before the first vote');
  phone.evaluate(() => net.send({ t: 'go' }));
  await sleep(200);
  assert.equal(state().menu.result, null, 'the server went ahead without a vote');
  await phone.tap('.gcard:has-text("Bumper Brawl")');
  await phone.waitForFunction(() => ![...document.querySelectorAll('#ctl button')].some(b => b.disabled));
  await phone.tap('text=Skip ahead');
  await phone.waitForSelector('text=Who’s going to win?', { timeout: 9000 });
  await phone.tap('.picks >> text=Zoe');
  await phone.tap('.picks >> nth=1 >> button >> nth=2');
  await sleep(200);
  await shot(phone, 'extras-ui-bet');
  await phone.tap('text=Place bet');
  await sleep(200);
  bots[0].say({ t: 'act', a: { set: 'who', v: state().players[1].id } });
  bots[0].say({ t: 'act', a: { place: 1 } });
  await sleep(300);
  await shot(tv, 'extras-ui-bets-tv');
  assert.equal(state().players[0].bank, 2000, 'charged before the start');
  bots[1].say({ t: 'act', a: { pass: 1 } });
  await sleep(500);
  assert(state().g.phase === 'intro' && state().g.deadline - Date.now() < 3100, 'everyone answered: hurry up');
  await until(() => state().g.phase !== 'intro', 'the rules to end', 5000);
  await sleep(300);
  assert.equal(state().players[0].bank, 1500);
  await phone.waitForSelector('.stick');
  while (state().g.phase !== 'fight') await sleep(80);
  await phone.waitForSelector('#shop .bad');
  const low = await phone.evaluate(() => document.querySelector('#shop').getBoundingClientRect().bottom);
  console.log('shop bottom edge at', Math.round(low), 'of 664');
  assert(low <= 664);
  await shot(phone, 'extras-ui-shop');
  await phone.tap('#shop .bad');
  await shot(phone, 'extras-ui-victim');
  await phone.tap('[role=dialog] >> text=Guy');
  await sleep(450);
  await shot(tv, 'extras-ui-say');
  const s = state();
  assert(s.g.fx.flip[s.players[2].id]);
  assert(bots[1].heard.some(x => /backwards/.test(x)));
  assert.equal(await phone.locator('#shop .bad').count(), 0);
  console.log('sabotage by touch: ok, bank', s.players[0].bank);
  await phone.tap('text=Settings');
  await phone.tap('.switch:has-text("Sabotage")');
  await sleep(300);
  assert.equal(state().settings.sabotage, false);
  assert.equal(await phone.locator('.switch:has-text("Sabotage") i').textContent(), 'OFF');
  await shot(phone, 'extras-ui-settings');
  assert(!bots[0].view.shop.some(i => i.bad), 'still offered');
  await phone.tap('text=Close');
  assert(!(await phone.isVisible('#panel')));
  console.log('sabotage switched off mid-game: ok');
  await phone.tap('#ctl >> text=Leave game');
  await shot(phone, 'extras-ui-leave');
  await phone.tap('text=Cancel');
  assert(!state().players[0].sit, 'left after cancelling');
  await phone.tap('#ctl >> text=Leave game');
  await phone.tap('[role=dialog] button:has-text("Leave")');
  await phone.waitForSelector('text=You’re watching');
  assert(state().g.b[state().players[0].id].out);
  await sleep(200);
  assert(await phone.isVisible('#horn'));
  await phone.tap('#main >> text=Jump in');
  await sleep(300);
  assert(!state().players[0].sit);
  console.log('left and came back: ok');
  await phone.tap('#ctl >> text=End game');
  await phone.tap('[role=dialog] >> text=End game');
  await sleep(300);
  assert.equal(
    state().players.reduce((t, x) => t + x.bank, 0),
    6000 - 80,
    'ended early: bets back, sabotage spent'
  );
});
