// A phone with the child lock on is never what everybody waits for, in any game, and always has something to press.
const { assert } = require('./helpers'),
  { open, logs, parts, TOWN } = require('./pretend-room'),
  play = require('../bots/random'),
  { allDone, waitFor } = require('../games/lib');

// The longest a phase may take when three grown-ups do everything at once and a small child does nothing. A drawing, or a shot, gets a
// few seconds more. Everything that's missing here moves, so nobody waits for anybody.
const MOST = {
  trivia: { choose: 1, wager: 1, ask: 1 },
  fib: { lie: 1, vote: 1 },
  doodle: { draw: 11, lie: 1, vote: 1 },
  oddone: { write: 1, vote: 1 },
  mindreader: { ask: 1 },
  comeback: { write: 1, vote: 1 },
  telephone: { make: 11, vote: 1 },
  pin: { ask: 1 },
  blast: { aim: 7 },
  poker: { bet: 1, draw: 1 },
  scribble: { start: 1, make: 33 },
  battle: { draw: 11 },
};
let made = 0;
// Plays a game. locked: the fourth player's phone is. tot: what they do with each view. Returns the longest each phase took, in seconds.
function longest(game, locked, tot = () => {}, watch = () => {}, step = 200) {
  const r = open('BC' + 'BCDFGHJKLMNPQRSTVWXZ'[(made / 20) | 0] + 'BCDFGHJKLMNPQRSTVWXZ'[made++ % 20], { geo: TOWN }),
    big = ['Ann', 'Bob', 'Cy'].map(name => r.join(name)),
    small = r.join('Tot'),
    took = {};
  r.tv();
  if (locked) small.say({ t: 'little', on: true });
  big[0].say({ t: 'start', game });
  for (let i = 0, key, since; r.state().screen === 'game'; i++) {
    assert(i < 9000, game + ' never ends');
    const g = r.g(),
      now = [g.phase, g.n, g.i, g.s, g.turn, g.round, g.queue && g.queue.length, g.h && g.h.seq].join();
    if (now !== key) {
      key = now;
      since = Date.now();
    }
    took[g.phase] = Math.max(took[g.phase] || 0, (Date.now() - since) / 1000);
    watch(g, small, r);
    if (g.phase === 'setup') big[0].act({ go: 1 });
    else
      for (const c of big) {
        const one = { v: c.view, name: c.me.name, send: c.say };
        play.bar({ ...one, v: { ...c.view, shop: 0 } });
        play.answers(one);
        play.thumbs(one);
      }
    tot(small);
    if (g.breather || g.phase === 'intro') big[0].say({ t: 'skip' });
    r.frame(0.1);
    r.wait(step);
  }
  return took;
}

for (const [game, most] of Object.entries(MOST)) {
  const pressed = new Set();
  const took = longest(
    game,
    true,
    () => {},
    (g, small, r) => {
      const v = small.view,
        { id } = small.me,
        // Poker's cards and the room's buttons are there with nothing to do too.
        controls = ['silly', ...play.CONTROLS].filter(k => v[k] && k !== 'poker' && k !== 'buttons');
      assert(!v.input, game + ' asks a small child to type');
      assert(controls.length || (v.poker && v.poker.stake), game + ' has nothing to press in ' + g.phase);
      controls.forEach(k => pressed.add(k));
      if (v.silly) assert.equal(v.title, 'Tap it!');
      assert(g.picker !== id && g.odd !== id && g.about !== id, game + ' picked them for something to read');
      if (game === 'mindreader' && g.order)
        assert(!g.order.includes(id), 'counts a question about them, which never comes');
      if (game === 'telephone' && g.chains)
        assert(
          !g.chains.flat().some(e => e.by === id && e.t && !e.ours),
          'the next one has to draw “no idea what that was”'
        );
      if (game === 'oddone' && small.view.options)
        assert(
          !small.view.options.some(o => o.label === 'Tot'),
          'people can vote for them, but they’re never the odd one'
        );
      if (game === 'comeback' && g.matches) assert(!g.matches.some(m => m.ids.includes(id)), 'has to write');
      assert(r.state().screen === 'game');
    }
  );
  for (const [phase, secs] of Object.entries(most)) {
    if (phase === 'draw' && game === 'poker' && !(phase in took)) continue; // only in one kind
    assert(took[phase] <= secs, game + ' waited ' + took[phase] + 's in ' + phase);
  }
  assert(pressed.has('silly'), game + ' never had the big button');
  // The same without the lock: then they do wait, or this test sees nothing.
  const idle = longest(game, false, undefined, undefined, 1000);
  assert(
    Object.keys(most).some(phase => idle[phase] > 11),
    game + ' didn’t wait for anybody: ' + JSON.stringify(idle)
  );
  // And when the child presses whatever there is, it counts.
  const press = c => {
    assert(!c.view.input);
    const one = { v: c.view, name: 'Tot', send: c.say };
    play.bar(one);
    play.answers(one);
    play.thumbs(one);
    c.say({ t: 'silly' });
  };
  longest(game, true, press, undefined, 1000);
}

