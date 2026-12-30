// Usage: node test/mixed.js. The TV and Bea's phone in Taglish, Ann's phone in English, and a bot, in one room playing the word
// games: everybody reads the same thing in their own language, and what people typed stays as it was. Also after a restart in the
// middle, and when somebody switches languages. Pretend Taglish is English in brackets (see PRETEND in games/say.js), so what
// belongs together can be compared.
const { assert, browserTest, join, PHONE, skipTo, sleep, until } = require('./helpers'),
  connect = require('../bots/client'),
  play = require('../bots/random');
const strip = s => s.replace(/[⟦⟧]/g, ''),
  outside = s => {
    for (let before; before !== s;) s = (before = s).replace(/⟦[^⟦⟧]*⟧/g, '|');
    return s;
  };
// Where to stop in each game, and whether what people typed is on the TV then.
const STOPS = {
  trivia: ['ask'],
  mindreader: ['ask'],
  fib: ['vote', true],
  doodle: ['vote', true],
  oddone: ['vote', true],
  comeback: ['vote', true],
};
browserTest(
  async ({ server, state, open, tv, phone, code }) => {
    const bea = await open(PHONE, '/?c=' + code);
    await join(phone, 'Ann');
    await join(bea, 'Bea');
    const url = 'http://127.0.0.1:' + server.port,
      robo = connect({ url, code, name: 'Robo', bot: true, on: { view: () => play(robo) } }),
      board = connect({ url, code, tv: true, bot: true });
    await until(() => state().players.length === 3, 'the bot');
    const send = (page, m) => page.evaluate(m => net.send(m), m),
      speak = (page, value) => send(page, { t: 'prefer', id: 'lang', value });
    await speak(bea, 'tl');
    await send(phone, { t: 'set', id: 'tvLang', value: 'tl' });
    const read = page =>
      page.evaluate(() =>
        [...document.querySelectorAll('#kicker, #main .title, #main h1, #main p, #main .opt, #main .note')].map(
          e => e.textContent
        )
      );
    // A busy computer needs a while. What's still wrong after that is said by what comes next.
    const reads = (page, taglish) =>
      page
        .waitForFunction(t => /⟦/.test(document.getElementById('main').textContent) === t, taglish, { timeout: 5000 })
        .catch(() => {});
    const answer = (page, who) =>
      page.evaluate(who => {
        const v = window.latest;
        if (!v) return;
        if (v.input) net.send({ t: 'act', a: { key: v.input.key, text: 'typed by ' + who } });
        if (v.draw) net.send({ t: 'act', a: { key: v.draw.key, drawing: [{ c: 1, p: [9, 9, 500, 900] }] } });
      }, who);
    const watch = page =>
      page.evaluate(() => {
        const real = draw;
        draw = v => real((window.latest = v));
      });
    for (const p of [phone, bea]) await watch(p);

    for (const [game, [phase, typed]] of Object.entries(STOPS)) {
      await send(phone, { t: 'menu' });
      await until(() => state().screen === 'menu', 'the menu');
      await send(phone, { t: 'start', game });
      await until(() => state().g, game);
      await skipTo(
        state,
        m => send(phone, m),
        g => !['setup', 'intro'].includes(g.phase)
      );
      for (let i = 0; !state().pausedAt; i++) {
        assert(i < 150, game + ' never got to ' + phase);
        if (state().g.phase === phase) {
          await send(phone, { t: 'pause' });
          await until(() => state().pausedAt, 'the pause');
          if (state().g.phase === phase) break;
          // Too late: the bot was the only one who had to answer.
          await send(phone, { t: 'pause' });
          await until(() => !state().pausedAt, 'the end of the pause');
        }
        await answer(phone, 'Ann');
        await answer(bea, 'Bea');
        await sleep(100);
      }
      const look = async () => {
        await sleep(400);
        // Odd One Out repeats your question in the TV's language, to compare it with.
        const own = list => list.map(s => s.replace(/(You were asked: )⟦(.*?)⟧/, '$1$2'));
        return { tv: await read(tv), ann: own(await read(phone)), bea: own(await read(bea)) };
      };
      const check = (now, when) => {
        const at = game + ', ' + when + ': ',
          onTv = now.tv.join(' / ');
        assert(/⟦/.test(now.tv[1]), at + 'the TV isn’t in Taglish: ' + onTv);
        assert.equal(
          strip(now.tv[1]),
          board.v.title.replace(/_{3,}/, '\u00a0'.repeat(10)),
          at + 'the TV and the bots’ English board disagree'
        );
        assert(
          !/[⟦⟧]/.test(now.ann.join() + JSON.stringify([board.v, robo.v])),
          at + 'Taglish for Ann or a bot: ' + now.ann
        );
        assert(
          now.bea.some(s => /⟦/.test(s)),
          at + 'nothing in Taglish for Bea: ' + now.bea
        );
        for (const s of now.bea)
          assert(!/\p{L}/u.test(outside(s).replace(/typed by (ann|bea)|robo says \d+|ann|bea|robo/gi, '')), at + s);
        if (typed) assert(/typed by (ann|bea)/i.test(outside(onTv)), at + 'what they typed was changed: ' + onTv);
      };
      const before = await look();
      check(before, 'at first');
      await server.restart();
      await until(() => board.up && robo.up, 'the bots to come back');
      await phone.waitForFunction(() => document.getElementById('over').style.display === 'none');
      await sleep(1500);
      assert.deepEqual(await look(), before, game + ' looks different after a restart');
      await speak(bea, 'en');
      await reads(bea, false);
      const switched = await look();
      assert(!/[⟦⟧]/.test(switched.bea.join()), game + ': Bea still reads Taglish: ' + switched.bea);
      assert.deepEqual(switched.bea, before.bea.map(strip), game + ': Bea got something else in English');
      assert.deepEqual([switched.tv, switched.ann], [before.tv, before.ann], game + ': someone else’s screen changed');
      await speak(bea, 'tl');
      await reads(bea, true);
      assert.deepEqual(await look(), before, game + ': not the same after switching back');
      console.log('ok  ', game, '|', before.tv[1], '|', before.ann[0], '|', before.bea[0]);
    }
  },
  { env: { BETS: '0', PRETEND: '1' }, secs: 170 }
);
