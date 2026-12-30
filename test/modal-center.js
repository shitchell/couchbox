// Every sheet on the phone is in the middle of what can be seen: above the bar or the keyboard, and below or beside the TV on top.
// One that's too tall starts at the top and can be scrolled to its end. It stays put when it grows while it's open.
const { assert, browserTest, join, sleep } = require('./helpers');
const SIZES = [
  [390, 664],
  [320, 480],
  [412, 400],
  [740, 360],
];
browserTest(
  async ({ phone, bot }) => {
    await join(phone, 'Mom');
    bot('Sam');
    await phone.tap('text=Choose a game');
    await phone.waitForSelector('.gcard');
    // The open sheet, and the part of the screen it may use, worked out from what's drawn there.
    const look = () =>
      phone.evaluate(() => {
        const r = e => e.getBoundingClientRect(),
          v = window.visualViewport,
          tv = $('tvtop').firstChild && !typing ? r($('tvtop')) : null,
          beside = tv && tv.right < innerWidth - 1,
          sheet = r(document.querySelector('.sheet')),
          css = getComputedStyle($('modal')),
          top = Math.max(typing ? r($('modal')).top : 0, tv && !beside ? tv.bottom : 0, typing ? v.offsetTop : 0),
          bottom = typing ? v.offsetTop + v.height : r($('bar')).top;
        return {
          above: sheet.top - top,
          below: bottom - sheet.bottom,
          left: sheet.left - (beside ? tv.right : 0),
          right: innerWidth - sheet.right,
          uneven: Math.abs(parseFloat(css.paddingTop) - parseFloat(css.paddingBottom)), // more space at one end
          top: sheet.top,
          scrolls: $('modal').scrollHeight - $('modal').clientHeight,
        };
      });
    const check = async what => {
      const at = await look(),
        all = what + ' ' + JSON.stringify(at);
      assert(Math.abs(at.left - at.right) < 1.5, 'not in the middle sideways: ' + all);
      if (at.scrolls > 0) {
        assert(at.above >= 0 && at.above < 24, 'a tall one doesn’t start at the top: ' + all);
        await phone.evaluate(() => ($('modal').scrollTop = 1e6));
        assert((await look()).below >= 0, 'its end is cut off: ' + all);
        await phone.evaluate(() => ($('modal').scrollTop = 0));
      } else {
        assert(Math.abs(at.above - at.below) <= at.uneven + 1.5, 'not in the middle: ' + all);
        assert(at.above >= 0 && at.below >= 0, 'sticks out: ' + all);
      }
      return at;
    };
    const open = {
      'a question': () =>
        confirmModal(
          () => ({ title: 'End this game?', note: 'Really?', yes: 'End it' }),
          () => {}
        ),
      settings: () => openModal(settingsModal),
      'moving a player': () => openModal(moveModal),
      'a tall one': () =>
        openModal(() => ({ title: 'Many', buttons: [...Array(20).keys()].map(i => btn('', 'Button ' + i, () => {})) })),
      'a list': () => openModal(() => ({ title: 'List', kind: 'long', buttons: [el('div', 'rows', 'one')] })),
    };
    for (const tv of [false, true]) {
      await phone.evaluate(on => tvOnTop(on), tv);
      for (const [width, height] of SIZES) {
        await phone.setViewportSize({ width, height });
        for (const scrolled of [0, 200]) {
          await phone.evaluate(y => window.scrollTo(0, y), scrolled);
          await sleep(100);
          for (const [what, how] of Object.entries(open)) {
            await phone.evaluate(how);
            await check([what, width + 'x' + height, tv ? 'TV on top' : '', scrolled].join(' '));
            await phone.evaluate(() => closeModal());
          }
        }
      }
    }
    await phone.evaluate(() => tvOnTop(false));
    await phone.setViewportSize({ width: 390, height: 664 });
    await sleep(100);

    // Turning the phone centers it again.
    await phone.evaluate(open['a question']);
    const before = await check('upright');
    await phone.setViewportSize({ width: 740, height: 360 });
    await sleep(200);
    await check('turned');
    await phone.setViewportSize({ width: 390, height: 664 });
    await sleep(200);
    assert.equal((await check('and back')).top, before.top);

    // It grows, with the next view: still where it was. Then too much for that: it moves up, but only as far as it has to.
    await phone.evaluate(() => {
      window.more = 0;
      openModal(() => ({
        title: 'Growing',
        buttons: [...Array(1 + window.more).keys()].map(i => btn('', 'Button ' + i, () => {})),
      }));
    });
    const small = await check('one button'),
      grow = async n => {
        await phone.evaluate(n => {
          window.more = n;
          updateModal(modalView);
        }, n);
        return look();
      };
    assert.equal((await grow(2)).top, small.top, 'it moved while it grew');
    const large = await grow(5);
    assert(large.top < small.top && large.below >= 0 && large.below < 24, JSON.stringify([small, large]));
    assert.equal((await grow(0)).top, small.top, 'it didn’t go back');
    await phone.evaluate(() => closeModal());

    // A double tap on what opens a question, where its answer turns up, doesn't answer it. A tap after that does.
    const spot = await phone.evaluate(() => {
      window.answers = 0;
      const ask = () =>
        confirmModal(
          () => ({ title: 'End this game?', yes: 'End it' }),
          () => window.answers++
        );
      ask();
      const r = document.querySelector('.sheet .danger').getBoundingClientRect(),
        b = btn('', 'End game', ask);
      closeModal();
      b.style.cssText =
        'position:fixed;z-index:7;margin:0;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px';
      put(document.body, b);
      return [r.left + r.width / 2, r.top + 20];
    });
    await phone.touchscreen.tap(...spot);
    await phone.touchscreen.tap(...spot);
    assert.deepEqual(await phone.evaluate(() => [window.answers, !!modal]), [0, true], 'a double tap answered');
    await sleep(450);
    await phone.touchscreen.tap(...spot);
    assert.deepEqual(await phone.evaluate(() => [window.answers, !!modal]), [1, false]);

    // The keyboard, over the page as on an iPhone, which also moves the page up: a sheet with a text box is in what's left.
    await phone.evaluate(() => {
      openModal(() => ({ title: 'Your name', keep: true, buttons: [el('input'), btn('', 'OK', () => {})] }));
      document.querySelector('.sheet input').focus();
      window.up = [370, 0];
      for (const [i, name] of ['height', 'offsetTop'].entries())
        Object.defineProperty(visualViewport, name, { configurable: true, get: () => window.up[i] });
    });
    for (const [height, moved] of [
      [370, 0],
      [370, 120],
      [230, 60],
    ]) {
      await phone.evaluate(
        up => {
          window.up = up;
          visualViewport.dispatchEvent(new Event('resize'));
          visualViewport.dispatchEvent(new Event('scroll'));
        },
        [height, moved]
      );
      assert(await phone.evaluate(() => typing));
      await check('keyboard ' + [height, moved]);
    }
  },
  { env: { BETS: '0' }, secs: 100 }
);
