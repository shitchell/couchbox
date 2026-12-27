// The TV on top of the phone's page: off until switched on, the real board of the room this phone is in, without sound, focus or
// memory of its own, and for everybody else as if it weren't there.
const { assert, browserTest, choose, join, menu, PHONE, sleep, TV, until } = require('./helpers'),
  WebSocket = require('ws');
browserTest(
  async ({ server, open, tv, phone, code, bot, state }) => {
    await join(phone, 'Mom');
    const frames = (p = phone) => p.locator('#tvtop iframe').count(),
      board = async (p = phone) => (await p.waitForSelector('#tvtop iframe')).contentFrame(),
      flip = async (p = phone) => {
        await menu(p, 'Settings');
        await p.tap('.switch:has-text("TV on top")');
      },
      box = q => phone.evaluate(q => document.querySelector(q).getBoundingClientRect().toJSON(), q);
    assert.equal(await frames(), 0, 'on by itself');
    await phone.evaluate(() => (localStorage.tv = 'QQQQ')); // what a TV in this browser remembers
    const depth = await phone.evaluate(() => history.length);

    await flip();
    assert.equal(await phone.getAttribute('.switch:has-text("TV on top")', 'aria-checked'), 'true');
    let f = await board();
    await f.waitForSelector('.code');
    assert.equal(await f.textContent('.code'), code);
    await f.waitForSelector('.chip:has-text("Mom")');
    assert(!JSON.stringify(state()).includes('tvtop'), 'the room knows');

    // ---- laid out as on a TV, and as wide as the phone
    assert.deepEqual(await f.evaluate(() => [innerWidth, innerHeight]), [1280, 720]);
    let r = await box('#tvtop iframe');
    assert.deepEqual([r.left, r.top, r.width, Math.round(r.height)], [0, 0, 390, 219]);
    assert((await box('#modal')).top >= 219, 'the sheet is on the TV');
    await phone.tap('text=Close');
    // Pop-up messages are below it, and it stays while the page scrolls.
    await phone.evaluate(() => toast('Hello'));
    assert((await box('#toast')).top >= 219, 'a message on the TV');
    await phone.tap('text=Choose a game');
    await phone.waitForSelector('.gcard');
    await phone.evaluate(() => scrollTo(0, 300));
    assert.deepEqual([await phone.evaluate(() => scrollY), (await box('#tvtop iframe')).top], [300, 0]);
    // Sideways it's next to the page.
    await phone.setViewportSize({ width: 844, height: 390 });
    await sleep(200);
    r = await box('#tvtop iframe');
    assert.deepEqual([r.left, r.right], [0, 422]);
    assert((await box('#main')).left >= 422 && (await box('#bar')).left >= 422);
    await phone.setViewportSize(PHONE.viewport);

    // ---- quiet, and only to look at
    assert(await f.evaluate(() => ac === null && $('quiet').style.display === 'none' && !full.can()), 'it has sound');
    await phone.evaluate(() => scrollTo(0, 0));
    await phone.touchscreen.tap(100, 100);
    await phone.focus('#me');
    for (let i = 0; i < 3; i++) await phone.keyboard.press('Shift+Tab');
    assert(await phone.evaluate(() => document.activeElement.tagName !== 'IFRAME'), 'Tab goes into the TV');
    assert.equal(await f.evaluate(() => document.hasFocus()), false);
    // What you're writing stays yours while the board changes.
    await phone.evaluate(() => net.send({ t: 'menu' }));
    const zoe = bot('Zoe');
    await f.waitForSelector('.chip:has-text("Zoe"), .pill:has-text("Zoe")');
    await menu(phone, 'Change my name, icon or color');
    await phone.fill('.sheet input', '');
    await phone.type('.sheet input', 'Mama');
    await phone.evaluate(() => net.send({ t: 'start', game: 'fib' }));
    await f.waitForSelector('text=Fib Factory');
    await phone.keyboard.type('X');
    assert.equal(await phone.inputValue('.sheet input'), 'MamaX');
    await phone.tap('text=Cancel');
    assert.equal(await phone.evaluate(() => localStorage.tv), 'QQQQ', 'a TV here would open another room');
    assert.equal(await phone.evaluate(() => history.length), depth, 'the back button has something new to do');

    // With the keyboard up the TV makes way, and the bar is at the top.
    await phone.evaluate(() => net.send({ t: 'skip' }));
    await phone.waitForSelector('textarea');
    await phone.tap('textarea');
    await phone.setViewportSize({ width: 390, height: 370 });
    await phone.waitForFunction(() => typing);
    await sleep(200);
    const now = [await box('#bar'), await box('#tvtop'), await box('textarea'), await box('#main button')];
    assert(
      now[0].top === 0 && now[2].top >= Math.max(now[0].bottom, now[1].bottom) && now[2].bottom <= 370,
      'nowhere to write: ' + JSON.stringify(now)
    );
    await phone.setViewportSize(PHONE.viewport);

    // ---- an update reloads the page, and it's back in the same room
    await phone.reload();
    f = await board();
    await f.waitForSelector('#kicker:has-text("Fact 1 of")');
    await f.evaluate(() => location.reload());
    f = await board();
    await f.waitForSelector('#kicker:has-text("Fact 1 of")');
    assert.equal(await phone.evaluate(() => localStorage.tv), 'QQQQ');
    // So does the server coming back, whichever of the two is first.
    await server.restart();
    await f.waitForFunction(() => $('over').style.display === 'none' && net.left() !== null, null, { timeout: 9000 });
    await f.waitForSelector('#kicker:has-text("Fact 1 of")');

    // ---- to another room, and out
    const two = await server.openRoom();
    await phone.goto(server.url + '/?c=' + two);
    f = await board();
    await f.waitForSelector('.code:has-text("' + two + '")');
    assert.equal(await frames(), 1);
    // Removed by the host: no TV on the join page, though the switch is still on for the next room.
    const ann = await open(PHONE, '/?c=' + code);
    await join(ann, 'Ann');
    await flip(ann);
    await board(ann);
    await ann.evaluate(() => scrollTo(0, 0));
    const host = state(code).players.find(x => x.id === state(code).hostId);
    assert(host, 'no host');
    await menu(phone, 'Leave this room');
    await phone.tap('[role=dialog] .danger');
    await phone.waitForSelector('.codein');
    assert.equal(await frames(), 0, 'a TV on the join page');
    await phone.fill('.codein', code);
    await phone.tap('text=Join');
    f = await board();
    await f.waitForSelector('#kicker:has-text("Fact 1 of")');
    await phone.evaluate(() => net.send({ t: 'menu' }));
    await until(() => state(code).screen === 'menu', 'the menu');
    await phone.evaluate(id => net.send({ t: 'kick', id }), state(code).players.find(x => x.name === 'Ann').id);
    await ann.waitForSelector('.codein');
    assert.equal(await frames(ann), 0, 'a TV after being removed');

    // ---- not a TV for anybody else: once the real one is off, a new phone finds nothing nearby
    const guest = await open(PHONE, '/');
    await guest.waitForSelector('.near:has-text("Game")'); // both rooms
    await tv.close();
    await guest.waitForFunction(c => !JSON.stringify(nearRooms).includes(c), code);
    assert.equal(await frames(), 1, 'the peek is still there');
    // ...and a new TV sees that room as one without a TV
    await f.waitForSelector('.menu');

    // ---- off again
    await flip();
    assert.equal(await frames(), 0);
    assert.equal(await phone.evaluate(() => localStorage.tvtop), undefined);
  },
  { env: { BETS: '0' }, secs: 80 }
);
