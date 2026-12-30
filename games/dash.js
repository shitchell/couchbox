// A short line somebody drew with a finger, made to fit: it starts where it has to, isn't too long, and goes around what's in its way,
// but otherwise stays the line they drew, wobbles and all: what fits isn't touched. For games on paper (paper.js), when people draw where something goes.
//
//   fit(drawn, from, open, long)   {line, off, why}: line starts within from's circle, or is null if there's nothing to make of it. off: how far it
//                                  is from what was drawn, 0 to about 1: see difference(). why: what made most of that, 'place', 'wall',
//                                  'long' or 'short'; 'back' if it comes back to where it began
//   offer(drawn, from, open, long) a line towards where theirs ended, by whatever way there is, or null
//
// Lines are [x, y, x, y...]. from: {x, y, r}: anywhere within r of it is right for the start. Whoever goes along the line comes from its middle. open(x, y): is this a place to be? Every
// point of a line that's returned is, a few units apart. long: as long as a line gets.
const { CELL, SIZE, W, H, cellAt, middle, dist, lengthOf, simplify, follow } = require('./paper');
const SHORT = 0.3, // of long: a shorter one is made as long as this. Small steps are fine
  MOST = 5, // times long: up to here a longer one becomes a smaller copy of itself, bends and all. A finger needs more room than a dash has
  STEP = 4, // between the points we work with
  SAME = 12; // this many places along two lines are compared

const clear = (p, open) => !follow(p, (x, y) => !open(x, y)).cut;
// The point at this part (0 to 1) of the way along
function at(p, part) {
  let left = part * lengthOf(p);
  for (let i = 2; i < p.length; i += 2) {
    const l = dist(p[i - 2], p[i - 1], p[i], p[i + 1]);
    if (l >= left && l)
      return [p[i - 2] + ((p[i] - p[i - 2]) * left) / l, p[i - 1] + ((p[i + 1] - p[i - 1]) * left) / l];
    left -= l;
  }
  return p.slice(-2);
}
const spread = (p, n) => Array.from({ length: n + 1 }, (_, i) => at(p, i / n)),
  evenly = p => spread(p, Math.max(2, Math.ceil(lengthOf(p) / STEP))).flat(),
  first = (p, long) => {
    const out = p.slice(0, 2);
    let left = long;
    for (let i = 2; i < p.length; i += 2) {
      const l = dist(p[i - 2], p[i - 1], p[i], p[i + 1]);
      if (l > left) return [...out, ...at(p.slice(i - 2, i + 2), left / l)];
      out.push(p[i], p[i + 1]);
      left -= l;
    }
    return out;
  };
// A hand trembles. What's left are its bends.
function steady(p) {
  let q = evenly(p);
  for (let k = 0; k < 3; k++) q = q.map((v, i) => (i < 2 || i > q.length - 3 ? v : (q[i - 2] + 2 * v + q[i + 2]) / 4));
  return q;
}
const move = (p, x, y) => p.map((v, i) => v + (i % 2 ? y : x)),
  // How long it is without the trembling: a shaky hand gets as far as a steady one.
  reach = p => lengthOf(steady(p));

// One number for place, length and direction: how far apart the two are on average, from start to end, as a part of long. So 0.35 is a
// line that's turned by 40 degrees, or 1.7 times as long, or begins a third of a line too far away. 0: it's as it was drawn.
function difference(drawn, line, long) {
  const b = spread(line, SAME);
  return spread(drawn, SAME).reduce((s, [X, Y], i) => s + dist(X, Y, ...b[i]), 0) / (SAME + 1) / long;
}

