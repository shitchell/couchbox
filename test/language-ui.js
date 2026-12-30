// Real pages in two languages: the join screen, changing it in the middle of things, the TV's, and where people are from.
// Taglish here is English in brackets (see pretend() in helpers.js), so what isn't translated shows.
const {
  assert,
  bare,
  bringTo,
  browserTest,
  choose,
  crookedRows,
  join,
  menu,
  PHONE,
  skipTo,
  sleep,
  spills,
  until,
} = require('./helpers');
const PH = { ...PHONE, locale: 'fil-PH' },
  SMALL = { ...PHONE, viewport: { width: 320, height: 568 } };
// Everything you can be in the middle of, drawn without a server: the language changes and nothing is lost.
async function forms(page, { allTaglish, allEnglish, fits }) {
  await bringTo(page, 'play');
  await page.evaluate(() => {
    net.send = () => true;
    const real = draw;
    window.draw = () => {}; // or the server's next word about the rooms nearby puts the join page in place of what we show
    window.show = v => {
      relabel();
      real((window.view = { me: { name: 'Ate', color: '#e6194b', icon: 'cat' }, score: 0, ...v }));
    };
  });
  // look: what has to stay the same
  async function keeps(what, v, use, look) {
    await page.evaluate(v => window.show(v), v);
    await allTaglish(page, what, ['Ate']);
    await fits(page, what);
    await use();
    await sleep(60); // the next frame
    await allTaglish(page, what + ', used', ['Ate']);
    await fits(page, what + ', used');
    const before = await page.evaluate(look);
    for (const [to, check] of [
      ['en', allEnglish],
      ['tl', p => allTaglish(p, what + ', back', ['Ate'])],
    ]) {
      await page.evaluate(to => {
        window.painted = {};
        setLang(to);
        window.show(window.view);
      }, to);
      await sleep(60);
      await check(page, what);
      assert.deepEqual(await page.evaluate(look), before, what + ' forgot something');
    }
    return before;
  }
  const box = async selector => (await page.$(selector)).boundingBox(),
    drag = async (selector, from, to) => {
      const { x, y } = await box(selector);
      await page.mouse.move(x + from[0], y + from[1]);
      await page.mouse.down();
      await page.mouse.move(x + to[0], y + to[1], { steps: 4 });
      await page.mouse.up();
    };

  await keeps(
    'writing',
    { input: { key: 'k', max: 80, placeholder: '' } },
    () => page.fill('textarea', 'half a thou'),
    () => document.querySelector('textarea').value
  );
  const art = await keeps(
    'drawing',
    { draw: { key: 'k' } },
    async () => {
      await page.tap('.inks button >> nth=3');
      await drag('.pad', [30, 30], [90, 120]);
    },
    () => [draft('art', 'k'), document.querySelector('.inks .on').style.background]
  );
  assert(art[0].length === 1 && art[0][0].c === 3 && art[0][0].p.length > 4);
  await keeps('one color', { draw: { key: 'm', mono: 2 } }, () => {}, () => 0); // prettier-ignore
  const weapons = [null, 3, 0].map((left, i) => ({ id: 'w' + i, name: '', icon: '*', left }));
  const aim = await keeps(
    'aiming',
    { sling: { k: '1.1', color: '#e6194b', hp: 80, weapons } },
    () => drag('.sling', [150, 60], [90, 120]),
    () => [stick.x, stick.y, document.querySelector('.fire').disabled]
  );
  assert(aim[0] > 0.3 && !aim[2]);
  const poker = { hole: ['TS', 'AH', '2D', '9C', '9S'], board: [], hint: '' };
  const swap = await keeps(
    'swapping cards',
    { poker: { ...poker, draw: true } },
    async () => {
      for (const i of [1, 3]) await page.tap('.mycards button >> nth=' + i);
    },
    () => [
      document.querySelectorAll('.pick').length,
      document.querySelector('.mycards ~ button').textContent.match(/\d/)[0],
    ]
  );
  assert.deepEqual(swap, [2, '2']);
  const turn = { k: 5, owes: 0, min: 20, max: 5000, bb: 20, high: 0, pot: 600, raise: true };
  const bet = await keeps(
    'betting',
    { poker: { ...poker, hole: ['TS', 'AH'], turn } },
    () => page.tap('.presets button >> nth=1'),
    () => [
      document.querySelector('[type=range]').value,
      document.querySelector('[type=range] + button').textContent.replace(/\D/g, ''),
    ]
  );
  assert.deepEqual(bet, ['300', '300']);
  await page.tap('.fold');
  await allTaglish(page, 'fold anyway?', ['Ate']);
  await page.tap('[role=dialog] .ghost');

  await page.context().grantPermissions([]);
  const place = await keeps(
    'a location',
    { locate: { radii: [2, 4, 8].map(miles => ({ miles, label: miles })), guess: '5', note: '77' } },
    async () => {
      await page.tap('.pair button >> nth=2');
      await page.fill('#main input', '12 St');
      await page.tap('#main button:has-text("GPS")');
      await page.waitForSelector('#toast.bad');
      await allTaglish(page, 'no GPS', ['Ate']);
    },
    () => [
      document.querySelector('.pair .on').textContent,
      document.querySelector('#main input').value,
      document.querySelector('#main .small').textContent,
    ]
  );
  assert.deepEqual(place, ['8', '12 St', '77']);

  // a map that won't load, and then does
  let broken = true;
  const painted = text => page.waitForFunction(text => Object.keys(window.painted).some(t => t.includes(text)), text);
  const data = { roads: [[], [], [], []], water: [], parks: [], rivers: [], labels: [{ t: '77', p: [0, 0] }] };
  await page.route('**/geo/map-x.json', r =>
    broken ? r.fulfill({ status: 404, body: 'not found' }) : r.fulfill({ json: data })
  );
  await page.evaluate(() => window.show({ map: { id: 'x', n: 1 } }));
  await painted('The map won’t load');
  await allTaglish(page, 'no map', ['Ate']);
  broken = false;
  await painted('77');
  const pin = await keeps(
    'a map',
    { map: { id: 'x', n: 1 } },
    async () => {
      await page.tap('.zoom button');
      await drag('.map', [150, 150], [110, 120]);
      const { x, y } = await box('.map');
      await page.touchscreen.tap(x + 60, y + 60);
    },
    () => [draft('pin', 1), draft('view', 1), document.querySelector('.mapwrap + button').disabled]
  );
  assert(pin[0].length === 2 && pin[1][0] > 1.5 && !pin[2]);
}
browserTest(
  async ({ server, open, tv, phone, code }) => {
    const language = page => page.evaluate(() => document.documentElement.lang),
      field = 'input:not(.codein)',
      names = ['Mom', 'Ate', 'Kuya', code];
    const tapLang = (page, name) => page.tap('#main .picks >> text=' + name);
    // Everything on the page is in Taglish, and fits.
    async function allTaglish(page, what, plain = names) {
      assert.equal(await language(page), 'tl', what);
      const found = await bare(page, plain);
      assert(!found.length, what + ', not in Taglish: ' + found.join(' / '));
    }
    async function fits(page, what) {
      const bad = [...(await spills(page)), ...(await crookedRows(page))];
      assert(!bad.length, what + ' at ' + page.viewportSize().width + ':\n' + bad.join('\n'));
    }
    async function allEnglish(page, what) {
      assert.equal(await language(page), 'en', what);
      assert(!/[⟦⟧]/.test(await page.evaluate(() => document.body.innerText)), what + ': Taglish');
    }

    // ---- the join screen
    const ate = await open(PH);
    await ate.waitForSelector('text=Found a game on your network!');
    await allTaglish(ate, 'a Filipino browser');
    await allEnglish(phone, 'an English browser');
    for (const p of [ate, phone]) await fits(p, 'join screen');
    const two = await server.openRoom(); // now there are two to choose from
    await ate.waitForSelector('.nearby button');
    await ate.fill('.codein', 'AB');
    await ate.fill(field, 'Half a na');
    const filled = async () => [await ate.inputValue('.codein'), await ate.inputValue(field)];
    for (const [name, check] of [
      ['English', allEnglish],
      ['Taglish', p => allTaglish(p, 'back again', [...names, two])],
      ['English', allEnglish],
    ]) {
      await tapLang(ate, name);
      await check(ate, name);
      assert.deepEqual(await filled(), ['AB', 'Half a na'], 'lost what was typed');
      assert.equal(await ate.locator('.nearby button').count(), 2, 'lost the rooms');
      assert.equal(await ate.textContent('.picks [aria-pressed=true]'), name);
    }
    await ate.reload(); // a choice nobody typed over
    await ate.tap('.nearby button:has-text("' + code + '")');
    await tapLang(ate, 'Taglish');
    assert.equal(await ate.inputValue('.codein'), code, 'lost the chosen room');
    await ate.waitForSelector('text=Games on your network:');
    await tapLang(ate, 'English');
    await ate.reload();
    await ate.waitForSelector('.codein');
    await allEnglish(ate, 'tapped before a reload');
    // a saved player counts more than either, and one from before this is English
    for (const [prefs, tapped, want] of [
      [undefined, 'tl', 'en'],
      [{ units: 'auto' }, 'tl', 'en'],
      [{ lang: 'tl' }, 'en', 'tl'],
    ]) {
      await ate.evaluate(
        ([prefs, tapped]) => {
          localStorage.lang = tapped;
          localStorage.me = JSON.stringify({ name: 'Ate', prefs });
        },
        [prefs, tapped]
      );
      await ate.reload();
      await ate.waitForSelector('.codein');
      assert.equal(await language(ate), want, JSON.stringify([prefs, tapped]));
    }
    await ate.evaluate(() => localStorage.clear());
    await ate.reload();
    const regions = await ate.evaluate(() =>
      ['fil-PH', 'en-us', 'zh-Hant-TW', 'es-419', 'en', 'de-DE-u-co-phonebk', 'en-u-co-eor'].map(l => {
        Object.defineProperty(navigator, 'language', { value: l, configurable: true });
        const r = region() || '-';
        delete navigator.language;
        return r;
      })
    );
    assert.deepEqual(regions, ['PH', 'US', 'TW', '-', '-', 'DE', '-']);
    // errors from before you're in a room
    await ate.fill('.codein', 'ZZZZ');
    await ate.fill(field, 'Ate');
    await ate.tap('text=Join');
    await ate.waitForSelector('text=⟦Wrong code');
    await ate.fill('.codein', code);

    // ---- joining in Taglish
    await join(phone, 'Mom');
    await ate.tap('text=Join');
    await ate.waitForSelector('text=You’re in!');
    await allTaglish(ate, 'the lobby');
    await fits(ate, 'the lobby');
    await allEnglish(phone, 'the host’s lobby');
    const player = (name, room = code) => server.state(room).players.find(p => p.name === name);
    assert.deepEqual([player('Ate').prefs.lang, player('Ate').region], ['tl', 'PH']);
    assert.deepEqual([player('Mom').prefs.lang, player('Mom').region], ['en', 'US']);
    // coming back by itself leaves the language alone
    const joins = [];
    ate.on('websocket', ws => ws.on('framesent', f => /"join"/.test(f.payload) && joins.push(JSON.parse(f.payload))));
    await ate.reload();
    await ate.waitForSelector('text=You’re in!');
    await allTaglish(ate, 'after a reload');
    assert.deepEqual(
      joins.map(j => [j.auto, j.lang, j.region]),
      [[true, undefined, 'PH']]
    );

    // ---- open sheets change at once, and keep what's in them
    const say = (page, m) => page.evaluate(m => net.send(m), m),
      speak = (page, value) => say(page, { t: 'prefer', id: 'lang', value });
    await menu(ate, 'Change my name, icon or color');
    await ate.fill('[role=dialog] input', 'Bunso');
    await ate.tap('[aria-label="crown"]');
    await allTaglish(ate, 'the profile', [...names, 'Bunso']);
    await fits(ate, 'the profile');
    await ate.focus('[role=dialog] input');
    await speak(ate, 'en');
    await ate.waitForSelector('[role=dialog] h1:text-is("You")');
    await allEnglish(ate, 'the profile');
    assert.deepEqual(
      await ate.evaluate(() => [
        document.querySelector('.sheet input').value,
        document.querySelector('.faces .on').getAttribute('aria-label'),
        document.activeElement.tagName,
      ]),
      ['Bunso', 'crown', 'INPUT']
    );
    await ate.tap('.sheet > button:last-child');
    await ate.tap('#me');
    await allEnglish(ate, 'the menu');
    await speak(ate, 'tl');
    await ate.waitForSelector('.menu', { state: 'detached' }); // it says something else now
    await sleep(500); // which a tap mustn't land on
    await ate.tap('#me');
    await allTaglish(ate, 'the menu');
    await fits(ate, 'the menu');
    await ate.keyboard.press('Escape');
    await speak(ate, 'en');
    await ate.waitForFunction(() => document.documentElement.lang === 'en');
    await menu(ate, 'Where I’m from');
    await ate.tap('[role=dialog] .tick:has-text("Philippines")');
    await until(() => player('Ate').prefs.from.join() === 'PH', 'her country');
    await ate.tap('.sheet > button:last-child');
    await ate.evaluate(() => {
      const id = keep.me().id,
        p = (id, name, score) => ({ id, name, score, icon: 'cat', color: '#123456' }),
        pairs = Object.fromEntries(Object.keys(kinds()).map(k => [k, { [id]: { x: [1, 1] }, x: { [id]: [1, 0] } }]));
      const game = (at, mine) => ({
        at,
        game: 'fib',
        title: 'Fib Factory',
        pairs,
        players: [p(id, 'Ate', mine), p('x', 'Kuya', 5)],
      });
      localStorage.games = JSON.stringify([game(1, 5), game(2, 9), game(3, 1)]);
    });
    await menu(ate, 'History');
    await ate.tap('.rival button');
    await speak(ate, 'tl');
    await ate.waitForSelector('[role=dialog] >> text=⟦History⟧');
    await allTaglish(ate, 'history');
    assert(await ate.isVisible('.facts'), 'closed what was open');
    await fits(ate, 'history');
    await ate.tap('.sheet > button:last-child');
    await menu(ate, 'Settings');
    await allTaglish(ate, 'settings');
    await fits(ate, 'settings');
    await ate.tap('.sheet > button:last-child');

    // ---- in the middle of a question, from the settings
    const kuya = await open(SMALL, '/?c=' + code);
    await join(kuya, 'Kuya');
    await choose(phone, 'Fib Factory');
    await phone.tap('#ctl >> text=Skip ahead');
    await phone.waitForSelector('textarea');
    await ate.waitForSelector('textarea');
    await ate.fill('textarea', 'half a thou');
    await phone.fill('textarea', 'mine');
    await allTaglish(ate, 'a question');
    const screens = async () => [
        await phone.innerText('#main'),
        await tv.innerText('#main'),
        await kuya.innerText('#main'),
      ],
      before = await screens();
    await menu(ate, 'Settings');
    await ate.tap('.choice >> text=English');
    await ate.waitForSelector('[role=dialog] h1:text-is("Settings")');
    await ate.tap('.sheet > button:last-child');
    await allEnglish(ate, 'after switching');
    assert.equal(await ate.inputValue('textarea'), 'half a thou');
    await menu(ate, 'Settings');
    await ate.tap('.choice >> text=Taglish');
    await ate.waitForSelector('[role=dialog] h1:text-is("⟦Settings⟧")');
    await ate.tap('.sheet > button:last-child');
    await allTaglish(ate, 'and back');
    assert.equal(await ate.inputValue('textarea'), 'half a thou');
    assert.deepEqual(await screens(), before, 'somebody else’s screen changed');
    assert.equal(await phone.inputValue('textarea'), 'mine');
    await phone.tap('#ctl >> text=Pause');
    await ate.waitForSelector('#timer:has-text("⟦Paused⟧")');
    await phone.tap('#ctl >> text=Resume');
    await phone.tap('#ctl >> text=End game');
    await phone.tap('[role=dialog] >> text=End game');
    await ate.waitForSelector('.gcard');
    await allTaglish(ate, 'the menu');
    await fits(ate, 'the menu');

    // ---- the TV
    const tvLang = async (row, want) => {
      await phone.tap('.choice:has(b:text-is("Language on the TV")) button:has-text("' + row + '")');
      await tv.waitForFunction(want => document.documentElement.lang === want, want);
    };
    await allEnglish(tv, 'the host’s language');
    await menu(phone, 'Settings');
    await tvLang('Taglish', 'tl');
    await allEnglish(phone, 'the TV’s language changed the phone');
    const address = await tv.textContent('#foot span');
    await allTaglish(tv, 'the TV’s menu', [...names, address]);
    await tvLang('Same as mine', 'en');
    await allEnglish(tv, 'same as Mom');
    await phone.tap('.choice:has(b:text-is("Language")) button:has-text("Taglish")');
    await tv.waitForFunction(() => document.documentElement.lang === 'tl');
    await phone.waitForSelector('[role=dialog] h1:text-is("⟦Settings⟧")');
    await allTaglish(phone, 'the host’s settings');
    await fits(phone, 'the host’s settings');
    await tv.waitForFunction(() => /⟦/.test(document.getElementById('kicker').textContent));

    // ---- the host says where somebody is from
    await menu(kuya, 'Settings');
    await kuya.tap('.dropdown');
    await kuya.tap('[role=dialog] .tick:has-text("Canada")');
    await kuya.tap('[role=dialog] .tick:has-text("Japan")');
    await until(() => player('Kuya').prefs.from.length === 2, 'both of his countries');
    assert.deepEqual([player('Ate').prefs.from, player('Kuya').prefs.from], [['PH'], ['CA', 'JP']]); // on one network
    await fits(kuya, 'countries on a small phone');
    await phone.tap('.rival:has-text("Kuya") button');
    await phone.waitForSelector('[role=dialog] .chosen:has-text("Canada"):has-text("Japan")');
    assert.equal(await phone.locator('text=Back to automatic').count(), 0);
    await phone.tap('[role=dialog] .tick:has-text("Japan")');
    await phone.tap('[role=dialog] .tick:has-text("Mexico")'); // before the server has answered
    await until(() => (player('Kuya').place || []).join() === 'CA,MX', 'the host’s choice');
    await phone.waitForSelector('[role=dialog] .chosen:has-text("Mexico")');
    await allTaglish(phone, 'somebody’s countries');
    await fits(phone, 'somebody’s countries');
    await phone.tap('text=Back to automatic');
    await until(() => !player('Kuya').place, 'the undo');
    await phone.waitForSelector('[role=dialog] .chosen:has-text("Japan")');
    assert.deepEqual(player('Kuya').prefs.from, ['CA', 'JP'], 'the host changed his own setting');
    await phone.tap('.sheet > button:last-child');
    await phone.waitForSelector('[role=dialog] h1:text-is("⟦Settings⟧")');
    await phone.tap('.sheet > button:last-child');

    // ---- a moving picture on a paused TV doesn't vanish
    await say(phone, { t: 'start', game: 'brawl' });
    await phone.tap('#ctl >> text=Skip ahead');
    await until(() => server.state(code).g && server.state(code).g.phase === 'fight', 'the round');
    await tv.waitForFunction(() => arena && arena.b); // the first positions
    await phone.tap('#ctl >> text=Pause');
    await tv.waitForSelector('#timer:has-text("⟦PAUSED⟧")');
    await sleep(300);
    await speak(phone, 'en');
    await tv.waitForSelector('#timer:text-is("PAUSED")');
    assert(await tv.evaluate(() => !!arena.b), 'an empty TV');
    await phone.tap('#ctl >> text=End game');
    await phone.tap('[role=dialog] >> text=End game');
    await phone.waitForSelector('.gcard');

    // ---- the pages of games that move or have their own controls
    for (const p of [phone, kuya]) await speak(p, 'tl');
    for (const [game, phase, control, kind] of [
      ['blast', 'aim', '.sling'],
      ['maze', 'run', '.stick'],
      ['snake', 'play', '.swipe'],
      ['farm', 'play', '.tap'],
      ['hop', 'play', '.tap'],
      ['battle', 'turn', '.paper'],
      ['poker', 'bet', '.mycards'],
      ['poker', 'stake', '[type=range]', 'blackjack'],
      ['poker', 'play', '.mycards', 'blackjack'],
    ]) {
      await say(phone, { t: 'start', game });
      await until(() => server.state(code).gameId === game && server.state(code).g, game);
      await skipTo(
        () => server.state(code),
        async m => {
          const g = server.state(code).g;
          if (g.phase === 'setup' && kind) await say(phone, { t: 'act', a: { set: 'kind', v: kind } });
          if (g.phase === 'stake') for (const p of [phone, kuya]) await say(p, { t: 'act', a: { k: g.n, bet: 50 } });
          await say(phone, m);
        },
        phase
      );
      await say(phone, { t: 'pause' }); // or somebody could be out before we've looked
      await sleep(400);
      await allTaglish(tv, game + ' on the TV', [...names, address]);
      for (const p of [phone, kuya]) {
        assert(await p.isVisible(control), game + ' without ' + control);
        await allTaglish(p, game);
        await fits(p, game);
      }
      await say(phone, { t: 'menu' });
      await until(() => server.state(code).screen === 'menu', 'the menu');
    }

    // ---- to another room: language and countries come along
    await ate.goto(server.url + '/?c=' + two);
    await until(() => server.state(two).players.length === 1, 'Ate in the other room');
    await ate.waitForSelector('#me:not(:empty)');
    await allTaglish(ate, 'the other room', [...names, two]);
    assert.deepEqual([player('Ate', two).prefs.lang, player('Ate', two).prefs.from], ['tl', ['PH']]);

    // ---- out of a room: still their language
    await speak(kuya, 'tl');
    await until(() => player('Kuya').prefs.lang === 'tl', 'Kuya');
    await say(phone, { t: 'kick', id: player('Kuya').id });
    await kuya.waitForSelector('.codein');
    await kuya.waitForSelector('text=⟦The host removed you⟧');
    await allTaglish(kuya, 'removed', [...names, two]);
    await fits(kuya, 'the join screen on a small phone');
    await menu(ate, 'Leave this room');
    await allTaglish(ate, 'are you sure?', [...names, two]);
    await ate.tap('[role=dialog] .danger');
    await ate.waitForSelector('.codein');
    await allTaglish(ate, 'left', [...names, two]);

    for (const p of [ate, kuya]) await forms(p, { allTaglish, allEnglish, fits });
  },
  { env: { BETS: '0', PRETEND: '1' }, secs: 110 }
);
