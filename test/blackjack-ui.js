// Blackjack on real pages: alone, from the menu to the end with real taps, then a full table with bots. Looks at what's on the TV and
// the phone as text and boxes: what overlaps, sticks out or is too small to read, and that the dealer's card is hidden until it's shown.
const { assert, bringTo, browserTest, crookedRows, join, menu, shot, sleep, spills, until } = require('./helpers');
// Boxes on the TV: everything in view, nothing over anything else, and letters as tall as a couch needs.
const tvProblems = page =>
  page.evaluate(() => {
    const out = [],
      box = e => e.getBoundingClientRect(),
      main = box(document.getElementById('main')),
      hits = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1,
      parts = [...document.querySelectorAll('.board, .msg, .seat')];
    parts.forEach((e, i) => {
      const r = box(e);
      if (r.top < main.top - 1 || r.bottom > main.bottom + 1 || r.left < 0 || r.right > innerWidth)
        out.push('outside: ' + e.textContent);
      parts.slice(i + 1).forEach(o => hits(r, box(o)) && out.push('overlap: ' + e.textContent + ' / ' + o.textContent));
    });
    document.querySelectorAll('.seat').forEach(e => {
      const own = box(e),
        cards = [...e.querySelectorAll('.pc')],
        sum = e.querySelector('.sum'),
        [name, stack] = [e.querySelector('.top > span'), e.querySelector('.top > b')];
      if (cards.some(x => box(x).right > own.right || box(x).bottom > own.bottom)) out.push('cards: ' + e.textContent);
      if (sum && cards.some(x => hits(box(x), box(sum)))) out.push('total on the cards: ' + e.textContent);
      if (hits(box(name), box(stack)) || box(stack).right > own.right) out.push('name and stack: ' + e.textContent);
    });
    const size = s => parseFloat(getComputedStyle(document.querySelector(s)).fontSize) / innerWidth;
    if (document.querySelector('.seat .sum') && size('.seat .sum') < 0.017)
      out.push('small total ' + size('.seat .sum'));
    if (size('.msg') < 0.017) out.push('small message ' + size('.msg'));
    return out;
  });
