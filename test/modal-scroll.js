// Swiping on an open sheet, or next to it, never scrolls the page underneath, and the sheet itself still scrolls.
const { assert, browserTest, join, sleep, toucher } = require('./helpers');
browserTest(
  async ({ phone, bot }) => {
    await join(phone, 'Mom');
    bot('Sam');
    await phone.tap('text=Choose a game');
    await phone.waitForSelector('.gcard');
    const touch = await toucher(phone),
      at = () => phone.evaluate(() => [Math.round(scrollY), Math.round($('modal').scrollTop)]);
    async function swipe(y1, y2, x = 195) {
      await touch('touchStart', [x, y1]);
      for (let i = 1; i <= 8; i++) {
        await touch('touchMove', [x, y1 + ((y2 - y1) * i) / 8]);
        await sleep(16);
      }
      await touch('touchEnd');
      await sleep(500);
    }
    await swipe(500, 300);
    const [page] = await at();
    assert(page > 100, 'the page itself scrolls: ' + page);

    // A long sheet: it scrolls, and at either end nothing moves behind it.
    await phone.evaluate(() => {
      store('sections', 'me phone bets tricks');
      openModal(settingsModal);
    });
    await swipe(500, 200);
    assert((await at())[1] > 100, 'the sheet doesn’t scroll');
    assert.equal((await at())[0], page, 'scrolling the sheet moved the page');
    await phone.evaluate(() => ($('modal').scrollTop = 1e6));
    await swipe(500, 200);
    assert.equal((await at())[0], page, 'at the end of the sheet the page moved');
    await phone.evaluate(() => ($('modal').scrollTop = 0));
    await swipe(200, 500);
    assert.equal((await at())[0], page, 'at the top of the sheet the page moved');

    // Somebody joins while the host reads on, further down than the switch they tapped last: it stays there.
    await phone.evaluate(() => ($('modal').scrollTop = 0));
    await phone.tap('.sheet .switch >> nth=0');
    await sleep(300);
    const focused = () => phone.evaluate(() => document.activeElement.textContent);
    await phone.evaluate(() => ($('modal').scrollTop = 1e6));
    const [low, on] = [(await at())[1], await focused()];
    assert(low > 300 && (await phone.evaluate(() => document.activeElement.getBoundingClientRect().bottom)) < 0);
    await phone.evaluate(() => (document.querySelector('.sheet').old = true));
    bot('Kim');
    await phone.waitForFunction(() => !document.querySelector('.sheet').old);
    assert.deepEqual([(await at())[1], await focused()], [low, on], 'the sheet jumped');

    // A short one has nothing to scroll itself.
    await phone.evaluate(() =>
      confirmModal(
        () => ({ title: 'Sure?', note: 'Really?', yes: 'Yes' }),
        () => {}
      )
    );
    for (const [from, to] of [
      [250, 100],
      [130, 300],
      [600, 350],
      [350, 600],
    ]) {
      await swipe(from, to);
      assert.equal((await at())[0], page, 'a short sheet let ' + from + '-' + to + ' through');
    }
    // Closing it gives the page back, where it was.
    await phone.evaluate(() => closeModal());
    assert.equal((await at())[0], page, 'the page jumped');
    await swipe(500, 350);
    assert((await at())[0] > page + 50, 'the page is stuck after closing');
  },
  { env: { BETS: '0' } }
);
