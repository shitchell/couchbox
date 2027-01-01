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
    // How far a thumb travels to turn around after a full push.
    const pad = await (await phone.$('.stick')).boundingBox(),
      from = [pad.x + 90, pad.y + 150];
    await touch('touchStart', from);
    for (let i = 10; i <= 110; i += 10) await touch('touchMove', [from[0] + i, from[1]]);
    let travel = 0;
    while ((await phone.evaluate(() => stick.x)) >= 0) {
      travel += 5;
      assert(travel < 200, 'never turned around');
      await touch('touchMove', [from[0] + 110 - travel, from[1]]);
    }
    await touch('touchEnd');
    // A thumb that moves all the time doesn't send more than the game looks at, and the last position does arrive.
    await phone.evaluate(() => {
      window.sent = [];
      const send = net.send;
      net.send = m => {
        if (m.t === 'j') sent.push([Date.now(), m.x]);
        return send(m);
      };
    });
    await phone.evaluate(async () => {
      window.turns = 0;
      for (const from = Date.now(); Date.now() - from < 500; await new Promise(r => setTimeout(r, 1))) {
        window.turns++;
        stick.x = Math.random();
        sendStick();
      }
    });
    await sleep(100);
    const sent = await phone.evaluate(() => [sent.length, sent.at(-1)[1] === stick.x, window.turns]);
    // At least: a page on a busy computer moves less often itself
    assert(
      sent[0] > Math.min(15, sent[2] / 4) && sent[0] < 36 && sent[1],
      'joystick messages in half a second: ' + sent
    );
    await phone.evaluate(() => {
      stick.x = 0;
      sendStick(true);
    });
    console.log('thumb travel to turn around:', travel + 'px');
    assert(travel > 90, 'the wrong joystick feel');
    await until(() => g().phase === 'fight', 'the round');
    const id = state().players[0].id,
      me = () => frames.of(id);
    const s = await (await phone.$('.stick')).boundingBox(),
      d = await (await phone.$('.second')).boundingBox();
    // steer toward the center so we stay on the platform
    const a = me(),
      l = Math.hypot(a[1], a[2]),
      ux = -a[1] / l,
      uy = -a[2] / l,
      o = [s.x + 90, s.y + 150],
      to = [o[0] + ux * 60, o[1] + uy * 60];
    await touch('touchStart', o);
    await touch('touchMove', to);
    await sleep(450);
    await until(() => g().b[id].ix !== 0, 'the joystick to arrive');
    const m1 = me(),
      i1 = g().b[id];
    console.log(
      'stick:',
      'moved',
      Math.round((m1[1] - a[1]) * ux + (m1[2] - a[2]) * uy),
      'toward thumb direction; input length',
      Math.hypot(i1.ix, i1.iy).toFixed(2)
    );
    // The TV is told of a dash for 0.3 s. So it's looked for in every frame since: a look at one moment fails when the computer is busy.
    const before = frames.length,
      dashed = () => frames.slice(before).some(f => (f.b.find(b => b[0] === id) || [])[4]);
    await touch('touchStart', to, [d.x + 60, d.y + 30]);
    await until(dashed, 'the dash with the second thumb while steering', 5000);
    await shot(tv, 'arena');
    await touch('touchEnd');
    await until(() => g().b[id].ix === 0 && g().b[id].iy === 0, 'the joystick to let go', 5000);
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
  },
  { env: { BETS: '0' } }
);
