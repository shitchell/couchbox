const { enter, late, pick, chips, who, rows } = require('./lib');
const ROUNDS = 8,
  GRACE = 2500,
  PLAN = ['street', 'place', 'photo', 'street', 'photo', 'place', 'photo', 'street'];
exports.name = 'Pin Drop';
exports.min = 2;
exports.color = '#14a44d';
exports.blurb = 'How well do you know this town?';
exports.rules = [
  'We’ll name a local street or place, or show a local photo.',
  'Drop a pin where you think it is on your phone’s map.',
  'Pinch to zoom, tap to place the pin, then lock it in.',
  'The closer you are, the more you score: up to 1000.',
];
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
// plan: which kinds of question, in order. place / tag: what counts for this theme.
const MIXED = ['place', 'photo', 'place', 'photo', 'place', 'photo', 'place', 'photo'],
  every = () => true;
const THEMES = {
  all: { label: 'Everything', plan: PLAN, place: every, photo: every },
  streets: { label: 'Streets', plan: PLAN.map(() => 'street'), place: every, photo: every },
  landmarks: { label: 'Landmarks', plan: MIXED, place: p => p.big, photo: f => f.tags.includes('landmark') },
  food: { label: 'Food', plan: MIXED, place: p => FOOD.includes(p.kind), photo: f => f.tags.includes('food') },
  fun: { label: 'Parks & fun', plan: MIXED, place: p => FUN.includes(p.kind), photo: f => f.tags.includes('fun') },
  photos: { label: 'Photos', plan: PLAN.map(() => 'photo'), place: every, photo: every },
};
const LEVELS = {
  easy: { label: 'Easy', secs: 60 },
  normal: { label: 'Normal', secs: 60 },
  hard: { label: 'Hard', secs: 30 },
};
const ABOUT = {
  easy: 'Big roads and well-known places',
  normal: 'A bit of everything',
  hard: 'Anything goes, no town names, 30 seconds',
};
const prefs = c => {
  const p = (c.S.prefs = c.S.prefs || {});
  return (p.pin = p.pin || { theme: 'all', level: 'normal' });
};
exports.start = c => {
  c.g.opt = { ...prefs(c) };
  c.g.did = {};
  enter(c, 'setup', 60);
};
const ready = c => c.geo.fresh() && c.geo.data.at !== c.g.oldAt;
function round(c) {
  const g = c.g,
    d = c.geo.data;
  g.n = (g.n || 0) + 1;
  if (g.n > ROUNDS) return c.finish();
  const o = g.opt,
    th = THEMES[o.theme],
    some = (l, f, n) => {
      const x = l.filter(f);
      return x.length >= n ? x : l;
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
  const k = [th.plan[g.n - 1], 'place', 'photo', 'street'].find(x => pool[x].length > (g.did[x] || 0)) || 'street';
  g.did[k] = (g.did[k] || 0) + 1;
  g.pins = {};
  g.res = {};
  g.unit = d.unit;
  g.map = d.id;
  g.miles = d.miles;
  if (k === 'street') {
    const s = pick(c, 'pin street ' + d.area, pool.street, x => x.name);
    g.t = { kind: 'street', name: s.name, lines: s.lines };
  } else if (k === 'place') {
    const x = pick(c, 'pin place ' + d.area, pool.place, y => y.name);
    g.t = { kind: x.kind, name: x.name, pts: x.pts };
  } else {
    const f = pick(c, 'pin photo ' + d.area, pool.photo, x => x.title);
    g.t = {
      photo: '/geo/' + f.f,
      name: f.title,
      credit: 'Photo: ' + f.by + (f.lic ? ', ' + f.lic : '') + ', Wikimedia Commons',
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
const dist = m => (m < 160 ? Math.round((m * 3.281) / 10) * 10 + ' ft' : (m / 1609.34).toFixed(1) + ' mi');
exports.action = (c, p, a) => {
  const g = c.g;
  if (g.phase === 'setup' && c.host === p) {
    if (a.set === 'theme' && THEMES[a.v]) g.opt.theme = a.v;
    if (a.set === 'level' && LEVELS[a.v]) g.opt.level = a.v;
    c.S.prefs.pin = { ...g.opt };
    if (a.go) enter(c, 'intro', 14);
    if (a.move && c.geo.data) {
      g.oldAt = c.geo.data.at;
      enter(c, 'locate', 600);
    }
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
    if (late(c)) enter(c, 'intro', 14);
  } else if (g.phase === 'intro') {
    if (late(c)) {
      if (ready(c)) round(c);
      else enter(c, geo.state === 'loading' ? 'loading' : 'locate', geo.state === 'loading' ? 240 : 600);
    }
  } else if (g.phase === 'locate') {
    geo.guessNow();
    if (geo.state === 'loading') enter(c, 'loading', 240);
    else if (ready(c)) round(c);
    else if (late(c)) {
      c.S.screen = 'lobby';
      c.S.g = null;
    }
  } else if (g.phase === 'loading') {
    if (ready(c)) round(c);
    else if (geo.state !== 'loading') enter(c, 'locate', 600);
  } else if (g.phase === 'ask') {
    if (!c.here.every(p => g.pins[p.id]) && c.now < g.deadline + (g.deadline ? GRACE / c.speed : 0)) return;
    for (const p of c.players) {
      const v = g.pins[p.id];
      if (!v) continue;
      const [d, x, y] = nearest(g.t, v[0], v[1]),
        m = d * g.unit,
        R = g.miles * 1609.34,
        pts = Math.round(100 * Math.exp(-Math.max(0, m - R * 0.012) / (R * 0.35))) * 10;
      g.res[p.id] = { m, pts, to: [x, y] };
      p.score += pts;
    }
    enter(c, 'reveal', 12);
  } else if (g.phase === 'reveal' && late(c)) {
    if (g.n % 3 === 0 && g.n < ROUNDS) enter(c, 'scores', 6);
    else round(c);
  } else if (g.phase === 'scores' && late(c)) round(c);
};
const many = t => !t.photo && t.pts && t.pts.length > 1;
const ask = t =>
  many(t) ? 'Find any ' + t.name : t.photo ? 'Where was this photo taken?' : 'Where is ' + t.name + '?';
exports.tv = c => {
  const g = c.g,
    h = c.host ? c.host.name : 'the host';
  if (g.phase === 'setup')
    return {
      kicker: 'Pin Drop',
      title: THEMES[g.opt.theme].label + '  ·  ' + LEVELS[g.opt.level].label,
      lines: [ABOUT[g.opt.level]],
      note: h + ' is choosing' + (c.geo.data ? '. Playing around ' + c.geo.data.name : ''),
    };
  if (g.phase === 'locate')
    return { kicker: 'Pin Drop', title: 'Where in the world are we?', note: h + ' is setting the location' };
  if (g.phase === 'loading') return { kicker: 'Pin Drop', title: 'Exploring the neighborhood…', note: c.geo.msg };
  if (g.phase === 'scores') return { kicker: 'Pin Drop', title: 'Scores so far', rows: rows(c) };
  const k = 'Pin ' + g.n + ' of ' + ROUNDS,
    t = g.t;
  if (g.phase === 'ask')
    return {
      kicker: k,
      title: ask(t),
      ...(t.photo
        ? { photo: t.photo }
        : {
            map: { id: g.map, bare: g.opt.level === 'hard' },
            note: many(t) ? 'There are ' + t.pts.length + ' around here. Any of them counts!' : '(' + t.kind + ')',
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
      score: g.res[p.id] ? dist(g.res[p.id].m) + '  +' + g.res[p.id].pts : 'no pin',
    })),
  };
};
exports.phone = (c, p) => {
  const g = c.g;
  if (g.phase === 'setup')
    return c.host !== p
      ? { title: 'Pin Drop', note: 'The host is choosing what to play' }
      : {
          title: 'What should we find?',
          picks: [
            ['theme', THEMES],
            ['level', LEVELS],
          ].map(([key, m]) => ({
            key,
            options: Object.keys(m).map(v => ({ v, label: m[v].label, on: g.opt[key] === v })),
          })),
          note:
            ABOUT[g.opt.level] +
            (c.geo.fresh() && !c.geo.data.photosDone
              ? '. Local photos are still downloading, so places will fill in for now'
              : ''),
          buttons: [
            { label: 'Let’s go!', send: { t: 'act', a: { go: 1 } } },
            ...(c.geo.fresh()
              ? [
                  {
                    label: 'Change location',
                    sub: 'Now: around ' + c.geo.data.name,
                    send: { t: 'act', a: { move: 1 } },
                  },
                ]
              : []),
          ],
        };
  if (g.phase === 'locate')
    return c.host === p
      ? {
          title: 'Where are you?',
          note:
            c.geo.state === 'error'
              ? c.geo.msg
              : 'We’ll download a map and photos of the area. They’re kept for 24 hours.',
          locate: { guess: c.geo.guess && c.geo.guess.name },
        }
      : { title: 'Finding the neighborhood…', note: 'The host is setting the location' };
  if (g.phase === 'loading') return { title: 'Exploring the neighborhood…', note: 'This takes a moment' };
  if (g.phase === 'scores') return { title: 'More pins coming up', note: 'Look at the TV!' };
  if (g.phase === 'reveal') {
    const r = g.res[p.id];
    return {
      title: r ? '+' + r.pts : 'No pin dropped!',
      note: r ? 'You were ' + dist(r.m) + ' away' : 'Look at the TV!',
    };
  }
  return g.pins[p.id]
    ? { title: 'Pinned!', note: 'Waiting for everyone else…' }
    : { title: ask(g.t), map: { id: g.map, n: g.n, bare: g.opt.level === 'hard' } };
};