// ---- Leap Frog: until the frog is there everybody waits, and then a small child gets 2 seconds more
{
  let since = 0,
    most = 0;
  longest(
    'frog',
    true,
    () => {},
    (g, small) => {
      since = g.phase === 'play' && g.quick.out;
      if (since) most = Math.max(most, (Date.now() - since) / 1000);
      assert(small.view.tap || small.view.silly, 'nothing to press in ' + g.phase);
    }
  );
  assert(most > 1.5 && most < 4, 'waited ' + most + 's for them');
}

// ---- who's waited for
{
  const tot = { id: 't', little: true },
    ann = { id: 'a' },
    c = { here: [ann, tot], now: 1000, speed: 1, g: { deadline: 90000 } },
    done =
      (...ids) =>
      ({ id }) =>
        ids.includes(id);
  assert.deepEqual(waitFor(c), [ann]);
  assert.deepEqual(waitFor({ here: [tot] }), [tot], 'alone, they’re who it’s about');
  assert.equal(allDone(c, done('t')), false);
  assert.equal(allDone(c, done('a')), true);
  assert.equal(c.g.deadline, 90000);
  assert.equal(allDone(c, done('a'), { grace: 8 }), false);
  assert.equal(c.g.deadline, 9000);
  c.now = 5000;
  allDone(c, done('a'), { grace: 8 });
  assert.equal(c.g.deadline, 9000, 'more time again and again');
  assert.equal(allDone(c, done('a', 't'), { grace: 8 }), true);
  c.g.deadline = 90000;
  assert.equal(allDone(c, done(), { list: [tot] }), false, 'the only one who can vote');
  assert.equal(c.g.deadline, 15000);
  c.g.deadline = 90000;
  assert.equal(allDone({ ...c, here: [tot] }, done(), { grace: 8 }), false);
  assert.equal(c.g.deadline, 90000, 'only children here: they get all of the time');
}

// ---- the menu, choices before a game, and the big button
{
  const r = open('ZZZB'),
    [mom, tot] = ['Mom', 'Tot'].map(name => r.join(name)),
    tv = r.tv();
  tot.say({ t: 'little', on: true });
  mom.say({ t: 'menu' });
  tot.say({ t: 'vote', game: 'maze' });
  assert.equal(r.state().menu.deadline, 0, 'a small child starts games');
  assert.equal(Object.values(r.state().menu.votes).length, 1, 'their vote doesn’t count');
  assert(tot.view.cards && !tot.view.silly);
  mom.say({ t: 'vote', game: 'maze' });
  r.wait();
  assert.equal(r.state().menu.result.id, 'maze', 'waited for nobody, but not at once');
  r.wait(4000);
  r.wait();
  assert.equal(r.state().screen, 'game');
  tv.got.length = 0;
  for (let i = 0; i < 20; i++) {
    tot.say({ t: 'silly' });
    r.wait(100);
  }
  const silly = tv.got.filter(m => m.t === 'silly');
  assert.equal(silly.length, 2, 'too often, or never');
  assert(silly[0].name === 'Tot' && silly[0].kind >= 0 && silly[0].kind < 4 && silly[0].icon && silly[0].color);
  tot.say({ t: 'little', on: false });
  r.wait(5000);
  tot.say({ t: 'silly' });
  assert.equal(tv.got.filter(m => m.t === 'silly').length, 2, 'from a phone without the lock');
  // The host's phone is the child's: somebody else chooses the map, but they stay the host.
  mom.say({ t: 'menu' });
  mom.say({ t: 'little', on: true });
  mom.say({ t: 'start', game: 'mindreader' });
  assert.equal(r.g().phase, 'setup');
  assert(tot.view.picks && !mom.view.picks, 'a small child chooses');
  assert(mom.view.ctl.length === 3 && !tot.view.ctl.length);
  // On another phone, or after the lock was opened while there was no connection
  const { me } = mom;
  mom.leave();
  r.join('Mom', { me, little: false });
  assert.equal(r.p('Mom').little, false);
}
// Only children at home
{
  const r = open('ZZZD'),
    tot = r.join('Tot');
  tot.say({ t: 'little', on: true });
  tot.say({ t: 'menu' });
  tot.say({ t: 'vote', game: 'poker' });
  assert(r.state().menu.deadline > 0, 'nobody could ever start');
}
assert.deepEqual(
  logs.filter(l => l.startsWith('!!')),
  []
);
assert(Object.keys(parts.games).length >= Object.keys(MOST).length);
console.log('PASS');
process.exit();
