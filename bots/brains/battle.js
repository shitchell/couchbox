// Paper Army: draws a blob or a wall, and in its turn looks for the piece and the place with the best shot that isn't too good a place
// to be shot at. Then it flicks with a hand like a person's: that's where skill shows.
const paper = require('../../games/paper'),
  { at, wet } = require('../../games/coffee'),
  { FLICK } = require('../../games/battle')._,
  { between, gauss } = require('../moving');
const { W, H, CELL, SIZE, cellAt, middle, dist } = paper;

// What's on our phone: the pieces that are left, and what the lines make of the sheet.
let R, DASH, SHOT; // on this paper: from the phone
let last = {}; // working that out takes a while, and all bots of a room look at the same sheet
function read(v, z) {
  [R, DASH, SHOT] = [z.r, z.dash, z.shot];
  const men = [],
    lines = [],
    wetNow = [],
    coffee = ((v.coffee && v.coffee.next) || []).map(([, after]) => after);
  for (const [kind, w, i, ...p] of v.ink) {
    if (kind === 't') wetNow.push(p[0]);
    if (kind === 'l') lines.push([i, ...p]);
    if (kind === 'c') men[i] = { i, w, x: p[0], y: p[1], s: 0, h: 1 };
    if (kind === 'd') [men[i].x, men[i].y] = p.slice(-2);
    if (kind === 'b') men[i].s = 1;
    if (kind === 'x') men[i].s = 2;
  }
  if (v.brew) wetNow.splice(0, wetNow.length, ...at(wetNow, v.brew.t + 2, v.brew.speed)); // about now
  for (const [m, h] of (v.health && v.health.men) || []) if (men[m]) men[m].h = h;
  const key = JSON.stringify(lines);
  if (last.key !== key) last = { key, ...paper.build(lines) };
  const all = men.filter(m => m && m.s < 2);
  return {
    ink: last.ink,
    room: last.room,
    wetNow, // the coffee that's there
    coffee: [...coffee, ...wetNow], // and with what will be
    mine: all.filter(m => m.w === v.me),
    others: all.filter(m => m.w !== v.me),
  };
}
const STEADY = 0.1; // how far off a flick is taken to be, in radians
// About how likely a shot from one place hits something in another: 0 if there's a wall between them.
function chance(s, x, y, X, Y) {
  const d = dist(x, y, X, Y);
  if (d > SHOT[1] * 0.95) return 0;
  const n = Math.ceil(d / 5);
  for (let k = 1; k < n; k++) if (s.ink[cellAt(x + ((X - x) * k) / n, y + ((Y - y) * k) / n)]) return 0;
  return Math.min(0.95, R / (STEADY * d * 1.25));
}
function target(s, x, y) {
  let best = { p: 0 };
  for (const m of s.others) {
    const p = chance(s, x, y, m.x, m.y) * (m.s ? 0.8 : 1); // one that can't come closer is less of a worry
    if (p > best.p) best = { p, m };
  }
  return best;
}
// How far it is from anywhere to the nearest of the others, around walls. Through coffee it counts three times. So nobody waits behind a
// wall for somebody who does the same.
let soaked = {}; // the coffee, cell by cell: the same for all bots of a room
function walk(s) {
  const key = JSON.stringify(s.wetNow),
    wide = W / CELL,
    far = new Float32Array(SIZE).fill(Infinity),
    todo = [s.others.map(m => cellAt(m.x, m.y))]; // by how many cells away
  if (soaked.key !== key) soaked = { key, is: Int8Array.from({ length: SIZE }, (_, i) => wet(s.wetNow, ...middle(i))) };
  for (let d = 0; d < todo.length; d++)
    for (const i of todo[d] || []) {
      if (far[i] < Infinity) continue;
      far[i] = d * CELL;
      const col = i % wide;
      for (const j of [col ? i - 1 : -1, col < wide - 1 ? i + 1 : -1, i - wide, i + wide]) {
        if (j < 0 || j >= SIZE || far[j] < Infinity || s.room[j] < R + 5) continue;
        const to = d + (soaked.is[j] ? 3 : 1);
        (todo[to] = todo[to] || []).push(j);
      }
    }
  return far;
}
// How bad a place is to be in when it isn't our turn, for a piece with that much health
function danger(s, x, y, h = 1) {
  const inCoffee = wet(s.coffee, x, y) ? 1.2 - 0.5 * h : 0;
  return inCoffee + 1 - s.others.reduce((all, m) => all * (1 - chance(s, x, y, m.x, m.y) * 0.8), 1);
}
// The best place that's at most n dashes away in a straight line: {score, a: the direction}
function step(s, m, n, worth) {
  let best = { score: worth(m.x, m.y, m.h), a: null };
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * 2 * Math.PI;
    let x = m.x,
      y = m.y;
    for (let i = 1; i <= n * 4; i++) {
      x += (Math.cos(a) * DASH) / 4;
      y += (Math.sin(a) * DASH) / 4;
      const at = cellAt(x, y);
      if (at < 0 || s.room[at] < R + 5) break;
      if ([...s.mine, ...s.others].some(q => q !== m && dist(q.x, q.y, x, y) < 2 * R + 6)) break;
      if (i % 4) continue;
      const score = worth(x, y, m.h) - i * 0.004;
      if (score > best.score + 0.03) best = { score, a };
    }
  }
  return best;
}
function think(v, z) {
  const s = read(v, z),
    movers = v.left > 0 ? s.mine.filter(m => !m.s) : []; // prettier-ignore
  if (!s.others.length) return { done: 1 };
  const far = v.shot || !movers.length ? null : walk(s);
  const worth = v.shot
    ? (x, y, h) => -danger(s, x, y, h)
    : (x, y, h) => target(s, x, y).p - 0.4 * danger(s, x, y, h) - Math.min(4000, far[cellAt(x, y)]) / 3000;
  // Who's in the coffee has seconds: out of it first, if there's a way.
  for (const m of movers.filter(m => wet(s.wetNow, m.x, m.y)).sort((a, b) => a.h - b.h)) {
    const to = step(s, m, v.left, (x, y, h) => -danger(s, x, y, h) - (wet(s.wetNow, x, y) ? 1 : 0));
    if (to.a !== null) return { dash: { m, a: to.a } };
  }
  let move = null;
  for (const m of movers) {
    const now = worth(m.x, m.y, m.h),
      to = step(s, m, v.left, worth),
      gain = to.score - now;
    if (to.a !== null && gain > (v.shot ? 0.12 : 0.05) && (!move || gain > move.gain)) move = { m, a: to.a, gain };
  }
  if (v.shot) return move ? { dash: move } : { done: 1 };
  let shot = null;
  for (const m of s.mine) {
    const t = target(s, m.x, m.y);
    if (t.p && (!shot || t.p > shot.p)) shot = { from: m, to: t.m, p: t.p };
  }
  // A good shot now beats a better one later, as we can still walk away afterwards.
  if (shot && (shot.p > 0.6 || !move)) return { fire: shot };
  return move ? { dash: move } : { done: 1 };
}
// A closed blob, or a wall that bends.
function shape(b) {
  const x = 200 + Math.random() * (W - 400),
    y = 160 + Math.random() * (H - 320),
    r = 60 + Math.random() * 70,
    p = [];
  if (b.chance(0.6)) {
    const wild = Math.random() * 0.35,
      corners = b.pick([3, 4, 5, 7]);
    for (let a = 0; a <= 6.3; a += 0.2) {
      const far = r * (1 + wild * Math.sin(a * corners));
      p.push(x + far * Math.cos(a), y + far * Math.sin(a));
    }
  } else {
    const bend = (Math.random() - 0.5) * 0.25;
    let a = Math.random() * 6.28,
      [X, Y] = [x, y];
    for (let i = 0; i < 14; i++) {
      p.push(X, Y);
      X += Math.cos(a) * 24;
      Y += Math.sin(a) * 24;
      a += bend;
    }
  }
  return p.map(Math.round);
}
const setup = v =>
    (v.picks || []).some(x => x.key === 'pieces') && (v.buttons || []).find(x => x.send.a && x.send.a.go),
  sheet = b => (b.v.paper && b.v.sheet) || null,
  // Everybody places at once: ours is still open
  hides = v => v.do === 'place' && !!v.hide && v.hide.on,
  mine = v => (v.me >= 0 && v.turn === v.me) || hides(v),
  // Right where it was too close to somebody the last time? near: how close that is
  taken = (v, x, y) => !!v.hide && (v.hide.no || []).some(p => dist(...p, x, y) < v.near),
  isMine = (v, i) => v.ink.some(x => x[0] === 'c' && x[1] === v.me && x[2] === i),
  spread = b => Math.max(0.03, between(b, 0.16, 0.055));

