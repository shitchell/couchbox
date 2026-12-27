// "Move my player" on real pages: everything arrives on the other phone, both are one player, and whoever was there is asked about
// first. And a pretend iPhone, where an app that was just installed offers it by itself, once.
const { assert, bare, browserTest, crookedRows, join, menu, PHONE, sleep, spills, until } = require('./helpers');
const all = page =>
  page.evaluate(() => {
    const o = {};
    for (const k of ['me', 'told', 'games', 'since', 'seen']) o[k] = JSON.parse(localStorage[k] || 'null');
    return { ...o, room: localStorage.room };
  });
const sheet = page => page.textContent('.sheet h1'),
  open = async page => {
    await menu(page, 'Settings');
    await page.tap('.sheet >> text=Move my player');
  },
  codeOn = async page => {
    await open(page);
    await page.tap('text=Show a code');
    await page.waitForSelector('.movecode');
    return page.textContent('.movecode');
  },
  type = async (page, code) => {
    await page.fill('.sheet .codein', code);
    await page.tap('text=Bring my player here');
  },
  news = (page, text) => page.waitForSelector('.sheet .news:has-text("' + text + '")'),
  inRoom = page => page.waitForSelector('#me:not(:empty)');
const IPHONE = {
  ...PHONE,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
};

browserTest(
  async ({ server, state, browser, open: visit, phone, bot, code: roomCode }) => {
    const iphone = async (standalone, options = IPHONE) => {
      const p = await (await browser.newContext(options)).newPage();
      await p.addInitScript(standalone => {
        Object.defineProperty(navigator, 'standalone', { get: () => standalone });
      }, standalone);
      await p.goto(server.url);
      await p.waitForSelector('.codein');
      return p;
    };
    await join(phone, 'Mom');
    const zoe = bot('Zoe');
    await until(() => zoe.view, 'Zoe');
    // A long history (it takes several messages), questions, hearts, and settings
    await phone.evaluate(() => {
      const me = keep.me(),
        other = { id: 'b'.repeat(16), name: 'Zoé', icon: 'owl', color: '#2f7fff', score: 5 };
      keep.addGames(
        Array.from({ length: 480 }, (_, i) => ({
          at: 1.7e12 + i * 1e6,
          game: 'maze',
          title: 'Lights Out',
          players: [{ id: me.id, name: 'Mom', icon: me.icon, color: me.color, score: 9 }, other],
          pairs: { ko: { [me.id]: { [other.id]: [1, 2] } } },
        })),
        'WXWX'
      );
      const seen = {};
      for (let i = 0; i < 5000; i++) seen[(i + 0x10000000).toString(16)] = 28000000 + i;
      keep.addSeen(seen);
      net.send({ t: 'fav', game: 'maze', on: true });
      net.send({ t: 'prefer', id: 'from', value: ['PH'] });
      net.send({ t: 'profile', name: 'Mom', icon: 'crown', color: '#9b30d9' });
    });
    await phone.waitForFunction(() => keep.me().icon === 'crown' && keep.me().prefs.from.length);
    const before = await all(phone);
    assert(JSON.stringify(before).length > 2e5);

    // ---- to a new phone, from its join page
    const code = await codeOn(phone);
    assert.match(code, /^\w{3} \w{3} \w{3}$/);
    assert((await phone.textContent('.sheet')).includes('127.0.0.1:' + server.port), 'where to go with it');
    for (const [width, height] of [
      [320, 568],
      [390, 664],
    ]) {
      await phone.setViewportSize({ width, height });
      assert.deepEqual(await spills(phone), []);
    }
    zoe.say({ t: 'profile', name: 'Zoe', icon: 'owl' });
    await sleep(300);
    assert.equal(await phone.textContent('.movecode'), code, 'a redraw took the code away');
    const second = await visit(PHONE);
    await second.waitForSelector('.codein');
    assert.deepEqual(await crookedRows(second), [], 'join page');
    await second.tap('text=Move my player');
    assert.equal(await sheet(second), 'Move my player');
    assert(!(await second.isVisible('text=Show a code')), 'there is nobody here to show one for');
    await type(second, 'BCD');
    await news(second, 'A code has 9 letters.');
    await type(second, 'BCD BCD BCD');
    await news(second, 'That code doesn’t work');
    assert.deepEqual(await spills(second), []);
    await type(second, code.toLowerCase());
    await inRoom(second); // into the same room, without typing anything else
    await news(phone, 'Done! Your player is on the other phone now too.');
    assert.deepEqual(await spills(phone), []);
    assert.deepEqual(await all(second), await all(phone), 'the phones differ');
    const { me, games, seen } = await all(second);
    assert.deepEqual(
      [me.name, me.icon, me.color, me.favs, me.prefs.from],
      ['Mom', 'crown', '#9b30d9', ['maze'], ['PH']]
    );
    assert.deepEqual([me.token, me.bank, games, seen], [before.me.token, before.me.bank, before.games, before.seen]);
    assert.equal(state().players.length, 2, 'a second Mom');
    await second.tap('#me');
    await second.tap('.menu >> text=History');
    assert((await second.textContent('.sheet')).includes('480 games'));
    await second.tap('text=Close');

    // ---- one player: a change on either shows on both, and it works on after a reload
    await second.evaluate(() => net.send({ t: 'profile', name: 'Mama', icon: 'crown' }));
    await phone.waitForFunction(() => keep.me().name === 'Mama');
    await phone.tap('text=Back');
    await second.reload();
    await inRoom(second);
    await phone.reload();
    await inRoom(phone);
    assert.deepEqual((await all(second)).me, (await all(phone)).me);

    // ---- where somebody else already is: first a question, that says who goes
    const third = await visit(PHONE, '/?c=' + roomCode);
    await join(third, 'Dad');
    const dad = await all(third),
      tab = await third.context().newPage(); // the same player in another tab
    await tab.goto(server.url);
    await inRoom(tab);
    const again = await codeOn(phone);
    await open(third);
    await type(third, again);
    await third.waitForSelector('text=Put Mama here instead of Dad?');
    const question = await third.textContent('.sheet');
    assert(question.includes('Dad disappears from this phone') && question.includes('2,000 points'), question);
    assert.deepEqual(await spills(third), []);
    await third.tap('text=Cancel');
    assert.deepEqual((await all(third)).me, dad.me, 'replaced after Cancel');
    await open(third);
    await type(third, again);
    await news(third, 'That code doesn’t work'); // it was used
    await phone.tap('text=Back');
    await phone.tap('text=Close');
    await type(third, await codeOn(phone));
    await third.tap('text=Replace Dad');
    for (const p of [third, tab]) {
      await p.waitForFunction(() => /Mama/.test(document.getElementById('me').textContent));
      assert.equal((await all(p)).me.id, me.id);
    }
    await sleep(500);
    assert.equal((await all(third)).me.id, me.id, 'the other tab brought Dad back');
    assert.deepEqual((await all(third)).games, before.games);

    // ---- where this same player is already
    await phone.tap('text=Back');
    await phone.tap('text=Close');
    await third.evaluate(() =>
      keep.addGames([{ at: 1.8e12, game: 'fib', title: 'Fib Factory', players: keep.games()[0].players }], 'WXWZ')
    );
    await open(third);
    await type(third, await codeOn(phone));
    await third.waitForSelector('text=You’re Mama here already');
    await third.tap('text=Yes, take them');
    await third.waitForLoadState();
    await inRoom(third);
    assert.equal((await all(third)).games.length, 481, 'its own history went');

    // ---- the server starts again: that code is gone, nothing else is
    await phone.tap('text=Back');
    await phone.tap('text=Close');
    const lost = await codeOn(phone);
    const app = await iphone(true);
    assert.equal(await sheet(app), 'Played Couchbox before?');
    assert.deepEqual(await spills(app), []);
    await server.restart();
    await app.waitForFunction(() => document.getElementById('over').style.display === 'none');
    await type(app, lost);
    await news(app, 'nothing is lost');

    // ---- an iPhone's new app: the sheet, until it's answered
    assert.equal(await app.locator('.sheet li').count(), 4);
    assert(!(await app.isVisible('text=This screen is the TV')), 'there is no way back from there');
    await app.reload(); // iPhones do that while you're in Safari for the code
    assert.equal(await sheet(app), 'Played Couchbox before?');
    const buttons = await app
      .locator('.sheet button')
      .evaluateAll(l => l.map(b => [b.textContent, b.offsetWidth, b.offsetHeight >= 44]));
    assert.deepEqual(
      buttons.map(b => b[0]),
      ['Bring my player here', 'Start fresh']
    );
    assert.deepEqual(buttons[0].slice(1), buttons[1].slice(1), 'one is easier to tap');
    await inRoom(phone);
    await phone.tap('text=Make a new code');
    await phone.waitForFunction(old => document.querySelector('.movecode').textContent !== old, lost);
    await type(app, await phone.textContent('.movecode'));
    await inRoom(app);
    assert.equal((await all(app)).me.id, me.id);
    await app.reload();
    await inRoom(app);
    assert(!(await app.isVisible('.sheet')));

    const other = await iphone(true);
    await other.tap('text=Start fresh');
    assert(!(await other.isVisible('.sheet')));
    await other.reload();
    await other.waitForSelector('.codein');
    assert(!(await other.isVisible('.sheet')), 'it came twice');

    // ---- not in Safari, where Settings says how to install it, and not on Android
    const safari = await iphone(false);
    assert(!(await safari.isVisible('.sheet')));
    await safari.fill('.codein', roomCode);
    await join(safari, 'Kid');
    await menu(safari, 'Settings');
    await safari.tap('text=Install Couchbox');
    assert.deepEqual(await safari.locator('.sheet li').allTextContents(), [
      'Tap your browser’s Share button',
      'Tap Add to Home Screen',
      'Open Couchbox from there',
    ]);
    const android = await visit(PHONE);
    await android.waitForSelector('.codein');
    assert(!(await android.isVisible('.sheet')));

    // ---- no room to keep it all: as if nothing happened. And an odd copy never stops the page.
    const full = await safari.evaluate(() => {
      const kept = () => JSON.stringify(Object.entries(localStorage).sort()),
        before = kept(),
        real = Storage.prototype.setItem,
        { me } = JSON.parse(keep.pack());
      Storage.prototype.setItem = function (k, v) {
        if (k === 'seen' && v.length > 1e4) throw Error('full');
        real.call(this, k, v);
      };
      const seen = {};
      for (let i = 0; i < 5000; i++) seen[i + 0x10000000] = 1;
      const worked = keep.unpack({
        me: { ...me, id: 'e'.repeat(16) },
        games: [],
        since: {},
        seen,
        told: {},
        room: null,
      });
      Storage.prototype.setItem = real;
      return [worked, kept() === before];
    });
    assert.deepEqual(full, [false, true]);
    await safari.evaluate(() => {
      setLang({ toString: 1, valueOf: 1 });
      face({ icon: 'constructor', color: '#2f7fff' });
    });

    // ---- in the other language everything is translated, and it fits
    const small = { ...IPHONE, viewport: { width: 320, height: 568 }, locale: 'fil-PH' },
      ate = await iphone(true, small);
    const real = await ate.evaluate(() => document.querySelector('.sheet h1').textContent);
    assert.equal(real, 'Nakapaglaro ka na ba ng Couchbox?');
    assert.deepEqual(await spills(ate), []);
    const words = await ate.evaluate(() => {
      const shown = [];
      keep.me({ id: 'x', name: 'Ate', bank: 5, prefs: {} });
      openMove();
      for (const m of [
        {},
        { no: 'wrong' },
        { no: 'tries' },
        { no: 'busy' },
        { no: 'letters' },
        { no: 'bad' },
        { code: 'WWWWWWWWW' },
        { used: true },
      ]) {
        move = { typed: '', ...m };
        drawModal();
        shown.push(document.querySelector('.sheet').innerText);
        const e = document.querySelector('.movecode');
        if (e && e.scrollWidth > e.clientWidth) shown.push('TOO WIDE');
      }
      return shown;
    });
    assert(!words.includes('TOO WIDE'), 'the widest code doesn’t fit');
    assert(!/\b(your|the other|again)\b/i.test(words.join()), words.join('\n'));
    assert(!server.log().includes(code.replace(/ /g, '')));
  },
  { env: { BETS: '0' }, secs: 100 }
);
