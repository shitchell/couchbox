// A bot for the tests of Paper Army that plays like somebody who's good at it on paper: it puts its base behind something, pops out in a
// dash or two, fires, and is back in cover before the turn is over. Its thumb is that of the usual bots (bots/brains/battle.js), so
// what it wins, it wins by its choices. It isn't in the game.
const paper = require('../games/paper'),
  { wet } = require('../games/coffee'),
  usual = require('../bots/brains/battle'),
  { between, gauss } = require('../bots/moving'),
  { DASHES, FLICK } = require('../games/battle')._;
const { W, H, CELL, SIZE, cellAt, middle, dist } = paper,
  WIDE = W / CELL,
  RAYS = 36,
  STEP = 18; // along each of them

// How large things are on this paper, as the phone is told: {r, dash, shot}
let R, DASH, SHOT, HITS;
function on(z) {
  [R, DASH, SHOT] = [z.r, z.dash, z.shot];
  HITS = Array.from({ length: Math.ceil((SHOT[1] * 0.95) / STEP) }, (_, q) => hits(q * STEP));
}
// How likely a flick hits something that far away, with this bot's thumb. On medium paper 0.46 at 300, 0.25 at 585, 0.19 at the longest
const hits = d => (d > SHOT[1] * 0.95 ? 0 : Math.tanh((5.32 * R) / Math.max(1, d)));
const clear = (s, x, y, X, Y) => {
  const n = Math.ceil(dist(x, y, X, Y) / 5);
  for (let k = 1; k < n; k++) if (s.ink[cellAt(x + ((X - x) * k) / n, y + ((Y - y) * k) / n)]) return false;
  return true;
};
// How far it is on foot from the nearest of these pieces to everywhere. All bots look at the same sheet, and mostly at the same enemies.
let walked = {};
const STEPS = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => [x, x + y * WIDE, CELL * Math.hypot(x, y)]); // prettier-ignore
// Nearest first: cells wait in lists by how far they are, each as wide as the shortest step, so none has to be looked at twice
function onFoot(s, men) {
  const key = men.map(m => m.x + ' ' + m.y).join();
  if (walked.room === s.room && walked.has[key]) return walked.has[key];
  if (walked.room !== s.room || Object.keys(walked.has).length > 30) walked = { room: s.room, has: {} };
  const far = (walked.has[key] = new Float32Array(SIZE).fill(Infinity)),
    lists = [[]],
    { room } = s,
    need = R + 3;
  for (const m of men) {
    const i = cellAt(m.x, m.y);
    if (far[i]) lists[0].push(i);
    far[i] = 0;
  }
  for (let n = 0; n < lists.length; n++) {
    const list = lists[n] || [];
    for (let k = 0; k < list.length; k++) {
      const i = list[k],
        u = i % WIDE,
        from = far[i];
      if (Math.floor(from / CELL) < n) continue; // it was reached on a shorter way
      for (let q = 0; q < 8; q++) {
        const step = STEPS[q],
          j = i + step[1],
          d = from + step[2];
        if (j < 0 || j >= SIZE || d >= far[j] - 0.01 || room[j] < need) continue;
        if (u + step[0] < 0 || u + step[0] >= WIDE) continue;
        far[j] = d;
        const to = Math.floor(far[j] / CELL);
        (lists[to] = lists[to] || []).push(j);
      }
    }
  }
  return far;
}
// For somebody standing at (x, y): within how many dashes each enemy could have a line to them, and how likely the shot then hits.
// far: from onFoot(), stuck: enemies that can't move. Returns {risk: the best shot anybody has with at most `most` dashes, dashes: until
// the first line of any kind, which may be a hopeless one}
const COS = Array.from({ length: RAYS }, (_, k) => Math.cos((k / RAYS) * 2 * Math.PI) * STEP),
  SIN = Array.from({ length: RAYS }, (_, k) => Math.sin((k / RAYS) * 2 * Math.PI) * STEP);
