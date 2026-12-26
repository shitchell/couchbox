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
    await choose(phone, 'Bumper Brawl');
    await phone.click('text=Skip ahead');
    await phone.waitForSelector('.stick');
    await until(() => g().phase === 'fight', 'the round');
    const id = state().players[0].id,
      me = () => frames.of(id);
    const s = await (await phone.$('.stick')).boundingBox(),
      d = await (await phone.$('.dash')).boundingBox();
    // steer toward the center so we stay on the platform
    const a = me(),
      l = Math.hypot(a[1], a[2]),
      ux = -a[1] / l,
      uy = -a[2] / l,
      o = [s.x + 150, s.y + 150],
      to = [o[0] + ux * 60, o[1] + uy * 60];
    await touch('touchStart', o);
    await touch('touchMove', to);
    await sleep(450);
    const m1 = me(),
      i1 = g().b[id];
    console.log(
      'stick:',
      'moved',
      Math.round((m1[1] - a[1]) * ux + (m1[2] - a[2]) * uy),
      'toward thumb direction; input length',
      Math.hypot(i1.ix, i1.iy).toFixed(2)
    );
    await touch('touchStart', to, [d.x + 100, d.y + 30]);
    await sleep(120);
    const m2 = me();
    console.log('dash with 2nd thumb while steering:', m2[4] ? 'FIRED' : 'NOT FIRED');
    await shot(tv, 'arena');
    await touch('touchEnd');
    await sleep(300);
    const i2 = g().b[id];
    console.log('released: input', i2.ix, i2.iy);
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
    assert(i1.ix !== 0 && m2[4] && i2.ix === 0);
  },
  { env: { BETS: '0' } }
);
