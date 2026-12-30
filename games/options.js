// Decides what every option is right now, and why: those of a game before it starts, and the room's settings. Everything that wants to know
// asks decide(c). Whoever runs the server has a say in it with options.json. How to use it is in docs/NOTES.md (Options), and why it's like
// this in docs/plans/2026-12-30-options-design.md.
//
// From the strongest reason to the weakest: a rule's "set", what somebody chose, a rule's "default", the default in options.json, ours.
const fs = require('fs'),
  path = require('path'),
  say = require('./say'),
  { GROWN_UPS, ROOM, RULES, SECTIONS, sectionOf } = require('./settings'),
  { EVENINGS } = require('./evenings'),
  { countriesOf, langOf, tvLang } = require('./people'),
  { bare, check, draw, listOf, range, standard, text } = require('./types'),
  labels = require('./labels'),
  { matches, parse } = require('./when/expr'),
  { explain } = require('./when/rules');
const FILE = path.join(__dirname, 'options.json');
const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v),
  own = (o, k) => (isObject(o) && Object.hasOwn(o, k) ? o[k] : undefined);

// ---- options.json
// Whatever can't be used is left out here, and options-check.js says so. A condition that can't be read doesn't hold.
const parses = when => {
  try {
    return when == null || when === '' || !!parse(when); // none at all always holds
  } catch {
    return false;
  }
};
const byOption = (rules, kind) => {
  const found = new Map(); // 'snake.speed' -> the rules about it, in order
  for (const r of rules)
    for (const at of Object.keys(isObject(r[kind]) ? r[kind] : {})) found.set(at, [...(found.get(at) || []), r]);
  return found;
};
const OURS = RULES.map(r => ({ ...r, n: 0 })); // n: its number in the file, from 1
const EVENING = /^[a-z][a-z0-9]*$/;
function clean(all) {
  const { rules, evenings: theirs, ...options } = isObject(all) ? all : {},
    evenings = Object.fromEntries(
      Object.entries({ ...EVENINGS, ...(isObject(theirs) && theirs) })
        .filter(([id, x]) => EVENING.test(id) && isObject(x))
        .map(([id, x]) => [id, { ...EVENINGS[id], ...x }])
    ),
    // They're rules like any other, but the weakest
    nights = Object.entries(evenings).map(([evening, x]) => ({ when: 'room.evening == "' + evening + '"', default: x.default, evening })), // prettier-ignore
    list = (Array.isArray(rules) ? rules : [])
      .map((r, i) => isObject(r) && { ...r, why: typeof r.why === 'string' ? r.why : undefined, n: i + 1 })
      .filter(r => r && parses(r.when));
  return { options, evenings, rules: list, set: byOption([...list, ...OURS], 'set'), default: byOption([...nights, ...list], 'default') }; // prettier-ignore
}
// Read again with everything else in games/ when it's saved.
let raw = {},
  broken = null; // why it can't be read at all
try {
  raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
} catch (e) {
  if (e.code !== 'ENOENT') broken = e.message;
}
let given = clean(raw);
exports.file = () => ({ raw, broken, rules: given.rules });

// ---- the options there are
const known = Object.assign(Object.create(null), {
  room: Object.fromEntries(ROOM.map(({ id, ...def }) => [id, def])),
  packs: {}, // a switch for each: games/packs.js
});
// The evenings there are to choose from.
function fillEvenings() {
  known.room.evening.values = Object.fromEntries(
    Object.entries(given.evenings).map(([id, { name, about, when, default: its }]) => [
      id,
      {
        label: name || id,
        sub: about,
        ...(typeof when === 'string' && { when }),
        ...(['R', 'NC-17'].includes(own(its, 'room.level')) && { confirm: GROWN_UPS }),
      },
    ])
  );
}
fillEvenings();
exports.known = known; // 'room', 'packs' or a game's id -> {key: option}
// These are there all the time, whichever game is on.
const ALWAYS = ['room', 'packs'];
exports.ALWAYS = ALWAYS;
const gameOf = scope => (ALWAYS.includes(scope) ? undefined : scope);
exports.add = (game, defs) => (known[game] = defs);

