// Real pages: a refresh keeps your place, a second TV can choose, and your phone takes you and your points elsewhere.
const { assert, browserTest, join, PHONE, shot, sleep, TV, until } = require('./helpers');
browserTest(
  async ({ server, open, browser, tv, phone, code }) => {
    await join(phone, 'Mom');
    const id = () => phone.evaluate(() => JSON.parse(localStorage.me).id),
      me = await id();
    await phone.reload();
    await phone.waitForSelector('text=You’re in!');
    assert.equal(await id(), me);
    await tv.reload();
    await tv.waitForSelector('.code');
    assert.equal(await tv.textContent('.code'), code, 'the TV forgot its room');

    // a second screen on the same network
    const other = await open(TV, '/tv');
    await other.waitForSelector('text=Which game is this?');
    await shot(other, 'choose-room');
    await other.keyboard.press('ArrowDown');
    await other.click('text=Start a new game');
    await other.waitForSelector('.code');
    const code2 = await other.textContent('.code');
    assert.notEqual(code2, code);

    // somebody new sees both, and picks one
    const guest = await open(PHONE, '/');
    await guest.waitForSelector('.nearby button');
    assert.equal(await guest.locator('.nearby button').count(), 2);
    assert.equal(await guest.inputValue('.codein'), '');
    await shot(guest, 'two-rooms');
    await guest.click('.nearby button:has-text("' + code2 + '")');
    await guest.fill('input:not(.codein)', 'Guest');
    await guest.click('text=Join');
    await until(() => server.state(code2).players.length === 1, 'the guest');

    // Mom takes her points to the other room by scanning its code
    await phone.evaluate(() => {
      const m = JSON.parse(localStorage.me);
      localStorage.me = JSON.stringify({ ...m, bank: 9999, rev: m.rev + 5 });
    });
    await phone.goto(server.url + '/?c=' + code2);
    await phone.waitForSelector('text=You’re in!');
    const there = server.state(code2).players.find(p => p.id === me);
    assert.equal(there.bank, 9999);
    assert.equal(new URL(phone.url()).search, '', 'a refresh would rejoin by the old link');
    await phone.reload();
    await phone.waitForSelector('text=You’re in!');
    assert.equal(await phone.evaluate(() => localStorage.room), code2);

    // and leaves
    await phone.tap('#me');
    await phone.tap('text=Leave this room');
    await phone.tap('[role=dialog] button:has-text("Leave")');
    await phone.waitForSelector('.codein');
    await sleep(300);
    assert.equal(await phone.inputValue('input:not(.codein)'), 'Mom', 'remembers your name');
    assert.equal(await phone.evaluate(() => JSON.parse(localStorage.me).bank), 9999);
  },
  { env: { BETS: '0' } }
);
