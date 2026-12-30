// Coffee that spreads over a sheet of paper, for Paper Army's Coffee Royale. Where it goes next is decided long before it does, so
// everybody can be told. What's wet is a list of stains, plain data that screens get too (public/battle-sheet.js draws them):
//   ['b', x0, y0, x1, y1]   everything outside this box
//   ['c', x, y, r, seed]    a rough round stain. How rough follows from its seed: see rim()
// A step is a list of [before, after]: a stain that grows, or a new one if before is null. What coffee does to pieces is in
// battle.js: drown() and what's above it.
const { W, H, CELL, SIZE, middle, dist } = require('./paper');
const SIDE = 85, // how much further from every side it comes each time, when it does so every round
  STAIN = [175, 140], // how large a new spill is then, and how much one grows
  FASTER = 0.1, // more each time, as a part of that
  MOST = 9, // after this many times there's a spill that takes all that's left
  LITTLE = 0.1; // and also when no more of the sheet than this is dry
// The rim of a round stain: how far it is at angle a, as a part of r. The same formula as stainRim in public/battle-sheet.js.
const rim = (seed, a) =>
    1 + 0.11 * Math.sin(2 * a + seed) + 0.08 * Math.sin(3 * a + seed * 1.7) + 0.05 * Math.sin(5 * a + seed * 2.3),
  NARROWEST = 0.76; // the least that can be
const inStain = ([kind, a, b, c, d], x, y) =>
  kind === 'b' ? !(x > a && y > b && x < c && y < d) : dist(a, b, x, y) < c * rim(d, Math.atan2(y - b, x - a));
const wet = (stains, x, y) => stains.some(s => inStain(s, x, y));
// Is nothing dry any more?
function everywhere(stains) {
  for (let i = 0; i < SIZE; i++) if (!wet(stains, ...middle(i))) return false;
  return true;
}
const pick = list => list[Math.floor(Math.random() * list.length)];

// flavor: 'edges', 'wander' or 'spills'. stains: what's wet now. n: how often it came before. large: 1, or more if it comes rarely.
// good(cell): is that a place to be, if it's dry?
function next(flavor, stains, n, large, good) {
  return flavor === 'spills' ? spills(stains, n, large) : [smaller(stains[0], flavor === 'wander', large, good)];
}
function smaller(before, wander, large, good) {
  const [, x0, y0, x1, y1] = before || ['b', 0, 0, W, H],
    by = 2 * SIDE * large,
    w = x1 - x0 - by,
    h = y1 - y0 - by;
  if (h < 60 || w < 60) return [before || null, ['b', 0, 0, 0, 0]]; // nothing's left
  const at = (u, v) => ['b', ...[x0 + by * u, y0 + by * v, x0 + by * u + w, y0 + by * v + h].map(Math.round)];
  if (!wander) return [before || null, at(0.5, 0.5)];
  // Anywhere in the one before, but not where it's nearly all filled in.
  let best = null;
  for (let i = 0; i < 10; i++) {
    const box = at(Math.random(), Math.random());
    let all = 0,
      free = 0;
    for (let y = box[2] + CELL; y < box[4]; y += 4 * CELL)
      for (let x = box[1] + CELL; x < box[3]; x += 4 * CELL) {
        all++;
        if (good(Math.floor(y / CELL) * (W / CELL) + Math.floor(x / CELL))) free++;
      }
    if (!best || free / all > best.free) best = { free: free / all, box };
    if (best.free > 0.6) break;
  }
  return [before || null, best.box];
}
function spills(stains, n, large) {
  const now = stains.map(s => s.slice()),
    steps = [],
    more = large * (1 + FASTER * n);
  let dry = 0;
  for (let i = 0; i < SIZE; i += 7) if (!wet(now, ...middle(i))) dry++;
  if (now.length && (n >= MOST || dry * 7 < SIZE * LITTLE)) {
    // The rest of the cup: one of them takes everything.
    const s = now.reduce((a, b) => (b[3] > a[3] ? b : a)),
      far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => dist(s[1], s[2], x, y))); // prettier-ignore
    return [[s, ['c', s[1], s[2], Math.ceil(far / NARROWEST), s[4]]]];
  }
  // One thing at a time at first, later two or three.
  for (let k = 0; k <= Math.floor(n / 3); k++) {
    const spot = (!now.length || Math.random() < 0.5) && edge(now);
    if (spot) {
      const s = ['c', ...spot, Math.round(STAIN[0] * large * (0.85 + Math.random() * 0.3)), Math.round(Math.random() * 628) / 100]; // prettier-ignore
      now.push(s);
      steps.push([null, s]);
    } else {
      // One that isn't growing already
      const s = pick(now.filter(x => !steps.some(([, after]) => after === x)));
      if (!s) continue;
      const after = [...s.slice(0, 3), Math.round(s[3] + STAIN[1] * more), s[4]];
      steps.push([s, after]);
      now[now.indexOf(s)] = after;
    }
  }
  return steps;
}
// Somewhere at an edge or in a corner that's still dry and not next to another one, or null
function edge(stains) {
  for (let i = 0; i < 12; i++) {
    const corner = Math.random() < 0.3,
      side = Math.random() < 0.5,
      x = corner || side ? pick([20, W - 20]) : W * (0.12 + Math.random() * 0.76),
      y = corner || !side ? pick([20, H - 20]) : H * (0.12 + Math.random() * 0.76);
    if (!wet(stains, x, y) && stains.every(s => dist(s[1], s[2], x, y) > s[3] + 120)) return [Math.round(x), Math.round(y)]; // prettier-ignore
  }
  return null;
}
module.exports = { next, wet, everywhere, inStain, rim };