// ---- what conditions can look at. Each has to be true at this moment and cost nothing. Anything else is null.
exports.ABOUT = {
  'players.count': 'who is playing, or would be if a game began now. Bots too',
  'players.people': 'the same without the bots',
  'players.bots': 'only the bots',
  'players.locked': 'the people with the child lock on',
  'players.languages': 'what they read, such as ["en", "tl"]',
  'players.countries': 'where they are from, also as a guess, such as ["PH", "US"]',
  'tv.on': 'whether a TV is showing this room',
  'tv.lang': 'its language',
  'time.hour': 'on the server’s clock, 0 to 23',
  'time.day': 'mon, tue, wed, thu, fri, sat or sun',
  'time.month': '1 to 12',
  'questions.ratings': 'which ratings there are questions for, such as ["G", "PG", "PG-13"]',
  'game.id': 'the game that’s on, also while its results are up, or null',
};
// A choice called "2" is a number here, as nobody can see that it isn't one.
const plain = v => (Array.isArray(v) ? v.map(plain) : typeof v === 'string' && v && String(+v) === v ? +v : v);
function look(c, game, room, options, packs) {
  const { S = {} } = c,
    between = S.screen && S.screen !== 'game',
    playing = between ? (c.near || []).filter(p => !p.sit) : c.here || [],
    people = playing.filter(p => !p.bot),
    now = new Date(),
    { assume = {} } = c; // for trying things out: {players: {count: 8}}
  const all = {
    players: {
      count: playing.length,
      people: people.length,
      bots: playing.length - people.length,
      locked: people.filter(p => p.little).length,
      languages: [...new Set(people.map(langOf))],
      countries: [...new Set(people.flatMap(countriesOf))],
    },
    tv: {
      on: !!c.tv,
      get lang() {
        return tvLang({ settings: room, host: c.host });
      },
    },
    time: {
      hour: now.getHours(),
      month: now.getMonth() + 1,
      day: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][now.getDay()],
    },
    questions: { ratings: labels.ratings() },
    game: { id: game || (c.g && S.gameId) || null },
  };
  for (const k of Object.keys(assume))
    all[k] = Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(all[k] || {}), ...Object.getOwnPropertyDescriptors(assume[k]) }); // prettier-ignore
  return { ...all, room, options, packs };
}
exports.look = c => look(c, null, {}, {}, {});

// ---- what was chosen by hand: S.settings for the room, S.chosen[game] for a game. Only what somebody really tapped.
// Until 2026-12-30 one tap kept all of a game's options (S.prefs), and a room kept every setting. What's the same as our default there
// wasn't a choice, as far as we know, so it doesn't count, or a new default would never reach those rooms. was: what our default was then,
// if it's another now.
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function fromOld(last, defs) {
  const out = {};
  for (const [key, def] of Object.entries(defs)) {
    const not = own(own(last, 'not'), key);
    if (def.type === 'many') {
      if (Array.isArray(not) && not.length) out[key] = { not };
    } else {
      // Every value was a text: 'on', '2'.
      const v = own(last, key),
        now = def.type === 'switch' ? { on: true, off: false }[v] : def.type === 'number' ? +v : v;
      if (check(def, now) !== undefined && !same(now, 'was' in def ? def.was : standard(def))) out[key] = now;
    }
  }
  return out;
}
const chosen = (S, scope) =>
  scope === 'room' ? S.settings || {} : own(S.chosen, scope) || fromOld(own(S.prefs, scope), known[scope]);
// "Kids are playing" was a switch until 2026-12-30, and is a level now: the one without betting and mean tricks. For a few hours that was
// PG too, so a room from then that says PG means the same. before: it was saved before PG was for everybody (S.version, in room.js)
const noKids = ({ kids, ...rest } = {}, before = true) =>
  before && (rest.level === 'PG' || (kids === true && !rest.level)) ? { ...rest, level: 'G' } : rest;
exports.noKids = noKids;
// For a room that was saved before that.
exports.onlyChosen = settings =>
  Object.fromEntries(
    Object.entries(noKids(settings)).filter(([id, v]) => own(known.room, id) && !same(v, standard(known.room[id])))
  );
// Of a list that has everything at first we keep what was left out, so whatever an update adds is on.
const isAll = def => def.type === 'many' && standard(def).length === Object.keys(def.values).length,
  pack = (def, v) => (isAll(def) ? { not: Object.keys(def.values).filter(x => !v.includes(x)) } : v),
  unpack = (def, v) =>
    check(def, def.type === 'many' && Array.isArray(own(v, 'not')) ? Object.keys(def.values).filter(x => !v.not.includes(x)) : v); // prettier-ignore

