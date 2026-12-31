// Real touches in Paper Army: a flick fires that way from the piece that was tapped, a tap or a stop costs nothing, the next flick
// draws a dash, and the lines somebody draws arrive on the TV while they're at it.
const { assert, browserTest, choose, join, shot, sleep, toucher, until } = require('./helpers');
const { W, H } = require('../games/paper');
browserTest(
  async ({ state, tv, phone, bot }) => {
    await join(phone, 'Mom');
    const zoe = bot('Zoe');
    await sleep(400);
    await choose(phone, 'Paper Army');
    await phone.tap('text=Place each piece');
    await phone.tap('text=1 shape each');
    await phone.tap('.switch:has-text("Whole map on phones")'); // off by default, and we tap on it
    await until(() => state().g.opt.map === true, 'the map');
    await phone.tap('text=Let’s go!');
    await sleep(800); // sooner after the last tap it would count as a double one
    await phone.tap('text=Skip ahead');
    await phone.waitForSelector('.paper', { timeout: 9000 });
    const touch = await toucher(phone),
      { id } = state().players[0],
      box = await (await phone.$('.paper')).boundingBox(),
      k = Math.min(box.width / W, box.height / H),
      on = (x, y) => [box.x + (box.width - W * k) / 2 + x * k, box.y + y * k]; // the sheet, at the top
    // A line is on the TV before it's finished.
    await touch('touchStart', on(500, 300));
    for (const p of [
      [600, 300],
      [700, 320],
      [700, 420],
    ]) {
      // prettier-ignore
      await touch('touchMove', on(...p));
      await sleep(90);
    }
    await tv.waitForFunction(() => Object.values(arena.battle.live).some(l => l.p.length >= 6), null, {
      timeout: 3000,
    });
    for (const p of [
      [600, 450],
      [510, 420],
      [500, 320],
    ]) {
      // prettier-ignore
      await touch('touchMove', on(...p));
      await sleep(40);
    }
    await touch('touchEnd');
    await until(() => state().g.left[id] === 0, 'the shape');
    assert.deepEqual(state().g.ink.map(x => x[0]), ['l', 'h'], 'closed, so filled in'); // prettier-ignore
    await tv.waitForFunction(() => !Object.keys(arena.battle.live).length && arena.battle.S.n === 2);
    await phone.tap('text=Rub it out');
    await until(() => !state().g.ink.length, 'rubbing it out');
    await phone.tap('#ctl >> text=Skip ahead');
    // Everybody places theirs at once: we with a finger, Zoe right on top of us. She's done later, so she's the one who picks again.
    await until(() => state().g.spots, 'placing');
    const spots = [[300, 200], [300, 450], [400, 700]], // prettier-ignore
      mine = () => state().g.spots[id].men,
      hers = () => Object.entries(state().g.spots).find(([x]) => x !== id)[1],
      zoes = a => zoe.say({ t: 'act', a: { k: state().g.n, ...a } }),
      line = () => phone.textContent('.paperline');
    assert.equal(await tv.textContent('#kicker'), 'Place your army in secret! Everybody at once');
    for (const [i, at] of spots.entries()) {
      assert(await phone.locator('.pens button', { hasText: 'Done' }).isDisabled());
      await touch('touchStart', on(...at));
      await touch('touchEnd');
      await until(() => mine().length === i + 1, 'piece ' + (i + 1));
      await sleep(150);
    }
    assert.equal(await line(), 'Tap Done, or somewhere else to change it');
    // The last one is dragged to where it should be.
    await touch('touchStart', on(...spots[2]));
    await touch('touchMove', on(350, 700));
    await shot(phone, 'battle-secret');
    await touch('touchMove', on(300, 700));
    await touch('touchEnd');
    await until(() => Math.abs(mine()[2][0] - 300) < 6, 'the piece that was dragged');
    await sleep(600); // sooner it would be a double tap
    await phone.tap('.pens >> text=Done');
    await until(() => state().g.spots[id].done, 'done');
    await phone.waitForFunction(() => /Waiting for the others/.test(document.querySelector('.paperline').textContent));
    zoes({ at: [310, 450] });
    zoes({ at: [1100, 420] });
    zoes({ at: [1100, 690] });
    zoes({ done: 1 });
    await until(() => hers().no, 'too close');
    await sleep(200);
    assert.equal(await tv.evaluate(() => arena.battle.S.men.length), 0, 'the TV knows something');
    zoes({ at: [1100, 150] });
    zoes({ done: 1 });
    await tv.waitForFunction(() => arena.battle.S.men.some(m => m.high), null, { timeout: 5000 }); // they drop
    await shot(tv, 'battle-drop');
    await until(() => state().g.phase === 'turn', 'the first turn');
    const g = () => state().g,
      men = () => g().men.filter(m => g().who[m.w] === id);
    assert.deepEqual(men().map(m => Math.round(m.y / 10) * 10), [200, 450, 700]); // prettier-ignore
    await until(() => {
      const done = { t: 'act', a: { k: g().n, done: 1 } };
      if (g().phase === 'turn' && g().t.id !== id) zoe.say(done);
      return g().phase === 'turn' && g().t.id === id;
    }, 'our turn'); // prettier-ignore
    await phone.waitForSelector('text=Flick to move, dash by dash');
    await phone.tap('.guns >> text=Fire');
    await phone.waitForSelector('text=Flick to fire!');
    await phone.waitForFunction(() => sheetForm.teaching(), null, { timeout: 5000 }); // a finger shows how
    await shot(phone, 'battle-lesson');
    await sleep(300);
    // In our turn the sheet is smaller, to make room for the piece from close by.
    const small = Math.min(box.width / W, (box.height * 0.52) / H),
      at = m => [box.x + (box.width - W * small) / 2 + m.x * small, box.y + m.y * small],
      [x, y] = [box.x + box.width / 2, box.y + box.height * 0.76],
      flick = async (dx, dy, rest = 0, n = 5) => {
        // When it happened, as the page may be too busy to look at once.
        const t = Date.now();
        await touch.at(t, 'touchStart', [x, y]);
        for (let i = 1; i <= n; i++) await touch.at(t + i * 16, 'touchMove', [x + (dx * i) / n, y + (dy * i) / n]);
        await touch.at(t + n * 16 + 10 + rest, 'touchEnd');
      },
      last = kind => g().ink.findLast(t => t[0] === kind);
    // Three ways to another piece, and the view glides there. Ours are above each other, so the arrows go by their number.
    const which = () => phone.evaluate(() => sheetForm.chosen()),
      tap = async (...p) => {
        await touch('touchStart', p);
        await touch('touchEnd');
      },
      arrow = i => phone.evaluate(i => [sheetForm.arrows()[i].x, sheetForm.arrows()[i].y], i),
      arrived = () => phone.waitForFunction(() => sheetForm.view() && !sheetForm.view().gliding, null, { timeout: 3000 }),
      own = g().men.flatMap((m, i) => (g().who[m.w] === id ? [i] : [])).sort((a, b) => g().men[a].x - g().men[b].x || a - b); // prettier-ignore
    assert.equal(
      await which(),
      g().men.findIndex(m => g().who[m.w] === id)
    );
    const start = own.indexOf(await which()),
      [rx, ry] = await arrow(1);
    await phone.evaluate(() => {
      window.seen = [];
      const look = () => {
        const v = sheetForm.view();
        if (v) window.seen.push([v.x, v.y]);
        if (window.seen.length < 400) requestAnimationFrame(look);
      };
      look();
    });
    await tap(box.x + rx, box.y + ry);
    assert.equal(await which(), own[(start + 1) % 3], 'the right arrow');
    await arrived();
    const seen = await phone.evaluate(() => window.seen),
      places = new Set(seen.map(String));
    assert(places.size > 3, 'the view jumped: ' + [...places]);
    const [lx, ly] = await arrow(0);
    await tap(box.x + lx, box.y + ly);
    await arrived();
    assert.equal(await which(), own[start], 'the left arrow');
    await tap(...at(men()[1]));
    await arrived();
    await tap(...at(men()[2]));
    await arrived();
    assert.equal(g().ink.filter(t => t[0] === 's').length, 0, 'a tap fired');
    await touch('touchStart', [x, y]);
    await touch('touchEnd');
    await phone.waitForSelector('text=Longer! Flick across the paper');
    await flick(90, 0, 250);
    await phone.waitForSelector('text=Faster! Flick it like a pen');
    assert.equal(g().t.shot, false, 'that cost the shot');
    await flick(110, -45);
    await until(() => last('s'), 'the shot');
    await phone.waitForFunction(() => !sheetForm.teaching() && store('flicked') === '1', null, { timeout: 3000 });
    const s = last('s'),
      a = Math.atan2(s[5] - s[3], s[4] - s[2]);
    console.log('flicked at', Math.atan2(-45, 110).toFixed(2), 'and it went at', a.toFixed(2));
    assert(Math.abs(s[3] - 700) < 12, 'from another piece than the one we tapped');
    assert(Math.abs(a - Math.atan2(-45, 110)) < 0.35);
    await sleep(700);
    await shot(phone, 'battle-phone');
    if (g().phase === 'turn') {
      assert(await phone.isDisabled('.guns >> text=Fire'), 'fired, but not grey');
      // It stays with Fire until somebody taps Move
      const before = g().ink.length;
      await flick(90, 90);
      await phone.waitForSelector('text=Already fired. Tap Move or Done');
      assert.equal(g().ink.length, before);
      await phone.tap('.guns >> text=Move');
      for (let i = 0; i < 4 && !last('d'); i++) {
        await flick(90, 90); // each move waits for the page, so on a busy machine our finger can be too slow
        await sleep(600);
      }
      assert(last('d'), 'no dash: ' + (await phone.textContent('.paperline')));
      const d = last('d');
      assert(Math.abs(Math.atan2(d[6] - d[4], d[5] - d[3]) - Math.PI / 4) < 0.35);
      assert.equal(await phone.textContent('.guns .on'), 'Move', 'and no number');
      await phone.tap('.guns >> text=Done');
      await until(() => g().phase !== 'turn' || g().t.id !== id, 'the next turn');
    }
    await shot(tv, 'battle-tv');
    // A TV that reloads has the whole sheet at once.
    const has = () => tv.evaluate(() => [arena.battle.S.n, arena.battle.S.men.length, arena.battle.S.B.todo.length]);
    await phone.tap('#ctl >> text=Pause');
    await tv.reload();
    await tv.waitForFunction(() => window.arena && arena.battle && arena.battle.v);
    assert.deepEqual(await has(), [g().ink.length, 6, 0]);
  },
  { env: { BETS: '0' }, secs: 100 }
);
