// Coffee that spreads over a sheet of paper, for Paper Army's Coffee Royale. Where it goes next is decided long before it does, so
// everybody can be told. What's wet is a list of stains, plain data that screens get too (public/battle-sheet.js draws them):
//   ['b', x0, y0, x1, y1]   everything outside this box
//   ['c', x, y, r, seed]    a rough round stain. How rough follows from its seed: see rim()
//   ['c', x, y, r, seed, from]   one that goes on growing from that moment on: r is how large it was then. at() says how large it is now
// A step is a list of [before, after]: a stain that grows, or a new one if before is null. What coffee does to pieces is in
// battle.js: drown() and what's above it.
const { W, H, CELL, SIZE, cellAt, middle, dist } = require('./paper');
const AMOUNTS = { little: 0.2, normal: 0.4, lots: 0.9 }, // how much of all that's below comes each time
  SIDE = 85, // how much further from every side it comes each time, when it does so every round
  SEEN = 0.01, // a stain only grows if that makes at least so much of the sheet wet, or it's a splash for nothing
  STAIN = [175, 140], // how large a new spill is then, and how much one grows
  SPLASH = 0.35, // how often there's one in the middle too while it comes in from the edges
  FASTER = 0.1, // more each time, as a part of that
  MOST = 11, // after this many times there's a spill that takes all that's left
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

// flavor: 'edges', 'wander', 'spills' or 'drip'. stains: what's wet now. n: how often it came before. much: 1, or a part of that: how much
// comes, see AMOUNTS, and more if it comes rarely. free(cell): is that a place to be, if it's dry? hard(steps): how much that asks of
// whoever it lands on, 0 if everybody can get out in time.
function next(flavor, stains, n, much, free, hard = () => 0) {
  const more = much * (1 + FASTER * n),
    size = Math.sqrt(much); // of what's round, so that it's as much coffee
  if (flavor === 'spills')
    return easiest(
      () => spills(stains, n, size, free),
      steps => hard(steps) + islands(stains, steps, free)
    );
  if (flavor === 'drip')
    return easiest(
      () => drips(stains, n, size, free),
      steps => hard(steps) + islands(stains, steps, free)
    );
  const box = stains.find(s => s[0] === 'b') || null,
    steps = [smaller(box, flavor === 'wander', more, free)];
  if (flavor === 'edges' && box && Math.random() < SPLASH) {
    const [, x0, y0, x1, y1] = steps[0][1],
      far = STAIN[0] * size, // from the new edges: a splash is one, not a bay
      at = x1 - x0 > 3 * far && y1 - y0 > 3 * far && spot(stains, free, [x0 + far, y0 + far, x1 - far, y1 - far]),
      both = at && [...steps, [null, round(at, size * 0.8)]];
    if (both && !hard(both.slice(1))) return both;
  }
  return steps;
}
// How much of what's dry after that is cut off from the largest dry part, 0 to 1: people on two islands can't fight each other.
function islands(stains, steps, free) {
  const then = after(stains, steps),
    step = 4 * CELL,
    wide = Math.floor(W / step),
    high = Math.floor(H / step),
    dry = Array.from({ length: wide * high }, (_, i) => {
      const x = ((i % wide) + 0.5) * step,
        y = (Math.floor(i / wide) + 0.5) * step;
      return free(cellAt(x, y)) && !wet(then, x, y);
    });
  let all = 0,
    most = 0;
  for (let i = 0; i < dry.length; i++) {
    if (!dry[i]) continue;
    const todo = [i];
    dry[i] = false;
    for (const j of todo)
      for (const k of [j % wide ? j - 1 : -1, (j + 1) % wide ? j + 1 : -1, j - wide, j + wide])
        if (dry[k]) {
          dry[k] = false;
          todo.push(k);
        }
    all += todo.length;
    most = Math.max(most, todo.length);
  }
  return all ? 1 - most / all : 0;
}
// Stains that grow by themselves, forever: so each is new and smaller, and there's nothing to say about the old ones. The caller gives the
// new ones the moment from which they grow.
function drips(stains, n, size, free) {
  const at = n < MOST && spot(stains, free);
  return at ? [[null, round(at, size * 0.8)]] : [rest(stains)];
}
// How large the growing ones are at that moment. speed: px per second
const at = (stains, time, speed) =>
  stains.map(s => (s.length > 5 ? [...s.slice(0, 3), s[3] + speed * Math.max(0, time - s[5]), s[4]] : s));