// ---- deciding
// The game whose options can still change: only while they're being chosen.
const live = ({ S, g }) => (S && g && g.phase === 'setup' && known[S.gameId] ? S.gameId : null);
// {room: {id: value}, packs: {id: false, true, or "lots" or "only" of a pack with questions}, options: {key: value}, about: {'room.id' or 'game.key': how come}}
// about: {value, there: its "when" holds, shown: people can see it, fixed: a rule says so, by: 'set', 'hand', 'default', 'kept', 'file', 'start', 'ours',
//   'when', 'no' or 'left' (nothing else was possible), rule: which one, can(v): is that value offered, usual: what it would be if nobody had
//   chosen, if somebody has}
function decide(c, game = live(c)) {
  const S = c.S || {},
    about = {},
    busy = new Set();
  const lazy = (scope, as = plain) =>
    Object.defineProperties(
      {},
      Object.fromEntries(
        Object.keys(known[scope]).map(key => [
          key,
          { enumerable: true, get: () => as(bare(known[scope][key], valueOf(scope, key))) },
        ])
      )
    );
  // Conditions see what the others really are, so asking for one may decide others first.
  const world = look(c, game, lazy('room'), game ? lazy(game) : plainOptions((c.g || {}).opt), lazy('packs')),
    holds = when => matches(when, world),
    as = scope => ({ value: lazy(scope, v => v) }),
    // For refuse(c, v): asking c itself for the settings would come back here, without an end.
    asked = Object.create(c, { settings: as('room'), packs: as('packs') });
  // Two that depend on each other: the one we were busy with counts as if nothing depended on anything.
  const valueOf = (scope, key) => {
    const at = scope + '.' + key;
    if (busy.has(at)) return simply(scope, key).find(x => x.value !== undefined).value;
    return (about[at] = about[at] || one(scope, key)).value;
  };
  // What's in the file goes before what the game says itself.
  const showOf = (scope, key) => own(own(given.options, scope), key)?.show ?? known[scope][key].show;
  // Without looking at any condition. softly: what a rule's default says
  const simply = (scope, key, shown = showOf(scope, key) !== false, softly = {}, first) => {
    const def = known[scope][key],
      it = own(own(given.options, scope), key);
    return [
      { by: 'hand', value: shown ? unpack(def, own(chosen(S, scope), key)) : undefined },
      { by: 'default', ...softly },
      { by: 'kept', value: shown && def.keep && def.keep(S) ? check(def, true) : undefined },
      { by: 'file', value: check(def, own(it, 'default')) },
      { by: 'start', value: scope === 'room' ? own(c.started, key) : undefined }, // see defaults in room.js
      { by: 'ours', value: first === undefined ? standard(def) : check(def, first) },
    ];
  };
  // The last rule about it that holds.
  const rule = (kind, scope, key) => {
    const at = scope + '.' + key,
      spec = (given[kind].get(at) || [])
        .map(r => ({ when: r.when, value: check(known[scope][key], r[kind][at]), r }))
        .filter(x => x.value !== undefined),
      i = explain(spec, world);
    return i === null ? {} : { value: spec[i].value, rule: spec[i].r };
  };
  const one = (scope, key) => {
    const at = scope + '.' + key,
      def = known[scope][key];
    if (def.no) {
      const off = check(def, false);
      return { value: off, there: true, shown: showOf(scope, key) !== false, fixed: true, by: 'no', can: v => v === off }; // prettier-ignore
    }
    busy.add(at);
    try {
      if (!holds(def.when)) return { value: null, there: false, shown: false, by: 'when' };
      const show = showOf(scope, key),
        shown = typeof show === 'string' && parses(show) ? holds(show) : show !== false,
        can = v => holds(own(def.values[v], 'when')),
        possible = v => def.type !== 'choice' || (can(v) && !(def.refuse && def.refuse(asked, v))),
        reasons = [
          { by: 'set', ...rule('set', scope, key) },
          ...simply(
            scope,
            key,
            shown,
            rule('default', scope, key),
            def.defaultWhen ? holds(def.defaultWhen) : undefined
          ),
        ].filter(x => x.value !== undefined);
      const left = () => Object.keys(def.values).find(possible) ?? standard(def);
      const strongest = list => {
        const found = list.find(x => possible(x.value)) || { by: 'left', value: left() };
        if (def.type !== 'many') return found;
        const some = found.value.filter(can);
        return { ...found, value: some.length >= (def.least || 0) ? some : Object.keys(def.values).filter(can) };
      };
      const found = strongest(reasons);
      if (found.by === 'hand') found.usual = strongest(reasons.filter(x => x.by !== 'hand')).value;
      return { ...found, there: true, shown, fixed: found.by === 'set', can };
    } finally {
      busy.delete(at);
    }
  };
  const all = scope =>
    Object.fromEntries(Object.entries(known[scope]).map(([key, def]) => [key, bare(def, valueOf(scope, key))]));
  const room = all('room');
  return { room, packs: all('packs'), options: game ? all(game) : (c.g || {}).opt, about };
}
const plainOptions = opt => Object.fromEntries(Object.entries(opt || {}).map(([k, v]) => [k, plain(v)]));
exports.decide = decide;

