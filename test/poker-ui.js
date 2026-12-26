// Three players, real taps: bet with the slider and presets, hide cards, reach a showdown; End game refunds the bets.
const { assert, browserTest, choose, join, shot, sleep } = require('./helpers');
browserTest(
  async ({ state, tv, phone, bot }) => {
    await join(phone, 'Mom');
    let callers = true;
    for (const name of ['Zoe', 'Guy'])
      bot(name, (v, ws) => {
        const turn = v.poker && v.poker.turn;
        if (callers && turn) setTimeout(() => ws.say({ t: 'act', a: { k: turn.k, do: 'call' } }), 100);
      });
    await sleep(400);
    await choose(phone, 'Points Poker');
    await phone.waitForSelector('text=Set up the table', { timeout: 9000 });
    await phone.click('text=Deal the cards!');
    await sleep(300);
    await phone.click('text=Skip ahead');
    let seen = false,
      shown = false,
      raised = false,
      steps = 0;
    const t0 = Date.now();
    while (Date.now() - t0 < 28000 && !(shown && raised && seen)) {
      const g = state().g;
      if (g.phase === 'show' && g.h.show && !shown) {
        shown = true;
        await sleep(300);
        await shot(tv, 'poker-ui-show');
        await phone.click('text=Skip ahead');
      } else if (g.phase === 'show') await phone.click('text=Skip ahead');
      else if (await phone.$('.call')) {
        if ((await phone.$('.presets')) && g.h.board.length >= 3 && !raised) {
          await phone.click('.presets >> text=Half pot');
          const txt = await phone.textContent('#main button:has-text("Bet "), #main button:has-text("aise to")');
          const over = await phone.evaluate(() => {
            const r = [...document.querySelectorAll('#main > *, #ctl > *')]
                .filter(e => e.textContent && e.offsetHeight)
                .map(e => [e.textContent.slice(0, 20), e.getBoundingClientRect()]),
              o = [];
            r.forEach(([a, x], i) =>
              r.slice(i + 1).forEach(([b, y]) => {
                if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1)
                  o.push(a + ' / ' + b);
              })
            );
            return o;
          });
          assert.deepEqual(over, [], 'overlapping');
          assert(/high|air|traight|lush|hree|our/.test(await phone.textContent('.best')), 'hint');
          await shot(phone, 'poker-ui-phone');
          await shot(tv, 'poker-ui-tv');
          seen = true;
          await phone.click('text=Hide my cards');
          assert.equal(await phone.locator('.mycards .down').count(), 2);
          await phone.click('text=Show my cards');
          assert.equal(await phone.locator('.mycards .down').count(), 0);
          await phone.click('text=' + txt);
          await sleep(150);
          const n = +txt.replace(/\D/g, '');
          assert(
            state().g.h.high === n || Object.values(state().g.h.put).some(x => x >= n),
            'bet did not register ' + txt
          );
          console.log('bet placed:', txt);
          raised = true;
        } else await phone.click('.call');
        steps++;
      }
      await sleep(120);
    }
    assert(shown && raised, 'showdown ' + shown + ' raise ' + raised);
    console.log('showdown reached');
    callers = false;
    await sleep(1500);
    const before = state().players.map(x => x.bank);
    await phone.click('#ctl >> text=End game');
    assert.equal(state().screen, 'game', 'ended without asking');
    await phone.click('[role=dialog] >> text=End game');
    await sleep(400);
    const s = state();
    assert.equal(s.screen, 'menu');
    assert.equal(
      s.players.reduce((t, x) => t + x.bank, 0),
      6000,
      'points vanished'
    );
    console.log(
      'ended early, banks',
      s.players.map(x => x.name + ' ' + x.bank).join(', '),
      '| phone header',
      await phone.textContent('#score')
    );
  },
  { env: { BETS: '0' } }
);
