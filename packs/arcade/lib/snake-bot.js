// Snake Pit: every move, looks how much room and which food there is each way. Lower skills look away now and then,
// and don't see that they're boxing themselves in.
const POINTS = { food: 50, gold: 200 }; // from games/snake.js
const SLIP = 1; // how much the best like a slipstream. Food nearby is worth more
const DIRS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
const unpack = s => (s.match(/../g) || []).map(x => parseInt(x, 36));

// p: {w, h, walls}
function step(p, i, [dx, dy]) {
  const x = (i % p.w) + dx,
    y = Math.floor(i / p.w) + dy;
  if (p.walls && (x < 0 || y < 0 || x >= p.w || y >= p.h)) return null;
  return ((y + p.h) % p.h) * p.w + ((x + p.w) % p.w);
}
const heading = (p, body) => DIRS.find(d => step(p, body[1], d) === body[0]) || DIRS[0];

// s: {me: cells, others: [{cells, ghost}], food: [cell], gold: [cell]}. room: how many cells we bother to look at.
// slip: what a place right beside a body is worth, for the slipstream. Returns the direction, and whether going straight on would be a danger.
function choose(p, s, room = 150, slip = 0) {
  const now = heading(p, s.me),
    busy = new Map(), // cell: how many moves until the tail has left it
    fill = cells => cells.forEach((i, k) => busy.set(i, Math.max(busy.get(i) || 0, cells.length - k + 1)));
  fill(s.me);
  for (const o of s.others) if (!o.ghost) fill(o.cells);
  const free = (i, moves) => i !== null && (busy.get(i) || 0) <= moves,
    near = new Set(s.others.filter(o => !o.ghost).flatMap(o => DIRS.map(d => step(p, o.cells[0], d)))),
    treats = new Map([...s.food.map(i => [i, POINTS.food]), ...s.gold.map(i => [i, POINTS.gold])]);
  // Only somebody else's: along its own body it would box itself in.
  const bodies = new Set(slip ? s.others.filter(o => !o.ghost).flatMap(o => o.cells.slice(1)) : []);
  let best = null,
    danger = false;
  for (const dir of DIRS) {
    if (dir[0] === -now[0] && dir[1] === -now[1]) continue;
    const first = step(p, s.me[0], dir);
    let score = dir === now ? 0.3 : 0; // no needless wiggling
    if (!free(first, 1)) score -= 1000;
    else {
      const seen = new Map([[first, 1]]),
        queue = [first];
      let treat = 0;
      for (let k = 0; k < queue.length && k < room; k++) {
        const i = queue[k],
          moves = seen.get(i);
        treat = Math.max(treat, (treats.get(i) || 0) / (moves + 3));
        for (const d of DIRS) {
          const n = step(p, i, d);
          if (seen.has(n) || !free(n, moves + 1)) continue;
          seen.set(n, moves + 1);
          queue.push(n);
        }
      }
      score += treat;
      const enough = Math.min(room, s.me.length * 2 + 10);
      if (queue.length < enough) score -= 100 * (1 - queue.length / enough);
      if (near.has(first)) score -= 40; // another head can get there too
      const sides = [step(p, first, [dir[1], dir[0]]), step(p, first, [-dir[1], -dir[0]])];
      if (queue.length >= enough && sides.some(i => bodies.has(i))) score += slip;
    }
    if (dir === now) danger = score < -20;
    if (!best || score > best.score) best = { score, dir };
  }
  return { dir: best.dir, danger };
}
const setup = v => (v.picks || []).some(x => x.key === 'edges') && (v.buttons || []).find(x => x.send.a && x.send.a.go);
module.exports = ({ between, clock, feel, sign }) => ({
  // Only when there's no person to choose the speed and the edges.
  delay: [3, 8],
  asks: b => (setup(b.v) ? 'snake setup' : undefined),
  answer: b => setup(b.v) && setup(b.v).send,
  steers: b => !!(b.v.swipe && b.board.v && b.board.v.snake),
  steer(b) {
    const { f, v } = b.board,
      m = b.mem,
      now = clock(b);
    if (!f || !f.s || f === m.f) return;
    m.f = f;
    const mine = f.s.find(x => x[0] === b.me.id);
    if (!mine) return void (m.sent = m.n = null);
    if (mine[3] === m.n) return; // think once per move of our own
    m.n = mine[3];
    const me = unpack(mine[1]),
      p = v.snake,
      dir = heading(p, me);
    if (m.sent) {
      const same = m.sent[0] * dir[0] + m.sent[1] * dir[1];
      if (same) feel(b, same < 0 ? 0.5 : -0.5); // did the turn go the other way?
      m.sent = null;
    }
    if (v.count || now < (m.away || 0)) return;
    if (b.chance((between(b, 0.6, 0.4) * mine[4]) / 1000)) {
      m.away = now + 0.2 + Math.random() * between(b, 0.6, 0.25);
      return;
    }
    const { dir: to, danger } = choose(
      p,
      {
        me,
        others: f.s.filter(x => x !== mine).map(x => ({ cells: unpack(x[1]), ghost: !!x[2] })),
        food: unpack(f.food),
        gold: f.gold,
      },
      Math.round(between(b, 35, 130)),
      p.slip ? Math.max(0, between(b, 0, SLIP)) : 0
    );
    if (to[0] === dir[0] && to[1] === dir[1]) return;
    // Turning for food is easily a moment too late. Turning to stay alive isn't left until later.
    if (!danger && b.chance(between(b, 0.7, 0.5))) return;
    m.sent = to;
    return { x: to[0] * sign(b), y: to[1] * sign(b) };
  },
  _: { choose, step, cell: (p, x, y) => y * p.w + x },
});
