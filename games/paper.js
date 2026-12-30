// A sheet of paper for games played with a pen: which parts are inked over, what the lines on it enclose, and how far a pen gets.
// The sheet is W x H. Lines are lists of numbers: [x, y, x, y, ...]. Everything is looked up on a grid of small cells, and follows
// from the lines alone, so a game's state only has to keep those.
const W = 1440,
  H = 900,
  CELL = 6,
  COLS = W / CELL,
  ROWS = H / CELL,
  SIZE = COLS * ROWS,
  PEN = 5, // half as thick as a line counts for whatever bumps into it
  GAP = 46, // no wider gap than this, and a person sees a shape as closed: about a finger's miss on a phone
  FAR = 1e6;
const cellAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : Math.floor(y / CELL) * COLS + Math.floor(x / CELL));
const middle = i => [((i % COLS) + 0.5) * CELL, (Math.floor(i / COLS) + 0.5) * CELL];
const dist = (x, y, X, Y) => Math.hypot(X - x, Y - y);
const lengthOf = p => {
  let l = 0;
  for (let i = 2; i < p.length; i += 2) l += dist(p[i - 2], p[i - 1], p[i], p[i + 1]);
  return l;
};
// How far (x, y) is from a line, and how far along the line that is.
function nearest(p, x, y) {
  let best = { d: dist(p[0], p[1], x, y), at: 0 },
    before = 0;
  for (let i = 2; i < p.length; i += 2) {
    const [ax, ay, bx, by] = p.slice(i - 2, i + 2),
      l = dist(ax, ay, bx, by),
      t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l))) : 0,
      d = dist(ax + (bx - ax) * t, ay + (by - ay) * t, x, y);
    if (d < best.d) best = { d, at: before + l * t };
    before += l;
  }
  return best;
}
// Fewer points, none of them further than off from where the line was.
function simplify(p, off) {
  const keep = new Set([0, p.length - 2]);
  (function split(a, b) {
    let far = 0,
      at = 0;
    const base = [p[a], p[a + 1], p[b], p[b + 1]];
    for (let i = a + 2; i < b; i += 2) {
      const { d } = nearest(base, p[i], p[i + 1]);
      if (d > far) [far, at] = [d, i];
    }
    if (far <= off) return;
    keep.add(at);
    split(a, at);
    split(at, b);
  })(0, p.length - 2);
  return [...keep].sort((a, b) => a - b).flatMap(i => [p[i], p[i + 1]]);
}
// Not longer than most: a pen that runs dry.
function cut(p, most) {
  const out = p.slice(0, 2);
  let l = 0;
  for (let i = 2; i < p.length; i += 2) {
    l += dist(p[i - 2], p[i - 1], p[i], p[i + 1]);
    if (l > most) break;
    out.push(p[i], p[i + 1]);
  }
  return out;
}
// A line that nearly comes back to where it began is a shape somebody meant to close.
function close(p) {
  const n = p.length,
    open = dist(p[0], p[1], p[n - 2], p[n - 1]);
  return n > 6 && open > 1 && open < Math.min(80, lengthOf(p) * 0.22) ? [...p, p[0], p[1]] : p;
}

// How far every cell is from the nearest one that's in from (roughly: steps straight and diagonally). Written out, as it runs for
// every cell four times whenever somebody finishes a line.
function distances(from) {
  const d = new Float32Array(SIZE),
    D = CELL * Math.SQRT2;
  for (let i = 0; i < SIZE; i++) d[i] = from[i] ? 0 : FAR;
  for (let y = 0, i = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++, i++) {
      let v = d[i];
      if (!v) continue;
      if (x && d[i - 1] + CELL < v) v = d[i - 1] + CELL;
      if (y) {
        const up = i - COLS;
        if (d[up] + CELL < v) v = d[up] + CELL;
        if (x && d[up - 1] + D < v) v = d[up - 1] + D;
        if (x < COLS - 1 && d[up + 1] + D < v) v = d[up + 1] + D;
      }
      d[i] = v;
    }
  for (let y = ROWS - 1, i = SIZE - 1; y >= 0; y--)
    for (let x = COLS - 1; x >= 0; x--, i--) {
      let v = d[i];
      if (!v) continue;
      if (x < COLS - 1 && d[i + 1] + CELL < v) v = d[i + 1] + CELL;
      if (y < ROWS - 1) {
        const down = i + COLS;
        if (d[down] + CELL < v) v = d[down] + CELL;
        if (x && d[down - 1] + D < v) v = d[down - 1] + D;
        if (x < COLS - 1 && d[down + 1] + D < v) v = d[down + 1] + D;
      }
      d[i] = v;
    }
  return d;
}
// Everything that can be reached from the cells in start through cells that are open.
function reach(start, open) {
  const seen = new Uint8Array(SIZE),
    queue = [];
  const add = i => {
    if (!seen[i] && open(i)) {
      seen[i] = 1;
      queue.push(i);
    }
  };
  start.forEach(add);
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k],
      x = i % COLS;
    if (x) add(i - 1);
    if (x < COLS - 1) add(i + 1);
    if (i >= COLS) add(i - COLS);
    if (i < SIZE - COLS) add(i + COLS);
  }
  return { seen, n: queue.length };
}
const EDGE = [...Array(SIZE).keys()].filter(i => {
  const x = i % COLS;
  return !x || x === COLS - 1 || i < COLS || i >= SIZE - COLS;
});