// The way through open places that stays closest to a line, from its start. Looks at all of them: from every place, step by step along the
// line, what's the best way to be there by now?
function around(p, open) {
  const n = Math.max(2, Math.ceil(lengthOf(p) / (STEP + 1))),
    want = spread(p, n),
    size = n + 2, // steps to each side
    wide = 2 * size + 1,
    [X, Y] = want[0],
    place = i => [X + ((i % wide) - size) * (STEP + 1), Y + (Math.floor(i / wide) - size) * (STEP + 1)],
    known = new Int8Array(wide * wide),
    isOpen = i => (known[i] = known[i] || (open(...place(i)) ? 1 : -1)) > 0,
    came = [];
  let cost = new Float64Array(wide * wide).fill(Infinity);
  cost[size * wide + size] = 0;
  for (let k = 1; k <= n; k++) {
    const next = new Float64Array(wide * wide).fill(Infinity),
      by = new Int32Array(wide * wide);
    for (let v = size - k; v <= size + k; v++)
      for (let u = size - k; u <= size + k; u++) {
        const i = v * wide + u;
        let best = Infinity;
        for (let dv = -1; dv <= 1; dv++)
          for (let du = -1; du <= 1; du++) {
            const j = i + dv * wide + du;
            if (u + du < 0 || u + du >= wide || !(cost[j] < Infinity)) continue;
            const c = cost[j] + (du || dv ? 0 : 3); // standing still makes it short
            if (c < best) [best, by[i]] = [c, j];
          }
        if (best < Infinity && (!k || isOpen(i))) next[i] = best + dist(...place(i), ...want[k]) ** 2;
      }
    came.push(by);
    cost = next;
  }
  let i = cost.reduce((b, c, k) => (c < cost[b] ? k : b), 0);
  if (!(cost[i] < Infinity)) return p.slice(0, 2);
  const out = [];
  for (let k = n; k > 0; k--) {
    out.unshift(...place(i));
    i = came[k - 1][i];
  }
  return ease([X, Y, ...out], want.flat(), open);
}
// Takes the corners out of a way that was found step by step, and pulls it towards where it should be, as far as that's open.
function ease(p, want, open) {
  p = p.slice();
  const n = p.length / 2,
    // Where the line they drew is fine, it's that line, also if the rest isn't
    stays = Array.from({ length: n }, (_, i) => !!want && open(want[2 * i], want[2 * i + 1]));
  for (let k = 0; k < 40; k++)
    for (let i = 1; i < n; i++) {
      const j = 2 * i,
        end = i === n - 1,
        to = [0, 1].map(a => {
          const mid = end ? p[j + a] : (p[j - 2 + a] + p[j + 2 + a]) / 2;
          return p[j + a] + (stays[i] ? 0.1 : 0.5) * (mid - p[j + a]) + (want ? (stays[i] ? 0.6 : 0.15) * (want[j + a] - p[j + a]) : 0); // prettier-ignore
        });
      // Rounded as in tidy(): right next to a wall that matters.
      const near = to.map(v => (end ? Math.round(v) : Math.round(v * 10) / 10));
      if (clear([p[j - 2], p[j - 1], ...near, ...(end ? [] : [p[j + 2], p[j + 3]])], open)) p.splice(j, 2, ...near);
    }
  return p;
}
// Few numbers, but no change anybody could see: half a unit is less than a pixel. Its end is in whole numbers, and there's a point
// between its ends, also if it's straight. All of it is where it may be, whatever happened before: what's behind the first thing in its
// way is gone.
function tidy(p, open) {
  const round = q => q.map((v, i) => (i < q.length - 2 ? Math.round(v * 10) / 10 : Math.round(v))),
    three = q => (q.length > 4 ? q : [q[0], q[1], (q[0] + q[2]) / 2, (q[1] + q[3]) / 2, q[2], q[3]]);
  for (const off of [0.5, 0.2, 0]) {
    const q = round(three(simplify(p, off)));
    if (clear(q, open)) return q;
  }
  return round(three(follow(p, (x, y) => !open(x, y)).p));
}
// What's left of a line after so much of it
function after(p, far) {
  const l = lengthOf(p);
  let gone = 0,
    i = 2;
  while (i < p.length - 2 && gone + dist(p[i - 2], p[i - 1], p[i], p[i + 1]) < far)
    ((gone += dist(p[i - 2], p[i - 1], p[i], p[i + 1])), (i += 2));
  return [...at(p, far / l), ...p.slice(i)];
}