const none = (list, where) => assert(!list.length, where + ':\n' + list.join('\n'));
const phoneProblems = async page => [
  ...(await spills(page)),
  ...(await crookedRows(page)),
  ...(await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('#main button').forEach(e => {
      const r = e.getBoundingClientRect();
      if (r.height < 34) out.push('low button: ' + e.textContent);
    });
    return out;
  })),
];
browserTest(
  async ({ state, tv, phone }) => {
    await join(phone, 'Mom');
    await sleep(300);
    // With one player it's offered at all, and one vote is everybody's.
    await phone.click('text=Choose a game');
    await phone.click('.gcard:has-text("Points Poker")');
    await phone.waitForSelector('text=Set up the table', { timeout: 9000 });
    assert.equal(state().g.opt.kind, 'blackjack');
    assert.equal(state().g.opt.buy, 'small');
    await phone.click('text=Deal the cards!');
    await tv.waitForSelector('text=You all play against the dealer');
    assert.equal(await tv.locator('.sp-rule').count(), 4);
    await phone.click('text=Skip ahead');

    // One game. Plays by tapping, and looks at every screen on the way.
    const seen = {},
      look = async what => {
        if (seen[what]) return;
        seen[what] = true;
        await sleep(200);
        none(await tvProblems(tv), 'TV, ' + what);
        none(await phoneProblems(phone), 'phone, ' + what);
        if (process.env.SHOTS) for (const [page, name] of [[tv, 'tv'], [phone, 'phone']]) await shot(page, 'blackjack-' + what + '-' + name); // prettier-ignore
      };
    // The moment can be over before the finger lands.
    const tap = what => phone.click(what, { timeout: 1000 }).catch(() => {});
    async function play(prefix) {
      const start = Date.now();
      let hidden = 0;
      while (state().screen === 'game') {
        assert(Date.now() - start < 150000, 'never ends, in ' + state().g.phase);
        const { g } = state(),
          id = state().players[0].id;
        if (g.phase === 'stake' && (await phone.$('[type=range]'))) {
          await look(prefix + 'bet');
          const steps = await phone.locator('.presets button').allTextContents();
          if (!steps.length) continue; // time was up
          assert.deepEqual(steps, ['Min', 'A quarter', 'Half', 'All in']);
          // All of it, tapped and read in one go: the time to bet can end at any moment.
          const all = await phone.evaluate(() => {
            const [, , , most] = document.querySelectorAll('.presets button');
            if (!most) return null;
            most.click();
            return +document.querySelector('[type=range] + button').textContent.replace(/\D/g, '');
          });
          const now = state().g || {};
          if (all === null || now.phase !== 'stake' || now.n !== g.n) continue; // or it's another hand by now
          assert.equal(all, g.stack[id], 'the whole stack can be bet: ' + JSON.stringify([g.stack, g.bought, g.h]));
          const placed = () => state().screen !== 'game' || state().g.h.bet[id] || state().g.phase !== 'stake'; // or it's over
          // Again if it was missed: a busy machine can take longer than a tap waits.
          for (let i = 0; i < 5 && !placed(); i++) {
            await tap('.presets >> text=Min');
            await tap('[type=range] + button');
            await until(placed, 'the bet', 1500).catch(() => {});
          }
          await until(placed, 'the bet');
        } else if (g.phase === 'play') {
          // How many face-down cards while somebody is deciding: all in one look, as it can move on any moment.
          const down = await tv.evaluate(() =>
            document.querySelector('.seat.turn .pc') ? document.querySelectorAll('.board .down').length : null
          );
          if (down !== null) {
            assert.equal(down, 1, 'the dealer’s second card');
            hidden++;
          }
          await look(prefix + 'play');
          if (await phone.$('#main button:has-text("Take another card")')) {
            const { n } = require('../packs/cards/lib/twenty-one').total(g.h.hole[id]);
            await tap('#main button:has-text("' + (n < 16 ? 'Take another card' : 'Stop here') + '")');
          }
        } else if (g.phase === 'dealer') await look(prefix + 'dealer');
        else if (g.phase === 'show') {
          await look(prefix + 'show');
          await tap('#ctl >> text=Skip ahead');
        }
        await sleep(120);
      }
      assert(hidden, 'no hand was played');
    }
    await play('alone-');
    await tv.waitForSelector('text=/wins!/');
    const [p] = state().players;
    assert.equal(p.bank, 2000 + p.score, 'the bank after a game that counts');
    console.log('alone:', p.score, await tv.textContent('.title'));

    // Eleven bots: a full table.
    await phone.click('text=Back to menu');
    await menu(phone, 'Settings');
    for (let i = 0; i < 11; i++) {
      await phone.click('[role=dialog] >> text=Add a bot');
      await until(() => state().players.length === i + 2, 'a bot');
    }
    await phone.keyboard.press('Escape');
    await phone.evaluate(() => closeModal());
    await until(() => state().players.length === 12, 'the bots');
    await phone.click('.gcard:has-text("Points Poker")');
    await phone.waitForSelector('text=Set up the table', { timeout: 30000 });
    assert.equal(await phone.locator('.on >> text=Blackjack').count(), 0, 'with more people, what the room remembers');
    await phone.click('text=Blackjack');
    await phone.click('text=Deal the cards!');
    await sleep(300);
    await phone.click('text=Skip ahead');
    await play('full-');
    const s = state();
    assert(s.g.practice && s.players[0].bank === p.bank, 'practice');
    assert(
      s.players.slice(1).every(x => s.g.usual[x.id]),
      'every bot bet'
    );
    console.log('full table:', s.players.map(x => x.score).join(' '));

    // The worst that can be on the TV: long hands, big stacks, long names; and as many cards on a phone.
    await phone.evaluate(() => {
      window.act = function () {};
    });
    for (const n of [1, 5, 8, 9, 12]) {
      const problems = await (async () => {
        await bringTo(tv, 'tv', ['poker']);
        await tv.evaluate(n => {
          const seats = [];
          for (let i = 0; i < n; i++)
            seats.push({
              name: 'Wwwwwwwwwwww'.slice(0, 12 - (i % 5)),
              color: '#e6194b',
              icon: 'ghost',
              stack: i % 2 ? '1,000,000,000' : '50,000',
              bet: i % 2 ? '500,000,000' : '2,500',
              said: 'deciding…',
              sum: i % 3 ? '20' : '10/20',
              cards: ['Ts', 'Ah', '2d', '2c', 'As', 'Ad', 'Ac', '2s', 'Ah'].slice(0, 2 + (i % 8)),
              turn: i % 2 === 0,
            });
          draw({
            kicker: 'x',
            poker: {
              dealer: { cards: ['Ts', 'Ah', '2d', '2c', 'As', 'Ad', 'Ac'], sum: '8/18' },
              msg: 'The dealer has 13, and takes a card…',
              seats,
            },
            foot: { url: 'x', code: 'ABCD' },
          });
          fit();
        }, n);
        return tvProblems(tv);
      })();
      none(problems, n + ' at the table');
      if (process.env.SHOTS) await shot(tv, 'blackjack-worst-' + n);
    }
  },
  { env: { BETS: '0', SPEED: '3' }, secs: 200 }
);