function seenFrom(s, x, y, far, stuck = [], most = DASHES) {
  let risk = 0,
    dashes = Infinity;
  const { ink } = s,
    end = HITS.length;
  for (let k = 0; k < RAYS; k++) {
    const dx = COS[k],
      dy = SIN[k];
    ray: for (let q = 1; q < end; q++) {
      // In steps of 6: a line is only about 12 thick
      let i;
      for (let t = 3 * q - 2; t <= 3 * q; t++) {
        const X = x + (dx * t) / 3,
          Y = y + (dy * t) / 3;
        if (X < 0 || Y < 0 || X >= W || Y >= H) break ray;
        i = Math.floor(Y / CELL) * WIDE + Math.floor(X / CELL);
        if (ink[i]) break ray;
      }
      const d = far[i];
      if (d === Infinity) continue;
      const n = d <= 20 ? 0 : Math.ceil((d - 20) / DASH); // a dash more or less by luck
      if (n < dashes) dashes = n;
      if (n <= most && HITS[q] > risk) risk = HITS[q];
    }
  }
  for (const m of stuck) if (clear(s, x, y, m.x, m.y)) risk = Math.max(risk, hits(dist(x, y, m.x, m.y)));
  return { risk, dashes };
}
// Everywhere a piece can get with at most n dashes, one entry for each spot of 24 x 24: {x, y, n, a: the direction of the first dash}
function reach(s, m, n) {
  const seen = new Set([Math.floor(m.x / 24) + 99 * Math.floor(m.y / 24)]),
    out = [{ x: m.x, y: m.y, n: 0, a: null }],
    others = [...s.mine, ...s.others].filter(q => q.i !== m.i && dist(q.x, q.y, m.x, m.y) < n * DASH + 2 * R + 6);
  for (let k = 0; k < out.length; k++) {
    const from = out[k];
    if (from.n === n) continue;
    for (let j = 0; j < 12; j++) {
      const a = ((j + (from.n % 2) / 2) / 12) * 2 * Math.PI;
      let { x, y } = from,
        ok = true;
      for (let i = 0; ok && i < 5; i++) {
        x += (Math.cos(a) * DASH) / 5;
        y += (Math.sin(a) * DASH) / 5;
        const at = cellAt(x, y);
        ok = at >= 0 && s.room[at] >= R + 4 && !others.some(q => dist(q.x, q.y, x, y) < 2 * R + 6);
      }
      const spot = Math.floor(x / 24) + 99 * Math.floor(y / 24);
      if (!ok || seen.has(spot)) continue;
      seen.add(spot);
      out.push({ x, y, n: from.n + 1, a: from.a === null ? a : from.a });
    }
  }
  return out;
}
function bestShot(s, x, y) {
  let best = { p: 0 };
  for (const m of s.others) {
    const p = hits(dist(x, y, m.x, m.y));
    if (p > best.p && clear(s, x, y, m.x, m.y)) best = { p, m };
  }
  return best;
}
// Every place somebody has thought about, while the enemies and the coffee are where they are
let thought = {};
const FEAR = 0.8; // what losing a piece counts, against 1 for getting one

function think(v, z) {
  on(z);
  const s = usual._.read(v, z);
  if (!s.others.length) return { done: 1 };
  const free = s.others.filter(m => !m.s),
    stuck = s.others.filter(m => m.s),
    far = onFoot(s, free),
    near = free.length ? far : onFoot(s, stuck),
    // Where it's worst to end a turn: seen soon, or in coffee. Between places that are as good, the one closer to them.
    now = JSON.stringify([s.others.map(m => [m.x, m.y, m.s]), s.coffee]),
    known = thought.room === s.room && thought.now === now ? thought.known : new Map(),
    end = (x, y) => {
      const key = Math.floor(x / 12) + 999 * Math.floor(y / 12);
      if (!known.has(key))
        known.set(
          key,
          FEAR * seenFrom(s, x, y, far, stuck).risk +
            (wet(s.wetNow, x, y) ? 1.5 : wet(s.coffee, x, y) ? 0.7 : 0) +
            Math.min(4000, near[cellAt(x, y)]) / 5000
        );
      return known.get(key);
    };
  thought = { room: s.room, now, known };
  let best = { worth: -Infinity };
  // What isn't moved stays where it is: only what changes counts.
  const consider = (worth, what) => worth > best.worth && (best = { worth, ...what });
  consider(0.02, { done: 1 });
  for (const m of s.mine) {
    const stay = end(m.x, m.y),
      places = m.s ? [{ x: m.x, y: m.y, n: 0, a: null }] : reach(s, m, v.left);
    if (places.length > 1)
      for (const q of places) if (q.n) consider(stay - end(q.x, q.y) - q.n * 0.002, { dash: { m, a: q.a } });
    if (v.shot) continue;
    const from = places
      .filter(q => !v.half || !q.n) // in the very first turn it's one or the other
      .map(q => ({ ...q, ...bestShot(s, q.x, q.y) }))
      .filter(q => q.p > 0.12)
      .sort((a, b) => b.p - a.p);
    // The best two after each number of dashes: a worse shot with a way back can be worth more than the best one without
    for (const q of from.filter((q, i) => from.slice(0, i).filter(o => o.n === q.n).length < 2)) {
      const left = m.s || v.half ? 0 : v.left - q.n,
        back = Math.min(...(left ? reach(s, { ...m, x: q.x, y: q.y }, left) : [q]).map(t => end(t.x, t.y)));
      consider(q.p + stay - back - q.n * 0.01, q.n ? { dash: { m, a: q.a } } : { fire: { from: m, to: q.m } });
    }
  }
  return best;
}

