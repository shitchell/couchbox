// The child lock: taps, swipes and holds all over a locked phone, in several games, never open, buy, leave, pause or end anything.
// It survives a reload, a restart and the back button, opens when it's held for 3 seconds, and nobody is ever stuck behind it.
const { assert, browserTest, join, menu, sleep, spills, toucher, until } = require('./helpers'),
  play = require('../bots/random');
const GAMES = ['brawl', 'snake', 'doodle', 'trivia', 'blast', 'comeback'],
  FINE = ['clock', 'join', 'act', 'j', 'horn', 'vote', 'silly', 'little'];
browserTest(
  async ({ phone: p, tv, bot, state, server, open, code }) => {
    await join(p, 'Kid'); // the host, so that everything is there to be pressed
    const others = ['Mom', 'Dad'].map(name =>
      bot(name, (v, ws) => {
        const c = (ws.c = ws.c || { name, send: ws.say });
        c.v = v;
        play(c);
      })
    );
    await until(() => others.every(o => o.view), 'the others');
    const touch = await toucher(p),
      locked = () => p.evaluate(() => lock.on() && document.documentElement.classList.contains('locked')),
      box = q => p.evaluate(q => document.querySelector(q).getBoundingClientRect().toJSON(), q),
      kid = () => state().players.find(x => x.name === 'Kid'),
      // Notes what the page sends. host(): what this phone could send if it weren't locked, past the lock.
      spy = () =>
        p.evaluate(() => {
          const send = WebSocket.prototype.send;
          window.sent = [];
          WebSocket.prototype.send = function (x) {
            window.sock = this;
            window.sent.push(JSON.parse(x).t);
            send.call(this, x);
          };
          window.past = m => send.call(window.sock, JSON.stringify(m));
          net.send({ t: 'little', on: lock.on() });
        }),
      host = m => p.evaluate(m => window.past(m), m),
      hold = async (q, ms) => {
        const b = await box(q);
        await touch('touchStart', [b.left + b.width / 2, b.top + b.height / 2]);
        await sleep(ms);
        await touch('touchEnd');
      };

    // ---- locking it: the host is warned, and then most things are gone
    await menu(p, 'Child lock');
    assert(await p.isVisible('.sheet >> text=You’re the host'));
    assert(await p.isVisible('.sheet >> text=Lock in full screen'));
    assert.deepEqual(await spills(p), []);
    await p.tap('.sheet button:text-is("Lock")');
    assert(await locked());
    await until(() => kid().little, 'the server to hear of it');
    await sleep(500);
    for (const q of [
      '.sheet',
      '.menu',
      '#ctl',
      '#shop',
      '#score',
      '.kick',
      'text=Choose a game',
      'text=Where I’m from',
    ])
      assert(!(await p.isVisible(q)), q + ' is still there');
    for (const q of ['#padlock', '#horn', '#me']) assert(await p.isVisible(q), q + ' is gone');
    await spy();

    // ---- nothing to do, so there's their own face, and the TV does something silly
    const face = await box('.silly');
    assert(face.width > 250 && Math.abs(face.width - face.height) < 1, 'a small button: ' + JSON.stringify(face));
    const onTv = () => tv.evaluate(() => document.querySelectorAll('#fx .silly').length);
    assert.equal(await onTv(), 0);
    // Noted as it's drawn: it's gone in 2.6 seconds, which a busy computer can miss.
    await tv.evaluate(() => {
      window.pranks = 0;
      new MutationObserver(() => (window.pranks += document.querySelectorAll('#fx .silly .face').length)).observe(
        $('fx'),
        {
          childList: true,
        }
      );
    });
    await p.touchscreen.tap(face.left + 60, face.top + 60);
    await tv.waitForFunction(() => window.pranks > 0);
    assert(await p.evaluate(() => /wobble/.test(document.querySelector('.silly').className)));
    for (const kind of [0, 1, 2, 3]) {
      const seen = await tv.evaluate(async kind => {
        clear($('fx'));
        $('fx').removeChild = e => e.parentNode && Node.prototype.removeChild.call($('fx'), e); // that one is gone already
        prank({ kind, color: '#e6194b', icon: 'ghost', name: 'Kid', loud: true });
        let most = 0;
        for (let i = 0; i < 22; i++) {
          await new Promise(r => setTimeout(r, 100));
          const { width: w, height: h } = $('fx').getBoundingClientRect();
          const inside = [...document.querySelectorAll('#fx .silly .face')].filter(f => {
            const r = f.getBoundingClientRect();
            return (
              (kind === 3 || r.top > h * 0.6) &&
              r.width > 20 &&
              r.left > -r.width / 2 &&
              r.right < w + r.width / 2 &&
              r.top < h - 5 &&
              r.bottom > 5
            );
          });
          most = Math.max(most, inside.length);
        }
        return most;
      }, kind);
      assert(seen >= (kind === 3 ? 4 : 1), 'nothing to see of kind ' + kind + ': ' + seen);
    }
    await sleep(700);
    assert.equal(await onTv(), 0, 'it stays on the TV');

    // ---- a small child has the phone
    let taps = 0;
    const child = async secs => {
      const { width, height } = p.viewportSize(),
        end = Date.now() + secs * 1000,
        any = n => Math.random() * n;
      while (Date.now() < end) {
        const low = Math.random() < 0.3, // often on the bar
          at = [any(width), low ? height - any(60) : any(height)],
          what = Math.random();
        await touch('touchStart', at);
        if (what < 0.25) await touch('touchMove', [any(width), any(height)]);
        else if (what < 0.32) {
          const two = [any(width), any(height)];
          await touch('touchMove', at, two);
          await touch('touchMove', [any(width), any(height)], two);
        } else if (what > 0.97) await sleep(1300); // long enough for a menu
        await touch('touchEnd');
        taps++;
        const wrong = await p.evaluate(() => [
          modal || menuOpen || $('modal').firstChild ? 'something opened' : '',
          lock.on() ? '' : 'it’s open',
          String(getSelection()) ? 'text is selected' : '',
          visualViewport.scale > 1.01 ? 'zoomed in' : '',
        ]);
        assert.equal(wrong.join(''), '');
      }
    };
    await child(3);
    assert.equal(state().screen, 'lobby');
    await host({ t: 'menu' });
    await until(() => state().screen === 'menu', 'the menu');
    await child(3);
    for (const game of GAMES) {
      if (state().screen !== 'game') await host({ t: 'start', game });
      await until(() => state().gameId === game && state().screen === 'game', game);
      const { uid } = state().g;
      await host({ t: 'skip' });
      await sleep(300);
      await child(6);
      const s = state();
      assert.deepEqual([s.screen, s.g && s.g.uid, s.pausedAt], ['game', uid, 0], game + ' was ended or paused');
      assert(!kid().sit, 'left ' + game);
      assert(!((s.g.shop || {})[kid().id] || (s.g.side && s.g.side.placed[kid().id])), 'bought or bet in ' + game);
      assert.equal(s.players.length, 3);
      await host({ t: 'menu' });
      await until(() => state().screen === 'menu', 'the menu');
    }
    const sent = await p.evaluate(() => sent);
    assert.deepEqual(
      [...new Set(sent)].filter(t => !FINE.includes(t)),
      []
    );
    assert(
      sent.includes('horn') && sent.includes('act') && sent.includes('j'),
      'nothing worked at all: ' + new Set(sent)
    );
    console.log(taps + ' touches, and sent: ' + [...new Set(sent)].join(' '));

    // ---- still locked after going back, a reload and a restart
    const { href } = await p.evaluate(() => ({ href: location.href }));
    for (let i = 0; i < 3; i++) {
      await p.evaluate(() => history.back());
      await sleep(150);
      assert.equal(await p.evaluate(() => location.href), href);
      assert(await locked(), 'went back');
    }
    await p.reload();
    await p.waitForSelector('html.locked');
    await p.evaluate(() => {
      const was = draw;
      window.opened = 0;
      draw = v => {
        was(v);
        if (!lock.on()) window.opened++;
      };
    });
    await server.restart();
    await p.waitForFunction(() => me.name && !joining);
    await until(() => kid().little && !kid().left, 'the lock after a restart');
    assert(await locked());
    assert.equal(await p.evaluate(() => window.opened), 0, 'it was open for a moment');

    // ---- opening it. Too short, a thumb that rests there, one that slides off, and a second finger don't.
    await hold('#padlock', 1500);
    assert(await locked(), 'after a second and a half');
    assert.match(await p.textContent('#toast'), /3 seconds/);
    await hold('#padlock', 6800);
    assert(await locked(), 'by a resting thumb');
    const b = await box('#padlock'),
      at = [b.left + 20, b.top + 20];
    await touch('touchStart', at);
    await touch('touchMove', [at[0] - 150, at[1]]);
    await sleep(3400);
    await touch('touchEnd');
    assert(await locked(), 'by sliding off');
    await touch('touchStart', at);
    await touch('touchStart', at, [100, 300]);
    await sleep(3400);
    await touch('touchEnd');
    assert(await locked(), 'with two fingers');
    await hold('#padlock', 3600);
    assert(!(await locked()), 'it doesn’t open');
    await until(() => !kid().little, 'the server to hear it’s open');
    assert((await p.isVisible('#score')) && !(await p.isVisible('#padlock')));
    await sleep(500);
    assert(!(await p.evaluate(() => history.state && history.state.lock)), 'an extra step for the back button is left');
    await menu(p, 'Settings');
    await p.tap('text=Close');

    // ---- never stuck: with a keyboard, after half a day, and when the host removes this player
    await p.evaluate(() => lock.set(true));
    await p.focus('#padlock');
    await p.keyboard.down('Enter');
    await sleep(3300);
    await p.keyboard.up('Enter');
    assert(!(await locked()), 'not with a keyboard');
    await p.evaluate(() => {
      lock.set(true);
      store('lock', String(Date.now() - 12.1 * 3600000));
      lock.show();
    });
    assert(!(await locked()), 'locked for good');
    const other = await open({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }, '/?c=' + code);
    await join(other, 'Tot');
    await other.evaluate(() => lock.set(true));
    await until(() => state().players.some(x => x.name === 'Tot' && x.little), 'the second lock');
    await p.evaluate(id => net.send({ t: 'kick', id }), state().players.find(x => x.name === 'Tot').id);
    await other.waitForSelector('.codein');
    assert(!(await other.evaluate(() => lock.on() || lock.kept())));
    assert(await other.isVisible('text=Join'));
  },
  { secs: 170 }
);