// long: what's far beyond that is only looked at up to there, or a scribble across the sheet would take seconds.
function read(given, long) {
  if (!Array.isArray(given) || given.length < 4 || given.length > 1200) return null;
  const p = given.slice(0, given.length & ~1).map(Number);
  if (!p.every((v, i) => v > -W && v < 2 * (i % 2 ? H : W))) return null;
  return lengthOf(p) < 8 ? null : first(p, 8 * long);
}
// What needn't change doesn't: a line that begins at from, isn't too long and has nothing in its way stays as the finger drew it.
function fit(given, from, open, long) {
  const drawn = read(given, long);
  if (!drawn) return { line: null, off: 1, why: 'short' };
  const x = from.x - drawn[0],
    y = from.y - drawn[1],
    far = Math.hypot(x, y),
    away = Math.max(0, far - from.r);
  // Begun too far away: all of it moves, just as far as it has to.
  let want = away ? move(drawn, (x * away) / far, (y * away) / far) : drawn;
  // Too long: the same line, smaller, so a curve stays one. If that's not free, as much of it as one dash has, where they drew it: a line
  // that goes around something does so there, and a smaller copy of it wouldn't. Too short: the same line, larger.
  const l = reach(drawn),
    sized = to => q => q.map((v, i) => q[i % 2] + ((v - q[i % 2]) * to) / l),
    // Whoever follows it starts in the middle of from.
    lead = dist(from.x, from.y, want[0], want[1]),
    isFree = q => clear([from.x, from.y, ...q], open);
  let meant = drawn; // what the result is compared with: how long it was doesn't count, up to a point
  if (l > 1.05 * long) {
    const copy = sized(long);
    if (l <= MOST * long) meant = copy(drawn);
    if (isFree(copy(want))) want = copy(want);
    else {
      want = first(want, (lengthOf(want) * long) / l);
      if (l <= MOST * long) meant = first(drawn, (lengthOf(drawn) * long) / l);
    }
  }
  if (l < SHORT * long) want = sized(SHORT * long)(want);
  const whole = [from.x, from.y, ...want],
    free = isFree(want);
  let line = want;
  if (!free) {
    const way = first(around(whole, open), long + lead);
    line = lead < 1 || lengthOf(way) <= lead + 1 ? way : after(way, lead);
  }
  line = tidy(line, open);
  const end = line.slice(-2),
    gone = dist(from.x, from.y, ...end),
    off = difference(meant, line, long),
    // What did most of it?
    much = {
      place: away / long,
      wall: free ? 0 : difference(want, line, long),
      long: l > MOST * long ? l / long / 2 : 0,
      short: Math.max(0, SHORT - l / long) / 2,
    },
    why = Object.keys(much).reduce((a, b) => (much[b] > much[a] ? b : a));
  // Nearly back to where it began, or hardly any of it is left: that isn't worth a dash
  const least = free
    ? Math.max(0.2 * long, 0.35 * Math.min(l, long))
    : Math.max(0.19 * long, Math.min(0.35 * long, dist(from.x, from.y, ...drawn.slice(-2)) / 2));
  if (gone < least) return { line: null, off: Math.max(1, off), why: free ? 'back' : 'wall' };
  return { line, off, why };
}

// How far it is on foot from anywhere to a place, or to somewhere as near to it as one can be: those cost extra, so a way around that isn't
// much longer is better.
const NEAR = 75,
  EXTRA = 3;
function walk(X, Y, open, until) {
  const far = new Float64Array(SIZE).fill(Infinity),
    lists = [], // cells by how far they are
    put = (i, d) => {
      if (!(d < far[i]) || !open(...middle(i))) return;
      far[i] = d;
      (lists[Math.floor(d / CELL)] = lists[Math.floor(d / CELL)] || []).push(i);
    };
  for (let y = Y - NEAR; y <= Y + NEAR; y += CELL)
    for (let x = X - NEAR; x <= X + NEAR; x += CELL) {
      const i = cellAt(x, y),
        d = i < 0 ? Infinity : dist(X, Y, ...middle(i));
      if (d <= NEAR) put(i, d < CELL ? 0 : d * EXTRA);
    }
  for (let k = 0; k < lists.length && far[until] === Infinity; k++)
    for (let n = 0; lists[k] && n < lists[k].length; n++) {
      const i = lists[k][n],
        [x, y] = middle(i);
      if (Math.floor(far[i] / CELL) < k) continue;
      for (let v = -1; v <= 1; v++)
        for (let u = -1; u <= 1; u++) {
          const j = cellAt(x + u * CELL, y + v * CELL);
          if (j >= 0 && j !== i) put(j, far[i] + CELL * Math.hypot(u, v));
        }
    }
  return far;
}
function offer(given, from, open, long) {
  const drawn = read(given, long);
  if (!drawn) return null;
  const [X, Y] = given
      .slice(0, given.length & ~1)
      .slice(-2)
      .map((v, i) => Math.max(0, Math.min((i ? H : W) - 1, v))),
    start = cellAt(from.x, from.y),
    // The cell we're in counts as open, or a piece that's already too close to something would never get away.
    far = walk(X, Y, (x, y) => cellAt(x, y) === start || open(x, y), start),
    p = [from.x, from.y];
  if (far[start] === Infinity) return null;
  // Downhill
  for (let i = start; lengthOf(p) < long;) {
    const [x, y] = middle(i);
    let best = i;
    for (let v = -1; v <= 1; v++)
      for (let u = -1; u <= 1; u++) {
        const j = cellAt(x + u * CELL, y + v * CELL);
        if (j >= 0 && far[j] < far[best] && clear([...p.slice(-2), ...middle(j)], open)) best = j;
      }
    if (best === i) break;
    p.push(...middle((i = best)));
  }
  if (p.length < 4) return null;
  const line = tidy(first(ease(p, null, open), long), open);
  return dist(line[0], line[1], ...line.slice(-2)) < 0.35 * long ? null : line;
}
module.exports = { fit, offer, difference, clear, at, reach, SHORT, MOST };