// Where the base goes: where those who are there already need long to see it, or only see it from far. Whoever is first knows only the
// lines: then it's a place that can be seen from little of the sheet.
// eager: somebody who has the very first turn, and looks for a place from where that hits somebody
function place(b, v, eager) {
  on(b.v.paper);
  const s = usual._.read(v, b.v.paper),
    far = s.others.length ? onFoot(s, s.others) : null;
  let best = null;
  for (let i = 0; i < 90; i++) {
    const x = Math.round(60 + Math.random() * (W - 120)),
      y = Math.round(60 + Math.random() * (H - 120));
    if (s.room[cellAt(x, y)] < R + 8 || s.others.some(m => dist(m.x, m.y, x, y) < v.near)) continue;
    if (usual._.taken(v, x, y)) continue;
    let worth = -0.3 * open(s, x, y);
    // The pieces stand around it.
    if (far)
      for (const [dx, dy] of [
        [0, 0],
        [70, 0],
        [-70, 0],
        [0, 70],
        [0, -70],
      ]) {
        // prettier-ignore
        const at = cellAt(x + dx, y + dy);
        if (at >= 0 && s.room[at] >= R) worth -= seenFrom(s, x + dx, y + dy, far).risk / 5;
      }
    if (eager && far) {
      const from = eager === 'half' ? [{ x, y }] : reach({ ...s, mine: [] }, { x, y }, 2);
      worth += Math.max(...from.map(q => bestShot(s, q.x, q.y).p));
    }
    if (!best || worth > best.worth) best = { worth, at: [x, y] };
  }
  return best ? best.at : [Math.round(Math.random() * W), Math.round(Math.random() * H)];
}
// From how much of the sheet, by how likely a hit from there is, somebody at (x, y) can be seen: 0 to 1
function open(s, x, y) {
  let sum = 0,
    all = 0;
  for (let k = 0; k < RAYS; k++) {
    const a = (k / RAYS) * 2 * Math.PI;
    let seen = true;
    for (let d = 6; d < SHOT[1] * 0.95; d += 6) {
      const i = cellAt(x + Math.cos(a) * d, y + Math.sin(a) * d);
      seen = seen && i >= 0 && !s.ink[i];
      all += hits(d) * d;
      if (seen) sum += hits(d) * d;
    }
  }
  return sum / all;
}

const skilled = {
  ...usual,
  answer(b) {
    const v = b.v.sheet;
    if (!v || !['place', 'turn'].includes(v.do)) return usual.answer(b);
    const act = a => ({ t: 'act', a: { k: v.k, ...a } });
    if (usual._.hides(v) && !v.hide.todo) return act({ done: 1 });
    if (v.do === 'place') return act({ at: place(b, v, this.eager) });
    const { fire, dash } = b.tries > 3 ? {} : think(v, b.v.paper);
    // The hand of the usual bots
    if (fire) {
      const { from, to } = fire,
        d = dist(from.x, from.y, to.x, to.y) * 1.25 * (1 + gauss() * 0.12),
        f = FLICK[0] + (FLICK[1] - FLICK[0]) * Math.max(0.03, Math.min(1, (d - SHOT[0]) / (SHOT[1] - SHOT[0]))),
        off = gauss() * Math.max(0.03, between(b, 0.16, 0.055));
      return act({ fire: { m: from.i, a: Math.atan2(to.y - from.y, to.x - from.x) + off, v: f } });
    }
    if (dash) return act({ dash: { m: dash.m.i, a: dash.a + gauss() * 0.05, v: 1.5 } });
    return act({ done: 1 });
  },
  _: { on, onFoot, seenFrom, reach, bestShot, think, hits, open, middle },
};
module.exports = { ...skilled, eager: null, as: eager => ({ ...skilled, eager }) };