// How many seconds until one of them has grown to (x, y): 0 if it's wet already, Infinity if it never will be
function until(stains, time, speed, x, y) {
  let best = Infinity;
  for (const s of stains) {
    if (inStain(at([s], time, speed)[0], x, y)) return 0;
    if (s.length > 5) best = Math.min(best, Math.max(0, s[5] - time) + (dist(s[1], s[2], x, y) / rim(s[4], Math.atan2(y - s[2], x - s[1])) - at([s], time, speed)[0][3]) / speed); // prettier-ignore
  }
  return best;
}
// The stains there are after these steps
const after = (stains, steps) => [
  ...stains.filter(s => !steps.some(([before]) => before && String(before) === String(s))),
  ...steps.map(([, now]) => now),
];
// Of a few plans the first that everybody can live with, or else the one that comes closest.
function easiest(plan, hard) {
  let best = null;
  for (let i = 0; i < 12 && (!best || best.hard > 0.1); i++) {
    const steps = plan(),
      it = { steps, hard: hard(steps) };
    if (!best || it.hard < best.hard) best = it;
  }
  return best.steps;
}
const round = (at, size) => ['c', ...at, Math.round(STAIN[0] * size * (0.85 + Math.random() * 0.3)), Math.round(Math.random() * 628) / 100]; // prettier-ignore
function smaller(before, wander, much, free) {
  const [, x0, y0, x1, y1] = before || ['b', 0, 0, W, H],
    by = 2 * SIDE * much,
    w = x1 - x0 - by,
    h = y1 - y0 - by;
  if (h < 60 || w < 60) return [before, ['b', 0, 0, 0, 0]]; // nothing's left
  const at = (u, v) => ['b', ...[x0 + by * u, y0 + by * v, x0 + by * u + w, y0 + by * v + h].map(Math.round)];
  if (!wander) return [before, at(0.5, 0.5)];
  // Anywhere in the one before, but not where it's nearly all filled in.
  let best = null;
  for (let i = 0; i < 10; i++) {
    const box = at(Math.random(), Math.random());
    let all = 0,
      open = 0;
    for (let y = box[2] + CELL; y < box[4]; y += 4 * CELL)
      for (let x = box[1] + CELL; x < box[3]; x += 4 * CELL) {
        all++;
        if (free(cellAt(x, y))) open++;
      }
    if (!best || open / all > best.open) best = { open: open / all, box };
    if (best.open > 0.6) break;
  }
  return [before, best.box];
}
// The rest of the cup: the largest stain takes everything.
function rest(stains) {
  const s = stains.reduce((a, b) => (b[3] > a[3] ? b : a)),
    far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => dist(s[1], s[2], x, y))); // prettier-ignore
  return [s, ['c', s[1], s[2], Math.ceil(far / NARROWEST), s[4]]];
}
function spills(stains, n, size, free) {
  const now = stains.map(s => s.slice()),
    steps = [],
    more = size * (1 + FASTER * n);
  const dry = [];
  for (let i = 0; i < SIZE; i += 7) if (!wet(now, ...middle(i))) dry.push(middle(i));
  if (now.length && (n >= MOST || dry.length * 7 < SIZE * LITTLE)) return [rest(now)];
  // One thing at a time at first, later two or three. First only new ones, all over the sheet, later some of them grow too.
  for (let k = 0; k <= Math.floor(n / 3); k++) {
    const at = (n < 2 || Math.random() < 0.6) && spot(now, free);
    if (at) {
      const s = round(at, size);
      now.push(s);
      steps.push([null, s]);
    } else {
      // One that isn't growing already, and that people see grow: some lie under others.
      const grown = s => [...s.slice(0, 3), Math.round(s[3] + STAIN[1] * more), s[4]],
        shows = s => dry.filter(([x, y]) => inStain(grown(s), x, y)).length * 7 >= SIZE * SEEN,
        s = pick(now.filter(x => !steps.some(([, after]) => after === x) && shows(x)));
      if (!s) continue;
      const after = grown(s);
      steps.push([s, after]);
      now[now.indexOf(s)] = after;
    }
  }
  return steps.length ? steps : [rest(now)]; // no room for a new one, and none that can grow
}
// Somewhere on free paper that's still dry and not next to another one, or null. Anywhere on the sheet, or in this box.
function spot(stains, free, [x0, y0, x1, y1] = [20, 20, W - 20, H - 20]) {
  const gap = 60;
  for (let i = 0; i < 30; i++) {
    const x = Math.round(x0 + Math.random() * (x1 - x0)),
      y = Math.round(y0 + Math.random() * (y1 - y0));
    if (free(cellAt(x, y)) && !wet(stains, x, y) && stains.every(s => s[0] === 'b' || dist(s[1], s[2], x, y) > s[3] + gap)) return [x, y]; // prettier-ignore
  }
  return null;
}
// A spill grows for so many seconds, quick at first. The same as soakedAt and stainBetween in public/battle-sheet.js.
const SOAKS = 2.2,
  soakedAt = t => 1 - Math.pow(1 - Math.min(1, t), 2.5);
function between(before, after, part) {
  before = before || (after[0] === 'c' ? [...after.slice(0, 3), 0, after[4]] : ['b', 0, 0, W, H]);
  return after.map((v, i) => {
    // A box that's gone in the end shrinks to its own middle.
    if (after[0] === 'b' && i && !after[3]) v = i % 2 ? (before[1] + before[3]) / 2 : (before[2] + before[4]) / 2;
    return !i || (after[0] === 'c' && i > 3) ? v : before[i] + (v - before[i]) * part;
  });
}
// After how many seconds of these steps people see it get to (x, y), which is wet in the end
function arrives(steps, x, y) {
  const n = 44;
  for (let k = 0; k < n; k++)
    if (steps.some(([before, now]) => inStain(between(before, now, soakedAt(k / n)), x, y))) return (k / n) * SOAKS;
  return SOAKS;
}
module.exports = { AMOUNTS, at, until, next, wet, everywhere, after, arrives, between, soakedAt, SOAKS, inStain, rim };
