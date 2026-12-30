// Real module, real physics: players who know the way walk out; walls hold; time-outs and idle players score nothing.
const { games } = require('../games'),
  G = games.maze,
  M = G._,
  { assert, english } = require('./helpers');
let minStart = 99;
for (const n of [1, 3, 12])
  for (let rep = 0; rep < 6; rep++) {
    let now = 0,
      over = false;
    const ps = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'N' + i, color: '#000', score: 0 })),
      g = { ids: ps.map(p => p.id), phase: 'intro', deadline: 0 },
      times = [];
    const c = {
      S: {},
      g,
      get now() {
        return now;
      },
      speed: 1,
      players: ps,
      here: ps,
      isOn: () => true,
      byId: id => ps.find(p => p.id === id),
      finish: () => {
        over = true;
      },
    };
    G.start(c);
    const idle = n > 1 ? ps[n - 1] : null,
      wild = n > 2 ? ps[n - 2] : null;
    let cells = {},
      d,
      round = 0,
      litMax = 0;
    while (!over) {
      now += 33;
      G.tick(c);
      if (over) break;
      if (g.n !== round) {
        round = g.n;
        d = M.distances(g.m, g.m.exit);
        cells = {};
        assert(d.every(x => x >= 0));
        assert.equal(new Set(g.m.starts).size, n, 'shared start');
        minStart = Math.min(minStart, ...g.m.far);
      }
      if (g.phase === 'run')
        for (const p of ps) {
          const b = g.b[p.id];
          if (b.out || p === idle) continue;
          if (p === wild) {
            const a = Math.random() * 6.28;
            G.input(c, p, { x: Math.cos(a) * 9, y: Math.sin(a) * 9 });
            continue;
          }
          const i = Math.floor(b.y) * g.m.w + Math.floor(b.x),
            t = M.neighbors(g.m, i).sort((a, z) => d[a] - d[z])[0];
          const cx = (i % g.m.w) + 0.5,
            cy = Math.floor(i / g.m.w) + 0.5,
            tx = (t % g.m.w) + 0.5,
            ty = Math.floor(t / g.m.w) + 0.5; // center up, then go
          const off = tx === cx ? Math.abs(b.x - cx) : Math.abs(b.y - cy);
          G.input(c, p, off > 0.12 ? { x: (cx - b.x) * 6, y: (cy - b.y) * 6 } : { x: tx - b.x, y: ty - b.y });
        }
      const f = G.frame(c, 0.033);
      if (f && g.phase === 'run') {
        assert.equal(f.lit.length, Math.ceil(g.lit.length / 4));
        const on = g.lit.filter(Boolean).length;
        assert(on >= litMax || g.t < 0.1, 'light went out');
        litMax = on;
        for (const p of ps) {
          const b = g.b[p.id],
            i = Math.floor(b.y) * g.m.w + Math.floor(b.x),
            was = cells[p.id];
          if (was != null && was !== i)
            assert(
              M.neighbors(g.m, was).includes(i) || M.neighbors(g.m, was).some(q => M.neighbors(g.m, q).includes(i)),
              'walked through a wall'
            );
          cells[p.id] = i;
          assert(g.lit[i], 'player in the dark');
        }
      } else litMax = 0;
      if (g.phase === 'reveal' && times.length < g.n) {
        times.push(ps.map(p => g.b[p.id].out));
        assert(
          ps.filter(p => p !== idle && p !== wild).every(p => g.b[p.id].out > 0 && g.gain[p.id] >= 200),
          'walker stuck'
        );
        if (idle) assert(!g.b[idle.id].out && !g.gain[idle.id]);
        const o = ps.filter(p => g.b[p.id].out).sort((a, z) => g.b[a.id].out - g.b[z.id].out);
        o.forEach((p, i) => {
          if (i) assert(g.gain[p.id] <= g.gain[o[i - 1].id], 'slower scored more');
        });
        assert(G.tv(c).rows.length === n);
      }
    }
    assert.equal(times.length, 3);
    if (!rep)
      console.log(
        n + ' players, exit times (0 = never):',
        times
          .map(t =>
            t
              .slice(0, 4)
              .map(x => x.toFixed(1))
              .join(' ')
          )
          .join(' | ')
      );
  }
// A straight corridor to the right with an opening upwards halfway: cells 3-5 on the bottom row, 1 above the middle.
const m = { w: 3, h: 2, open: [0, 2, 0, 1, 1, 0] },
  at = (x, y, ix, iy) => M.steer(m, { x, y, ix, iy }, 1).map(v => +v.toFixed(2));
assert.deepEqual(at(0.5, 1.5, 1, 0), [1, 0]);
assert.deepEqual(at(0.5, 1.5, 0.8, -0.6), [1, 0], 'a diagonal push should still be full speed');
assert(at(0.5, 1.3, 1, 0)[1] > 0, 'should drift to the middle');
assert.equal(at(1.2, 1.5, 0.3, -0.95)[1], -1, 'should take the opening a little early');
assert(at(1.2, 1.5, 0.3, -0.95)[0] > 0);
assert.deepEqual(at(2.5, 1.5, 0.1, -1), [0.1, -1], 'nothing open: just push the wall');
assert.deepEqual(M.steer(m, { x: 1.5, y: 1.5, ix: 1, iy: 0 }, -1), [-1, 0], 'backwards when sabotaged');
// Somebody who joins during a maze isn't in it. The next one is only promised when there is one.
for (const [n, note] of [
  [1, 'You start next maze.'],
  [3, 'This is the last maze, so enjoy the show.'],
])
  assert.equal(english(G.phone({ g: { n, b: {}, gain: {}, phase: 'run' } }, { id: 'late' })).note, note);
// They're put in one that has just begun, where somebody else started. Not when it's nearly over.
{
  const m = M.make(9, 6, 2),
    g = t => ({ m, t, secs: 75, phase: 'run', b: {}, lit: Array(54).fill(0) });
  const [soon, late] = [g(10), g(60)];
  G.join({ g: soon }, { id: 'x' });
  G.join({ g: late }, { id: 'x' });
  assert(m.starts.includes(Math.floor(soon.b.x.y) * 9 + Math.floor(soon.b.x.x)));
  assert(soon.lit.some(Boolean));
  assert(!late.b.x);
}
console.log('closest start seen:', minStart, 'steps from the exit\nPASS');
