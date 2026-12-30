// Worms-style artillery. Everybody aims at once, then all shots fly together. World is 1600x900, y points down.
const { enter, breathe, betRound, late, allDone, shuffle, chips, who, rows, award, stick, note } = require('./lib');
const { fx, has } = require('./shop'),
  say = require('./say');
const W = 1600,
  H = 900,
  COLS = 200,
  CW = W / COLS,
  GRAV = 620,
  POWER = 980,
  BATTLES = 2,
  AIM = 30,
  TURNS = 14,
  BODY = 14; // feel: tweak these live
const WEAPONS = {
    rocket: { name: say('Rocket'), icon: '🚀', r: 72, dmg: 45 },
    grenade: { name: say('Grenade'), icon: '💣', r: 88, dmg: 50, fuse: 2.6 },
    cluster: { name: say('Cluster'), icon: '🍇', r: 45, dmg: 20, ammo: 2, split: 5 },
    big: { name: say('Big One'), icon: '💥', r: 140, dmg: 80, ammo: 1, heavy: 0.86 },
    dirt: { name: say('Dirt'), icon: '⛰️', r: 80, dmg: 0, ammo: 2 },
    warp: { name: say('Teleport'), icon: '✨', r: 0, dmg: 0, ammo: 1 },
  },
  KINDS = [...Object.keys(WEAPONS), 'bomblet'];
