// Real multi-touch on the phone page at normal speed; reads what the TV is told.
const { assert, browserTest, choose, join, shot, sleep, toucher, until, watchFrames } = require('./helpers');
browserTest(
  async ({ server, code, state, tv, phone, bot }) => {
    await join(phone, 'Mom');
    const other = bot('Bot'),
      g = () => state().g,
      frames = watchFrames(server.port, code),
      touch = await toucher(phone);
    await until(() => other.view, 'the bot');
    await choose(phone, 'Lights Out');
    await phone.click('text=Skip ahead');
    await phone.waitForSelector('.stick');
    // The center stays where the thumb came down, however far it goes: it turns around when it's back past that.
    const pad = await (await phone.$('.stick')).boundingBox(),
      from = [pad.x + 180, pad.y + 150];
    await touch('touchStart', from);
    for (let i = 10; i <= 110; i += 10) await touch('touchMove', [from[0] + i, from[1]]);
    let travel = 0;
    while ((await phone.evaluate(() => stick.x)) >= 0) {
      travel += 5;
      assert(travel < 200, 'never turned around');
      await touch('touchMove', [from[0] + 110 - travel, from[1]]);
    }
    await touch('touchEnd');
    console.log('thumb travel to turn around:', travel + 'px');
    assert(travel > 110 && travel <= 120, 'the center moved');
    await until(() => g().phase === 'run', 'the round');
    const id = state().players[0].id,
      me = () => frames.of(id);
    // Sweeping around a circle must point where the thumb is, not where it's going.
    await touch('touchStart', from);
    for (let a = 0; a <= 90; a += 6) {
      const t = (a / 180) * Math.PI;
      await touch('touchMove', [from[0] + 34 * Math.cos(t), from[1] - 34 * Math.sin(t)]);
    }
    // Pushing the stick doesn't save the room, only the next tick does.
    const swept = () => state().g.b[id];
    await until(() => swept().iy < -0.98, 'the top', 2000).catch(() => {});
    assert(swept().iy < -0.98, 'swept to the top but pointing ' + swept().ix + ', ' + swept().iy);
    await touch('touchEnd');
    // Follow the shortest route by thumb, using only the phone page.
    assert(!(await phone.$('.second')), 'no button in the maze');
    const M = require('../games').games.maze._,
      s = await (await phone.$('.stick')).boundingBox(),
      o = [s.x + 150, s.y + 170];
    const m = g().m,
      dist = M.distances(m, m.exit),
      t0 = Date.now();
    await touch('touchStart', o);
    let seen = false;
    while (Date.now() - t0 < 30000 && !me()[3]) {
      const [, X, Y] = me(),
        x = X / 100,
        y = Y / 100,
        i = Math.floor(y) * m.w + Math.floor(x),
        t = M.neighbors(m, i).sort((a, z) => dist[a] - dist[z])[0],
        cx0 = (i % m.w) + 0.5,
        cy0 = Math.floor(i / m.w) + 0.5,
        tx = (t % m.w) + 0.5,
        ty = Math.floor(t / m.w) + 0.5,
        off = tx === cx0 ? x - cx0 : y - cy0;
      let vx = Math.sign(tx - cx0) || -off * 3,
        vy = Math.sign(ty - cy0) || -off * 3;
      // Never further than the stick's travel, or its center comes along, and can end up right under a spot used again.
      const far = Math.max(1, Math.hypot(vx, vy));
      await touch('touchMove', [o[0] + (vx / far) * 34, o[1] + (vy / far) * 34]);
      await sleep(35);
      if (!seen && Date.now() - t0 > 3500) {
        seen = true;
        await shot(tv, 'maze');
      }
    }
    await touch('touchEnd');
    console.log(
      'walked out by thumb:',
      !!me()[3],
      'in',
      ((Date.now() - t0) / 1000).toFixed(1) + 's of',
      dist[m.starts[0]],
      'steps'
    );
    await sleep(500);
    console.log('phone says:', await phone.textContent('h1'));
    const gaps = frames
      .slice(1)
      .map((f, i) => f.at - frames[i].at)
      .sort((x, y) => x - y);
    console.log(
      'frames',
      frames.length,
      'median gap',
      gaps[gaps.length >> 1] + 'ms',
      'p95',
      gaps[Math.floor(gaps.length * 0.95)] + 'ms',
      'bytes',
      frames[9].bytes
    );
    assert(!!me()[3]);
  },
  { env: { BETS: '0' } }
);
