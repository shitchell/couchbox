// Play a real Mind Reader game, rename, and read the history by touch.
const { assert, browserTest, join, shot, sleep, until } = require('./helpers');
browserTest(
  async ({ state, phone, bot }) => {
    await join(phone, 'Mom');
    await phone.tap('text=History');
    await phone.waitForSelector('text=Nothing yet');
    await phone.tap('text=Close');
    const play = (v, ws) => {
      if (v.options) ws.say({ t: 'act', a: { pick: v.options[0].pick, q: v.options[0].q } });
    };
    const zoe = bot('Zoe', play);
    await until(() => zoe.view, 'Zoe');
    await phone.tap('text=Choose a game');
    await phone.tap('.gcard:has-text("Mind Reader")');
    await phone.tap('text=Skip ahead');
    let answered = 0;
    while (state().screen !== 'final') {
      const b = await phone.$('.opt');
      if (b)
        answered += await b.tap({ timeout: 400 }).then(
          () => 1,
          () => 0
        );
      await sleep(60);
    }
    assert(answered > 6, answered + ' of 8 questions');
    zoe.say({ t: 'profile', name: 'Zorro' });
    await phone.tap('text=History');
    await phone.waitForSelector('.rival');
    assert.equal(await phone.textContent('.rival .who b'), 'Zoe', 'the name from the last game together');
    await phone.tap('.rival button');
    const facts = await phone.locator('.facts .fact').allTextContents();
    console.log(facts.join(' | '));
    const kept = await phone.evaluate(() => JSON.parse(localStorage.games).length);
    assert.equal(kept, 1, 'the phone keeps its own history');
    const [, right, of] = facts
      .join('|')
      .match(/You read their mind(\d+) of (\d+)/)
      .map(Number);
    assert(of === 4 && right <= of, 'four questions were about Zoe');
    assert(facts.some(f => /They read yours/.test(f)));
    await shot(phone, 'history');
  },
  { env: { SPEED: 10, BETS: '0' } }
);
