// Snakes on one shared grid. The server moves each of them a cell at a time, when its own time has come, and sends each move once; the TV
// glides between them. Everybody goes at the same speed and in step, except for who's in a slipstream: right beside a body. Crashing isn't the end: you're back in a few seconds, and what's left of you is food.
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
  // feel: tweak these live
  const SLIP = 25, // % faster in a slipstream. In options.json as snake.slipstream, 0 is off
    BUILD = 3, // moves until it's that much, and until it's gone again
    TELL = 2; // that far into it, the phone buzzes: not for each body you just pass
  const SPEEDS = {
      chill: { label: say('Chill'), ms: 180 },
      normal: { label: say('Normal'), ms: 125 },
      fast: { label: say('Fast'), ms: 85 },
    },
    EDGES = { wrap: { label: say('Wrap around') }, walls: { label: say('Walls') } },
    before = setup('snake', {
      speed: { type: 'choice', values: SPEEDS, default: 'normal' },
      edges: { type: 'choice', values: EDGES, default: 'wrap' },
      // Only for whoever runs the server, unless options.json says otherwise
      slipstream: {
        type: 'number',
        label: say('Faster beside a body'),
        min: 0,
        max: 60,
        unit: n => say('{n}%', { n }),
        default: SLIP,
        show: false,
      },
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
    {
      text: say('Right beside a snake’s body you go faster. Your own counts, too'),
      pic: 'beside',
      when: o => o.slipstream > 0,
    },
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

  // How long a move takes, in ms: everybody's, and that of somebody in a slipstream.
  const pace = g => SPEEDS[g.opt.speed].ms,
    paceOf = (g, s) => pace(g) / (1 + ((g.opt.slipstream || 0) / 100) * ((s.ride || 0) / BUILD));
  // Who can crash and be crashed into. Without that danger there's no slipstream either.
  const solid = (c, { p, s }) => c.g.t >= s.safe && !until(c, 'ghost', p.id);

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
    // wait: ms until the next move, together with whoever isn't in a slipstream. n: moves made. came: when the head got to where it is
    const s = { body: best.body, dir: best.dir, turns: [], grow: 0, safe: g.t + SAFE, back: 0 };
    g.s[p.id] = Object.assign(s, { wait: g.wait, n: 0, came: g.t, ride: 0, side: 0, rides: 0 });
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
    Object.assign(g, { t: 0, wait: pace(g), moves: 0, s: {}, food: [], gain: {}, gold: GOLD_EVERY, best: null });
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
  // Is my head inside o? With their own times, two snakes hardly ever move at the same moment, so what used to be "at once" is now "about
  // at once", and it has to come to the same as when everybody moves together. Returns { by: who gets the points, or null }.
  function ranInto(g, me, o) {
    const k = o.s.body.indexOf(me.s.body[0], o === me ? 1 : 0);
    if (k < 0) return null;
    if (o === me) return { by: null };
    const facing = me.s.dir[0] * o.s.dir[0] + me.s.dir[1] * o.s.dir[1] < 0;
    // The end of a tail that's gone before my head is really there
    if (k && k === o.s.body.length - 1 && !o.s.grow && o.s.wait < paceOf(g, me.s) - 1) return null;
    if (k > 1 || (k && !facing)) return { by: o.p };
    // Head-on is nobody's fault: from opposite sides, or into the same cell within half a move. Otherwise it's whoever came later.
    const later = (me.s.came - o.s.came) * 1000,
      half = pace(g) / 2;
    if (facing || Math.abs(later) < half) return { by: null };
    return later < 0 ? null : { by: o.p };
  }
  // On which sides of my head is a body? 1: left, 2: right. Not a head, so of two side by side the one behind catches up.
  function beside(c, me, all) {
    const [dx, dy] = me.s.dir;
    if (!solid(c, me)) return 0;
    return [
      [dy, -dx],
      [-dy, dx],
    ].reduce((sides, way, i) => {
      const there = ahead(c.g, me.s.body[0], way);
      return all.some(o => solid(c, o) && o.s.body.indexOf(there, 1) > 0) ? sides + i + 1 : sides;
    }, 0);
  }
  // It builds up and fades one step a move, so that a gap or a corner isn't a jolt.
  function drift(s, sides) {
    s.ride = Math.max(0, Math.min(BUILD, (s.ride || 0) + (sides ? 1 : -1)));
    if (sides || !s.ride) s.side = sides;
    if (!s.ride) s.told = false;
    if (s.ride < TELL || s.told) return;
    s.told = true;
    s.rides = (s.rides || 0) + 1;
  }
  // movers: whose time has come. Without it: everybody.
  function move(c, movers = alive(c)) {
    const g = c.g,
      all = alive(c),
      crashed = [];
    let sound = 0;
    for (const { p, s } of movers) {
      s.dir = s.turns.shift() || s.dir;
      const next = ahead(g, s.body[0], s.dir);
      if (next === null) {
        crashed.push({ p, s, by: null });
        continue;
      }
      s.body.unshift(next);
      s.came = g.t;
      s.n = (s.n || 0) + 1;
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
    // They have moved: whose head is inside somebody?
    for (const me of all) {
      if (!solid(c, me) || crashed.some(x => x.p === me.p)) continue;
      for (const o of all) {
        const hit = (o === me || solid(c, o)) && ranInto(g, me, o);
        if (!hit) continue;
        crashed.push({ ...me, by: hit.by });
        break;
      }
    }
    for (const { p, s, by } of crashed) {
      die(c, p, s);
      sound = 2;
      if (!by) continue;
      award(c, g.gain, by.id, POINTS.crash);
      note(c, 'ko', by.id, p.id);
    }
    if (g.opt.slipstream) {
      const left = alive(c);
      for (const me of movers) if (me.s.body.length) drift(me.s, beside(c, me, left));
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
    return sound;
  }
  const pack = cells => cells.map(i => i.toString(36).padStart(2, '0')).join('');
  // The next of all moves that are due within left ms: time goes on until then. Returns how much is left after it, or null if there's none.
  // g.wait is everybody's beat. It also brings back who crashed when nobody is there to move.
  const NOW = 0.01; // ms: rounding
  function next(c, left, heard) {
    const g = c.g,
      all = alive(c),
      wait = Math.min(g.wait, ...all.map(({ s }) => s.wait)),
      step = Math.max(0, Math.min(wait, left));
    g.t += step / 1000;
    g.wait -= step;
    for (const { s } of all) s.wait -= step;
    if (wait > left) return null;
    const movers = all.filter(({ s }) => s.wait < NOW);
    if (g.wait < NOW) {
      g.wait += pace(g);
      g.moves++;
    }
    heard(move(c, movers));
    for (const { s } of movers) s.wait += paceOf(g, s);
    return left - step;
  }
  exports.frame = (c, dt) => {
    const g = c.g;
    if (g.phase !== 'ready' && g.phase !== 'play') return null;
    let sound = 0,
      moved = g.phase === 'ready';
    if (g.phase === 'play') {
      // A game that was saved before snakes had their own time
      g.wait ??= pace(g) - (g.since || 0);
      for (const { s } of alive(c)) s.wait ??= g.wait;
      const heard = h => {
        sound = Math.max(sound, h);
        moved = true;
      };
      for (let left = dt * 1000; left !== null;) left = next(c, left, heard);
    }
    if (!moved) return null; // the TV is still gliding through the last one
    return {
      h: sound,
      food: pack(g.food.map(f => f.i)),
      gold: g.food.filter(f => f.kind === 'gold').map(f => f.i),
      // who, where, can't be hurt, moves made, ms for this one, how much of a slipstream (0 to 1), on which side (1: left, 2: right, 3: both)
      s: alive(c).map(me => {
        const { p, s } = me,
          ride = s.ride || 0;
        return [
          p.id,
          pack(s.body),
          solid(c, me) ? 0 : 1,
          s.n || 0,
          Math.round(paceOf(g, s)),
          +(ride / BUILD).toFixed(2),
          s.side || 0,
        ];
      }),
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
      snake: { w: W, h: H, walls: g.opt.edges === 'walls', slip: g.opt.slipstream > 0 },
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
    return { swipe: { color: p.color }, buzz: (s && s.rides) || undefined };
  };
  exports._ = { W, H, move, cell, SPEEDS, SLIP, BUILD };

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
