// Renders all horns offline (audible? distinct?), then honks from a real phone page while typing.
const { assert, browserTest, choose, join, shot, sleep } = require('./helpers');
browserTest(
  async ({ tv, phone, bot }) => {
    const r = await tv.evaluate(async () => {
      const out = [];
      for (let i = 0; i < HORNS.length; i++) {
        const c = new OfflineAudioContext(1, 44100 * 1.3, 44100);
        playHorn(c, c.destination, i);
        const d = (await c.startRendering()).getChannelData(0);
        let pk = 0,
          e = 0,
          z = 0;
        for (let k = 1; k < d.length; k++) {
          pk = Math.max(pk, Math.abs(d[k]));
          e += d[k] * d[k];
          if (d[k] * d[k - 1] < 0) z++;
        }
        out.push([HORNS[i].name, +pk.toFixed(2), +Math.sqrt(e / d.length).toFixed(3), z]);
      }
      return out;
    });
    r.forEach(x => console.log(x.join('  ')));
    assert.equal(r.length, 12);
    assert(
      r.every(x => x[1] > 0.15 && x[2] > 0.03),
      'too quiet'
    );
    assert.equal(new Set(r.map(x => x[3])).size, 12, 'two horns alike');
    // muted by the browser: say so, and wake up on a click
    await tv.evaluate(() => ac.suspend());
    await sleep(100);
    assert(await tv.isVisible('#quiet'), 'silent about being silent');
    await shot(tv, 'quiet');
    await tv.mouse.click(300, 300);
    await sleep(200);
    assert(!(await tv.isVisible('#quiet')) && (await tv.evaluate(() => ac.state)) === 'running');
    await tv.evaluate(() => {
      window.played = [];
      const f = playHorn;
      playHorn = (a, d, i) => {
        played.push(i);
        return f(a, d, i);
      };
    });
    assert(!(await phone.isVisible('#horn')), 'horn before joining');
    await join(phone, 'Mom');
    const hs = () => other.say({ t: 'horn' }),
      other = bot('Bot');
    await sleep(400);
    await choose(phone, 'Fib Factory');
    await phone.click('text=Skip ahead');
    await phone.waitForSelector('textarea');
    await phone.tap('textarea');
    await phone.keyboard.type('half a th');
    await phone.tap('#horn');
    await sleep(150);
    let s = await tv.evaluate(() => [
      document.querySelectorAll('.honk').length,
      document.querySelectorAll('.fleck').length,
    ]);
    console.log('one tap: names', s[0], 'confetti', s[1]);
    assert.deepEqual(s, [1, 0]);
    await phone.keyboard.type('ought');
    assert.equal(await phone.inputValue('textarea'), 'half a thought', 'honking stole the keyboard');
    await sleep(1500);
    await phone.tap('#horn');
    await sleep(130);
    await phone.tap('#horn');
    await sleep(150);
    s = await tv.evaluate(() => document.querySelectorAll('.fleck').length);
    console.log('double tap: confetti', s);
    assert(s >= 20);
    for (let i = 0; i < 25; i++) {
      hs();
      await sleep(125);
    }
    s = await tv.evaluate(() => [
      document.querySelectorAll('#fx > *').length,
      document.getElementById('main').className,
    ]);
    console.log('25 fast taps: pieces on screen', s[0], '| shake:', /shake/.test(s[1]));
    assert(s[0] <= 160 && /shake/.test(s[1]));
    await sleep(1500);
    s = await tv.evaluate(() => [document.querySelectorAll('#fx > *').length, [...new Set(played)]]);
    console.log('left over:', s[0], ' sounds used:', s[1]);
    assert(s[0] === 0 && s[1].length === 2);
  },
  {
    env: { BETS: '0' },
    args: ['--autoplay-policy=no-user-gesture-required'],
  }
);
