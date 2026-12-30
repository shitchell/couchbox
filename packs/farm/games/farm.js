// Tractor Time: everybody drives over one field, always moving, and the one button turns right. Made for a small child who can't
// read, together with everybody else: nobody can lose, stop or get stuck, and whoever is behind quietly gets some help.
// Places are in pixels of the TV's canvas (960 x 540). The field is a grid; each cell that's harvested is sent once, and with every
// frame go two whole rows, so that a TV that comes in late, or missed something, has it all within a second.
module.exports = ({ award, betRound, breathe, chips, enter, late, say, scoreboard, who }) => {
  const exports = {};
  const W = 960,
    H = 540,
    CELL = 15,
    COLS = W / CELL,
    ROWS = H / CELL,
    ROUNDS = 3,
    SECS = 50,
    STEP = 1 / 30,
    // feel: tweak these live
    TURN = 4.6, // how fast a tractor turns, in radians a second...
    DIZZY = 0.8, // ...and how much slower with every second of turning on and on, so that hammering the button drives a growing spiral
    EMPTY = 1.3, // times as fast where there's nothing left to harvest
    IDLE = 4, // seconds without a press, and the tractor looks for crops by itself
    HELP = 0.6, // how much wider somebody far behind harvests
    ENOUGH = 0.07, // with this much left, the last bits go by themselves and new crops come up
    SWEEP = 1.3, // seconds that takes
    BALE = 25, // cells in a bale of hay
    POINTS = { bale: 10, crow: 20, gold: 50, hen: 5, splash: 5, full: 50 },
    COMBO = 7, // seconds to find the next scarecrow
    MOST = 3, // times the points, at most
    // Scarecrows: how long they do what, in seconds. Hiding, only a hat shows; up; flopped over; up again, laughing.
    LASTS = [1.8, 9, 1.2, 1.5],
    [HIDING, UP, FLOPPED, LAUGHING] = [0, 1, 2, 3],
    CROPS = 4, // kinds, drawn by public/tv-farm.js
    BARE = 'z', // harvested by nobody
    WATER = 'y';
  exports.name = 'Tractor Time';
  exports.min = 1;
  exports.color = '#d9822b';
  exports.icon =
    '<circle cx="15" cy="32" r="10"/><circle cx="37" cy="36" r="6"/><path d="M15 32v.1M8 22V8h15v14h18v8M33 22V12"/>';
  exports.blurb = say('One big button. Even for the smallest farmers');
  exports.rules = [
    { text: say('Tap to turn right'), pic: 'turn' },
    { text: say('Harvest everything, and roll over the scarecrows. They love it!'), pic: 'scarecrow' },
  ];
  exports.thumb = 'tap';
  // Out in the fields: see look.js
  exports.look = {
    page: ['#8fd3f5', '#4f9a35'],
    pattern: 'hills',
    round: 'chip',
    clock: 'round',
    field: 'full',
    players: 'sides',
    phone: '#24491a',
  };
  exports.shot = true;
  exports.brain = require('../lib/farm-bot');
  exports.demo = 'farm'; // the same without words, drawn by the TV

  const random = (from, to) => from + Math.random() * (to - from),
    clamp = (v, from, to) => Math.max(from, Math.min(to, v)),
    far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // How wide a tractor harvests, in pixels: with fewer people there's more to do for each.
  const width = n => (n < 3 ? 88 : n < 5 ? 74 : n < 7 ? 64 : n < 9 ? 56 : 48),
    speed = n => 105 + width(n) * 0.45;
  const onField = c => c.here.filter(p => c.g.v && c.g.v[p.id]);

  exports.start = c => {
    c.g.n = 0;
    c.g.crop = Math.floor(Math.random() * CROPS);
  };
  // ---- the field: a text per row, a character per cell. 0 is a crop; otherwise it says who harvested it and which way they drove.
  const inside = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
  const mark = (i, across) => (1 + (i % 16) * 2 + (across ? 0 : 1)).toString(36);
  function set(g, x, y, code) {
    g.rows[y] = g.rows[y].slice(0, x) + code + g.rows[y].slice(x + 1);
    g.news.push(y * COLS + x, code);
  }
  function grow(g) {
    g.crop = (g.crop + 1) % CROPS;
    g.grown++;
    g.news = [];
    g.sweep = 0;
    g.rows = Array.from({ length: ROWS }, (_, y) =>
      Array.from({ length: COLS }, (_, x) => {
        const wet = g.puddles.some(
          p => ((x + 0.5) * CELL - p.x) ** 2 / p.rx ** 2 + ((y + 0.5) * CELL - p.y) ** 2 / p.ry ** 2 < 1
        );
        return wet ? WATER : '0';
      }).join('')
    );
    g.left = g.all = g.rows.join('').split('0').length - 1;
  }
  const crops = (g, x, y) => {
    const [i, j] = [Math.floor(x / CELL), Math.floor(y / CELL)];
    return inside(i, j) && g.rows[j][i] === '0';
  };

  // ---- rounds
  function round(c) {
    const g = c.g;
    if (g.n >= ROUNDS) return c.finish();
    g.n++;
    Object.assign(g, {
      key: Math.random().toString(36).slice(2, 8), // so a TV knows it's still the same field
      t: 0,
      grown: 0,
      row: 0,
      order: g.order || [],
      v: {},
      gain: {},
      happened: [],
      crows: [],
      made: 0,
      nextCrow: 1.5,
      bales: 0,
      flops: 0,
      puddles: [],
      hens: Array.from({ length: 4 }, () => ({
        x: random(80, W - 80),
        y: random(80, H - 80),
        a: random(0, 6.28),
        run: 0,
      })),
    });
    for (let i = 0; i < 2; i++)
      g.puddles.push({
        x: Math.round(random(i ? 560 : 130, i ? 830 : 400)),
        y: Math.round(random(110, H - 110)),
        rx: Math.round(random(42, 58)),
        ry: Math.round(random(26, 36)),
      });
    grow(g);
    const { here } = c,
      wide = Math.ceil(Math.sqrt(here.length * 1.7)),
      high = Math.ceil(here.length / wide),
      places = here.map((_, i) => i).sort(() => Math.random() - 0.5);
    here.forEach((p, k) => {
      const i = places[k];
      place(c, p, ((i % wide) + 0.5) / wide, (Math.floor(i / wide) + 0.5) / high);
    });
    enter(c, 'ready', 4);
  }
  function place(c, p, x = random(0.2, 0.8), y = random(0.2, 0.8)) {
    const { g } = c,
      q = Math.floor(Math.random() * 4); // a quarter turn to the right each. Only ever goes up
    if (!g.order.includes(p.id)) g.order.push(p.id);
    g.v[p.id] = {
      x: 60 + x * (W - 120),
      y: 60 + y * (H - 120),
      q,
      a: (q * Math.PI) / 2,
      w: width(c.here.length),
      dizzy: 0,
      pressed: g.t,
      byItself: -9,
      hay: 0,
      found: 0,
      combo: 0,
      comboTill: 0,
      wet: 0,
      bumped: 0,
    };
  }
  exports.join = (c, p) => {
    if (['ready', 'play'].includes(c.g.phase)) place(c, p);
  };
  exports.leave = (c, p) => {
    if (c.g.v) delete c.g.v[p.id];
  };

  // m: {tap: 1}
  exports.input = (c, p, m) => {
    const g = c.g,
      b = g.v && g.v[p.id];
    if (!b || !m || !m.tap) return;
    // While nothing moves yet, or any more, the button toots: that's how somebody finds out which one is theirs.
    if (g.phase !== 'play') {
      if (!(b.tooted > g.t - 0.25)) happen(g, 'toot', b, p.id);
      b.tooted = g.t;
      return;
    }
    b.pressed = g.t;
    // The tractor had just begun that turn by itself (and with a server far away, a press takes a while to get here). And no more than one turn waits behind the one that's going on.
    if (g.t - b.byItself < 0.45 || b.q * (Math.PI / 2) - b.a > Math.PI * 0.55) return;
    b.q++;
  };
  const happen = (g, what, { x, y }, id, n = 0) =>
    g.happened.push([what, Math.round(x), Math.round(y), g.order.indexOf(id), n]);

  // ---- driving
  // What's on the straight way from here: how many cells of crops, in so many pixels.
  function look(g, b, a, long) {
    let n = 0;
    for (let d = b.w * 0.5; d < long; d += CELL) if (crops(g, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d)) n++;
    return n;
  }
  const wall = (b, a) => {
    const x = Math.round(Math.cos(a)),
      y = Math.round(Math.sin(a));
    return x > 0 ? W - b.x : x < 0 ? b.x : y > 0 ? H - b.y : b.y;
  };
  function drive(c, p, dt) {
    const g = c.g,
      b = g.v[p.id],
      v =
        speed(c.here.length) * (crops(g, b.x + Math.cos(b.a) * b.w * 0.6, b.y + Math.sin(b.a) * b.w * 0.6) ? 1 : EMPTY),
      to = (b.q * Math.PI) / 2;
    if (b.a < to) {
      b.a = Math.min(to, b.a + (TURN / (1 + b.dizzy * DIZZY)) * dt);
      b.dizzy = Math.min(8, b.dizzy + dt);
    } else {
      b.dizzy = Math.max(0, b.dizzy - dt * 1.5);
      const turned = () => {
        b.q++;
        b.byItself = g.t;
      };
      if (wall(b, b.a) < b.w * 0.5 + v / TURN) turned();
      // Nobody pressing: like a good farmer it turns when there's nothing left ahead, and something on the right.
      else if (g.t - b.pressed > IDLE && g.t - b.byItself > 0.6 && !look(g, b, b.a, b.w * 1.6))
        if (look(g, b, b.a + Math.PI / 2, W) > 3) turned();
    }
    const edge = b.w * 0.46;
    b.x = clamp(b.x + Math.cos(b.a) * v * dt, edge, W - edge);
    b.y = clamp(b.y + Math.sin(b.a) * v * dt, edge, H - edge);
  }
  // Tractors that touch slide past each other, a bit to the side, so that two who meet head-on don't stay there.
  function nudge(c, dt) {
    const g = c.g,
      list = onField(c);
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const a = g.v[list[i].id],
          b = g.v[list[j].id],
          d = far(a, b) || 1,
          least = width(c.here.length) * 0.95;
        if (d >= least) continue;
        const push = Math.min(least - d, 170 * dt) / 2,
          way = Math.atan2(b.y - a.y, b.x - a.x) + 0.7;
        a.x = clamp(a.x - Math.cos(way) * push, 20, W - 20);
        a.y = clamp(a.y - Math.sin(way) * push, 20, H - 20);
        b.x = clamp(b.x + Math.cos(way) * push, 20, W - 20);
        b.y = clamp(b.y + Math.sin(way) * push, 20, H - 20);
        if (g.t > a.bumped || g.t > b.bumped) happen(g, 'bump', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, list[i].id);
        a.bumped = b.bumped = g.t + 1.2;
      }
  }
  function harvest(c, p) {
    const g = c.g,
      b = g.v[p.id],
      [x, y] = [Math.cos(b.a), Math.sin(b.a)],
      code = mark(g.order.indexOf(p.id), Math.abs(x) > Math.abs(y));
    for (const front of [0.38, 0.55])
      for (let s = -b.w / 2 + 3; s <= b.w / 2 - 3; s += 6) {
        const px = b.x + x * b.w * front - y * s,
          py = b.y + y * b.w * front + x * s;
        if (!crops(g, px, py)) continue;
        set(g, Math.floor(px / CELL), Math.floor(py / CELL), code);
        g.left--;
        if (++b.hay % BALE) continue;
        g.bales++;
        award(c, g.gain, p.id, POINTS.bale);
        happen(g, 'bale', { x: b.x - x * b.w * 0.75, y: b.y - y * b.w * 0.75 }, p.id);
      }
  }
  // What's still standing goes from left to right.
  function sweep(g, dt) {
    const from = Math.floor(g.sweep * COLS);
    g.sweep = Math.min(1, g.sweep + dt / SWEEP);
    for (let x = from; x < Math.floor(g.sweep * COLS); x++)
      for (let y = 0; y < ROWS; y++)
        if (g.rows[y][x] === '0') {
          set(g, x, y, BARE);
          g.left--;
        }
  }

  // ---- scarecrows
  // Where a tractor will be after so many pixels, if nobody presses.
  function ahead(b, long) {
    let a = b.q % 4,
      { x, y } = b;
    while (long > 0) {
      const [dx, dy] = [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ][a],
        d = Math.min(long, Math.max(0, wall({ x, y }, (a * Math.PI) / 2) - 50));
      x += dx * d;
      y += dy * d;
      long -= d + 1;
      a = (a + 1) % 4;
    }
    return { x, y };
  }
  function newCrow(c) {
    const g = c.g,
      list = onField(c),
      gold = g.made % 6 === 4,
      // Often right in the way of whoever is behind, so that everybody meets some.
      unlucky = list.length && !gold && Math.random() < 0.7,
      b = unlucky && g.v[list.slice().sort((a, b) => (g.gain[a.id] || 0) - (g.gain[b.id] || 0))[0].id];
    let best = null;
    for (let i = 0; i < 12; i++) {
      const spot = b
        ? ahead(b, speed(c.here.length) * random(1.3, 2.6))
        : { x: random(50, W - 50), y: random(70, H - 40) };
      spot.x = clamp(spot.x + random(-15, 15), 40, W - 40);
      spot.y = clamp(spot.y + random(-15, 15), 60, H - 35);
      const room = Math.min(300, ...g.crows.map(s => far(s, spot)), ...(b ? [] : list.map(p => far(g.v[p.id], spot))));
      if (!best || room > best.room) best = { ...spot, room };
      if (room > 120) break;
    }
    if (best.room < 60) return;
    g.crows.push({
      n: g.made++,
      x: Math.round(best.x),
      y: Math.round(best.y),
      is: HIDING,
      till: g.t + LASTS[HIDING],
      gold,
    });
  }
  function scarecrows(c) {
    const g = c.g,
      wanted = Math.min(9, 2 + Math.ceil(c.here.length * 0.6));
    for (const s of g.crows) {
      if (s.is <= UP) {
        const p = onField(c).find(p => {
          const b = g.v[p.id],
            front = { x: b.x + Math.cos(b.a) * b.w * 0.25, y: b.y + Math.sin(b.a) * b.w * 0.25 };
          return far(front, s) < b.w * 0.5 + 14;
        });
        if (p) {
          const b = g.v[p.id];
          b.combo = g.t < b.comboTill ? Math.min(MOST, b.combo + 1) : 1;
          b.comboTill = g.t + COMBO;
          b.found++;
          g.flops++;
          const n = (s.gold ? POINTS.gold : POINTS.crow) * b.combo * (s.is === HIDING ? 2 : 1); // whoever saw it coming gets twice as many
          award(c, g.gain, p.id, n);
          happen(g, s.gold ? 'gold' : 'crow', s, p.id, n);
          Object.assign(s, { is: FLOPPED, till: g.t + LASTS[FLOPPED] });
          continue;
        }
      }
      if (g.t < s.till) continue;
      s.is = s.is === UP ? LAUGHING + 1 : s.is + 1;
      s.till = g.t + LASTS[s.is];
    }
    g.crows = g.crows.filter(s => s.is <= LAUGHING);
    if (g.t < g.nextCrow || g.crows.filter(s => s.is <= UP).length >= wanted) return;
    newCrow(c);
    g.nextCrow = g.t + random(0.8, 1.8) / Math.max(1, c.here.length / 3);
  }
  // Chickens potter about, and run when something comes. Nobody can catch one.
  function chickens(c, dt) {
    const g = c.g;
    for (const h of g.hens) {
      const near = onField(c).find(p => far(g.v[p.id], h) < g.v[p.id].w * 0.55 + 22);
      if (near && h.run < 0.4) {
        const b = g.v[near.id],
          side = (h.y - b.y) * Math.cos(b.a) - (h.x - b.x) * Math.sin(b.a) > 0 ? 1 : -1;
        if (h.run <= 0) {
          award(c, g.gain, near.id, POINTS.hen);
          happen(g, 'hen', h, near.id, POINTS.hen);
        }
        h.a = b.a + side * random(0.9, 1.5);
        h.run = 1.1;
      }
      h.run -= dt;
      if (h.run <= 0 && Math.random() < dt * 0.7) h.a = random(0, 6.28);
      const v = h.run > 0 ? 230 : 14;
      h.x += Math.cos(h.a) * v * dt;
      h.y += Math.sin(h.a) * v * dt;
      if (h.x < 25 || h.x > W - 25 || h.y < 30 || h.y > H - 20)
        h.a = Math.atan2(H / 2 - h.y, W / 2 - h.x) + random(-0.5, 0.5);
      h.x = clamp(h.x, 25, W - 25);
      h.y = clamp(h.y, 30, H - 20);
    }
  }
  function splashes(c) {
    const g = c.g;
    for (const p of onField(c)) {
      const b = g.v[p.id];
      if (!g.puddles.some(q => (b.x - q.x) ** 2 / q.rx ** 2 + (b.y - q.y) ** 2 / q.ry ** 2 < 1)) continue;
      if (g.t > b.wet) {
        award(c, g.gain, p.id, POINTS.splash);
        happen(g, 'splash', b, p.id, POINTS.splash);
      }
      b.wet = g.t + 1.5;
    }
  }
  // How far behind somebody is, 0 to 1: they harvest wider.
  function help(c, dt) {
    const list = onField(c),
      best = Math.max(0, ...list.map(p => c.g.gain[p.id] || 0));
    for (const p of list) {
      const b = c.g.v[p.id],
        behind = clamp((best - (c.g.gain[p.id] || 0)) / (60 + best * 0.3), 0, 1);
      b.w += (width(c.here.length) * (1 + HELP * behind) - b.w) * Math.min(1, dt * 0.6);
    }
  }
  function step(c, dt) {
    const g = c.g;
    g.t += dt;
    for (const p of c.here) {
      if (!g.v[p.id]) place(c, p); // back after leaving
      drive(c, p, dt);
    }
    nudge(c, dt);
    if (g.sweep) {
      sweep(g, dt);
      if (g.sweep === 1) grow(g);
    } else {
      for (const p of c.here) harvest(c, p);
      if (g.left <= g.all * ENOUGH) {
        // Everybody did that together.
        for (const p of c.here) award(c, g.gain, p.id, POINTS.full);
        happen(g, 'full', { x: W / 2, y: H / 2 }, '', POINTS.full);
        g.sweep = 0.001;
      }
    }
    scarecrows(c);
    chickens(c, dt);
    splashes(c);
    help(c, dt);
  }
  // It's over: whatever is left gets harvested, everybody spins around, and every scarecrow comes up for a last laugh.
  function party(c, dt) {
    const g = c.g;
    g.t += dt;
    if (g.sweep < 1) sweep(g, dt);
    for (const p of onField(c)) g.v[p.id].a += dt * 3.2;
    for (const s of g.crows) if (g.t >= s.till && s.is !== LAUGHING) Object.assign(s, { is: LAUGHING, till: Infinity });
  }
  exports.frame = (c, dt) => {
    const g = c.g;
    if (!['ready', 'play', 'done'].includes(g.phase)) return null;
    if (g.phase === 'ready') g.t += dt;
    else for (; dt > 0.0005; dt -= STEP) (g.phase === 'play' ? step : party)(c, Math.min(dt, STEP));
    const f = {
      k: g.crop,
      n: g.grown,
      t: onField(c).map(p => {
        const b = g.v[p.id];
        return [
          g.order.indexOf(p.id),
          Math.round(b.x),
          Math.round(b.y),
          Math.round((b.a * 180) / Math.PI),
          Math.round(b.w),
        ];
      }),
      s: g.crows.map(s => [s.n, s.x, s.y, s.is, s.gold ? 1 : 0]),
      c: g.hens.map(h => [Math.round(h.x), Math.round(h.y), h.run > 0 ? 1 : 0, Math.cos(h.a) < 0 ? 1 : 0]),
      r: [g.row, g.rows[g.row], g.rows[g.row + 1]],
    };
    if (g.news.length) f.d = g.news;
    if (g.happened.length) f.e = g.happened;
    g.news = [];
    g.happened = [];
    g.row = (g.row + 2) % ROWS;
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
      for (const b of Object.values(g.v)) Object.assign(b, { pressed: 0, tooted: -9 });
      enter(c, 'play', SECS);
    } else if (g.phase === 'play' && late(c)) {
      // What was on its way to be a bale counts too.
      for (const p of onField(c)) {
        const rest = g.v[p.id].hay % BALE;
        if (rest) award(c, g.gain, p.id, Math.ceil((rest / BALE) * POINTS.bale));
      }
      g.sweep = g.sweep || 0.001;
      for (const s of g.crows) if (s.is < FLOPPED) Object.assign(s, { is: LAUGHING, till: 1e9 });
      breathe(c, 'done', 5);
    } else if (g.phase === 'done' && late(c)) breathe(c, 'reveal', 6, g.n >= ROUNDS);
  };
  exports.round = c => betRound(c.g.n, ROUNDS, ['done', 'reveal'].includes(c.g.phase), false);
  exports.tv = c => {
    const g = c.g,
      kicker = say('Round {n} of {total}', { n: g.n, total: ROUNDS });
    if (g.phase === 'reveal')
      return {
        ...scoreboard(c, kicker),
        title: say('{n} bales of hay and {m} silly scarecrows!', { n: g.bales, m: g.flops }),
      };
    return {
      kicker,
      arena: true,
      count: g.phase === 'ready',
      farm: {
        key: g.key,
        w: COLS,
        h: ROWS,
        size: Math.round(width(c.here.length) * 0.95), // of a tractor
        order: g.order,
        puddles: g.puddles,
        cheer: g.phase === 'done' ? say('You harvested it all!') : '',
      },
      who: c.players.map(p => ({ id: p.id, ...who(p) })),
      chips: chips(c, c.players, p => !!g.v[p.id]).map((chip, i) => ({
        ...chip,
        name: '',
        points: c.players[i].score,
      })), // names are too wide: on one row the field is larger,
    };
  };
  exports.phone = (c, p) => {
    const g = c.g;
    if (g.phase === 'reveal')
      return { title: '+' + (g.gain[p.id] || 0), note: g.n < ROUNDS ? say('Next round coming up') : '' };
    return { tap: { ...who(p), picture: g.phase === 'play' ? 'turn' : 'toot' } };
  };
  exports._ = { W, H, CELL, COLS, ROWS, ROUNDS, SECS, HIDING, UP, FLOPPED, LAUGHING, POINTS, BALE, step, width };
  return exports;
};
