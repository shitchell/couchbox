// Real-time like Bumper Brawl: frame() streams positions + which cells are lit; phones send stick vectors to input().
const { neighbors } = require('../lib/maze-walls');
module.exports = ({
  allDone,
  award,
  betRound,
  breathe,
  enter,
  late,
  say,
  shop: { flip, fx, has, until },
  shuffle,
  stick,
  who,
}) => {
  const exports = {};
  // All-or-nothing, with the center on a short leash behind the thumb: corridors need quick turns. (Much shorter than this
  // and sweeping the thumb around a circle reads as the direction it's moving, not where it's pointing.)
  const STICK = { travel: 36, full: true, tall: true, hint: say('Drag anywhere here to move') };
  const LEVELS = [
    { w: 15, h: 9, secs: 75 },
    { w: 19, h: 11, secs: 90 },
    { w: 23, h: 13, secs: 105 },
  ]; // one per round
  const SPEED = 4.6,
    R = 0.27,
    WALL = 0.07,
    SIGHT = 1.6,
    LOOPS = 0.3; // cells per second, cell units, share of dead ends opened up
  exports.name = 'Lights Out';
  exports.min = 1;
  exports.color = '#455a64';
  exports.icon = '<path d="M7 7h34v34H15"/><path d="M7 7v34M16 16h16v16H24M16 16v16"/>';
  exports.blurb = say('Find your way out of a dark maze');
  exports.rules = [
    { text: say('It’s dark. You only see what’s right around you'), pic: 'dark' },
    { text: say('But whatever anybody lights up stays lit'), pic: 'lamp' },
    { text: say('Find the green exit before time runs out!'), pic: 'exit' },
  ];
  exports.scoring = [{ n: '+200–1000', what: say('the faster, the more') }];
  exports.thumb = 'stick';
  // Nothing but the dark: see look.js
  exports.look = {
    page: ['#0d0920', '#05030c'],
    accent: '#3dff9a',
    round: 'chip',
    clock: 'bare',
    field: 'wide',
    phone: '#0d0920',
  };
  exports.shot = true;
  exports.brain = require('../lib/maze-bot');
  function join(m, a, b) {
    const lo = Math.min(a, b);
    m.open[lo] |= Math.abs(a - b) === 1 ? 1 : 2;
  }
  function beside(m, i) {
    const x = i % m.w,
      y = (i / m.w) | 0,
      o = [];
    if (x) o.push(i - 1);
    if (x < m.w - 1) o.push(i + 1);
    if (y) o.push(i - m.w);
    if (y < m.h - 1) o.push(i + m.w);
    return o;
  }
  function distances(m, from) {
    const d = Array(m.w * m.h).fill(-1),
      q = [from];
    d[from] = 0;
    for (let k = 0; k < q.length; k++)
      for (const n of neighbors(m, q[k]))
        if (d[n] < 0) {
          d[n] = d[q[k]] + 1;
          q.push(n);
        }
    return d;
  }
  function make(w, h, players) {
    const m = { w, h, open: Array(w * h).fill(0) },
      been = new Set([Math.floor(Math.random() * w * h)]),
      path = [...been];
    while (path.length) {
      const at = path[path.length - 1],
        n = shuffle(beside(m, at).filter(x => !been.has(x)))[0];
      if (n == null) {
        path.pop();
        continue;
      }
      join(m, at, n);
      been.add(n);
      path.push(n);
    }
    for (let i = 0; i < w * h; i++)
      if (neighbors(m, i).length === 1 && Math.random() < LOOPS) {
        const n = shuffle(beside(m, i).filter(x => !neighbors(m, i).includes(x)))[0];
        if (n != null) join(m, i, n);
      }
    m.exit = Math.floor(Math.random() * w * h);
    // Random starts, but all a similar walk from the exit so nobody gets a head start.
    const d = distances(m, m.exit),
      far = Math.max(...d),
      all = shuffle(d.map((_, i) => i).filter(i => i !== m.exit)),
      goal = far * (0.6 + Math.random() * 0.25);
    m.starts = all.sort((a, b) => Math.abs(d[a] - goal) - Math.abs(d[b] - goal)).slice(0, Math.max(players * 3, 12));
    m.starts = shuffle(m.starts).slice(0, players);
    m.far = m.starts.map(i => d[i]);
    return m;
  }
  exports._ = { make, distances, neighbors, steer, LEVELS, SPEED };
  const racers = c => c.players.filter(p => c.g.b[p.id]); // not the people who just jumped in, or had left before it began
  exports.start = c => {
    c.g.n = 0;
  };
  function light(g, b) {
    const m = g.m,
      cx = Math.floor(b.x),
      cy = Math.floor(b.y);
    for (let y = cy - 2; y <= cy + 2; y++)
      for (let x = cx - 2; x <= cx + 2; x++)
        if (x >= 0 && y >= 0 && x < m.w && y < m.h && Math.hypot(x + 0.5 - b.x, y + 0.5 - b.y) <= SIGHT)
          g.lit[y * m.w + x] = 1;
  }
  function round(c) {
    const g = c.g;
    if (g.n >= LEVELS.length) return c.finish();
    const L = LEVELS[g.n++];
    g.m = make(L.w, L.h, c.here.length);
    g.lit = Array(L.w * L.h).fill(0);
    g.t = 0;
    g.secs = L.secs;
    g.b = {};
    g.gain = {};
    c.here.forEach((p, i) => {
      const s = g.m.starts[i];
      g.b[p.id] = { x: (s % L.w) + 0.5, y: Math.floor(s / L.w) + 0.5, ix: 0, iy: 0, out: 0 };
      light(g, g.b[p.id]);
    });
    enter(c, 'ready', 4);
  }
  // Somebody who comes while it's on starts where somebody else did, as they'd have to watch for up to 105 seconds. They have less time left,
  // so they get fewer points.
  const WORTHWHILE = 25; // seconds
  exports.join = (c, p) => {
    const { g } = c;
    if (!g.m || g.b[p.id] || !(g.phase === 'ready' || (g.phase === 'run' && g.secs - g.t > WORTHWHILE))) return;
    const s = g.m.starts[Math.floor(Math.random() * g.m.starts.length)];
    g.b[p.id] = { x: (s % g.m.w) + 0.5, y: Math.floor(s / g.m.w) + 0.5, ix: 0, iy: 0, out: 0 };
    light(g, g.b[p.id]);
  };
  exports.input = (c, p, m) => {
    const b = c.g.b && c.g.b[p.id];
    if (!b || m.d) return;
    const v = stick(m);
    b.ix = v.x;
    b.iy = v.y;
  };
  // Turns a push into a direction down a corridor, so a sloppy diagonal is still full speed and corners don't need perfect
  // timing: go the way you're mostly pushing if it's open, otherwise the other way you're pushing, and drift to the middle.
  const TURN = 0.35, // how much sideways push counts as wanting to turn
    CENTERING = 6; // how briskly to line up, in cells per second for each cell off
  function steer(m, b, sign) {
    const x = b.ix * sign,
      y = b.iy * sign,
      push = Math.hypot(x, y);
    if (!push) return [0, 0];
    const cx = Math.floor(b.x),
      cy = Math.floor(b.y),
      open = neighbors(m, cy * m.w + cx),
      ways = [
        { on: x, dx: Math.sign(x), dy: 0 },
        { on: y, dx: 0, dy: Math.sign(y) },
      ].sort((a, c) => Math.abs(c.on) - Math.abs(a.on)),
      leadsOn = w => open.includes((cy + w.dy) * m.w + cx + w.dx),
      way = leadsOn(ways[0]) ? ways[0] : Math.abs(ways[1].on) > TURN && leadsOn(ways[1]) ? ways[1] : null;
    if (!way) return [x, y]; // into a wall, or nudging about in a dead end
    const line = off => Math.max(-1, Math.min(1, (off * CENTERING) / SPEED)) * push;
    return way.dx ? [way.dx * push, line(cy + 0.5 - b.y)] : [line(cx + 0.5 - b.x), way.dy * push];
  }
  function move(m, b, dt, k) {
    // k: speed, negative when sabotaged
    const [vx, vy] = steer(m, b, Math.sign(k));
    b.x += vx * SPEED * Math.abs(k) * dt;
    b.y += vy * SPEED * Math.abs(k) * dt;
    const cx = Math.max(0, Math.min(m.w - 1, Math.floor(b.cx))),
      cy = Math.max(0, Math.min(m.h - 1, Math.floor(b.cy))),
      i = cy * m.w + cx,
      pad = R + WALL;
    if (!(cx < m.w - 1 && m.open[i] & 1)) b.x = Math.min(b.x, cx + 1 - pad);
    if (!(cx && m.open[i - 1] & 1)) b.x = Math.max(b.x, cx + pad);
    if (!(cy < m.h - 1 && m.open[i] & 2)) b.y = Math.min(b.y, cy + 1 - pad);
    if (!(cy && m.open[i - m.w] & 2)) b.y = Math.max(b.y, cy + pad);
    for (const px of [cx, cx + 1])
      for (const py of [cy, cy + 1]) {
        const dx = b.x - px,
          dy = b.y - py,
          d = Math.hypot(dx, dy);
        if (d < pad && d > 0) {
          b.x = px + (dx / d) * pad;
          b.y = py + (dy / d) * pad;
        }
      } // slide around corners
  }
  exports.frame = (c, dt) => {
    const g = c.g;
    if (g.phase !== 'ready' && g.phase !== 'run') return null;
    let h = 0;
    if (g.phase === 'run')
      for (; dt > 0.0005; dt -= 1 / 60) {
        const s = Math.min(dt, 1 / 60);
        g.t += s;
        for (const p of c.players) {
          const b = g.b[p.id];
          if (!b || b.out) continue;
          b.cx = b.x;
          b.cy = b.y;
          move(g.m, b, s, (has(c, 'boots', p.id) ? 1.25 : 1) * (until(c, 'flip', p.id) ? -1 : 1));
          light(g, b);
          if (Math.floor(b.y) * g.m.w + Math.floor(b.x) === g.m.exit && g.t <= g.secs) {
            b.out = g.t;
            h = 3;
            const n = Math.max(10, Math.round((200 + 800 * (1 - g.t / g.secs)) / 10) * 10);
            award(c, g.gain, p.id, n);
          }
        }
      }
    let lit = '';
    for (let i = 0; i < g.lit.length; i += 4)
      lit += (g.lit[i] | ((g.lit[i + 1] || 0) << 1) | ((g.lit[i + 2] || 0) << 2) | ((g.lit[i + 3] || 0) << 3)).toString(
        16
      );
    return {
      h,
      lit,
      b: c.players
        .filter(p => g.b[p.id])
        .map(p => {
          const b = g.b[p.id];
          return [p.id, Math.round(b.x * 100), Math.round(b.y * 100), b.out ? 1 : 0];
        }),
    };
  };
  exports.action = () => {};
  exports.tick = c => {
    const g = c.g;
    if (g.phase === 'intro') {
      if (late(c)) round(c);
    } else if (g.phase === 'ready') {
      if (late(c)) enter(c, 'run', g.secs);
    } else if (g.phase === 'run') {
      if (late(c) || allDone(c, p => g.b[p.id].out || !c.isOn(p), { list: racers(c), grace: 15 }))
        breathe(c, 'reveal', 8, c.g.n >= LEVELS.length);
    } else if (g.phase === 'reveal' && late(c)) round(c);
  };
  exports.round = c => betRound(c.g.n, LEVELS.length, c.g.phase === 'reveal', false);
  exports.tv = c => {
    const g = c.g,
      k = say('Maze {n} of {total}', { n: g.n, total: LEVELS.length });
    if (g.phase === 'reveal') {
      const order = racers(c).sort((a, b) => (g.b[a.id].out || 999) - (g.b[b.id].out || 999)),
        first = order.length && g.b[order[0].id].out ? order[0].name : null;
      return {
        kicker: k,
        title: first ? say('{name} got out first!', { name: first }) : say('Nobody made it out!'),
        rows: order.map(p => ({
          ...who(p),
          score: g.b[p.id].out ? g.b[p.id].out.toFixed(1) + 's  +' + g.gain[p.id] : say('still in there'),
        })),
      };
    }
    return {
      kicker: k,
      arena: true,
      count: g.phase === 'ready',
      maze: { w: g.m.w, h: g.m.h, open: g.m.open.join(''), exit: g.m.exit },
      who: c.players.map(p => ({ id: p.id, ...who(p) })),
    };
  };
  exports.phone = (c, p) => {
    const g = c.g,
      b = g.b[p.id],
      more = g.n < LEVELS.length;
    if (g.phase === 'reveal' && (b || more))
      return {
        title: !b ? say('You’re in!') : g.gain[p.id] ? '+' + g.gain[p.id] : say('Lost in the dark!'),
        note: more ? say('A bigger maze is coming up') : say('Look at the TV!'),
      };
    if (!b)
      return {
        title: say('You’re in!'),
        note: more ? say('You start next maze.') : say('This is the last maze, so enjoy the show.'),
      };
    return b.out
      ? { title: say('You’re out! +{points}', { points: g.gain[p.id] }), note: say('Feel free to shout directions.') }
      : { stick: { color: p.color, ...STICK } };
  };

  // ---- the shop
  exports.sells = [
    {
      id: 'boots',
      icon: '👟',
      label: say('Speed boots'),
      did: names => say('{name} bought speed boots!', names),
      ok: (c, t) => ['ready', 'run'].includes(c.g.phase) && c.g.b[t.id] && !c.g.b[t.id].out,
      use: (c, t) => {
        fx(c.g, 'boots')[t.id] = 1;
      },
    },
    { ...flip, ok: (c, t) => c.g.phase === 'run' && c.g.b[t.id] && !c.g.b[t.id].out },
  ];
  return exports;
};
