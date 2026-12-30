// Bumper Brawl: imagines a second of rolling in every direction, with and without a dash, and does what ends best.
// Lower skills think less often and judge the outcomes less well.
const brawl = require('../../games/brawl'),
  { between, clock, feel, gauss, imagine, sign } = require('../moving');
const SHRINK = 21, // units a second after 10 seconds: radius() in games/brawl.js
  DASH_CD = 2, // from games/brawl.js
  PUSH = 0.35, // seconds in the direction we're considering,
  BRAKE = 0.5; // and then back to the middle

const toward = (from, to, k = 1) => {
  const x = to.x - from.x,
    y = to.y - from.y,
    l = Math.hypot(x, y) || 1;
  return { ix: (x / l) * k, iy: (y / l) * k };
};
const CENTER = { x: 0, y: 0 };
// s: {me, R, r, balls: {id: {x, y, vx, vy}}} with only the people still in.
function world(s) {
  const { me, R, r, balls } = s,
    b = {};
  for (const [id, x] of Object.entries(balls)) {
    // Guess what the others are up to: saving themselves near the edge, otherwise coming for us.
    const plan = Math.hypot(x.x, x.y) > R * 0.65 ? toward(x, CENTER, 0.8) : toward(x, balls[me], 0.6);
    b[id] = { ...x, ...(id === me ? { ix: 0, iy: 0 } : plan), cd: 0, out: 0, by: null, byT: -9 };
  }
  const c = imagine(Object.keys(balls), { phase: 'fight', t: 10 + (1000 - R) / SHRINK, b });
  c.g.ids = Array(r < 100 ? 7 : 2); // the game makes everyone smaller when there are more than 6
  return c;
}
// Where a push would leave us. Also used to tell whether our controls are flipped.
function roll(s, { x, y, dash }, secs) {
  const c = world(s),
    p = c.byId(s.me);
  brawl.input(c, p, { x, y });
  if (dash) brawl.input(c, p, { d: 1 });
  brawl.frame(c, secs);
  return c;
}
function worth(s, push) {
  const c = roll(s, push, PUSH),
    me = c.g.b[s.me];
  Object.assign(me, toward(me, CENTER));
  brawl.frame(c, BRAKE);
  const edge = b => Math.hypot(b.x + b.vx * 0.2, b.y + b.vy * 0.2) / s.R;
  let sum = c.byId(s.me).score - (push.dash ? 40 : 0);
  if (me.out) return sum - 1500;
  sum -= 350 * edge(me) ** 2;
  const others = Object.keys(c.g.b).filter(id => id !== s.me);
  for (const id of others) {
    const b = c.g.b[id];
    if (b.out) continue;
    sum += (250 * Math.min(1.5, edge(b)) ** 2) / others.length;
    sum -= (0.12 * Math.hypot(b.x - me.x, b.y - me.y)) / others.length; // go and find them
  }
  return sum;
}
// misjudge: how far off our idea of an outcome can be, in points
function decide(s, canDash, misjudge = 0) {
  const pushes = [];
  for (let i = 0; i < 12; i++) pushes.push({ x: Math.cos((i * Math.PI) / 6), y: Math.sin((i * Math.PI) / 6) });
  for (const id of Object.keys(s.balls)) {
    if (id === s.me) continue;
    const { ix, iy } = toward(s.balls[s.me], s.balls[id]);
    pushes.push({ x: ix, y: iy });
  }
  let best = null;
  for (const push of canDash ? pushes.flatMap(p => [p, { ...p, dash: 1 }]) : pushes) {
    const score = worth(s, push) + gauss() * misjudge;
    if (!best || score > best.score) best = { score, push };
  }
  return best.push;
}

// What the TV shows, with speeds worked out from an earlier frame.
function look(b) {
  const { f, at } = b.board,
    m = b.mem,
    t = (at * b.speed) / 1000;
  if (!m.seen || f.R > m.seen.at(-1).f.R) m.seen = []; // a new round
  if (!m.seen.length || m.seen.at(-1).f !== f) m.seen.push({ f, t });
  while (m.seen.length > 2 && t - m.seen[1].t > 0.06) m.seen.shift();
  const old = m.seen[0],
    secs = Math.max(0.02, t - old.t),
    balls = {};
  for (const [id, x, y, here] of f.b) {
    const o = old.f.b.find(q => q[0] === id) || [id, x, y];
    if (here === 100) balls[id] = { x, y, vx: (x - o[1]) / secs, vy: (y - o[2]) / secs };
  }
  return { me: b.me.id, R: f.R, r: f.r, balls };
}
module.exports = {
  games: ['brawl'],
  steers: b => !!(b.v.stick && b.v.stick.button),
  steer(b) {
    const m = b.mem,
      now = clock(b);
    if (!b.board.f || !b.board.f.R || b.board.v.count) {
      m.was = null;
      return;
    }
    const s = look(b),
      me = s.balls[s.me];
    if (!me || now < (m.next || 0)) return;
    if (m.was && now - m.was.t < 1) {
      const [as, reversed] = [1, -1].map(k => {
        const { x, y } = roll(m.was.s, { ...m.was.push, x: m.was.push.x * k, y: m.was.push.y * k }, now - m.was.t).g.b[
          s.me
        ];
        return Math.hypot(x - me.x, y - me.y);
      });
      if (Math.abs(as - reversed) > 15) feel(b, (as > reversed ? 1 : -1) * (now - m.was.t));
    }
    const push = decide(s, now > (m.dashed || 0) + DASH_CD + 0.1, between(b, 120, 60)),
      k = sign(b),
      stick = { x: push.x * k, y: push.y * k };
    m.next = now + between(b, 0.4, 0.24) * (0.7 + Math.random() * 0.6);
    m.was = { s, push, t: now };
    if (!push.dash) return stick;
    m.dashed = now;
    return [stick, { d: 1 }];
  },
  _: { decide },
};
