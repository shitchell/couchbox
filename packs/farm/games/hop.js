// Hay Hop: every tractor drives along its own lane by itself, and the one button jumps over the bales of hay. Hitting one is a tumble
// in the straw that costs a moment, never the game. Made for a small child first: a press that's a bit early or a bit late still
// counts, and it only gets faster for those who do well.
// Lengths are in units: a tractor is about 100 long. How large that is on the TV depends on how many lanes there are.
module.exports = ({ award, betRound, breathe, chips, enter, late, say, scoreboard, who }) => {
  const exports = {};
  const ROUNDS = 3,
    SECS = 40,
    STEP = 1 / 30,
    // feel: tweak these live. Two numbers: for a beginner, and for somebody at the highest level
    SPEED = [230, 470], // units a second
    APART = [2.5, 1.5], // seconds between bales, at least
    EARLY = [0.9, 0.42], // how many seconds before a bale a press still clears it
    LATE = [0.16, 0.08], // ...and how many after touching it
    AIR = [0.85, 0.6], // seconds a jump takes, or longer if the press was early
    LEVELS = 8,
    WIDE = 92, // as long as tractor and bale overlap
    TUMBLE = 1.3, // seconds
    RESCUE = 0.25, // a press this soon after a tumble begins still makes it a jump: with a server far away, presses come late
    QUEUE = 0.3, // a press this long before landing jumps again right away
    SHOW = 6, // seconds without a press after which the tractor jumps by itself now and then, to show how
    MASH = 3, // presses for one bale, and it's hammering: that clears it too, but for fewer points
    POINTS = { clear: 50, more: 10, most: 3, gold: 150, mashed: 20, tumble: 25, shown: 10 };
  exports.name = 'Hay Hop';
  exports.min = 1;
  exports.color = '#c0562f';
  exports.icon = '<circle cx="24" cy="36" r="8"/><path d="M5 40C6 4 42 4 43 40M36 34l7 7 4-8"/><path d="M4 45h40"/>';
  exports.blurb = say('One big button: jump over the hay');
  exports.rules = [
    { text: say('Tap to jump over the hay'), pic: 'bale' },
    { text: say('Somersaults don’t hurt a tractor!'), pic: 'tractorSide' },
  ];
  exports.thumb = 'tap';
  // Out in the fields: see look.js
  exports.look = {
    page: ['#ffc78a', '#5b9a35'],
    pattern: 'hills',
    round: 'chip',
    clock: 'round',
    field: 'full',
    players: 'sides',
    phone: '#24491a',
  };
  exports.shot = true;
  exports.brain = require('../lib/hop-bot');
  exports.demo = 'hop';
  const random = (from, to) => from + Math.random() * (to - from),
    feel = ([slow, fast], b) => slow + ((fast - slow) * b.level) / LEVELS;
  const driving = c => c.here.filter(p => c.g.v && c.g.v[p.id]);
  exports.start = c => {
    c.g.n = 0;
  };
  function round(c) {
    const g = c.g;
    if (g.n >= ROUNDS) return c.finish();
    g.n++;
    Object.assign(g, { t: 0, v: {}, gain: {}, happened: [], jumps: 0, tumbles: 0, made: 0, order: g.order || [] });
    for (const p of c.here) place(c, p);
    enter(c, 'ready', 4);
  }
  function place(c, p) {
    const { g } = c;
    if (!g.order.includes(p.id)) g.order.push(p.id);
    // at: how far it has come. jump, over: when it took off and lands. down: until when it tumbles. ok: the bale this jump clears.
    g.v[p.id] = {
      at: 0,
      v: SPEED[0],
      level: 0,
      row: 0,
      missed: 0,
      jump: -9,
      over: -9,
      down: 0,
      press: -9,
      asked: -9,
      presses: 0,
      bales: [],
    };
    more(c, p, 2.4);
  }
  exports.join = (c, p) => {
    if (['ready', 'play'].includes(c.g.phase)) place(c, p);
  };
  exports.leave = (c, p) => {
    if (c.g.v) delete c.g.v[p.id];
  };
  const happen = (g, what, id, n = 0) => g.happened.push([what, g.order.indexOf(id), n]);
  // Another bale, at least so many seconds away. Whoever is behind meets more golden ones, without being told.
  function more(c, p, secs) {
    const g = c.g,
      b = g.v[p.id],
      best = Math.max(0, ...Object.values(g.gain)),
      behind = best ? 1 - (g.gain[p.id] || 0) / best : 0,
      last = b.bales.length ? b.bales.at(-1).x : b.at;
    b.bales.push({
      n: g.made++,
      x: Math.round(last + feel(SPEED, b) * (secs + random(0, 0.8))),
      gold: Math.random() < 0.08 + 0.6 * behind,
    });
  }
  // The next bale that's still in the way.
  const next = b => b.bales.find(x => !x.ok && x.x > b.at - WIDE);
  function takeOff(c, p, byItself) {
    const g = c.g,
      b = g.v[p.id],
      bale = next(b),
      v = feel(SPEED, b),
      secs = bale ? (bale.x - WIDE / 2 - b.at) / v : 9; // until they touch
    let air = feel(AIR, b);
    // It clears the bale if it's near enough. An early jump hangs in the air for longer.
    if (bale && secs < feel(EARLY, b)) {
      bale.ok = byItself ? 'shown' : 'ok';
      air = Math.max(air, (secs + WIDE / v) / 0.88);
    }
    b.jump = g.t;
    b.over = g.t + air;
    b.press = -9;
    happen(g, 'hop', p.id);
  }
  // m: {tap: 1}
  exports.input = (c, p, m) => {
    const g = c.g,
      b = g.v && g.v[p.id];
    if (!b || !m || !m.tap) return;
    if (g.phase !== 'play') {
      if (!(b.tooted > g.t - 0.25)) happen(g, 'toot', p.id);
      b.tooted = g.t;
      return;
    }
    b.asked = g.t;
    b.missed = 0;
    b.presses++;
    if (g.t < b.down) {
      if (b.oops && b.down - g.t > TUMBLE - RESCUE) {
        Object.assign(b, { down: 0, row: b.oops.row, level: b.oops.level, v: feel(SPEED, b.oops) });
        b.bales.unshift(b.oops.bale);
        b.oops = null;
        takeOff(c, p);
      }
      return;
    }
    if (g.t < b.over) b.press = g.t;
    else takeOff(c, p);
  };
  function drive(c, p, dt) {
    const g = c.g,
      b = g.v[p.id];
    if (g.t < b.down) {
      if (b.oops && b.down - g.t <= TUMBLE - RESCUE) {
        // Now it can't be made up for any more.
        b.oops = null;
        b.missed++;
        g.tumbles++;
        award(c, g.gain, p.id, POINTS.tumble);
      }
      b.v *= Math.exp(-3 * dt);
      b.at += b.v * dt;
      return;
    }
    b.v += (feel(SPEED, b) - b.v) * Math.min(1, dt * 4);
    b.at += b.v * dt;
    if (g.t >= b.over && b.press > g.t - QUEUE) takeOff(c, p);
    const bale = next(b);
    if (bale) {
      const touching = (b.at + WIDE / 2 - bale.x) / b.v; // seconds, or less than 0 before that
      if (b.missed >= 2 && g.t - b.asked > SHOW && touching > -0.35 && g.t >= b.over) {
        takeOff(c, p, true);
        b.missed = 0;
      } else if (touching > feel(LATE, b)) {
        b.bales = b.bales.filter(x => x !== bale);
        b.oops = { bale, row: b.row, level: b.level };
        Object.assign(b, {
          down: g.t + TUMBLE,
          over: -9,
          press: -9,
          presses: 0,
          row: 0,
          level: Math.max(0, b.level - 1.5),
        });
        happen(g, 'tumble', p.id);
        // What's next stays far enough away to be ready for it.
        const push = Math.max(0, b.at + feel(SPEED, b) * 1.6 - (b.bales.length ? b.bales[0].x : 1e9));
        for (const x of b.bales) x.x = Math.round(x.x + push);
      }
    }
    for (const x of b.bales) {
      if (!x.ok || x.paid || x.x > b.at - WIDE * 0.4) continue;
      x.paid = true;
      if (x.ok === 'shown') {
        award(c, g.gain, p.id, POINTS.shown);
        continue;
      }
      const mashed = b.presses >= MASH;
      b.presses = 0;
      g.jumps++;
      if (mashed) {
        award(c, g.gain, p.id, POINTS.mashed);
        happen(g, 'clear', p.id, POINTS.mashed);
        continue;
      }
      b.row++;
      if (b.row > 1) b.level = Math.min(LEVELS, b.level + 0.5);
      const n = (x.gold ? POINTS.gold : POINTS.clear) + POINTS.more * Math.min(POINTS.most, b.row - 1);
      award(c, g.gain, p.id, n);
      happen(g, x.gold ? 'gold' : 'clear', p.id, n);
    }
    b.bales = b.bales.filter(x => x.x > b.at - 400);
    while (!b.bales.length || b.bales.at(-1).x < b.at + 2200) more(c, p, feel(APART, b));
  }
  function step(c, dt) {
    c.g.t += dt;
    for (const p of c.here) {
      if (!c.g.v[p.id]) place(c, p); // back after leaving
      drive(c, p, dt);
    }
  }
  // How high: 0 on the ground, to 100.
  const height = (g, b) => {
    const k = (g.t - b.jump) / (b.over - b.jump);
    return k > 0 && k < 1 ? Math.round(400 * k * (1 - k)) : 0;
  };
  exports.frame = (c, dt) => {
    const g = c.g;
    if (!['ready', 'play', 'done'].includes(g.phase)) return null;
    if (g.phase === 'play') for (; dt > 0.0005; dt -= STEP) step(c, Math.min(dt, STEP));
    else g.t += dt;
    if (g.phase === 'done') for (const b of Object.values(g.v)) b.at += SPEED[0] * dt;
    const f = {
      // index, how far, how high, how much of the tumble is done (0 to 100), and bales: number, place, golden
      t: driving(c).map(p => {
        const b = g.v[p.id];
        return [
          g.order.indexOf(p.id),
          Math.round(b.at),
          height(g, b),
          g.t < b.down ? Math.round((1 - (b.down - g.t) / TUMBLE) * 100) : 0,
          b.bales.filter(x => x.x < b.at + 1500).map(x => [x.n, x.x, x.gold ? 1 : 0]),
        ];
      }),
    };
    if (g.happened.length) f.e = g.happened;
    g.happened = [];
    return f;
  };
  exports.action = () => {};
  exports.tick = c => {
    const g = c.g;
    if (g.phase === 'intro' || g.phase === 'reveal') {
      if (late(c)) round(c);
    } else if (g.phase === 'ready') {
      if (!late(c)) return;
      g.t = 0;
      for (const b of Object.values(g.v)) b.tooted = -9;
      enter(c, 'play', SECS);
    } else if (g.phase === 'play' && late(c)) {
      for (const b of Object.values(g.v)) Object.assign(b, { bales: [], over: -9, down: 0 });
      breathe(c, 'done', 4);
    } else if (g.phase === 'done' && late(c)) breathe(c, 'reveal', 6, g.n >= ROUNDS);
  };
  exports.round = c => betRound(c.g.n, ROUNDS, ['done', 'reveal'].includes(c.g.phase), false);
  exports.tv = c => {
    const g = c.g,
      kicker = say('Round {n} of {total}', { n: g.n, total: ROUNDS });
    if (g.phase === 'reveal')
      return { ...scoreboard(c, kicker), title: say('{n} jumps and {m} somersaults!', { n: g.jumps, m: g.tumbles }) };
    return {
      kicker,
      arena: true,
      count: g.phase === 'ready',
      hop: {
        order: g.order,
        lanes: driving(c).map(p => g.order.indexOf(p.id)),
        cheer: g.phase === 'done' ? say('What a ride!') : '',
      },
      who: c.players.map(p => ({ id: p.id, ...who(p) })),
      chips: chips(c, c.players, p => !!g.v[p.id]).map((chip, i) => ({
        ...chip,
        name: '',
        points: c.players[i].score,
      })),
    };
  };
  exports.phone = (c, p) => {
    const g = c.g;
    if (g.phase === 'reveal')
      return { title: '+' + (g.gain[p.id] || 0), note: g.n < ROUNDS ? say('Next round coming up') : '' };
    return { tap: { ...who(p), picture: g.phase === 'play' ? 'jump' : 'toot' } };
  };
  exports._ = { ROUNDS, SECS, SPEED, EARLY, LATE, WIDE, TUMBLE, POINTS, LEVELS, step, next, height };
  return exports;
};
