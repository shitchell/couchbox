// Real touches on the slingshot: pulling back-left-down must shoot up-right; letting go keeps the aim; walk and fire work.
const { assert, browserTest, choose, join, shot, sleep, toucher } = require('./helpers');
browserTest(
  async ({ state, tv, phone, bot }) => {
    await join(phone, 'Mom');
    const bots = ['Zoe', 'Guy'].map(name => bot(name, (v, ws) => v.sling && (ws.k = v.sling.k)));
    await sleep(400);
    await choose(phone, 'Blast Radius');
    await phone.click('text=Skip ahead');
    await phone.waitForSelector('.sling', { timeout: 9000 });
    const touch = await toucher(phone);
    const id = state().players[0].id,
      me = () => state().g.b[id],
      r = await (await phone.$('.sling')).boundingBox(),
      low = await phone.evaluate(() =>
        Math.max(...[].map.call(document.querySelectorAll('.guns button'), e => e.getBoundingClientRect().bottom))
      );
    assert(low <= 664, 'controls off screen ' + low);
    await touch('touchStart', [r.x + 200, r.y + 60]);
    await touch('touchMove', [r.x + 150, r.y + 120]);
    await touch('touchMove', [r.x + 130, r.y + 130]);
    await sleep(350);
    const a = me();
    console.log(
      'pulled left+down -> aims',
      a.ax > 0 ? 'right' : 'left',
      a.ay < 0 ? 'up' : 'down',
      'power',
      Math.hypot(a.ax, a.ay).toFixed(2)
    );
    assert(a.ax > 0.5 && a.ay < -0.5);
    await touch('touchEnd');
    await sleep(350);
    assert.equal(me().ax, a.ax, 'aim lost on release');
    await phone.tap('text=Grenade');
    await sleep(300);
    assert.equal(me().w, 'grenade');
    assert.equal(me().ax, a.ax, 'aim lost on weapon change');
    const x0 = me().x,
      w = await (await phone.$('[aria-label="Walk right"]')).boundingBox();
    await touch('touchStart', [w.x + 30, w.y + 25]);
    await sleep(700);
    await touch('touchEnd');
    await sleep(300);
    const x1 = me().x;
    await sleep(400);
    console.log('walked', Math.round(x1 - x0), 'then stopped:', Math.abs(me().x - x1) < 1);
    assert(Math.abs(me().x - x1) < 1);
    bots.forEach((q, i) => q.say({ t: 'j', x: i ? -0.5 : 0.5, y: -0.6 }));
    await sleep(300);
    await shot(tv, 'blast-aim');
    await shot(phone, 'blast-phone');
    await phone.tap('text=FIRE!');
    await sleep(300);
    assert(me().fired);
    console.log('phone:', await phone.textContent('h1'));
    bots.forEach((q, i) =>
      q.say({ t: 'act', a: { fire: 1, k: q.k, weapon: i ? 'big' : 'cluster', x: i ? -0.1 : 0.12, y: -0.4 } })
    );
    let shots = 0;
    for (let i = 0; i < 30 && !shots; i++) {
      await sleep(100);
      if (state().g.shots.length) shots = state().g.shots.length;
    }
    assert(shots);
    const l0 = state().g.land.join();
    for (let i = 0; i < 60 && state().g.land.join() === l0; i++) await sleep(50);
    await sleep(120);
    await shot(tv, 'blast-boom');
  },
  { env: { BETS: '0' } }
);
