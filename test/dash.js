// Dashes drawn by hand in Paper Army, thousands of them, as fingers draw them: how many are made, how different they come out, and that
// none ever goes into a wall, off the sheet, or further than a dash. node test/dash.js 3000 draws more of each.
const { assert } = require('./helpers'),
  { world } = require('./battle-bench'),
  paper = require('../games/paper'),
  dash = require('../games/dash'),
  G = require('../games/battle');
const { R, DASH, DIFFERS, inWay } = G._,
  { W, H, dist, lengthOf, nearest } = paper,
  EACH = +process.argv[2] || 150;
// The same ones each time. A path is looked at every 3 units, so it may cut the corner of a cell: that’s what the few units less than R are for
let seed = 7;
const chance = () => {
    // mulberry32
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  between = (a, b) => a + (b - a) * chance(),
  gauss = () => Math.sqrt(-2 * Math.log(1 - chance())) * Math.cos(chance() * 6.283);

// A finger's stroke: from there, that way, so long. bend: how far it turns on its way, in radians. shaky: units it trembles. On a phone a
// dash is 70 to 100 px, so a point every 6 px is one every 4 units or so.
function stroke(x, y, a, long, { bend = 0, shaky = 1 } = {}) {
  const n = Math.max(3, Math.round(long / 4)),
    p = [x, y];
  for (let k = 1; k <= n; k++) {
    const b = a + bend * (k / n - 0.5);
    p.push(p.at(-2) + (Math.cos(b) * long) / n, p.at(-1) + (Math.sin(b) * long) / n);
  }
  return p.map(v => v + gauss() * shaky);
}
// ---- a sheet with walls, a filled shape and a narrow gap
const WALL = [700, 200, 700, 640],
  SLANTED = [200, 700, 480, 560],
  GAP = [980, 300, 1200, 300, 1200, 380, 980, 380], // two walls, with a lane between them for one piece
  lines = [WALL, SLANTED, GAP.slice(0, 4), [980, 378, 1200, 378], [300, 200, 420, 200, 420, 320, 300, 320, 300, 200]];
const w = world(2);
Object.assign(w.g, { who: ['p0', 'p1'], ink: lines.map(l => ['l', 0, ...l]), men: [], e: 0, coffee: { stains: [] } });
const man = (x, y) => ({ w: 0, x, y, s: 0, h: 1 });
function put(x, y) {
  w.g.men = [man(x, y), { ...man(1300, 800), w: 1 }];
  return w.g.men[0];
}
const { ink, room } = G._.sheetOf(w.g),
  at = (x, y) => paper.cellAt(x, y),
  free = (x, y) => at(x, y) >= 0 && room[at(x, y)] >= R + 4;
function anywhere(ok = () => true) {
  for (;;) {
    const x = Math.round(between(R, W - R)),
      y = Math.round(between(R, H - R));
    if (free(x, y) && ok(x, y)) return [x, y];
  }
}
// Whatever comes out has to be a way for a piece. Looked at in small steps, against the lines themselves and not only the grid.
function check(m, line, what) {
  const say = what + ' ' + JSON.stringify([m.x, m.y, line]);
  assert(dist(line[0], line[1], m.x, m.y) <= R * 1.2 + 1, 'starts elsewhere: ' + say);
  assert(line.slice(-2).every(Number.isInteger) && line.length <= 80, say);
  assert(dash.reach(line) <= DASH * 1.05 + 3, 'too long: ' + lengthOf(line) + say);
  for (let k = 0; k <= 50; k++) {
    const [x, y] = dash.at([m.x, m.y, ...line], k / 50); // the piece comes from its middle
    assert(at(x, y) >= 0 && !ink[at(x, y)], 'in ink: ' + say);
    assert(Math.min(x, y, W - x, H - y) >= R - 2, 'off the sheet: ' + say);
    for (const l of lines)
      assert(nearest(l, x, y).d > R - 2, 'the piece goes over a wall: ' + nearest(l, x, y).d + say);
  }
}
const way = () => between(0, 6.283),
  open = (x, y) => room[at(x, y)] > R + DASH + 8 && dist(x, y, 1300, 800) > 160,
  by = (m, a, far) => [m.x + Math.cos(a) * far, m.y + Math.sin(a) * far];
// Is it what the finger drew, to a unit and a half (two pixels on a phone)?
const same = (drawn, line) =>
  drawn.every((v, i) => i % 2 || nearest(line, v, drawn[i + 1]).d < 1.5) &&
  dist(...drawn.slice(-2), ...line.slice(-2)) < 1 &&
  dist(...drawn.slice(0, 2), ...line.slice(0, 2)) < 1;
// What's drawn, from which piece, and how many of those should be made: at least, at most (percent)
const KINDS = {
  'straight, in the open': [open, m => stroke(m.x, m.y, way(), between(25, 62)), 100, 100],
  'from its edge, outwards': [open, m => { const a = way(); return stroke(...by(m, a, R), a, between(25, 62)); }, 99, 100],
  'from anywhere on it': [open, m => stroke(...by(m, way(), between(0, R)), way(), between(25, 62)), 95, 100],
  curved: [open, m => stroke(m.x, m.y, way(), between(25, 62), { bend: between(-2, 2) }), 99, 100],
  shaky: [open, m => stroke(m.x, m.y, way(), between(25, 62), { shaky: 3 }), 98, 100],
  'too long by half': [open, m => stroke(m.x, m.y, way(), DASH * 1.5), 95, 100],
  'long and curved': [open, m => stroke(m.x, m.y, way(), between(1.1, 4.5) * DASH, { bend: between(-2.4, 2.4) }), 95, 100],
  'seven dashes in one': [open, m => stroke(m.x, m.y, way(), DASH * 7), 0, 0],
  'tiny (a fifth)': [open, m => stroke(m.x, m.y, way(), DASH / 5, { shaky: 0.5 }), 90, 100],
  'begins a bit off': [open, m => { const a = way(); return stroke(...by(m, a, R + 12), a + gauss() * 0.4, DASH); }, 75, 100],
  'begins far off': [open, m => { const a = way(); return stroke(...by(m, a, R + 60), a + gauss() * 0.4, DASH); }, 0, 2],
  'anywhere on the sheet': [() => true, m => stroke(m.x, m.y, way(), between(30, 62), { bend: gauss() * 0.4 }), 80, 100],
  'along a wall': [(x, y) => Math.abs(x - 700) < 48 && y > 280 && y < 560, m => stroke(m.x, m.y, (chance() < 0.5 ? 1 : -1) * 1.571 + gauss() * 0.2, 64), 97, 100],
  'straight through a wall': [(x, y) => Math.abs(x - 700) < 50 && y > 280 && y < 560, m => stroke(m.x, m.y, m.x < 700 ? gauss() * 0.2 : 3.14 + gauss() * 0.2, 75), 0, 3],
  'past the end of a wall': [(x, y) => Math.abs(x - 700) < 45 && y > 645 && y < 680, m => stroke(m.x, m.y, m.x < 700 ? 0.2 : 2.94, 64), 70, 100],
  'in the narrow lane': [(x, y) => x > 1010 && x < 1170 && y > 330 && y < 348, m => stroke(m.x, m.y, (chance() < 0.5 ? 0 : 3.14) + gauss() * 0.2, 64), 95, 100],
  'into the narrow lane': [(x, y) => x > 925 && x < 945 && Math.abs(y - 339) < 25, m => stroke(m.x, m.y, Math.atan2(339 - m.y, 60), 64), 88, 100],
  'off the sheet': [(x, y) => x < 45 && y > 100 && y < 800, m => stroke(m.x, m.y, 3.14 + gauss() * 0.3, 64), 0, 18],
}; // prettier-ignore
// Percent that have to stay exactly as they were drawn: whatever fits
const UNTOUCHED = { 'straight, in the open': 99, 'from its edge, outwards': 95, 'from anywhere on it': 90, curved: 99, shaky: 88, 'along a wall': 45, 'anywhere on the sheet': 80, 'in the narrow lane': 4 }, // prettier-ignore
  pad = (s, n) => String(s).padStart(n),
  mid = (list, part) =>
    list.length ? Math.round(100 * list.sort((a, b) => a - b)[Math.floor(list.length * part)]) : '-',
  slow = [];
console.log(''.padEnd(26) + 'made  untouched  differ: half, 9 of 10   refused because   a dash suggested instead');
let offers = 0;
const wrong = [];
for (const [name, [where, how, least, most]] of Object.entries(KINDS)) {
  const off = [],
    why = {};
  let suggested = 0,
    kept = 0;
  for (let i = 0; i < EACH; i++) {
    const m = put(...anywhere(where)),
      stop = inWay(w.g, m),
      given = [how(m), { x: m.x, y: m.y, r: R * 1.2 }, (x, y) => !stop(x, y), DASH],
      t = performance.now(),
      r = dash.fit(...given);
    slow.push(performance.now() - t);
    if (r.line) check(m, r.line, name);
    // Nothing wrong with it: then it's as they drew it, always.
    const [p, from] = given,
      long = dash.reach(p);
    if (
      dist(m.x, m.y, p[0], p[1]) <= from.r &&
      long > 0.35 * DASH &&
      long <= DASH &&
      dash.clear([m.x, m.y, ...p], given[2]) &&
      r.line
    )
      assert(same(p, r.line), name + ' was changed for nothing: ' + JSON.stringify([m.x, m.y, p, r.line]));
    if (r.line && r.off * 100 <= DIFFERS) {
      off.push(r.off);
      if (same(given[0], r.line)) kept++;
      continue;
    }
    why[r.why] = (why[r.why] || 0) + 1;
    const line = dash.offer(...given);
    if (!line) continue;
    check(m, line, 'offered, ' + name);
    assert(lengthOf(line) > 20);
    suggested++;
    offers++;
  }
  const made = (100 * off.length) / EACH,
    no = EACH - off.length;
  console.log(name.padEnd(26) + pad(made.toFixed(0) + '%', 4) + pad(Math.round((100 * kept) / EACH) + '%', 10) + pad(mid(off, 0.5), 10) + '%' + pad(mid(off, 0.9), 9) + '%     ' + Object.entries(why).map(x => x.join(' ')).join(', ').padEnd(26) + (no ? Math.round((100 * suggested) / no) + '%' : '')); // prettier-ignore
  if (UNTOUCHED[name] > (100 * kept) / EACH) wrong.push(name + ': only ' + kept + ' untouched');
  if (made < least || made > most) wrong.push(`${name}: ${made}%, not ${least} to ${most}`);
}
slow.sort((a, b) => a - b);
console.log(
  'takes',
  slow[slow.length >> 1].toFixed(2),
  'ms, 99 of 100 less than',
  slow[Math.floor(slow.length * 0.99)].toFixed(1)
);
assert.deepEqual(wrong, []);
assert(offers > EACH, 'hardly ever a suggestion');

// ---- what stays of what somebody drew
{
  const m = put(1000, 600),
    stop = inWay(w.g, m),
    make = p => dash.fit(p, { x: m.x, y: m.y, r: R * 1.2 }, (x, y) => !stop(x, y), DASH);
  // Its bend, to the same side
  const bent = make([1000, 600, 1015, 590, 1030, 586, 1045, 590, 1058, 600]);
  assert(bent.off < 0.05 && Math.min(...bent.line.filter((_, i) => i % 2)) < 590, JSON.stringify(bent));
  // Too long: smaller, with the same shape, so just as bent for its length
  const arc = (long, bend) => stroke(1000, 600, 2.5, long, { bend, shaky: 0 }),
    bow = p => {
      const n = p.length - 2,
        [x, y] = [p[n] - p[0], p[n + 1] - p[1]];
      return (
        Math.max(...p.map((v, i) => (i % 2 ? 0 : Math.abs((v - p[0]) * y - (p[i + 1] - p[1]) * x)))) / (x * x + y * y)
      );
    };
  for (const long of [0.9, 1.5, 2, 3, 4.5])
    for (const bend of [-2.5, -1.5, -0.8, 0.8, 1.5, 2.5]) {
      const p = arc(long * DASH, bend),
        r = make(p);
      assert(r.line && r.off < 0.1, long + ' dashes, bent by ' + bend + ': ' + JSON.stringify(r));
      assert(Math.abs(bow(r.line) / bow(p) - 1) < 0.15, `${long} dashes: bent ${bow(r.line)} instead of ${bow(p)}`);
    }
  // A long one around the end of a wall goes where they drew it, as a smaller one would bump into the wall
  const q = put(664, 700),
    no = inWay(w.g, q),
    round = [664, 700, 700, 702, 736, 690, 745, 640, 745, 590],
    long = dash.fit(round, { x: 664, y: 700, r: R * 1.2 }, (x, y) => !no(x, y), DASH);
  assert(long.off < 0.2 && nearest(round, ...long.line.slice(-2)).d < 9, JSON.stringify(long));
  // It fits, though it began at the side: untouched, and so is each wobble
  const odd = [1000, 622, 1010, 625, 1020, 619, 1030, 624, 1041, 620, 1050, 622];
  assert(same(odd, make(odd).line) && make(odd).off < 0.01, String(make(odd).line));
  assert.equal(
    make([1000, 600, 1025, 600, 1025, 620, 1000, 620, 1001, 603]).line,
    null,
    'round and round isn’t a dash'
  );
  for (const p of [null, [], [1000, 600], 'x', [1000, 600, 'a', {}], [1000, 600, NaN, 1], [0, 0, 1e9, 1e9], Array(5000).fill(3), [1000, 600, 1001, 600]])
    assert.equal(make(p).line, null); // prettier-ignore
  // A scribble across the whole sheet, as long as a phone can send one, takes no time
  const t = performance.now();
  make(Array.from({ length: 1200 }, (_, i) => (i % 2 ? (i % 4) * 200 : (i % 8) * 170)));
  assert(performance.now() - t < 200, 'a scribble took ' + (performance.now() - t) + ' ms');
}
// ---- on sheets that bots drew, with pieces close together: whatever is drawn, nobody ever walks over ink or another piece
{
  const { shape } = require('../bots/brains/battle')._;
  let made = 0,
    all = 0;
  for (let s = 0; s < EACH / 20; s++) {
    w.g.opt.size = ['small', 'medium', 'large'][s % 3]; // of the paper: everything else on it is larger or smaller
    const { R, DASH } = G._.dims(w.g);
    w.g.ink = Array.from({ length: 6 }, () => [
      'l',
      0,
      ...shape({ chance: p => chance() < p, pick: l => l[Math.floor(chance() * l.length)] }),
    ]);
    w.g.e++;
    const sheet = G._.sheetOf(w.g);
    w.g.men = [];
    for (let i = 0; i < 10; i++) {
      const x = Math.round(between(R + 4, W - R - 4)),
        y = Math.round(between(R + 4, H - R - 4));
      if (sheet.room[at(x, y)] >= R + 3 && w.g.men.every(q => dist(q.x, q.y, x, y) > 2 * R + 4))
        w.g.men.push({ ...man(x, y), w: i % 2 });
    }
    for (const m of w.g.men)
      for (let i = 0; i < 8; i++) {
        const stop = inWay(w.g, m),
          given = [stroke(m.x, m.y, way(), between(0.6, 1.7) * DASH, { bend: gauss(), shaky: 2 }), { x: m.x, y: m.y, r: R * 1.2 }, (x, y) => !stop(x, y), DASH], // prettier-ignore
          r = dash.fit(...given),
          offer = r.line && r.off * 100 <= DIFFERS ? null : dash.offer(...given);
        all++;
        if (r.line && r.off * 100 <= DIFFERS) made++;
        for (const line of [r.line, offer])
          for (let k = 0; line && k <= 50; k++) {
            const [x, y] = dash.at([m.x, m.y, ...line], k / 50);
            assert(
              at(x, y) >= 0 && !sheet.ink[at(x, y)] && sheet.room[at(x, y)] > R - 4,
              'in a wall: ' + [m.x, m.y, line]
            );
            assert(
              w.g.men.every(q => q === m || dist(q.x, q.y, x, y) > 2 * R + 1),
              'over a piece: ' + [m.x, m.y, line]
            );
          }
      }
  }
  console.log('on sheets drawn by bots'.padEnd(26) + Math.round((100 * made) / all) + '% of', all);
  assert(made / all > 0.75);
}
console.log('PASS');
