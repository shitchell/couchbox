// The clock and points in the bar, and the bet sheet, by touch on real pages: we decide what arrives instead of the server.
// At the end, once for real.
const {
    assert,
    browserTest,
    choose,
    join,
    menu,
    PHONE,
    shot,
    sleep,
    spills,
    toucher,
    TV,
    until,
  } = require('./helpers'),
  say = require('../games/say');
const SMALL = { ...PHONE, viewport: { width: 320, height: 568 } },
  ME = { name: 'Wwwwwwwwwwww', color: '#e83e9c', icon: 'ghost' },
  WHO = ['Zoe', 'Bob', 'Dee'].map(name => ({ id: name, name })),
  BET = {
    id: 'g 2',
    title: say('Who’ll get the most points in round {n}?', { n: 2 }),
    note: say('Only with points from this game'),
    who: [{ id: 'me', name: say('Me!') }, ...WHO],
    odds: 4,
    min: 50,
    max: 200,
    step: 10,
    start: 50,
    mine: null,
    closedSecs: 1.5,
  };
browserTest(
  async ({ server, browser, open, phone, tv, state }) => {
    const problems = [];
    const fake = async (options, where = '/') => {
      const p = await (await browser.newContext(options)).newPage();
      await p.addInitScript(() => {
        window.sent = [];
        window.WebSocket = function () {
          window.sock = this;
          this.readyState = 1;
          this.close = () => {};
          this.send = x => window.sent.push(JSON.parse(x));
        };
      });
      p.on('pageerror', e => problems.push(e.message));
      await p.goto(server.url + where);
      p.show = (v, { secs = 88, lang = 'en', ...more } = {}) =>
        p.evaluate(
          m =>
            window.sock.onmessage({
              data: JSON.stringify({ ...m, deadline: m.secs && Date.now() + m.secs * 1000, now: Date.now() }),
            }),
          {
            t: 'view',
            ver: 1,
            uid: 'g',
            secs,
            lang,
            ...more,
            v: say.render(lang, v),
          }
        );
      return p;
    };

    // The clock comes and goes slowly, and leaves nothing behind.
    async function fades(p, on, what) {
      const look = () =>
        p.evaluate(() => {
          showTime();
          const { opacity, visibility, display, transitionProperty } = getComputedStyle($('timer'));
          return { opacity: +opacity, seen: visibility === 'visible' && display !== 'none', transitionProperty };
        });
      const first = await look();
      assert(first.transitionProperty.includes('opacity'), what + ': no transition');
      await sleep(500);
      const { opacity, seen } = await look();
      assert.deepEqual([opacity, seen], on ? [1, true] : [0, false], what);
      return first;
    }
    // ---- the bar: the horn exactly in the middle, and nothing cut off or on top of something else
    for (const options of [SMALL, { ...PHONE, viewport: { width: 375, height: 600 } }, PHONE]) {
      const p = await fake(options),
        width = options.viewport.width;
      for (const lang of ['en', 'tl'])
        for (const [score, secs, more] of [
          [0, 8],
          ['999,999', 88],
          ['999,999', 600],
          ['999,999', 88, { paused: true }],
          ['1,000,000,000', 88, { paused: true }],
        ])
          for (const bet of [null, BET, { ...BET, mine: { who: 'me', amt: 50, text: 'x' } }]) {
            await p.show({ me: ME, score, horn: true, title: 'x', bet }, { secs, lang, ...more });
            await p.evaluate(() => showTime());
            const at = [width, lang, score, secs, more ? 'paused' : '', bet ? (bet.mine ? 'placed' : 'open') : ''].join(
              ' '
            );
            const r = await p.evaluate(() => {
              const of = q => document.querySelector(q).getBoundingClientRect().toJSON(),
                cut = [...document.querySelectorAll('#timer, #points')]
                  .filter(e => e.scrollWidth > e.clientWidth + 1 && e.clientWidth)
                  .map(e => e.id);
              return {
                cut,
                horn: of('#horn'),
                me: of('#me'),
                timer: of('#timer'),
                score: of('#score'),
                points: of('#points'),
                bar: of('#bar'),
                text: document.querySelector('#status').textContent,
              };
            });
            assert(
              Math.abs((r.horn.left + r.horn.right) / 2 - width / 2) < 0.6,
              at + ': the horn is at ' + (r.horn.left + r.horn.right) / 2
            );
            assert(r.me.right <= r.horn.left + 0.5, at + ': the name is under the horn');
            for (const k of ['timer', 'score']) {
              assert(r[k].width > 20, at + ': no ' + k);
              assert(r[k].left >= r.horn.right, at + ': ' + k + ' under the horn by ' + (r.horn.right - r[k].left));
              assert(r[k].right <= width - 8, at + ': ' + k + ' off the page');
              assert(r[k].top >= r.bar.top && r[k].bottom <= r.bar.bottom, at + ': ' + k + ' out of the bar');
            }
            const over = r.timer.right > r.score.left + 0.5 && r.timer.bottom > r.score.top + 0.5;
            assert(!over, at + ': the clock is on the points');
            assert.deepEqual(r.cut, [], at + ': cut off');
            assert(r.points.left > r.score.left && r.points.right < r.score.right, at + ': the points stick out');
            assert(r.text.includes(String(score)), at);
            if (!more && score === '999,999' && secs === 88)
              assert(Math.abs(r.timer.top - r.score.top) < 3, at + ': two rows');
            if (!more && width === 320 && lang === 'en' && score === '999,999' && secs === 88) {
              await sleep(600); // the points change color slowly
              await shot(p, 'bets-ui-bar-' + (bet ? (bet.mine ? 'placed' : 'open') : 'closed'));
            }
          }
      // A breather has no clock, but does say it's paused.
      await p.show({ me: ME, score: 5, title: 'x' }, { breather: true });
      await fades(p, false, 'a breather');
      await p.show({ me: ME, score: 5, title: 'x' }, { breather: true, paused: true });
      await fades(p, true, 'paused');
      assert.equal(await p.textContent('#timer'), 'Paused');
      await p.context().close();
    }

    // ---- when the points are a button, and how you can tell
    const p = await fake({ ...SMALL, reducedMotion: 'no-preference' }),
      calm = await fake({ ...SMALL, reducedMotion: 'reduce' });
    const view = (more = {}) => ({ me: ME, score: '2,000', horn: true, title: 'Get ready…', bet: BET, ...more });
    const look = page =>
      page.evaluate(() => {
        const e = $('score'),
          s = getComputedStyle(e);
        return {
          off: e.disabled,
          bg: s.backgroundColor,
          ring: s.boxShadow,
          arrow: getComputedStyle(e, '::after').content,
          moves: s.transitionDuration,
          label: e.getAttribute('aria-label'),
          dim: s.opacity,
        };
      });
    await p.show(view({ bet: null }));
    await sleep(700);
    const plain = await look(p);
    assert(plain.off && plain.ring === 'none' && plain.arrow === 'none' && plain.dim === '1', JSON.stringify(plain));
    await p.tap('#score', { force: true });
    assert(!(await p.isVisible('.sheet')), 'a sheet without bets');
    await p.show(view());
    await sleep(700);
    const lit = await look(p);
    assert(!lit.off && lit.ring !== 'none' && lit.arrow !== 'none' && lit.bg !== plain.bg, JSON.stringify(lit));
    assert(/Place a bet/.test(lit.label) && /0\.5s/.test(lit.moves));
    await calm.show(view());
    const still = await look(calm);
    assert(still.ring !== 'none' && /^0s/.test(still.moves), 'moves anyway: ' + still.moves);
    await calm.context().close();

    // ---- the sheet
    const openSheet = async () => {
      await p.tap('#score');
      await p.waitForSelector('.stake');
    };
    const sheet = () => p.isVisible('.sheet'),
      text = () => p.textContent('#modal'),
      sent = () => p.evaluate(() => window.sent.filter(m => m.t === 'bet'));
    await sleep(200);
    assert(!(await sheet()), 'it opened by itself');
    for (const lang of ['tl', 'en']) {
      await p.show(view(), { lang });
      await openSheet();
      assert.deepEqual(await spills(p), [], lang);
      if (lang === 'tl') await p.tap('.sheet > .ghost');
    }
    assert(await p.isDisabled('text=Place bet'), 'nobody chosen yet');
    // Views keep coming: the slider being dragged and the buttons stay the same elements, with what was chosen.
    await p.tap('.picks >> text=Bob');
    await p.evaluate(() => {
      window.slider = document.querySelector('[type=range]');
      window.chosen = document.querySelector('.picks .on');
    });
    const box = await p.locator('[type=range]').boundingBox();
    await p.mouse.move(box.x + 9, box.y + box.height / 2);
    await p.mouse.down();
    for (let i = 1; i <= 8; i++) {
      await p.mouse.move(box.x + 9 + i * 20, box.y + box.height / 2);
      await p.show(view({ note: 'news ' + i, score: i, who: i }));
    }
    await p.mouse.up();
    const drawn = await p.evaluate(() => ({
      same:
        window.slider === document.querySelector('[type=range]') &&
        window.chosen === document.querySelector('.picks .on'),
      n: +window.slider.value,
      text: document.querySelector('.stake').textContent,
    }));
    assert(drawn.same, 'redrawn under a thumb');
    assert(drawn.n > 100 && drawn.n < 200, 'the slider is at ' + drawn.n);
    assert.equal(drawn.text, drawn.n + 'Could win ' + drawn.n * 3);
    await shot(p, 'bets-ui-sheet');
    // A thumb going sideways on the slider moves only that; going up or down from it scrolls the sheet, and never the page.
    await p.setViewportSize({ width: 320, height: 420 });
    const touch = await toucher(p),
      at = () =>
        p.evaluate(() => ({
          page: Math.round(scrollY),
          sheet: Math.round($('modal').scrollTop),
          n: +window.slider.value,
        })),
      swipe = async (dx, dy) => {
        const b = await p.locator('[type=range]').boundingBox(),
          x = b.x + b.width / 2,
          y = b.y + b.height / 2;
        await touch('touchStart', [x, y]);
        for (let i = 1; i <= 8; i++) {
          await touch('touchMove', [x + (dx * i) / 8, y + (dy * i) / 8]);
          await sleep(16);
        }
        await touch('touchEnd');
        await sleep(400);
      };
    const before = await at();
    await swipe(-90, 6);
    const sideways = await at();
    assert(
      sideways.n < before.n - 20 && sideways.sheet === before.sheet && sideways.page === before.page,
      JSON.stringify([before, sideways])
    );
    await swipe(4, -130);
    const up = await at();
    assert(
      up.sheet > sideways.sheet + 50 && up.page === before.page,
      'stuck on the slider: ' + JSON.stringify([sideways, up])
    );
    await p.setViewportSize(SMALL.viewport);
    await p.fill('[type=range]', String(drawn.n));
    // Somebody leaves: they stay where they are but can't be chosen, and nobody is chosen for you.
    const left = { ...BET, who: BET.who.filter(x => x.name !== 'Bob') };
    await p.show(view({ bet: left }));
    assert(await p.isDisabled('.picks >> text=Bob'));
    assert(await p.isDisabled('text=Place bet'));
    await p.show(view());
    await p.tap('.picks >> text=Bob');
    // The draft survives closing it...
    await p.tap('.sheet > .ghost');
    assert(!(await sheet()));
    await openSheet();
    assert.equal(await p.inputValue('[type=range]'), String(drawn.n));
    // ...and it gets out of the way by itself when there's something to do. A tap meant for the sheet is lost, not misplaced.
    await p.show(view({ title: 'Quick, a question', options: [{ label: 'Yes', pick: 0 }] }));
    assert(!(await sheet()), 'it covers the question');
    await p.evaluate(() => document.querySelector('.opt').click());
    await p.evaluate(() => {
      window.landed = 0;
      document.querySelector('.opt').addEventListener('pointerdown', () => window.landed++);
    });
    await p.touchscreen.tap(160, 120);
    assert.equal(await p.evaluate(() => window.landed), 0, 'a pad or map would have felt it');
    assert.equal(await p.evaluate(() => window.sent.filter(m => m.t === 'act').length), 0, 'a stray tap answered');
    await sleep(450);
    // Asked for, it stays, also when the page changes a little.
    await openSheet();
    await p.show(view({ title: 'Quick, a question', options: [{ label: 'Yes', pick: 0, mine: true }] }));
    assert(await sheet());
    assert.equal(await p.getAttribute('.picks >> text=Bob', 'aria-pressed'), 'true');
    // Placing it: shown instead, and it can be changed.
    await p.tap('text=Place bet');
    assert.deepEqual(await sent(), [{ t: 'bet', id: 'g 2', who: 'Bob', amt: drawn.n }]);
    const mine = { ...BET, mine: { who: 'Bob', amt: 120, text: '120 on Bob!' } };
    await p.show(view({ bet: mine }));
    assert(/120 on Bob!.*Could win 360/.test(await text()), await text());
    await p.tap('text=Change bet');
    assert.equal(await p.inputValue('[type=range]'), '120');
    await p.tap('.picks >> text=Dee');
    await p.show(view({ bet: { ...BET, mine: { who: 'Zoe', amt: 60, text: '60 on Zoe!' } } }));
    assert(/60 on Zoe!/.test(await text()), 'placed on this player’s other phone');
    // Time runs out: said at once, and gone after a second and a half. What was placed still counts, and it says so.
    const start = Date.now();
    await p.show(view({ bet: null }));
    assert(/Betting is closed.*60 on Zoe!/.test(await text()), await text());
    await shot(p, 'bets-ui-closed');
    await p.show(view({ bet: null, note: 'more news' }));
    await p.waitForSelector('.sheet', { state: 'detached' });
    const took = Date.now() - start;
    assert(took > 1400 && took < 2200, 'closed after ' + took);
    await sleep(450);
    // The next round is another bet, with nothing filled in. A sheet for one round never turns into one for the next.
    await p.show(view());
    await openSheet();
    await p.tap('.picks >> text=Zoe');
    await p.show(view({ bet: { ...BET, id: 'g 3' } }));
    assert(/Betting is closed/.test(await text()));
    await p.tap('.sheet > .ghost');
    await openSheet();
    assert.equal(await p.locator('.picks .on').count(), 0);
    // The server says it was too late, before the next view.
    await p.evaluate(() => window.sock.onmessage({ data: '{"t":"late"}' }));
    assert(/Betting is closed/.test(await text()));
    await sleep(2100);
    await p.evaluate(() => window.sock.onmessage({ data: '{"t":"late"}' }));
    assert(!(await sheet()) && /Betting is closed/.test(await p.textContent('#toast')), 'without the sheet: a message');
    // Another sheet isn't touched by any of this.
    const you = { from: null, sit: { label: 'Sit out', send: { t: 'sit' } } };
    await p.show(view({ you, settings: { mine: [] }, bet: { ...BET, id: 'g 3' } }));
    await menu(p, 'Settings');
    await p.show(
      view({
        you,
        settings: { mine: [] },
        title: 'New',
        options: [{ label: 'Yes', pick: 0 }],
        bet: { ...BET, id: 'g 3' },
      })
    );
    assert(await sheet(), 'closed the settings');
    await p.context().close();

    // ---- the TV: a clock with its icon, dice that count bets, and afterwards who bet what
    const t = await fake(TV, '/tv'),
      chips = [
        { ...ME, name: 'Ann: 200 on Bob', points: '+600', won: true, done: true },
        { ...ME, name: 'Cy: 50 on Ann', points: '−50', done: true },
      ],
      round = { kicker: 'Round 2', title: 'What?', options: [{ text: 'A' }, { text: 'B' }] };
    const top = () =>
      t.evaluate(() => {
        showTime();
        const shown = id =>
          getComputedStyle($(id)).display !== 'none' &&
          (id !== 'timer' || $(id).classList.contains('on')) &&
          $(id).textContent;
        return {
          time: shown('timer'),
          icon: !!document.querySelector('#timer svg'),
          bets: shown('bets'),
          jump: !!document.querySelector('.jump'),
          drawn: window.drawn,
        };
      });
    await t.show({ ...round, bets: 0 }, { breather: true });
    await fades(t, false, 'a TV that opens without a countdown');
    await t.show({ ...round, bets: 0 });
    const half = await fades(t, true, 'a countdown on the TV');
    assert(half.opacity < 1, 'it appeared at once');
    await t.show({ ...round, bets: 0 }, { breather: true });
    assert((await fades(t, false, 'the end of a countdown')).opacity > 0, 'it was gone at once');
    assert.equal(await t.textContent('#timer'), '88', 'the time changed while it faded');
    await t.show({ ...round, bets: 0 });
    assert.deepEqual(await top(), { time: '88', icon: true, bets: false, jump: false, drawn: undefined });
    await t.evaluate(() => {
      const real = draw;
      window.drawn = 0;
      draw = v => (window.drawn++, real(v));
    });
    await t.show({ ...round, bets: 2 });
    assert.deepEqual(
      await top(),
      { time: '88', icon: true, bets: '2', jump: true, drawn: 0 },
      'a bet must not redraw the board'
    );
    await shot(t, 'bets-ui-tv');
    await t.show({ ...round, reveal: true, chips }, { breather: true });
    assert.equal((await top()).time, false);
    const chip = () =>
      t.evaluate(() => [...document.querySelectorAll('.chip')].map(e => [e.textContent, +getComputedStyle(e).opacity]));
    assert.deepEqual(
      await chip(),
      chips.map(x => [x.name + x.points, 0]),
      'not before the answer'
    );
    await t.evaluate(() => (window.first = document.querySelector('.chip')));
    await t.show({ ...round, reveal: true, chips, bets: 1 }, { breather: true });
    assert(await t.evaluate(() => window.first === document.querySelector('.chip')), 'a new bet started them over');
    await sleep(2600);
    assert.deepEqual(
      (await chip()).map(x => x[1]),
      [1, 1]
    );
    await shot(t, 'bets-ui-tv-after');
    await t.context().close();
    assert.deepEqual(problems, []);

    // ---- for real: the rules, a bet, and the results
    await join(phone, 'Mom');
    const zoe = await open(PHONE);
    await zoe.goto(server.url + '/?c=' + state().code);
    await join(zoe, 'Zoe');
    await phone.tap('text=Choose a game');
    await phone.tap('.gcard:has-text("Brain Freeze")');
    await phone.waitForFunction(() => ![...document.querySelectorAll('#ctl button')].some(b => b.disabled));
    await phone.tap('text=Skip ahead');
    await phone.waitForSelector('text=Tap your points to bet', { timeout: 9000 });
    assert.equal(await phone.locator('#main button').count(), 0, 'just the rules');
    await phone.tap('#score.open');
    await phone.tap('.picks >> text=Zoe');
    await phone.fill('[type=range]', '300');
    await phone.tap('text=Place bet');
    await phone.waitForSelector('text=300 on Zoe!');
    await tv.waitForSelector('#bets:has-text("1")');
    assert(!/300/.test(await tv.textContent('body')), 'it’s a secret');
    await phone.evaluate(() => net.send({ t: 'skip' }));
    await phone.waitForSelector('text=Betting is closed');
    await until(() => state().players[0].bank === 1700, 'the stake', 3000);
    await phone.waitForSelector('.sheet', { state: 'detached', timeout: 3000 });

    // The bar in a game: everything there is to bet and spend, not the score, which is 0.
    const shows = (p, n) =>
      p.waitForFunction(n => document.querySelector('#points').textContent === n, n, { timeout: 5000 });
    await shows(phone, '1,700');
    await shows(zoe, '2,000');
    // The host allows only points from this game: 500, of which the bet took 300.
    await phone.evaluate(() => net.send({ t: 'set', id: 'spend', value: 'game' }));
    await shows(phone, '200');
    await shows(zoe, '500');
    await phone.evaluate(() => net.send({ t: 'menu' }));
    await shows(phone, '2,000');
  },
  { secs: 90 }
); // half a minute by itself
