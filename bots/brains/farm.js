// Tractor Time: turns right when that's where a scarecrow is, or more crops than straight on. Lower skills look less often and miss
// more, and nobody is very good at it: the game is for small children, who should win now and then.
const { between, clock } = require('../moving');
const CELL = 15; // from games/farm.js

// The way a tractor faces, and what's to the right of that.
const ways = deg => {
  const a = (Math.round(deg / 90) * Math.PI) / 2;
  return [
    [Math.round(Math.cos(a)), Math.round(Math.sin(a))],
    [Math.round(-Math.sin(a)), Math.round(Math.cos(a))],
  ];
};
// How many cells of crops there are that way, up to so many pixels.
function crops(p, rows, x, y, [dx, dy], long) {
  let n = 0;
  for (let d = CELL * 2; d < long; d += CELL) {
    const row = rows[Math.floor((y + dy * d) / CELL)];
    if (row && row[Math.floor((x + dx * d) / CELL)] === '0') n++;
  }
  return n;
}
// s: {me: [, x, y, degrees, width], crows: [[n, x, y, is]], rows}. Turn now?
function choose(p, s) {
  const [, x, y, deg, wide] = s.me,
    [on, right] = ways(deg),
    at = ([, cx, cy], [dx, dy]) => (cx - x) * dx + (cy - y) * dy,
    up = s.crows.filter(c => c[3] < 2);
  if (up.some(c => at(c, on) > 0 && Math.abs(at(c, right)) < wide / 2)) return false; // one straight ahead
  if (up.some(c => at(c, right) > wide * 0.4 && Math.abs(at(c, on) - wide * 0.3) < wide * 0.4)) return true;
  const ahead = crops(p, s.rows, x, y, on, 200),
    aside = crops(p, s.rows, x, y, right, 330);
  return ahead < 2 && aside > 5;
}
module.exports = {
  games: ['farm'],
  steers: b => !!(b.v.tap && b.board.v && b.board.v.farm),
  steer(b) {
    const { f, v } = b.board,
      m = b.mem,
      now = clock(b);
    if (!f || !f.t || v.count || v.farm.cheer) return;
    // Two rows come with every frame. We see enough of those to know the field well enough.
    if (m.field !== v.farm.key + f.n) Object.assign(m, { field: v.farm.key + f.n, rows: [] });
    m.rows[f.r[0]] = f.r[1];
    m.rows[f.r[0] + 1] = f.r[2];
    const me = f.t.find(t => v.farm.order[t[0]] === b.me.id);
    if (!me || now < (m.next || 0)) return;
    m.next = now + between(b, 0.35, 0.12);
    if (!choose(v.farm, { me, crows: f.s, rows: m.rows }) || b.chance(between(b, 0.6, 0.25))) return;
    m.next = now + between(b, 1.6, 0.7);
    return { tap: 1 };
  },
  _: { choose },
};
