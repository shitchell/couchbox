// A real phone page keeps what its player has seen, and brings it to the next room.
const { assert, browserTest, choose, join, sleep, until } = require('./helpers'),
  fs = require('fs'),
  path = require('path');
browserTest(
  async ({ server, state, phone, bot, code }) => {
    await join(phone, 'Ann');
    const others = ['Bob', 'Cy'].map(name => bot(name));
    await until(() => state().players.length === 3, 'everyone');
    await choose(phone, 'Fib Factory');
    await phone.click('text=Skip ahead');
    await until(() => state().g.phase === 'lie', 'the first question');
    const [id] = state().g.asked,
      kept = () => phone.evaluate(() => JSON.parse(localStorage.getItem('seen')));
    await phone.waitForFunction(id => (localStorage.getItem('seen') || '').includes(id), id);
    // to another room by the join form, then a reload
    const two = await server.openRoom(),
      memory = () => {
        const file = path.join(server.dir, two + '.seen.json');
        return fs.existsSync(file) ? Object.values(JSON.parse(fs.readFileSync(file, 'utf8'))) : [];
      },
      before = await kept();
    await phone.evaluate(() => leaveRoom());
    await phone.waitForSelector('.codein');
    await phone.fill('.codein', two);
    await phone.click('text=Join');
    await until(() => memory().length, 'the other room to know');
    assert.deepEqual(memory(), [before]);
    fs.rmSync(path.join(server.dir, two + '.seen.json'));
    await server.restart();
    await until(() => memory().length, 'the page to bring it again by itself');
    await sleep(300);
    assert.deepEqual([memory(), await kept()], [[before], before]);
    assert(others.length && code !== two);
  },
  { env: { BETS: '0' } }
);