module.exports = {
  games: ['battle'],
  delay(b) {
    const v = sheet(b);
    if (!v) return [3, 8];
    if (v.do === 'draw') return [2, 9];
    if (v.do === 'place') return [1, 2.5];
    const quick = v.health && v.health.men.some(([i, , inCoffee, ms]) => inCoffee && ms < 4000 && isMine(v, i));
    return quick || (v.left < 5 && !v.shot) ? [0.5, 1] : [1.2, 3];
  },
  asks(b) {
    if (setup(b.v)) return 'battle setup'; // only when there's no person to choose
    const v = sheet(b);
    if (!v) return undefined;
    if (v.do === 'draw') return v.draws ? 'battle draw ' + v.draws : undefined;
    if (!mine(v)) return undefined;
    if (hides(v)) return ['battle hide', v.k, v.hide.todo, !!v.hide.no].join(' ');
    return ['battle', v.do, v.k, v.left, v.shot].join(' ');
  },
  answer(b) {
    const v = sheet(b);
    if (!v) return setup(b.v) && setup(b.v).send;
    const act = a => ({ t: 'act', a: { k: v.k, ...a } });
    if (v.do === 'draw') return act({ line: shape(b) });
    if (hides(v) && !v.hide.todo) return act({ done: 1 });
    if (v.do === 'place') {
      // Somewhere with a view, but behind something if it can be
      const s = read(v, b.v.paper);
      let best = null;
      for (let i = 0; i < 40; i++) {
        const x = Math.round(60 + Math.random() * (W - 120)),
          y = Math.round(60 + Math.random() * (H - 120)),
          worth = s.room[cellAt(x, y)] < R + 8 || s.others.some(m => dist(m.x, m.y, x, y) < v.near) || taken(v, x, y) ? -9 : -danger(s, x, y) * b.skill + Math.random() * 0.4; // prettier-ignore
        if (!best || worth > best.worth) best = { worth, at: [x, y] };
      }
      return act({ at: best.at });
    }
    const { fire, dash } = b.tries > 3 ? {} : think(v, b.v.paper);
    if (fire) {
      const { from, to } = fire,
        d = dist(from.x, from.y, to.x, to.y) * 1.25 * (1 + gauss() * 0.12),
        v = FLICK[0] + (FLICK[1] - FLICK[0]) * Math.max(0.03, Math.min(1, (d - SHOT[0]) / (SHOT[1] - SHOT[0])));
      return act({ fire: { m: from.i, a: Math.atan2(to.y - from.y, to.x - from.x) + gauss() * spread(b), v } });
    }
    if (dash) return act({ dash: { m: dash.m.i, a: dash.a + gauss() * 0.05, v: 1.5 } });
    return act({ done: 1 });
  },
  _: { read, chance, think, shape, target, hides, taken },
};
