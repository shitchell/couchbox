// What Jeepney Crew looks like on the TV while it drives: a field (games/arena.js) with the jeepney, whoever is in it, and what goes by.
const { ART } = require('./jeepney-art'),
  {
    JEEP,
    ALL,
    FEET,
    SEATS,
    RIDES,
    ROAD,
    SHAKE,
    HOP,
    FALL,
    FLY,
    BACK,
    STUCK,
    DRIVE,
    BAR,
    WISH,
    HURRY,
    BEHIND,
    RED,
    YELLOW,
    GREEN,
    half,
  } = require('./jeepney-look');
module.exports = ({ arena, any, say }, { THINGS, here, time, wishOf }) => {
  // ---- what moves on the TV
  // What everybody has to do now, in large letters: drawn by ../public/tv-jeepney.js, in the TV's language
  const SHOUT = { picture: 'jeepneyShout', r: 170 },
    RIDE_IN = 0.8, // seconds to get on
    NAMES = 165; // how wide a name may be: they sit 172 apart
  const field = arena({
    back: 'page',
    r: 44,
    names: NAMES,
    kinds: {
      road: { svg: ART.road, r: half(400), under: true, walls: 'wrap' }, // or it would be gone outside
      cloud: { picture: 'cloud', r: 70, under: true },
      bunting: { svg: ART.bunting, r: half(500), under: true },
      palm: { svg: ART.palm, r: 165, under: true },
      hut: { svg: ART.hut, r: 165, under: true },
      pine: { svg: ART.pine, r: 165, under: true },
      rockSide: { picture: 'rock', r: 120, under: true },
      house: { svg: ART.house, r: 165, under: true },
      church: { svg: ART.church, r: 185, under: true },
      feet: { svg: ART.feet, r: 50 },
      ...JEEP,
      rain: { svg: ART.rain, r: half(420), secs: 1.5 },
      mud: { svg: ART.mud, r: 120 },
      asleep: { svg: ART.asleep, r: 150 },
      sayhush: { ...SHOUT, word: say('SHHH!'), color: '#5a4fcf' },
      saypush: { ...SHOUT, word: say('PUSH!'), color: '#b4501e' },
      saylechon: { ...SHOUT, word: say('PASS IT!'), color: '#c2263f' },
      saybump: { ...SHOUT, word: say('HOLD ON!'), color: '#14808a' },
      passenger: { svg: ART.passenger, r: 64 },
      crow: { ...SHOUT, r: 105, word: say('COCKADOODLE!'), color: '#c8481f', secs: 1.3 },
      todo: { shape: 'box', color: '#4b4660', r: 22 },
      ready: { shape: 'box', color: GREEN, r: 22 },
      bubble: { shape: 'ball', color: '#ffffff', r: 46 },
      lechon: { svg: ART.lechon, r: 58 },
      ...Object.fromEntries(THINGS.map(x => [x.id, { ...x.look, r: 42 }])),
    },
    place(c) {
      const taken = field.people(c).map(b => b.seat),
        seat =
          Math.max(
            0,
            [...SEATS, null].findIndex((_, i) => !taken.includes(i))
          ) % SEATS.length;
      return { ...SEATS[seat], seat };
    },
    step(c, dt) {
      const { g } = c,
        now = time(c),
        e = g.event,
        { side, over: above, rain, fireworks } = here(c),
        onFoot = g.lost >= ALL,
        stopped = e && (e.kind === 'hush' || e.kind === 'push'),
        fast = stopped ? 0 : (DRIVE.slow + DRIVE.more * g.n) * (onFoot ? DRIVE.onFoot : 1),
        sunk = e && e.kind === 'push' ? STUCK * (1 - (e.far || 0)) : 0,
        rattle = i =>
          (stopped
            ? 0
            : Math.sin(g.t * SHAKE.fast + i) * SHAKE.far * (1 + g.lost / ALL) * (e && e.kind === 'bump' ? 4 : 1)) +
          sunk;
      g.driven += fast * dt;
      if (!stopped && field.every(c, 'side', 1.6)) field.add(c, any(side), { x: 1755, y: 505, drift: 1 });
      if (!stopped && field.every(c, 'above', 4))
        field.add(c, above, { x: 1755, y: 60 + Math.random() * 90, drift: above === 'cloud' ? 0.3 : 0.8 });
      if (rain && field.every(c, 'rain', 0.22))
        field.add(c, 'rain', { x: Math.random() * 1600, y: -100, vx: 0, vy: 900 });
      if (fireworks && field.every(c, 'fire', 1.3))
        field.burst(
          c,
          { x: Math.random() * 1600, y: 60 + Math.random() * 150 },
          any([RED, YELLOW, GREEN, '#6fc3ff']),
          26
        );
      const things = field.things(c),
        feet = things.filter(o => o.kind === 'feet'),
        full = field.people(c).map(b => SEATS[b.seat]),
        ride = RIDES.find(at => !full.includes(at)) || RIDES[0],
        hop = o => Math.max(0, Math.sin(Math.max(0, ((g.hops[o] || 0) - g.t) / HOP.secs) * Math.PI)) * HOP.high;
      if (onFoot && !feet.length) FEET.forEach((x, nr) => field.add(c, 'feet', { x, y: 730, nr }));
      if (!onFoot) feet.forEach(o => (o.gone = true));
      for (const o of things) {
        const home = JEEP[o.kind];
        if (o.flies !== undefined) {
          o.vy += FLY.pull * dt;
          if (g.t - o.flies > FLY.secs) o.gone = true;
        } else if (o.wish) {
          const b = g.b[o.wish];
          if (!b || wishOf(c, b) !== o.what) o.gone = true;
          else Object.assign(o, { x: b.x, y: b.y - WISH });
        } else if (e && o.event && o.nr !== undefined) o.kind = e.far * BAR.boxes >= o.nr + 1 ? 'ready' : 'todo';
        else if (o.kind === 'road') {
          const all = ROAD.wide * ROAD.tiles; // each one that's left behind comes back in front
          o.x = ((((o.nr * ROAD.wide - g.driven) % all) + all) % all) - ROAD.wide / 2;
        } else if (o.drift) o.vx = -fast * o.drift;
        else if (o.kind === 'feet') o.y = 730 + (stopped ? 0 : Math.abs(Math.sin(g.t * 9 + o.nr)) * -30);
        else if (o.loose) {
          o.vy += FALL.pull * dt;
          o.x -= FALL.back * dt; // by hand: what has a vx to the left is drawn mirrored, and a sign has letters
        } else if (o.kind === 'passenger') {
          const far = Math.min(1, (g.t - o.born) / RIDE_IN); // gets on from behind
          o.x = -60 + (ride.x + 60) * far;
          o.y = ride.y - 14 + rattle(1) - hop('passenger');
        } else if (o.kind === 'crow') {
          o.x = Math.max(150, ride.x);
          o.y = ride.y - 172;
        } else if (home) {
          const up = (g.hops[o.kind] || 0) - g.t, // seconds left of its jump
            above = Math.max(0, (o.lands || 0) - g.t) / BACK.secs;
          o.y = home.y + rattle(0) - above * BACK.high - (up > 0 ? Math.sin((up / HOP.secs) * Math.PI) * HOP.high : 0);
        }
      }
      for (const b of field.people(c)) {
        const ask = !e && g.asks[b.id],
          hurry = ask && (ask.due - now) / (ask.due - ask.from) < HURRY,
          behind = g.hang[b.id] > g.t,
          seat = behind ? BEHIND : SEATS[b.seat],
          wish = wishOf(c, b);
        b.x = seat.x + (hurry ? Math.sin(g.t * 45 + b.seat) * 7 : 0);
        b.y = seat.y + (behind ? Math.sin(g.t * 14) * 14 : rattle(b.seat));
        b.ring = hurry ? RED : null;
        b.faint = g.out[b.id] > now;
        if (wish && !things.some(o => o.wish === b.id && o.what === wish))
          for (const kind of wish === 'lechon' ? ['lechon'] : ['bubble', wish])
            field.add(c, kind, { x: b.x, y: b.y - WISH, wish: b.id, what: wish, size: kind === 'bubble' ? 1 : 0.8 });
      }
    },
  });
  return field;
};
