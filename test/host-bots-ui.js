// By touch: somebody alone adds two bots in the settings, plays a whole game for three, and removes them. Nothing they had changes.
const { assert, browserTest, join, menu, PHONE, shot, sleep, spills, until } = require('./helpers');
const fs = require('fs'),
  path = require('path');
browserTest(
  async ({ server, state, phone, tv, open, code }) => {
    await join(phone, 'Mom');
    // Somebody else sees no bots in their settings.
    const other = await open(PHONE, '/?c=' + code);
    await join(other, 'Zoe');
    await menu(other, 'Settings');
    await other.waitForSelector('[role=dialog]');
    assert.equal(await other.locator('text=Add a bot').count(), 0);
    await other.tap('text=Close');
    await menu(other, 'Sit out'); // from here on, Mom is alone

    const saved = () => phone.evaluate(() => [JSON.parse(localStorage.me).bank, JSON.parse(localStorage.me).wins]),
      before = await saved(),
      rows = phone.locator('.botrow'),
      notes = () => rows.locator('small').allTextContents();
    await menu(phone, 'Settings');
    await phone.waitForSelector('text=For practice: games with a bot give no points or wins');
    assert.equal(await rows.count(), 0);
    await phone.tap('text=Add a bot');
    await rows.first().waitFor();
    await phone.tap('.choice >> text=Hard');
    await until(() => state().settings.botSkill === 'hard', 'the skill');
    await phone.tap('text=Add a bot');
    await rows.nth(1).waitFor();
    for (let i = 0; String(await notes()) !== 'Normal,Hard'; i++) {
      assert(i < 100, 'the bots never came: ' + (await notes()));
      await sleep(100);
    }
    assert.deepEqual(await spills(phone), []);
    const size = await rows.first().evaluate(e => {
      const row = e.getBoundingClientRect(),
        b = e.querySelector('button').getBoundingClientRect(),
        name = e.querySelector('.who').getBoundingClientRect();
      return {
        inside: b.right <= row.right && b.top >= row.top && b.bottom <= row.bottom,
        tall: b.height,
        clear: name.right <= b.left,
      };
    });
    assert(size.inside && size.clear && size.tall >= 36, JSON.stringify(size));
    await phone.locator('.botrow').first().scrollIntoViewIfNeeded();
    await shot(phone, 'host-bots');
    await phone.tap('text=Close');

    // Odd One Out needs three. Mom presses whatever is there.
    // The bots go along with her vote, so nobody has to skip the wait.
    await phone.tap('text=Choose a game');
    await phone.tap('.gcard:has-text("Odd One Out")');
    await until(() => state().screen === 'game', 'the bots to agree', 10000);
    assert.equal(state().g.ids.length, 3);
    await phone.evaluate(
      source => {
        const module = {};
        new Function('module', 'require', source)(module, () => ({ games: {} })); // it needs nothing of a pack's game
        const mom = { name: 'Mom', send: m => net.send(m) };
        const real = draw;
        window.draw = v => {
          real(v);
          mom.v = v;
          module.exports(mom, 8);
        };
      },
      fs.readFileSync(path.join(__dirname, '../bots/random.js'), 'utf8')
    );
    await until(() => state().screen === 'final', 'the end of the game', 60000);
    assert(
      state().players.some(p => p.score > 0),
      'nobody scored, so this shows nothing'
    );
    await tv.waitForSelector('text=/Just practice/');

    await menu(phone, 'Settings');
    for (const left of [1, 0]) {
      await rows.first().locator('text=Remove').tap();
      await until(() => state().players.filter(p => p.bot).length === left, 'a bot to go');
      await phone.waitForFunction(n => document.querySelectorAll('.botrow').length === n, left);
    }
    await phone.tap('text=Close');
    await phone.tap('text=Back to menu');
    await sleep(300);
    assert.deepEqual(
      state().players.map(p => [p.name, p.bank, p.wins]),
      [
        ['Mom', 2000, 0],
        ['Zoe', 2000, 0],
      ]
    );
    assert.deepEqual(await saved(), before);
    assert(!fs.existsSync(path.join(server.dir, code + '.games.json')), 'it’s in the history');
    assert.equal(
      await phone.evaluate(() => (localStorage.games || '').length > 2),
      false,
      'it’s in the phone’s history'
    );
  },
  { env: { SPEED: 8 }, secs: 90 }
);
