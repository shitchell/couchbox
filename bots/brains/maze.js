// Lights Out: knows only the walls of lit cells, and heads for the glowing exit as if the dark ones had none, until it turns
// out they do. Lower skills guess worse about the dark, stop to look around, and wander off.
const { neighbors } = require('../../games/maze')._,
  { between, clock, feel, sign } = require('../moving');

// The TV's strings, as games/maze.js packs them.
const readMaze = ({ w, h, open, exit }) => ({ w, h, exit, open: [...open].map(Number) });
const readLit = lit => [...lit].flatMap(x => [1, 2, 4, 8].map(bit => !!(parseInt(x, 16) & bit)));

// Every way out of a cell that might exist, for somebody who sees only what's lit.
function ways(m, lit, i) {
  const sure = neighbors(m, i);
  if (lit[i]) return sure;
  const x = i % m.w,
    beside = [i - m.w, i + m.w];
  if (x) beside.push(i - 1);
  if (x < m.w - 1) beside.push(i + 1);
  return beside.filter(n => n >= 0 && n < m.w * m.h && (!lit[n] || sure.includes(n)));
}
// The cells to walk, without the first. cost(i) is what stepping into a cell seems to cost.
function route(m, lit, from, to, cost = () => 1) {
  const best = { [from]: 0 },
    back = {},
    open = new Set([from]);
  while (open.size) {
    let at = null;
    for (const i of open) if (at === null || best[i] < best[at]) at = i;
    if (at === to) break;
    open.delete(at);
    for (const n of ways(m, lit, at)) {
      const d = best[at] + cost(n);
      if (n in best && best[n] <= d) continue;
      best[n] = d;
      back[n] = at;
      open.add(n);
    }
  }
  const path = [];
  for (let i = to; i !== from && i in back; i = back[i]) path.unshift(i);
  return path;
}

module.exports = {
  games: ['maze'],
  steers: b => !!(b.v.stick && b.board.v && b.board.v.maze),
  steer(b) {
    const { f, v } = b.board,
      mem = b.mem,
      now = clock(b),
      mine = f && f.lit && f.b.find(x => x[0] === b.me.id);
    if (!mine) return;
    if (mem.open !== v.maze.open) {
      // A new maze. Everyone has their own hunches about the dark parts.
      Object.assign(mem, { open: v.maze.open, m: readMaze(v.maze), at: null, stray: null, until: 0, was: null });
      mem.hunch = mem.m.open.map(() => 1 + Math.random() * between(b, 2, 1));
    }
    const { m } = mem,
      x = mine[1] / 100,
      y = mine[2] / 100,
      here = Math.floor(y) * m.w + Math.floor(x),
      // Turning right on the line between two cells can push us into a wall, so be properly inside first.
      inside = Math.hypot(x - Math.floor(x) - 0.5, y - Math.floor(y) - 0.5) < 0.42,
      at = inside || mem.at === null ? here : mem.at;
    if (mem.was && !v.count) {
      const along = (x - mem.was.x) * mem.was.dx + (y - mem.was.y) * mem.was.dy;
      feel(b, (along > 0.02 ? -1 : 1) * Math.min(0.3, now - mem.was.t)); // stuck at a wall counts as the wrong way too
    }
    mem.was = null;
    if (now < mem.until) return; // still looking around
    if (at !== mem.at) {
      const lit = readLit(f.lit),
        choices = ways(m, lit, at);
      mem.at = at;
      if (at === mem.stray) mem.stray = null;
      if (choices.length > 2) {
        // A junction: the place to hesitate, or to go wrong.
        if (mem.stray === null && b.chance(between(b, 0.17, 0.08))) mem.stray = strayTo(b, m, lit, at);
        if (b.chance(between(b, 0.28, 0.16))) {
          mem.until = now + 0.2 + Math.random() * between(b, 0.7, 0.5);
          mem.at = null;
          return { x: 0, y: 0 };
        }
      }
      mem.path = route(m, lit, at, mem.stray === null ? m.exit : mem.stray, i => (lit[i] ? 1 : mem.hunch[i]));
      if (!mem.path.length) mem.stray = mem.at = null; // no way there after all
    }
    const next = mem.path && mem.path[0];
    if (next === undefined) return;
    const dx = (next % m.w) - (at % m.w),
      dy = Math.floor(next / m.w) - Math.floor(at / m.w);
    mem.was = { x, y, dx, dy, t: now };
    return { x: dx * sign(b), y: dy * sign(b) };
  },
  _: { readMaze, readLit, route },
};
// Somewhere two to five steps away, which may be the wrong way.
function strayTo(b, m, lit, from) {
  let at = from,
    before = from;
  for (let i = 2 + Math.floor(Math.random() * 4); i--;) {
    const on = ways(m, lit, at).filter(n => n !== before);
    if (!on.length) break;
    before = at;
    at = b.pick(on);
  }
  return at === from ? null : at;
}
