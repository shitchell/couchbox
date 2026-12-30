// Snakes on one shared grid. The server moves everyone a cell at a time and sends each move once; the TV glides between
// them. Crashing isn't the end: you're back in a few seconds, and what's left of you is food.
module.exports = ({
  award,
  betRound,
  breathe,
  chips,
  enter,
  late,
  namesOf,
  note,
  say,
  scoreboard,
  setup,
  shop: { flip, fx, soon, until },
  who,
}) => {
  const exports = {};
  const W = 40,
    H = 22,
    ROUNDS = 2,
    SECS = 75,
    START = 4, // cells long
    GROW = 2, // cells per bite
    BACK = 3, // seconds out after a crash
    SAFE = 2, // seconds after appearing when nothing can hurt you
    GOLD_EVERY = 12, // seconds
    GOLD_LASTS = 8,
    POINTS = { food: 50, gold: 200, crash: 250, longest: 500 };
  const SPEEDS = {
      chill: { label: say('Chill'), ms: 180 },
      normal: { label: say('Normal'), ms: 125 },
      fast: { label: say('Fast'), ms: 85 },
    },
    EDGES = { wrap: { label: say('Wrap around') }, walls: { label: say('Walls') } },
    before = setup('snake', {
      speed: { type: 'choice', values: SPEEDS, default: 'normal' },
      edges: { type: 'choice', values: EDGES, default: 'wrap' },
    });
  exports.options = before.options;
  exports.name = 'Snake Pit';
  exports.min = 1;
  exports.color = '#4d8b31';
  exports.icon = '<path d="M8 40h24a7 7 0 0 0 0-14H16a7 7 0 0 1 0-14h18"/><circle cx="37" cy="12" r="4"/>';
  exports.blurb = say('Eat, grow, and cut each other off');
  exports.rules = [
    { text: say('Eat to grow'), pic: 'apple' },
    { text: say('Don’t run into anybody. You’d be out for 3 seconds'), pic: 'crash' },
    { text: say('Out on one side, back in on the other'), pic: 'wrap', when: o => o.edges === 'wrap' },
    { text: say('Stay away from the walls, too'), pic: 'wall', when: o => o.edges === 'walls' },
  ];
  exports.scoring = [
    { n: '+50', what: say('a bite') },
    { n: '+200', what: say('gold') },
    { n: '+250', what: say('they crash into you') },
    { n: '+500', what: say('the longest snake') },
  ];
  exports.thumb = 'swipe';
  // An old arcade: see look.js
  exports.look = {
    page: ['#173d14', '#061405'],
    pattern: 'dots',
    accent: '#b6ff5c',
    font: 'typed',
    round: 'chip',
    clock: 'chip',
    field: 'wide',
    players: 'sides',
    phone: '#0f2e0d',
  };
  exports.shot = true;
  exports.brain = require('../lib/snake-bot');
  exports.start = c => {
    c.g.n = 0;
    before.open(c);
  };
  const cell = (x, y) => y * W + x,
    at = i => [i % W, Math.floor(i / W)],
    wrap = (v, n) => (v + n) % n;
  // The next cell that way, or null for a wall.
  function ahead(g, i, [dx, dy]) {
    const [x, y] = at(i);
    if (g.opt.edges === 'wrap') return cell(wrap(x + dx, W), wrap(y + dy, H));
    return x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H ? null : cell(x + dx, y + dy);
  }
  const snakes = c => c.players.filter(p => c.g.s[p.id]).map(p => ({ p, s: c.g.s[p.id] })),
    alive = c => snakes(c).filter(({ s }) => s.body.length);
  const random = n => Math.floor(Math.random() * n);

  // A clear spot with room to run, as far from the other heads as a few tries can find.
  function appear(c, p) {
    const g = c.g,
      taken = new Set(alive(c).flatMap(({ s }) => s.body)),
      heads = alive(c).map(({ s }) => at(s.body[0]));
    let best = null;
    for (let i = 0; i < 60; i++) {
      const dir = [
          [1, 0],
          [-1, 0],
        ][random(2)],
        x = 9 + random(W - 18),
        y = 2 + random(H - 4),
        body = Array.from({ length: START }, (_, k) => cell(x - dir[0] * k, y)),
        path = Array.from({ length: 6 }, (_, k) => cell(x + dir[0] * k, y));
      if ([...body, ...path].some(i => taken.has(i))) continue;
      const room = Math.min(W, ...heads.map(([hx, hy]) => Math.abs(hx - x) + Math.abs(hy - y)));
      if (!best || room > best.room) best = { room, body, dir };
    }
    if (!best) return; // packed: try again next move
    g.s[p.id] = { body: best.body, dir: best.dir, turns: [], grow: 0, safe: g.t + SAFE, back: 0 };
  }
  function drop(g, kind, spot) {
    const full = new Set([...g.food.map(f => f.i), ...Object.values(g.s).flatMap(s => s.body)]);
    let i = spot;
    for (let k = 0; i == null && k < 200; k++) {
      const r = random(W * H);
      if (!full.has(r)) i = r;
    }
    if (i != null && !g.food.some(f => f.i === i))
      g.food.push({ i, kind, till: kind === 'gold' ? g.t + GOLD_LASTS : 0 });
  }
  function round(c) {
    const g = c.g;
    if (g.n >= ROUNDS) return c.finish();
    g.n++;
    Object.assign(g, { t: 0, since: 0, moves: 0, s: {}, food: [], gain: {}, gold: GOLD_EVERY, best: null });
    for (const p of c.here) appear(c, p);
    while (g.food.length < c.here.length + 3) drop(g, 'food');
    enter(c, 'ready', 3);
  }
  exports.join = (c, p) => {
    if (c.g.s) appear(c, p);
  };
  exports.leave = (c, p) => {
    const s = c.g.s && c.g.s[p.id];
    if (s && s.body.length) die(c, p, s);
  };
  // m: {x, y} with one of them 1 or -1. Two turns can wait their turn, so a quick double swipe makes a U-turn.
  exports.input = (c, p, m) => {
    // During the countdown only the latest swipe counts.
    if (c.g.phase === 'ready' && c.g.s[p.id]) c.g.s[p.id].turns = [];
    const s = c.g.s && c.g.s[p.id],
      dir = [Math.sign(m.x) || 0, Math.sign(m.y) || 0];
    if (!s || Math.abs(dir[0]) + Math.abs(dir[1]) !== 1 || s.turns.length >= 2) return;
    const flipped = until(c, 'flip', p.id) ? -1 : 1,
      last = s.turns.at(-1) || s.dir,
      turn = dir.map(v => v * flipped + 0);
    if (turn[0] * last[0] + turn[1] * last[1] === 0) s.turns.push(turn); // not straight on, and not back on yourself
  };
  function die(c, p, s) {
    s.body.filter((_, k) => k % 2 === 0).forEach(i => drop(c.g, 'food', i));
    Object.assign(s, { body: [], turns: [], back: c.g.t + BACK });
  }
  function move(c) {
    const g = c.g,
      all = alive(c),
      solid = ({ p, s }) => g.t >= s.safe && !until(c, 'ghost', p.id),
      crashed = [];
    let sound = 0;
    for (const { p, s } of all) {
      s.dir = s.turns.shift() || s.dir;
      const next = ahead(g, s.body[0], s.dir);
      if (next === null) {
        crashed.push({ p, s, by: null });
        continue;
      }
      s.body.unshift(next);
      const bite = g.food.findIndex(f => f.i === next);
      if (bite >= 0) {
        const [{ kind }] = g.food.splice(bite, 1);
        award(c, g.gain, p.id, POINTS[kind]);
        s.grow += kind === 'gold' ? GROW * 3 : GROW;
        sound = 5;
      }
      if (s.grow) s.grow--;
      else s.body.pop();
    }
    // Everybody has moved: whose head is inside somebody?
    for (const me of all) {
      if (!solid(me) || crashed.some(x => x.p === me.p)) continue;
      const head = me.s.body[0],
        into = all.find(o => (o === me ? o.s.body.indexOf(head, 1) > 0 : solid(o) && o.s.body.includes(head)));
      if (into) crashed.push({ ...me, by: into === me || into.s.body[0] === head ? null : into.p }); // head-on: nobody's fault
    }
    for (const { p, s, by } of crashed) {
      die(c, p, s);
      sound = 2;
      if (!by) continue;
      award(c, g.gain, by.id, POINTS.crash);
      note(c, 'ko', by.id, p.id);
    }
    // Keep the pit stocked.
    g.food = g.food.filter(f => !f.till || f.till > g.t);
    while (g.food.filter(f => f.kind === 'food').length < c.here.length + 3) {
      const before = g.food.length;
      drop(g, 'food');
      if (g.food.length === before) break;
    }
    if (g.t >= g.gold) {
      g.gold += GOLD_EVERY;
      drop(g, 'gold');
    }
    for (const p of c.here) {
      const s = g.s[p.id];
      if (!s || (!s.body.length && g.t >= s.back)) appear(c, p);
    }
    g.moves++;
    return sound;
  }
  const pack = cells => cells.map(i => i.toString(36).padStart(2, '0')).join('');
  exports.frame = (c, dt) => {
    const g = c.g,
      ms = SPEEDS[g.opt.speed].ms;
    if (g.phase !== 'ready' && g.phase !== 'play') return null;
    let sound = 0,
      moved = g.phase === 'ready';
    if (g.phase === 'play') {
      g.t += dt;
      g.since += dt * 1000;
      while (g.since >= ms) {
        g.since -= ms;
        sound = Math.max(sound, move(c));
        moved = true;
      }
    }
    if (!moved) return null; // the TV is still gliding through the last one
    return {
      h: sound,
      ms: g.phase === 'ready' ? 0 : ms,
      n: g.moves,
      food: pack(g.food.map(f => f.i)),
      gold: g.food.filter(f => f.kind === 'gold').map(f => f.i),
      s: alive(c).map(({ p, s }) => [p.id, pack(s.body), g.t < s.safe || until(c, 'ghost', p.id) ? 1 : 0]),
    };
  };
  exports.action = (c, p, a) => {
    if (c.g.phase === 'setup') return before.action(c, p, a);
  };
  exports.tick = c => {
    const g = c.g;
    if (g.phase === 'setup') {
      before.tick(c);
    } else if (g.phase === 'intro' || g.phase === 'reveal') {
      if (late(c)) round(c);
    } else if (g.phase === 'ready') {
      if (late(c)) enter(c, 'play', SECS);
    } else if (g.phase === 'play' && late(c)) {
      const size = Math.max(0, ...alive(c).map(({ s }) => s.body.length)),
        longest = alive(c).filter(({ s }) => s.body.length === size);
      for (const { p } of longest) award(c, g.gain, p.id, POINTS.longest);
      g.best = { size, ids: longest.map(({ p }) => p.id) };
      breathe(c, 'reveal', 7, c.g.n >= ROUNDS);
    }
  };
  const described = opt => say.join('  ·  ', SPEEDS[opt.speed].label, EDGES[opt.edges].label);
  exports.round = c => betRound(c.g.n, ROUNDS, c.g.phase === 'reveal', false);
  exports.tv = c => {
    const g = c.g,
      kicker = say('Round {n} of {total}', { n: g.n, total: ROUNDS });
    if (g.phase === 'setup')
      return {
        kicker: exports.name,
        title: described(g.opt),
        note: setup.choosing(c),
      };
    if (g.phase === 'reveal') {
      const names = namesOf(g.best.ids.map(c.byId));
      return {
        ...scoreboard(c, kicker),
        title: g.best.ids.length ? say('{names}, at {size} long!', { names, size: g.best.size }) : say('An empty pit!'),
      };
    }
    return {
      kicker,
      arena: true,
      count: g.phase === 'ready',
      snake: { w: W, h: H, walls: g.opt.edges === 'walls' },
      who: c.players.map(p => ({ id: p.id, ...who(p) })),
      chips: chips(c, c.players, p => g.s[p.id] && g.s[p.id].body.length).map((chip, i) => ({
        ...chip,
        points: c.players[i].score,
      })),
    };
  };
  exports.phone = (c, p) => {
    const g = c.g,
      s = g.s && g.s[p.id];
    if (g.phase === 'setup')
      return c.lead !== p
        ? { title: exports.name, note: say('The host is choosing the speed and the edges') }
        : {
            title: say('How should it play?'),
            picks: before.picks(c),
            note: say('Wrap around: leave on the right, come back on the left.'),
            buttons: [setup.go()],
          };
    if (g.phase === 'reveal')
      return {
        title: g.gain[p.id] ? '+' + g.gain[p.id] : say('No points this round'),
        note: g.n < ROUNDS ? say('One more round!') : '',
      };
    if (s && !s.body.length) return { title: say('Crunch!'), note: say('You’ll be back in a moment.') };
    return { swipe: { color: p.color } };
  };
  exports._ = { W, H, move, cell, SPEEDS };

  // ---- the shop
  exports.sells = [
    {
      id: 'ghost',
      icon: '👻',
      label: say('Ghost mode'),
      did: names => say('{name} turned into a ghost!', names),
      ok: (c, t) => c.g.phase === 'play' && !!c.g.s[t.id] && c.g.s[t.id].body.length > 0,
      use: (c, t) => {
        fx(c.g, 'ghost')[t.id] = soon(c);
      },
    },
    { ...flip, ok: (c, t) => c.g.phase === 'play' && !!c.g.s[t.id] && c.g.s[t.id].body.length > 0 },
  ];
  return exports;
};