exports.name = 'Blast Radius';
exports.min = 2;
exports.color = '#7a4b2a';
exports.blurb = say('Aim, fire, and blow up the hill');
exports.rules = [
  { text: say('Pick a weapon, and pull back to aim'), pic: 'tankAim' },
  { text: say('Then all shots fly at once!'), pic: 'crossfire' },
  { text: say('Watch the wind'), pic: 'windy' },
  { text: say('After a few turns the water rises'), pic: 'flood' },
];
exports.scoring = [
  { n: '+10', what: say('each bit of damage') },
  { n: '+250', what: say('a knockout') },
  { n: '+250', what: say('everyone you outlast') },
  { n: '+500', what: say('the last one standing') },
];
exports.thumb = 'aim';
// The mountains at sunset: see look.js. Shots and tanks can be in any corner, so nothing lies on the field.
exports.look = {
  page: ['#45317d', '#ff9a5c'],
  pattern: 'dusk',
  font: 'poster',
  round: 'chip',
  clock: 'round',
  field: 'wide',
  players: 'sides',
  phone: '#33235c',
};
exports.shot = true;
exports.start = c => {
  c.g.n = 0;
};
const col = x => Math.max(0, Math.min(COLS - 1, Math.floor(x / CW)));
const ground = (g, x) => {
  const f = Math.max(0, Math.min(COLS - 1.001, x / CW - 0.5)),
    i = Math.floor(f);
  return g.land[i] + (g.land[i + 1] - g.land[i]) * (f - i);
};
const alive = c => c.players.filter(p => c.g.b[p.id] && c.g.b[p.id].hp > 0);
function battle(c) {
  const g = c.g;
  if (g.n >= BATTLES) return c.finish();
  g.n++;
  g.turn = 0;
  g.gain = {};
  g.died = null;
  g.water = 868;
  g.shots = [];
  g.ev = [];
  g.winner = null;
  g.sid = 0;
  const a = [1, 2, 3, 5, 8].map(k => ({
    k,
    p: Math.random() * 6.28,
    h: (k < 4 ? 95 : 32) * (0.5 + Math.random() * 0.7),
  }));
  g.land = Array.from({ length: COLS }, (_, i) =>
    Math.max(330, Math.min(770, 590 + a.reduce((t, s) => t + Math.sin((i / COLS) * 6.28 * s.k * 0.7 + s.p) * s.h, 0)))
  );
  const spots = shuffle(c.here.map((_, i) => ((i + 0.5) / c.here.length) * (W - 200) + 100));
  g.b = {};
  c.here.forEach((p, i) => {
    const x = spots[i] + (Math.random() - 0.5) * 60,
      k = col(x);
    for (let j = Math.max(0, k - 2); j <= Math.min(COLS - 1, k + 2); j++) g.land[j] = g.land[k];
    g.b[p.id] = {
      x,
      y: ground(g, x),
      vx: 0,
      vy: 0,
      hp: 100,
      ax: 0,
      ay: 0,
      w: 'rocket',
      ammo: Object.fromEntries(
        Object.keys(WEAPONS)
          .filter(q => WEAPONS[q].ammo)
          .map(q => [q, WEAPONS[q].ammo])
      ),
      walk: 0,
      fuel: 0,
      fired: false,
      by: null,
    };
  });
  enter(c, 'ready', 4);
}
function turn(c) {
  const g = c.g;
  g.turn++;
  g.wind = Math.round((Math.random() * 2 - 1) * 10) * 14;
  if (g.turn > 4) g.water -= 45;
  for (const p of alive(c)) Object.assign(g.b[p.id], { fired: false, ax: 0, ay: 0, walk: 0, fuel: 170, by: null });
  enter(c, 'aim', AIM);
}
// Tiny wobbles around the center are ignored, so letting go doesn't lose your aim.
const setAim = (b, m) => {
  const v = stick(m);
  if (Math.hypot(v.x, v.y) > 0.05) {
    b.ax = v.x;
    b.ay = v.y;
  }
};
exports.input = (c, p, m) => {
  const g = c.g,
    b = g.b && g.b[p.id];
  if (g.phase !== 'aim' || !b || b.hp <= 0 || b.fired) return;
  b.walk = m.w === 1 ? 1 : m.w === -1 ? -1 : 0;
  if (m.x != null) setAim(b, m);
};
exports.action = (c, p, a) => {
  const g = c.g,
    b = g.b && g.b[p.id];
  if (g.phase !== 'aim' || a.k !== g.n + '.' + g.turn || !b || b.hp <= 0 || b.fired) return;
  if (Object.hasOwn(WEAPONS, a.weapon) && b.ammo[a.weapon] !== 0) b.w = a.weapon;
  if (a.fire) {
    setAim(b, a);
    if (Math.hypot(b.ax, b.ay) < 0.08) return say('Pull back on the pad to aim first');
    b.fired = true;
    b.walk = 0;
  }
};
const points = (c, id, n) => award(c, c.g.gain, id, n);
function hurt(c, p, n, by) {
  const b = c.g.b[p.id];
  if (b.hp <= 0) return;
  n = Math.min(b.hp, Math.round(n));
  if (n <= 0) return;
  b.hp -= n;
  if (by) b.by = by;
  if (by && by !== p.id) points(c, by, n * 10);
  if (b.hp <= 0) out(c, p, 'x');
}
function out(c, p, kind) {
  const g = c.g,
    b = g.b[p.id];
  b.hp = 0;
  g.ev.push([Math.round(b.x), Math.round(b.y), 40, kind]);
  if (b.by && b.by !== p.id) {
    points(c, b.by, 250);
    note(c, 'ko', b.by, p.id);
  }
  g.died = (g.died || []).concat(p.id);
}
function dig(g, x, y, r, add) {
  for (let i = 0; i < COLS; i++) {
    const dx = (i + 0.5) * CW - x;
    if (Math.abs(dx) >= r) continue;
    const s = Math.sqrt(r * r - dx * dx); // half-height of the blast here
    if (add) g.land[i] = Math.max(120, Math.min(g.land[i], Math.max(y - s, g.land[i] - 2 * s)));
    else if (y + s > g.land[i]) g.land[i] = Math.min(H + 60, y - s <= g.land[i] ? y + s : g.land[i] + 2 * s);
  }
}
function boom(c, s, r, dmg) {
  const g = c.g;
  g.ev.push([Math.round(s.x), Math.round(s.y), r, 'b']);
  dig(g, s.x, s.y, r);
  for (const p of alive(c)) {
    const b = g.b[p.id],
      dx = b.x - s.x,
      dy = b.y - BODY - s.y,
      d = Math.hypot(dx, dy);
    if (d > r + BODY) continue;
    const k = Math.min(1, 1.15 - d / (r + BODY)),
      q = Math.max(d, 1);
    b.vx += (dx / q) * 420 * k;
    b.vy += (dy / q) * 300 * k - 230 * k;
    b.y -= 2;
    b.by = s.by;
    hurt(c, p, dmg * k, s.by);
  }
}
function land(c, s) {
  const g = c.g,
    w = WEAPONS[s.k] || { r: WEAPONS.cluster.r, dmg: WEAPONS.cluster.dmg };
  s.dead = true;
  if (s.k === 'dirt') {
    dig(g, s.x, s.y, w.r, true);
    g.ev.push([Math.round(s.x), Math.round(s.y), w.r, 'd']);
    for (const p of alive(c)) {
      const b = g.b[p.id];
      b.y = Math.min(b.y, ground(g, b.x));
    }
    return;
  }
  if (s.k === 'warp') {
    const b = g.b[s.by];
    if (b.hp > 0) {
      g.ev.push([Math.round(b.x), Math.round(b.y), 40, 'w']);
      b.x = Math.max(BODY, Math.min(W - BODY, s.x));
      b.y = Math.min(s.y, ground(g, b.x));
      b.vx = b.vy = 0;
      g.ev.push([Math.round(b.x), Math.round(b.y), 40, 'w']);
    }
    return;
  }
  boom(c, s, w.r, w.dmg);
  if (w.split)
    for (let i = 0; i < w.split; i++)
      g.shots.push({
        id: ++g.sid,
        k: 'bomblet',
        by: s.by,
        x: s.x,
        y: s.y - 12,
        vx: (i - (w.split - 1) / 2) * 95 + (Math.random() - 0.5) * 50,
        vy: -330 - Math.random() * 110,
        t: 0,
      });
}
function step(c, dt) {
  const g = c.g;
  g.t += dt;
  for (const s of g.shots) {
    const w = WEAPONS[s.k] || {};
    s.t += dt;
    s.vy += GRAV * dt;
    s.vx += g.wind * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.x < -300 || s.x > W + 300 || s.y > g.water) {
      s.dead = true;
      if (s.y > g.water) g.ev.push([Math.round(s.x), Math.round(g.water), 25, 's']);
      continue;
    }
    if (w.fuse) {
      // bounces until the fuse runs out
      const y = ground(g, s.x);
      if (s.x > 0 && s.x < W && s.y > y - 6) {
        const e = (ground(g, s.x + 8) - ground(g, s.x - 8)) / 16,
          l = Math.hypot(e, 1),
          nx = e / l,
          ny = -1 / l,
          v = s.vx * nx + s.vy * ny;
        s.y = y - 6;
        if (v < 0) {
          s.vx = (s.vx - 1.45 * v * nx) * 0.82;
          s.vy = (s.vy - 1.45 * v * ny) * 0.82;
        }
      }
      if (s.t >= w.fuse) land(c, s);
      continue;
    }
    const hit = alive(c).some(
      p =>
        (p.id !== s.by || s.t > 0.35) &&
        s.t > 0.06 &&
        Math.hypot(g.b[p.id].x - s.x, g.b[p.id].y - BODY - s.y) < BODY + 7
    );
    if (hit || (s.x >= 0 && s.x <= W && s.y >= ground(g, s.x))) land(c, s);
  }
  g.shots = g.shots.filter(s => !s.dead);
  g.busy = g.shots.length > 0;
  for (const p of alive(c)) {
    const b = g.b[p.id],
      y = ground(g, b.x);
    if (b.y < y - 1.5 || b.vy < 0) {
      b.vy += GRAV * dt;
      const ox = b.x;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      g.busy = true;
      if (b.x < BODY || b.x > W - BODY) {
        b.x = Math.max(BODY, Math.min(W - BODY, b.x));
        b.vx *= -0.4;
      }
      if (b.vy < 0 && b.y > ground(g, b.x)) {
        b.x = ox;
        b.vx *= -0.4;
        b.y = Math.min(b.y, ground(g, b.x));
      } // flew into a slope: bounce off
      const f = ground(g, b.x);
      if (b.y >= f && b.vy >= 0) {
        b.y = f;
        if (b.vy > 520) hurt(c, p, (b.vy - 520) / 14, b.by);
        b.vy = 0;
        b.vx *= 0.45;
        if (Math.abs(b.vx) < 25) b.vx = 0;
      }
    } else {
      b.y = y;
      if (b.vx) {
        g.busy = true;
        const nx = Math.max(BODY, Math.min(W - BODY, b.x + b.vx * dt)),
          ny = ground(g, nx);
        if (ny < y - 3 - Math.abs(b.vx) * dt * 1.5) b.vx = 0; /* too steep to slide up */
        else {
          b.x = nx;
          if (ny < b.y + 1.5) b.y = ny;
        }
        b.vx *= Math.exp(-7 * dt);
        if (Math.abs(b.vx) < 12) b.vx = 0;
      }
      if (b.walk && b.fuel > 0) {
        const nx = b.x + b.walk * 75 * dt;
        if (nx > BODY && nx < W - BODY && ground(g, nx) - y > -75 * dt * 2.2) {
          b.x = nx;
          b.fuel -= 75 * dt;
          const ny = ground(g, nx);
          if (ny - b.y < 6) b.y = ny;
        }
      }
    }
    if (b.y - BODY > g.water) out(c, p, 's');
  }
  if (g.died) {
    const left = alive(c);
    left.forEach(q => points(c, q.id, 250 * g.died.length));
    g.died = null;
  }
  if (g.busy) g.calm = g.t;
}
function launch(c) {
  const g = c.g;
  g.t = g.calm = 0;
  for (const p of alive(c)) {
    const b = g.b[p.id],
      l = Math.hypot(b.ax, b.ay);
    b.walk = 0;
    if (l < 0.08) continue;
    if (has(c, 'wobble', p.id)) {
      delete g.fx.wobble[p.id];
      const a = Math.atan2(b.ay, b.ax) + (Math.random() < 0.5 ? -1 : 1) * (0.14 + Math.random() * 0.2);
      b.ax = Math.cos(a) * l;
      b.ay = Math.sin(a) * l;
    }
    if (b.ammo[b.w] === 0) b.w = 'rocket';
    if (b.ammo[b.w]) b.ammo[b.w]--;
    const v = POWER * (WEAPONS[b.w].heavy || 1);
    g.shots.push({
      id: ++g.sid,
      k: b.w,
      by: p.id,
      x: b.x + (b.ax / l) * 20,
      y: b.y - BODY + (b.ay / l) * 20,
      vx: b.ax * v,
      vy: b.ay * v,
      t: 0,
    });
  }
  breathe(c, 'fly', 16);
}
exports.frame = (c, dt) => {
  const g = c.g;
  if (!['ready', 'aim', 'fly'].includes(g.phase)) return null;
  if (g.phase === 'ready') g.wind = 0;
  g.t = g.t || 0;
  if (g.phase !== 'ready') for (; dt > 0.0005; dt -= 1 / 60) step(c, Math.min(dt, 1 / 60));
  const e = g.ev;
  g.ev = [];
  return {
    h: e.some(x => x[3] === 'b') ? 4 : 0,
    wind: g.wind,
    y: Math.round(g.water),
    turn: g.turn,
    land: g.land.map(v => Math.round(Math.max(0, v)).toString(36).padStart(2, '0')).join(''),
    e,
    s: g.shots.map(s => [s.id, KINDS.indexOf(s.k), Math.round(s.x), Math.round(s.y)]),
    b: c.players
      .filter(p => g.b[p.id])
      .map(p => {
        const b = g.b[p.id];
        return [
          p.id,
          Math.round(b.x),
          Math.round(b.y),
          b.hp,
          g.phase === 'aim' ? Math.round(b.ax * 100) : 0,
          g.phase === 'aim' ? Math.round(b.ay * 100) : 0,
          b.fired ? 1 : 0,
        ];
      }),
  };
};
exports.tick = c => {
  const g = c.g;
  if (g.phase === 'intro') {
    if (late(c)) battle(c);
  } else if (g.phase === 'ready') {
    if (late(c)) turn(c);
  } else if (g.phase === 'aim') {
    if (alive(c).length < 2) over(c);
    else if (late(c) || allDone(c, p => g.b[p.id].fired || !c.isOn(p), { list: alive(c), grace: 6 })) launch(c);
  } else if (g.phase === 'fly') {
    if (late(c) || g.t - g.calm > 0.9) {
      g.shots = [];
      if (alive(c).length < 2 || g.turn >= TURNS) over(c);
      else turn(c);
    }
  } else if (g.phase === 'reveal' && late(c)) battle(c);
};
function over(c) {
  const g = c.g,
    a = alive(c);
  if (a.length === 1) {
    points(c, a[0].id, 500);
    g.winner = a[0].id;
  }
  breathe(c, 'reveal', 8, c.g.n >= BATTLES);
}
exports.round = c => betRound(c.g.n, BATTLES, c.g.phase === 'reveal', false);
exports.tv = c => {
  const g = c.g,
    k = say('Battle {n} of {total}', { n: g.n, total: BATTLES });
  if (g.phase === 'reveal')
    return {
      kicker: k,
      title: g.winner
        ? say('{name} wins the battle!', { name: c.byId(g.winner).name })
        : alive(c).length
          ? say('It’s a standoff!')
          : say('Nobody survived!'),
      rows: rows(c),
    };
  return {
    kicker: k,
    arena: true,
    count: g.phase === 'ready',
    war: { w: W, h: H, power: POWER, grav: GRAV },
    who: c.players.map(p => ({ id: p.id, ...who(p) })),
    chips: chips(c, c.players, p => alive(c).includes(p) && (g.phase !== 'aim' || g.b[p.id].fired)),
  };
};
exports.phone = (c, p) => {
  const g = c.g,
    b = g.b[p.id],
    more = g.n < BATTLES;
  if (g.phase === 'reveal')
    return {
      title: g.gain[p.id] ? '+' + g.gain[p.id] : say('Ouch. No points.'),
      note: more ? say('A fresh hill is coming up') : say('Look at the TV!'),
    };
  if (!b)
    return {
      title: say('You’re in!'),
      note: more ? say('You start next battle.') : say('This is the last battle, so enjoy the show.'),
    };
  if (b.hp <= 0)
    return { title: say('You’re out!'), note: more ? say('Back in for the next battle.') : say('Look at the TV!') };
  if (g.phase !== 'aim')
    return {
      title: g.phase === 'ready' ? say('Find yourself on the TV!') : say('Incoming!'),
      note: say('Health: {n}', { n: b.hp }),
    };
  if (b.fired) return { title: say('Locked and loaded!'), note: say('Firing when everyone’s ready…') };
  return {
    sling: {
      k: g.n + '.' + g.turn,
      color: p.color,
      hp: b.hp,
      weapons: Object.keys(WEAPONS).map(id => ({
        id,
        name: WEAPONS[id].name,
        icon: WEAPONS[id].icon,
        left: WEAPONS[id].ammo ? b.ammo[id] : null,
      })),
    },
  };
};
exports.leave = (c, p) => {
  const b = c.g.b && c.g.b[p.id];
  if (b && b.hp > 0) {
    b.by = null;
    out(c, p, 'x');
  }
};
exports._ = { W, WEAPONS, ground, alive };

// ---- the shop
exports.sells = [
  {
    id: 'ammo',
    icon: '📦',
    label: say('+1 Big One, +1 Cluster'),
    did: names => say('{name} restocked the big guns!', names),
    ok: (c, t) => c.g.phase === 'aim' && c.g.b[t.id] && c.g.b[t.id].hp > 0 && !c.g.b[t.id].fired,
    use: (c, t) => {
      c.g.b[t.id].ammo.big++;
      c.g.b[t.id].ammo.cluster++;
    },
  },
  {
    id: 'wobble',
    bad: true,
    icon: '🥴',
    label: say('Wobble their next shot'),
    did: names => say('{name} gave wobbly hands to {who}!', names),
    to: say('Your next shot will wobble!'),
    ok: (c, t) => c.g.phase === 'aim' && c.g.b[t.id] && c.g.b[t.id].hp > 0,
    use: (c, t) => {
      fx(c.g, 'wobble')[t.id] = 1;
    },
  },
];
