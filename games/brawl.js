// Real-time: server.js calls frame() ~30x/s and streams the result to the TV; phones send stick vectors to input().
const { enter, breathe, betRound, late, who, rows, award, stick, looks, press, pressed, note } = require('./lib');
const { flip, fx, has, until } = require('./shop'),
  say = require('./say');
// A long, graded throw suits sliding around. See stickForm in public/play-controls.js.
const STICK = { travel: 60, button: { label: say('DASH!') }, hint: say('Drag anywhere here to roll') };
const ROUNDS = 5,
  ACC = 1700,
  DRAG = 1.7,
  DASH = 950,
  DASH_CD = 2,
  BOUNCE = 1.25,
  FALL = 0.9, // seconds to shrink out of sight after going over the edge
  FALL_DRAG = 2.2, // ...while drifting on and slowing down
  BRAKES = 3; // how quickly the winner glides to a stop. feel: tweak these live
exports.name = 'Bumper Brawl';
exports.min = 2;
exports.color = '#00a5a5';
exports.blurb = say('Shove everyone off the platform');
exports.rules = [
  { text: say('Shove everybody off the platform!'), pic: 'offIce' },
  { text: say('DASH for a burst of speed'), pic: 'zoom' },
  { text: say('The platform keeps shrinking…'), pic: 'melt' },
];
exports.scoring = [
  { n: '+250', what: say('a knockout') },
  { n: '+250', what: say('everyone you outlast') },
  { n: '+500', what: say('the last one standing') },
];
exports.thumb = 'both';
// On an ice floe: see look.js. The floe is round and in the middle, so nobody still in is ever in a corner.
exports.look = {
  page: ['#2f9cc4', '#0d4a74'],
  pattern: 'floes',
  font: 'poster',
  round: 'chip',
  clock: 'round',
  field: 'full',
  phone: '#0d3a5a',
};
exports.shot = true;
exports.start = c => {
  c.g.n = 0;
};
const radius = t => (t < 10 ? 1000 : Math.max(140, 1000 - (t - 10) * 21));
const size = c => (c.g.ids.length > 6 ? 78 : 100);
const wait = (c, p) => (has(c, 'turbo', p.id) ? DASH_CD * 0.4 : DASH_CD);
const alive = c => c.players.filter(p => c.g.b[p.id] && !c.g.b[p.id].out);
function round(c) {
  const g = c.g;
  if (g.n >= ROUNDS) return c.finish();
  g.n++;
  g.t = 0;
  g.b = {};
  g.gain = {};
  g.winner = null;
  const n = c.here.length,
    a0 = Math.random() * 6.28;
  c.here.forEach((p, i) => {
    const a = a0 + (i / n) * 2 * Math.PI;
    g.b[p.id] = {
      x: Math.cos(a) * 650,
      y: Math.sin(a) * 650,
      vx: 0,
      vy: 0,
      ix: 0,
      iy: 0,
      look: { x: -Math.cos(a), y: -Math.sin(a) }, // which way a dash goes: to the middle, until they push
      cd: 0,
      out: 0,
      by: null,
      byT: -9,
    };
  });
  enter(c, 'ready', 4);
}
exports.input = (c, p, m) => {
  const b = c.g.b && c.g.b[p.id];
  if (!b || b.out) return;
  if (m.d) {
    if (c.g.phase === 'fight' && b.look && press(b, c.g.t, wait(c, p))) {
      b.vx += b.look.x * DASH;
      b.vy += b.look.y * DASH;
      b.at = c.g.t;
    }
    return;
  }
  const v = stick(m);
  b.ix = v.x;
  b.iy = v.y;
  looks(b, v);
};
const points = (c, id, n) => award(c, c.g.gain, id, n);
// People who went over the edge carry on the way they were going, slowing down as they shrink away.
function fall(c, dt) {
  const g = c.g,
    f = Math.exp(-FALL_DRAG * dt);
  for (const b of Object.values(g.b)) {
    if (!b.out || g.t - b.out > FALL) continue;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vx *= f;
    b.vy *= f;
  }
}
// The round is decided: the winner glides to a stop, and can't roll off now.
function coast(c, dt) {
  const g = c.g,
    f = Math.exp(-BRAKES * dt),
    edge = radius((g.t += dt)) * 0.99;
  for (const p of alive(c)) {
    const b = g.b[p.id];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vx *= f;
    b.vy *= f;
    const d = Math.hypot(b.x, b.y);
    if (d > edge) {
      b.x *= edge / d;
      b.y *= edge / d;
    }
  }
}
function step(c, dt) {
  const g = c.g,
    R = radius((g.t += dt)),
    r = size(c),
    live = alive(c),
    f = Math.exp(-DRAG * dt);
  let hit = 0;
  for (const p of live) {
    const b = g.b[p.id],
      s = until(c, 'flip', p.id) ? -1 : 1;
    b.vx = (b.vx + s * b.ix * ACC * dt) * f;
    b.vy = (b.vy + s * b.iy * ACC * dt) * f;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  for (let i = 0; i < live.length; i++)
    for (let j = i + 1; j < live.length; j++) {
      const a = g.b[live[i].id],
        b = g.b[live[j].id];
      let dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy);
      if (d >= 2 * r) continue;
      if (!d) {
        dx = 1;
        d = 1;
      }
      dx /= d;
      dy /= d;
      const push = (2 * r - d) / 2;
      a.x -= dx * push;
      a.y -= dy * push;
      b.x += dx * push;
      b.y += dy * push;
      const v = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy;
      if (v <= 0) continue;
      const k = (v * (1 + BOUNCE)) / 2 + 40;
      a.vx -= k * dx;
      a.vy -= k * dy;
      b.vx += k * dx;
      b.vy += k * dy;
      a.by = live[j].id;
      b.by = live[i].id;
      a.byT = b.byT = g.t;
      if (v > 250) hit = 1;
    }
  // Everyone falling this instant is out together, so nobody outlasts them by array order.
  const fell = live.filter(p => Math.hypot(g.b[p.id].x, g.b[p.id].y) > R),
    left = live.filter(p => !fell.includes(p));
  for (const p of fell) {
    const b = g.b[p.id];
    b.out = g.t;
    if (b.by && g.t - b.byT < 3) {
      points(c, b.by, 250);
      note(c, 'ko', b.by, p.id);
    }
    left.forEach(q => points(c, q.id, 250));
    hit = 2;
  }
  return hit;
}
exports.frame = (c, dt) => {
  const g = c.g;
  if (g.phase !== 'ready' && g.phase !== 'fight') return null;
  let h = 0;
  if (g.phase === 'fight')
    for (; dt > 0.0005; dt -= 1 / 60) {
      const s = Math.min(dt, 1 / 60);
      if (alive(c).length > 1) h = Math.max(h, step(c, s));
      else coast(c, s);
      fall(c, s);
    }
  return {
    R: Math.round(radius(g.t)),
    r: size(c),
    h,
    b: c.players
      .filter(p => g.b[p.id])
      .map(p => {
        const b = g.b[p.id],
          gone = b.out ? Math.min(1, (g.t - b.out) / FALL) : 0;
        return [
          p.id,
          Math.round(b.x),
          Math.round(b.y),
          Math.round((1 - gone ** 2) * 100), // slowly at first, like something dropping away
          b.at != null && g.t < b.at + 0.3 ? 1 : 0,
        ];
      }),
  };
};
exports.action = () => {};
exports.leave = (c, p) => {
  const b = c.g.b && c.g.b[p.id];
  if (b && !b.out) b.out = Math.max(0.01, c.g.t);
};
exports.tick = c => {
  const g = c.g;
  if (g.phase === 'intro') {
    if (late(c)) round(c);
  } else if (g.phase === 'ready') {
    if (late(c)) enter(c, 'fight', 60);
  } else if (g.phase === 'fight') {
    const a = alive(c),
      last = Math.max(0, ...Object.values(g.b).map(b => b.out));
    if (a.length > 1 && !late(c)) return;
    if (!late(c) && g.t - last < FALL + 0.2) return; // let the fall play out
    if (a.length === 1) {
      points(c, a[0].id, 500);
      g.winner = a[0].id;
    }
    breathe(c, 'reveal', 6, c.g.n >= ROUNDS);
  } else if (g.phase === 'reveal' && late(c)) round(c);
};
exports.round = c => betRound(c.g.n, ROUNDS, c.g.phase === 'reveal', false);
exports.tv = c => {
  const g = c.g,
    k = say('Round {n} of {total}', { n: g.n, total: ROUNDS });
  if (g.phase === 'reveal')
    return {
      kicker: k,
      title: g.winner
        ? say('{name} is the last one standing!', { name: c.byId(g.winner).name })
        : say('Nobody survived that!'),
      rows: rows(c),
    };
  return { kicker: k, arena: 'brawl', count: g.phase === 'ready', who: c.players.map(p => ({ id: p.id, ...who(p) })) };
};
exports.phone = (c, p) => {
  const g = c.g,
    more = g.n < ROUNDS;
  if (g.phase === 'reveal')
    return {
      title: g.gain[p.id] ? '+' + g.gain[p.id] : say('No points this round'),
      note: more ? say('Next round coming up') : say('Look at the TV!'),
    };
  if (!g.b[p.id])
    return {
      title: say('You’re in!'),
      note: more ? say('You start next round.') : say('This is the last round, so enjoy the show.'),
    };
  return g.b[p.id].out
    ? { title: say('SPLAT!'), note: more ? say('You’re out until the next round.') : say('Look at the TV!') }
    : { stick: { color: p.color, ...STICK }, press: pressed(g.b[p.id], wait(c, p), g.phase !== 'fight') };
};

// ---- the shop
exports.sells = [
  {
    id: 'turbo',
    icon: '⚡',
    label: say('Turbo dash'),
    did: names => say('{name} bought a turbo dash!', names),
    ok: (c, t) => ['ready', 'fight'].includes(c.g.phase) && c.g.b[t.id] && !c.g.b[t.id].out,
    use: (c, t) => {
      fx(c.g, 'turbo')[t.id] = 1;
    },
  },
  { ...flip, ok: (c, t) => c.g.phase === 'fight' && c.g.b[t.id] && !c.g.b[t.id].out },
];
