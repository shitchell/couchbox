module.exports = ({
  allDone,
  betRound,
  breathe,
  chips,
  enter,
  items: { mark, oldest, rotate, unasked },
  late,
  pastGrace,
  say,
  scoreboard,
  setup,
  units: { distance, radius },
  waiting,
  who,
}) => {
  const exports = {};
  const ROUNDS = 8,
    PLAN = ['street', 'place', 'photo', 'street', 'photo', 'place', 'photo', 'street'];
  exports.name = 'Pin Drop';
  exports.min = 1;
  exports.color = '#14a44d';
  exports.icon = '<path d="M24 44C13 30 10 25 10 18a14 14 0 0 1 28 0c0 7-3 12-14 26z"/><circle cx="24" cy="18" r="5"/>';
  exports.blurb = say('How well do you know this town?');
  exports.rules = [
    { text: say('We name a place in town, or show a photo'), pic: 'place' },
    { text: say('Drop a pin where you think it is, and lock it in'), pic: 'pin' },
    { text: say('The closer, the better. Too far is worth nothing!'), pic: 'target' },
  ];
  exports.scoring = [{ n: '+1000', what: say('at most') }];
  exports.thumb = 'map';
  exports.shot = true;
  exports.brain = require('../lib/pin-bot');
  // For tests, and bots that play anything
  exports.answers = {
    map({ n }, { act, next }) {
      const i = next();
      act({ n, pin: [((i * 777) % 8000) - 4000, ((i * 1333) % 8000) - 4000] });
    },
    locate: null, // where in the world: tests say TOWN
  };
  const FOOD = ['restaurant', 'cafe', 'ice cream shop'],
    FUN = [
      'park',
      'golf course',
      'stadium',
      'museum',
      'theater',
      'movie theater',
      'zoo',
      'water park',
      'nature reserve',
      'sports center',
      'attraction',
      'gallery',
    ];
  // What a street or place is, under its name on the TV: every kind in geo/map.js. The words on the left are kept with the maps.
  const KINDS = {
    street: say('(street)'),
    university: say('(university)'),
    college: say('(college)'),
    school: say('(school)'),
    library: say('(library)'),
    hospital: say('(hospital)'),
    'city hall': say('(city hall)'),
    'barangay hall': say('(barangay hall)'),
    'movie theater': say('(movie theater)'),
    theater: say('(theater)'),
    'police station': say('(police station)'),
    'fire station': say('(fire station)'),
    'post office': say('(post office)'),
    restaurant: say('(restaurant)'),
    cafe: say('(cafe)'),
    'ice cream shop': say('(ice cream shop)'),
    courthouse: say('(courthouse)'),
    park: say('(park)'),
    stadium: say('(stadium)'),
    'golf course': say('(golf course)'),
    'nature reserve': say('(nature reserve)'),
    'water park': say('(water park)'),
    'sports center': say('(sports center)'),
    museum: say('(museum)'),
    attraction: say('(attraction)'),
    zoo: say('(zoo)'),
    gallery: say('(gallery)'),
    mall: say('(mall)'),
    supermarket: say('(supermarket)'),
    store: say('(store)'),
    airport: say('(airport)'),
    'train station': say('(train station)'),
  };
  // plan: which kinds of question, in order. place / tag: what counts for this theme.
  const MIXED = ['place', 'photo', 'place', 'photo', 'place', 'photo', 'place', 'photo'],
    every = () => true;
  const THEMES = {
    all: { label: say('Everything'), plan: PLAN, place: every, photo: every },
    streets: { label: say('Streets'), plan: PLAN.map(() => 'street'), place: every, photo: every },
    landmarks: { label: say('Landmarks'), plan: MIXED, place: p => p.big, photo: f => f.tags.includes('landmark') },
    food: { label: say('Food'), plan: MIXED, place: p => FOOD.includes(p.kind), photo: f => f.tags.includes('food') },
    fun: {
      label: say('Parks & fun'),
      plan: MIXED,
      place: p => FUN.includes(p.kind),
      photo: f => f.tags.includes('fun'),
    },
    photos: { label: say('Photos'), plan: PLAN.map(() => 'photo'), place: every, photo: every },
  };
  const LEVELS = {
    easy: { label: say('Easy'), secs: 60 },
    normal: { label: say('Normal'), secs: 60 },
    hard: { label: say('Hard'), secs: 30 },
  };
  const ABOUT = {
    easy: say('Big roads and well-known places'),
    normal: say('A bit of everything'),
    hard: say('Anything goes, no town names, 30 seconds'),
  };
  const before = setup('pin', {
    theme: { type: 'choice', values: THEMES, default: 'all' },
    level: { type: 'choice', values: LEVELS, default: 'normal' },
  });
  exports.options = before.options;
  exports.start = c => before.open(c);
  const nameOf = t => t.title || t.name; // photos have titles
  const ready = c => c.geo.fresh() && c.geo.picks !== c.g.oldPicks;
  function round(c) {
    const g = c.g,
      d = c.geo.data;
    if (!d) {
      // Picked up again days later, and the map is gone. Any choice is a new one then: the count of them has started over.
      delete g.oldPicks;
      return enter(c, 'locate', 600);
    }
    g.n = (g.n || 0) + 1;
    if (g.n > ROUNDS) return c.finish();
    const o = g.opt,
      th = THEMES[o.theme],
      some = (l, f, n) => {
        const x = l.filter(f);
        return x.length >= n && unasked(c, x, nameOf).length ? x : l;
      },
      chance = Math.random();
    const pool = {
      street:
        o.level === 'hard'
          ? d.streets
          : o.level === 'easy'
            ? some(d.streets, s => s.cls < 2, 8)
            : chance < 0.8
              ? some(d.streets, s => s.cls < 3, 5)
              : d.streets,
      place: d.pois.filter(th.place),
      photo: d.photos.filter(f => th.photo(f) && (o.level === 'hard' || !f.inside)),
    };
    if (o.level === 'easy' || (o.level === 'normal' && o.theme === 'all' && chance < 0.65))
      pool.place = some(pool.place, x => x.big || x.pts.length > 1, 5);
    // Use the planned kind unless this game has already used up everything of that kind.
    const kinds = [th.plan[g.n - 1], 'place', 'photo', 'street'],
      all = kinds.flatMap(kind => pool[kind].map(t => ({ kind, t })));
    if (!all.length) return c.finish(); // nothing here to ask about
    const k = kinds.find(x => unasked(c, pool[x], nameOf).length) || oldest(c, all, x => nameOf(x.t)).kind;
    g.pins = {};
    g.res = {};
    g.unit = d.unit;
    g.map = d.id;
    g.miles = d.miles;
    if (k === 'street') {
      const s = pickSpread(c, 'pin street ' + d.area, pool.street);
      g.t = { kind: 'street', name: s.name, lines: s.lines };
    } else if (k === 'place') {
      const x = pickSpread(c, 'pin place ' + d.area, pool.place);
      g.t = { kind: x.kind, name: x.name, pts: x.pts };
    } else {
      const f = pickSpread(c, 'pin photo ' + d.area, pool.photo);
      g.t = {
        photo: '/geo/' + f.f,
        name: f.title,
        credit: say.join(
          ', ',
          f.by === 'unknown' ? say('Photo: unknown') : say('Photo: {by}', { by: f.by }),
          f.lic,
          'Wikimedia Commons'
        ),
        pts: [f.p],
      };
    }
    enter(c, 'ask', LEVELS[o.level].secs);
  }
  // Closest spot on the target: any branch of a place, any point along a street.
  function nearest(t, x, y) {
    let best = [Infinity, 0, 0];
    const chk = (a, b) => {
      const d = Math.hypot(a - x, b - y);
      if (d < best[0]) best = [d, Math.round(a), Math.round(b)];
    };
    for (const p of t.pts || []) chk(p[0], p[1]);
    for (const l of t.lines || [])
      for (let i = 2; i < l.length; i += 2) {
        const ax = l[i - 2],
          ay = l[i - 1],
          dx = l[i] - ax,
          dy = l[i + 1] - ay,
          q = dx * dx + dy * dy,
          u = q ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / q)) : 0;
        chk(ax + u * dx, ay + u * dy);
      }
    return best;
  }
  // 1000 when you're practically on it, falling along a curve to nothing about a third of the way from the center to the
  // edge. Chains fall faster: with many locations, any pin is near one of them.
  function pointsFor(meters, miles, locations) {
    const radius = miles * 1609.34,
      spotOn = radius * 0.012,
      reach = (radius * 0.35) / Math.sqrt(locations);
    if (meters <= spotOn) return 1000;
    const left = Math.max(0, 1 - (meters - spotOn) / (reach - spotOn));
    return Math.round(100 * left ** 2) * 10;
  }
  // Places cluster downtown, which would make the middle of the map a good guess. So pick a random square of the map
  // first, then something in it that hasn't been asked yet.
  const RADII = [2, 4, 8]; // miles; geo/index.js accepts these
  const SQUARES = 5;
  const any = list => list[Math.floor(Math.random() * list.length)];
  const middle = t => (t.p || (t.pts ? t.pts[0] : t.lines[t.lines.length >> 1])).slice(0, 2);
  function pickSpread(c, bucket, list) {
    const used = c.S.used[bucket] || [],
      left = unasked(c, list, nameOf),
      squares = {};
    for (const t of left.length ? left : [oldest(c, list, nameOf)]) {
      const [x, y] = middle(t).map(v =>
        Math.max(0, Math.min(SQUARES - 1, Math.floor(((v + 10000) / 20000) * SQUARES)))
      );
      (squares[x + ',' + y] = squares[x + ',' + y] || []).push(t);
    }
    const all = Object.values(squares),
      fresh = all.map(l => l.filter(t => !used.includes(nameOf(t)))).filter(l => l.length),
      // Once the sparse outskirts run dry, ask about them again rather than drifting back downtown.
      from = fresh.length > all.length * 0.6 ? fresh : all,
      square = any(from),
      // Then a kind of place, so a town that is mostly schools isn't nothing but schools.
      kind = any([...new Set(square.map(t => t.kind))]),
      choice = rotate(
        c,
        bucket,
        square.filter(t => t.kind === kind),
        nameOf
      );
    mark(c, nameOf(choice));
    return choice;
  }
  exports.action = (c, p, a) => {
    const g = c.g;
    if (g.phase === 'setup') {
      if (a.move && c.lead === p && c.geo.data) {
        g.oldPicks = c.geo.picks;
        return enter(c, 'locate', 600);
      }
      return before.action(c, p, a);
    }
    if (g.phase === 'ask' && a.n === g.n && Array.isArray(a.pin) && !g.pins[p.id]) {
      const v = a.pin.slice(0, 2).map(x => Math.max(-10000, Math.min(10000, Math.round(+x) || 0)));
      if (v.length === 2) g.pins[p.id] = v;
    }
  };
  exports.tick = c => {
    const g = c.g,
      geo = c.geo;
    if (g.phase === 'setup') {
      before.tick(c);
    } else if (g.phase === 'intro') {
      if (late(c)) {
        if (ready(c)) round(c);
        else if (geo.state === 'loading') breathe(c, 'loading', 240);
        else enter(c, 'locate', 600);
      }
    } else if (g.phase === 'locate') {
      geo.guessNow();
      if (geo.state === 'loading') breathe(c, 'loading', 240);
      else if (ready(c)) round(c);
      else if (late(c)) c.quit(); // nobody ever said where we are
    } else if (g.phase === 'loading') {
      if (ready(c)) round(c);
      else if (geo.state !== 'loading') enter(c, 'locate', 600);
    } else if (g.phase === 'ask') {
      if (!allDone(c, p => g.pins[p.id]) && !pastGrace(c)) return;
      for (const p of c.players) {
        const v = g.pins[p.id];
        if (!v) continue;
        const [d, x, y] = nearest(g.t, v[0], v[1]),
          m = d * g.unit;
        g.res[p.id] = { m, pts: pointsFor(m, g.miles, (g.t.pts || [1]).length), to: [x, y] };
      }
      if (many(g.t)) shareLocations(g.res);
      for (const id of Object.keys(g.res)) c.byId(id).score += g.res[id].pts;
      breathe(c, 'reveal', 12, g.n >= ROUNDS);
    } else if (g.phase === 'reveal' && late(c)) {
      if (g.n % 3 === 0 && g.n < ROUNDS) breathe(c, 'scores', 6);
      else round(c);
    } else if (g.phase === 'scores' && late(c)) round(c);
  };
  exports.round = c =>
    betRound(
      c.g.n,
      ROUNDS,
      ['reveal', 'scores'].includes(c.g.phase),
      c.g.phase === 'ask' && waiting(c, p => c.g.pins[p.id])
    );
  // When a chain has several locations, people who found the same one split the credit, so the obscure one pays best.
  // Wild guesses that merely ended up closest to it don't count against anyone.
  function shareLocations(res) {
    const found = Object.values(res).filter(r => r.pts >= 300);
    for (const r of found) r.with = found.filter(o => o !== r && o.to.join() === r.to.join()).length;
    for (const r of found) r.pts = Math.round(r.pts / Math.sqrt(1 + r.with) / 10) * 10;
  }
  const many = t => !t.photo && t.pts && t.pts.length > 1;
  const ask = t =>
    many(t)
      ? say('Find any {name}', { name: t.name })
      : t.photo
        ? say('Where was this photo taken?')
        : say('Where is {name}?', { name: t.name });
  // What to show for somebody on the TV: r is their g.res, if they dropped a pin.
  function result(c, r) {
    if (!r) return say('no pin');
    const text = distance(c, 'tv', r.m) + '  +' + r.pts;
    return r.with ? say('{result} (shared)', { result: text }) : text;
  }
  exports.tv = c => {
    const g = c.g;
    if (g.phase === 'setup')
      return {
        kicker: exports.name,
        title: say.join('  ·  ', THEMES[g.opt.theme].label, LEVELS[g.opt.level].label),
        lines: [ABOUT[g.opt.level]],
        note: say.join(
          '. ',
          setup.choosing(c),
          c.geo.data &&
            (c.geo.data.name
              ? say('Playing around {place}', { place: c.geo.data.name })
              : say('Playing around your area'))
        ),
      };
    if (g.phase === 'locate')
      return {
        kicker: exports.name,
        title: say('Where in the world are we?'),
        note: c.lead
          ? say('{name} is setting the location', { name: c.lead.name })
          : say('The host is setting the location'),
      };
    if (g.phase === 'loading')
      return { kicker: exports.name, title: say('Exploring the neighborhood…'), note: c.geo.msg };
    if (g.phase === 'scores') return scoreboard(c, exports.name);
    const k = say('Pin {n} of {total}', { n: g.n, total: ROUNDS }),
      t = g.t;
    if (g.phase === 'ask')
      return {
        kicker: k,
        title: ask(t),
        ...(t.photo
          ? { photo: t.photo }
          : {
              map: { id: g.map, bare: g.opt.level === 'hard' },
              note: many(t)
                ? say.join(
                    '. ',
                    say('There are {n} around here', { n: t.pts.length }),
                    c.here.length > 1 && say('Find one nobody else will!')
                  )
                : KINDS[t.kind],
            }),
        chips: chips(c, c.players, p => g.pins[p.id]),
      };
    const order = c.players
      .slice()
      .sort((a, b) => (g.res[a.id] ? g.res[a.id].m : 1e9) - (g.res[b.id] ? g.res[b.id].m : 1e9));
    return {
      kicker: k,
      title: t.name,
      note: t.credit || '',
      reveal: true,
      map: {
        id: g.map,
        pts: t.pts,
        lines: t.lines,
        pins: order.filter(p => g.res[p.id]).map(p => ({ ...who(p), at: g.pins[p.id], to: g.res[p.id].to })),
      },
      rows: order.map(p => ({
        ...who(p),
        score: result(c, g.res[p.id]),
      })),
    };
  };
  exports.phone = (c, p) => {
    const g = c.g;
    if (g.phase === 'setup')
      return c.lead !== p
        ? { title: exports.name, note: say('The host is choosing what to play') }
        : {
            title: say('What should we find?'),
            picks: before.picks(c),
            note: say.join(
              '. ',
              ABOUT[g.opt.level],
              c.geo.fresh() &&
                !c.geo.data.photosDone &&
                say('Local photos are still downloading, so places will fill in for now')
            ),
            buttons: [
              setup.go(),
              ...(c.geo.fresh()
                ? [
                    {
                      label: say('Change location'),
                      sub: c.geo.data.name
                        ? say('Now: around {place}', { place: c.geo.data.name })
                        : say('Now: around your area'),
                      send: { t: 'act', a: { move: 1 } },
                    },
                  ]
                : []),
            ],
          };
    if (g.phase === 'locate')
      return c.lead === p
        ? {
            title: say('Where are you?'),
            note:
              c.geo.state === 'error'
                ? c.geo.msg
                : say('We’ll download a map and photos of the area. They’re kept for 24 hours.'),
            locate: {
              guess: c.geo.guess && c.geo.guess.name,
              note: say(
                'Only an approximate location (about {distance}) is used to fetch the map and photos. A typed place is looked up on OpenStreetMap.',
                { distance: distance(c, p, 800) }
              ),
              radii: RADII.map(miles => ({ miles, label: radius(c, p, miles) })),
            },
          }
        : { title: say('Finding the neighborhood…'), note: say('The host is setting the location') };
    if (g.phase === 'loading') return { title: say('Exploring the neighborhood…'), note: say('This takes a moment') };
    if (g.phase === 'scores') return { title: say('More pins coming up'), note: say('Look at the TV!') };
    if (g.phase === 'reveal') {
      const r = g.res[p.id];
      if (!r) return { title: say('No pin dropped!'), note: say('Look at the TV!') };
      const values = { distance: distance(c, p, r.m), n: r.with };
      return {
        title: r.pts ? '+' + r.pts : say('Too far!'),
        note: !r.with
          ? say('You were {distance} away', values)
          : r.with === 1
            ? say('You were {distance} away, but someone else picked that one too', values)
            : say('You were {distance} away, but {n} others picked that one too', values),
      };
    }
    return g.pins[p.id]
      ? { title: say('Pinned!'), note: say('Waiting for everyone else…') }
      : { title: ask(g.t), map: { id: g.map, n: g.n, bare: g.opt.level === 'hard' } };
  };
  exports._ = { pointsFor, shareLocations, KINDS };
  return exports;
};