// What the lines make of the sheet: ink (1: a line, 2: enclosed, so filled in), and room: how far each cell is from any ink, or from
// the edge of the sheet.
function build(lines) {
  const ink = new Uint8Array(SIZE);
  for (const p of lines)
    for (let i = 0; i < p.length; i += 2) {
      const [x, y, X = x, Y = y] = p.slice(i, i + 4),
        n = Math.max(1, Math.ceil(dist(x, y, X, Y) / 3));
      for (let k = 0; k <= n; k++) {
        const a = x + ((X - x) * k) / n,
          b = y + ((Y - y) * k) / n;
        for (let v = Math.floor((b - PEN) / CELL); v <= Math.floor((b + PEN) / CELL); v++)
          for (let u = Math.floor((a - PEN) / CELL); u <= Math.floor((a + PEN) / CELL); u++)
            if (u >= 0 && v >= 0 && u < COLS && v < ROWS && dist((u + 0.5) * CELL, (v + 0.5) * CELL, a, b) <= PEN + 1)
              ink[v * COLS + u] = 1;
      }
    }
  if (lines.length) {
    // Enclosed is what can't be reached from outside the sheet. Once as it is, for small shapes; and once with all lines so thick
    // that gaps close, for the rest. What the thickness hid then is given back.
    const line = distances(ink),
      half = GAP / 2 - PEN / 2,
      outside = reach(EDGE, i => !ink[i]).seen,
      wide = reach(EDGE, i => line[i] > half || EDGE_CELL[i]).seen,
      core = new Uint8Array(SIZE);
    for (let i = 0; i < SIZE; i++) core[i] = !wide[i] && line[i] > half ? 1 : 0;
    const near = distances(core);
    for (let i = 0; i < SIZE; i++) if (!ink[i] && (!outside[i] || near[i] <= half)) ink[i] = 2;
  }
  const room = distances(ink);
  for (let i = 0; i < SIZE; i++) {
    const x = ((i % COLS) + 0.5) * CELL,
      y = (Math.floor(i / COLS) + 0.5) * CELL;
    room[i] = Math.min(room[i], x, y, W - x, H - y);
  }
  return { ink, room };
}
const EDGE_CELL = new Uint8Array(SIZE);
EDGE.forEach(i => (EDGE_CELL[i] = 1));

// The largest part of the sheet where something with this much room around it can go anywhere. of: how much of all such room it is.
function largest(sheet, need) {
  const done = new Uint8Array(SIZE);
  let best = { n: 0, seen: done },
    all = 0;
  for (let i = 0; i < SIZE; i++) {
    if (done[i] || sheet.room[i] < need) continue;
    const part = reach([i], k => sheet.room[k] >= need);
    all += part.n;
    for (let k = 0; k < SIZE; k++) if (part.seen[k]) done[k] = 1;
    if (part.n > best.n) best = part;
  }
  return { in: best.seen, share: best.n / SIZE, of: all ? best.n / all : 0 };
}

// How far it is from (x, y) to every cell on foot, going only through open ones: a list of cells, the nearest first.
function around(x, y, open) {
  const from = cellAt(x, y),
    seen = new Uint8Array(SIZE),
    queue = from < 0 || !open(from) ? [] : [from];
  if (queue.length) seen[from] = 1;
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k],
      u = i % COLS,
      next = [u ? i - 1 : -1, u < COLS - 1 ? i + 1 : -1, i - COLS, i + COLS < SIZE ? i + COLS : -1];
    for (const j of next)
      if (j >= 0 && !seen[j] && open(j)) {
        seen[j] = 1;
        queue.push(j);
      }
  }
  return queue;
}

// Slanted strokes, back and forth like somebody filling in a shape, over the cells that has(i) says.
function hatch(has, apart = 13) {
  const out = [];
  let lines = []; // the ones still going
  for (let s = apart; s < W + H; s += apart) {
    // along x + y = s, from bottom left to top right
    const runs = [];
    let from = null;
    for (let x = Math.max(0, s - H); x <= Math.min(W, s) + 3; x += 3) {
      const i = cellAt(x, s - x),
        on = i >= 0 && has(i);
      if (on && from === null) from = x;
      if (!on && from !== null) {
        if (x - 3 - from > 5) runs.push([from, s - from, x - 3, s - x + 3]);
        from = null;
      }
    }
    const next = [];
    for (const r of runs) {
      // Go on from a stroke that ended close by, or lift the pen.
      const flip = [r[2], r[3], r[0], r[1]],
        ends = (l, a) => dist(l.at(-2), l.at(-1), a[0], a[1]);
      let best = null;
      for (const l of lines)
        for (const a of [r, flip]) if (ends(l, a) < apart * 2.2 && !next.includes(l)) best = best || [l, a];
      if (best) best[0].push(...best[1]);
      else out.push((best = [r.slice()])[0]);
      next.push(best[0]);
    }
    lines = next;
  }
  return out.map(p => p.map(Math.round));
}

// Follows a line from its start in small steps, until stop(x, y) says no further. Returns the part that was drawn, and whether it
// was cut short.
function follow(p, stop) {
  const out = p.slice(0, 2);
  let last = [p[0], p[1]];
  for (let i = 2; i < p.length; i += 2) {
    const [ax, ay, bx, by] = p.slice(i - 2, i + 2),
      n = Math.max(1, Math.ceil(dist(ax, ay, bx, by) / 3));
    for (let k = 1; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n,
        y = ay + ((by - ay) * k) / n;
      if (stop(x, y)) return { p: [...out, ...last], cut: true };
      last = [x, y];
    }
    out.push(bx, by);
  }
  return { p: out, cut: false };
}
module.exports = {
  W,
  H,
  CELL,
  SIZE,
  cellAt,
  middle,
  dist,
  lengthOf,
  nearest,
  simplify,
  cut,
  close,
  build,
  largest,
  around,
  hatch,
  follow,
};