// Somebody chose this. Returns a text when they should know why not. scope: 'room', 'packs' or a game.
exports.choose = (c, scope, key, v) => {
  const def = typeof key === 'string' && own(known[scope], key);
  if (!def) return;
  const { value, there, shown, fixed, can } = decide(c, gameOf(scope)).about[scope + '.' + key];
  if (!there || !shown || fixed) return; // it isn't on their phone, or not to be changed
  const to = check(def, v, value);
  if (to === undefined) {
    const list = def.type === 'many' && listOf(def, v, value),
      few = list && list.length < def.least;
    return few ? say('Keep at least one') : undefined;
  }
  if (def.type === 'choice') {
    if (!can(to)) return;
    const no = def.refuse && def.refuse(c, to);
    if (no) return no;
  }
  const { S } = c;
  // Another evening starts from the beginning: what was chosen by hand for anything that evenings decide is forgotten, or a tap on
  // "Small children too" would leave the level for grown-ups as it was.
  if (scope === 'room' && key === 'evening')
    for (const at of Object.values(given.evenings).flatMap(x => Object.keys(Object(x.default)))) {
      const [of, id] = at.split('.');
      if (of === 'room') S.settings = Object.fromEntries(Object.entries(S.settings || {}).filter(([k]) => k !== id));
      else if (own(S.chosen, of)) S.chosen = { ...S.chosen, [of]: Object.fromEntries(Object.entries(S.chosen[of]).filter(([k]) => k !== id)) }; // prettier-ignore
    }
  if (scope === 'room') S.settings = { ...S.settings, [key]: to };
  else S.chosen = { ...S.chosen, [scope]: { ...chosen(S, scope), [key]: pack(def, bare(def, to)) } };
};
// For the host's menu, until the first game: what kind of evening is it? null: they can't choose.
exports.tonight = c => {
  const { value, shown, fixed } = decide(c).about['room.evening'];
  if (!shown || fixed) return null;
  return {
    label: say('Tonight: {evening}', { evening: text(known.room.evening, value) }),
    sub: say('Who’s playing? One tap sets games and questions'),
    open: 'tonight',
  };
};
// Forgets what was chosen in a section of Settings, or for one option of it, so that it's as usual again.
exports.forget = (c, { section, id }) => {
  // One that isn't there now goes along: it would be back, still changed, with what it belongs to. What the server hides stays.
  const { about } = decide(c),
    gone = key => (key === id || section === 'packs') && about[key].shown,
    these = Object.keys(known.room).filter(key => {
      const { there, shown } = about['room.' + key];
      return (shown || !there) && (key === id || sectionOf(known.room[key]) === section);
    });
  c.S.settings = Object.fromEntries(Object.entries(c.S.settings || {}).filter(([key]) => !these.includes(key)));
  for (const key of Object.keys(chosen(c.S, 'packs')))
    if (about['packs.' + key] && gone('packs.' + key)) delete c.S.chosen.packs[key];
};
// What a phone gets to draw, of everything that's there to see. under: it's only there while another one is on, so it belongs to that.
exports.forms = (c, scope, { about } = decide(c, gameOf(scope))) => {
  return Object.entries(known[scope]).flatMap(([key, def]) => {
    const at = scope + '.' + key,
      { value, there, shown, fixed, can, rule } = about[at];
    if (!there || !shown) return [];
    const under = /^(room|options|packs)\.\w+$/.test(def.when),
      why = fixed && (def.no || rule.why || say('Set by this server'));
    const sub = typeof def.sub === 'function' ? def.sub(c, value) : def.sub;
    return { key, ...(under && { under }), ...draw({ ...def, sub }, value, { can, fixed, why, of: at }) };
  });
};
// What the host tapped in Settings. Packs are in there too, as packs.farm.
exports.set = (c, id, v) => {
  const [, pack] = (typeof id === 'string' && /^packs\.(\w+)$/.exec(id)) || [];
  return pack ? exports.choose(c, 'packs', pack, v) : exports.choose(c, 'room', id, v);
};
// The same for Settings, where they have a section, and say when they aren't as usual.
exports.settings = c => {
  const now = decide(c),
    { about } = now,
    all = ALWAYS.flatMap(scope => exports.forms(c, scope, now).map(form => ({ scope, ...form }))),
    forms = all.map(({ scope, key, ...form }) => {
      const def = known[scope][key],
        { value, usual, can } = about[scope + '.' + key],
        changed = usual !== undefined && !same(usual, value);
      return {
        id: scope === 'room' ? key : scope + '.' + key,
        section: scope === 'room' ? sectionOf(def) : scope,
        short: def.short,
        ...form,
        ...(changed && { usual: text(def, usual, can) }),
      };
    });
  // The bots, and where people are from, are always there.
  const sections = SECTIONS.filter(s => ['bots', 'people'].includes(s.id) || forms.some(f => f.section === s.id));
  return { forms, sections };
};
exports.range = range;
exports._ = {
  use(options) {
    raw = options;
    broken = null;
    given = clean(raw);
    fillEvenings();
  },
};
