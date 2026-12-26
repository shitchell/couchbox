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
    await until(() => g().phase === 'run', 'the round');
    const id = state().players[0].id,
      me = () => frames.of(id);
    // Follow the shortest route by thumb, using only the phone page.
    assert(!(await phone.$('.dash')), 'no dash in the maze');
    const M = require('../games/maze')._,
      s = await (await phone.$('.stick')).boundingBox(),
      o = [s.x + 150, s.y + 170];
    const m = g().m,
      dist = M.distances(m, m.exit),
      t0 = Date.now();
    await touch('touchStart', o);
    let seen = false;
    while (Date.now() - t0 < 38000 && !me()[3]) {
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
      await touch('touchMove', [o[0] + vx * 60, o[1] + vy * 60]);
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
