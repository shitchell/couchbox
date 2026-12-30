// Real swipes: one per direction, and a whole path drawn without lifting the finger. The snake on the TV follows.
const { assert, browserTest, join, shot, sleep, toucher, until } = require('./helpers');
browserTest(
  async ({ state, tv, phone, bot }) => {
    await join(phone, 'Mom');
    const other = bot('Zoe');
    await until(() => other.view, 'the bot');
    await phone.click('text=Choose a game');
    await phone.click('.gcard:has-text("Snake Pit")');
    await phone.click('text=Skip ahead');
    await phone.waitForSelector('text=How should it play?', { timeout: 9000 });
    await phone.click('text=Chill');
    await phone.click('.picks >> text=Walls');
    await phone.click('.picks >> text=Wrap around');
    await until(() => state().g.opt.speed === 'chill' && state().g.opt.edges === 'wrap', 'the options');
    await shot(phone, 'snake-setup');
    await phone.click('text=Let’s go!');
    await sleep(300);
    await phone.click('text=Skip ahead');
    await phone.waitForSelector('.swipe');
    const touch = await toucher(phone),
      pad = await (await phone.$('.swipe')).boundingBox(),
      mid = [pad.x + pad.width / 2, pad.y + pad.height / 2];
    await phone.evaluate(() => {
      window.sent = [];
      const send = net.send;
      net.send = m => {
        if (m.t === 'j') sent.push([m.x, m.y].join());
        return send(m);
      };
    });
    const path = async (...points) => {
      await phone.evaluate(() => (sent.length = 0));
      await touch('touchStart', mid);
      let [x, y] = mid;
      for (const [dx, dy] of points)
        for (let i = 0; i < 6; i++) await touch('touchMove', [(x += dx / 6), (y += dy / 6)]);
      await touch('touchEnd');
      return phone.evaluate(() => sent.join(' '));
    };
    assert.equal(await path([60, 0]), '1,0');
    assert.equal(await path([-60, 5]), '-1,0');
    assert.equal(await path([4, -60]), '0,-1');
    assert.equal(await path([0, 60]), '0,1');
    assert.equal(await path([5, 5]), '', 'a tap is not a swipe');
    assert.equal(await path([60, 0], [0, -60], [-60, 0], [0, 60]), '1,0 0,-1 -1,0 0,1', 'a path without lifting');
    await until(() => state().g.phase === 'play', 'the round');
    const id = state().players[0].id,
      dir = () => state().g.s[id].dir.join();
    await until(() => state().g.moves > 3, 'the snake to settle');
    const now = dir(),
      [swipe, want] = now === '0,1' || now === '0,-1' ? [[60, 0], '1,0'] : [[0, -60], '0,-1'];
    await path(swipe);
    await until(() => dir() === want, 'the snake to turn', 2000);
    await until(() => state().g.t > 2.3, 'the safe start to end', 5000);
    await sleep(200);
    // Every snake is drawn in one piece, whatever moment it's caught at.
    for (let k = 0; k < 12; k++) {
      const gaps = await tv.evaluate(() => {
        PAINTERS.snake.paint(arena); // or this might read a picture from before the latest move
        const { snake: R, x, b, who } = arena,
          center = c => [R.ox + ((c % R.w) + 0.5) * R.s, R.oy + (Math.floor(c / R.w) + 0.5) * R.s],
          rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
          missing = [];
        b.s.forEach(([id, body, safe]) => {
          if (safe) return; // see-through
          const cells = body.match(/../g).map(i => center(parseInt(i, 36))),
            want = rgb(who[id].color);
          for (let i = 3; i < cells.length; i++) {
            // the head covers the first two
            const [p, q] = [cells[i - 1], cells[i]];
            if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > R.s * 1.5) continue; // across the edge
            const got = x.getImageData((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 1, 1).data;
            if (want.some((v, k) => Math.abs(v - got[k]) > 25)) missing.push(id + ' between ' + (i - 1) + ' and ' + i);
          }
        });
        return missing;
      });
      assert.deepEqual(gaps, [], 'a snake in pieces');
      await sleep(137);
    }
    await shot(tv, 'snake');
    await shot(phone, 'snake-phone');
    // A slipstream buzzes, once for each, and leaves the pad under the thumb alone.
    const buzzes = await phone.evaluate(() => {
      const list = [],
        pad = document.querySelector('.swipe'),
        v = JSON.parse(JSON.stringify(latest.v));
      Object.defineProperty(navigator, 'vibrate', { configurable: true, value: ms => list.push(ms) });
      for (const buzz of [undefined, 1, 1, 2, undefined, 1]) draw({ ...v, buzz });
      return [list.length, pad === document.querySelector('.swipe')];
    });
    assert.deepEqual(buzzes, [3, true]);
  },
  { env: { BETS: '0' } }
);
