// The options screen before a game (Mind Reader, Pin Drop, Points Poker, Snake Pit). Choices are remembered for next time.
// groups: {key: {value: {label, sub: what it does, in small print, ...}}}. defaults: {key: value}, or {key: [values]} if any number of them can be on.
//
// options.json has the last word on both, for whoever runs the server: {"snake": {"speed": {"default": "chill", "show": false}}}. default:
// what it is until somebody chooses. show: false takes it off the options screen, and then it's always the default, also in a room that
// remembers something else. With nothing left to choose, a game starts with the rules. `npm run options` lists all there are.
const { enter, INTRO, late } = require('./lib'),
  fs = require('fs'),
  path = require('path'),
  say = require('./say');
const FILE = path.join(__dirname, 'options.json');
const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v),
  complain = (...a) => console.log(new Date().toISOString().slice(11, 19), '!! options.json:', ...a);
// Read again with everything else in games/ when it's saved. A mistake in it is in the log, and never keeps a game from starting.
let given = {};
try {
  const all = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  if (isObject(all)) given = all;
  else complain('should be {"game": {...}}');
} catch (e) {
  if (e.code !== 'ENOENT') complain(e.message);
}
const of = (from, name, key) => {
  const it = isObject(from[name]) ? from[name][key] : undefined;
  return isObject(it) ? it : {};
};
// What's possible for a default: one of the values, or a list of some where any number can be on.
const fits = (values, standard, v) =>
  Array.isArray(standard)
    ? Array.isArray(v) && v.length > 0 && v.every(x => typeof x === 'string' && Object.hasOwn(values, x))
    : typeof v === 'string' && Object.hasOwn(values, v);
const shown = (name, key, from = given) => of(from, name, key).show !== false;
// {key: default}, with options.json's where it makes sense
const standards = (name, groups, defaults, from = given) =>
  Object.fromEntries(
    Object.keys(groups).map(key => {
      const it = of(from, name, key);
      if (!('default' in it)) return [key, defaults[key]];
      if (fits(groups[key], defaults[key], it.default)) return [key, it.default];
      complain(name, key, 'can’t be', JSON.stringify(it.default) + ', only', Object.keys(groups[key]).join(', '));
      return [key, defaults[key]];
    })
  );
const known = {}; // name -> {groups, defaults}, of the games that were started: for tests and `npm run options`
exports.open = (c, name, groups, built) => {
  const defaults = standards(name, groups, built);
  known[name] = { groups, defaults: built };
  const prefs = (c.S.prefs = c.S.prefs || {}),
    last = prefs[name] || {},
    remembered = key => shown(name, key) && Object.hasOwn(groups[key], last[key]),
    // For a list we remember what was left out, so whatever an update adds is on.
    several = key => {
      const left = defaults[key].filter(v => !((last.not || {})[key] || []).includes(v));
      return left.length ? left : defaults[key];
    };
  c.g.opt = Object.fromEntries(
    Object.keys(groups).map(key => [
      key,
      !shown(name, key)
        ? defaults[key]
        : Array.isArray(defaults[key])
          ? several(key)
          : remembered(key)
            ? last[key]
            : defaults[key],
    ])
  );
  if (Object.keys(groups).some(key => shown(name, key))) enter(c, 'setup', 60);
  else enter(c, 'intro', INTRO);
};
// allow(key, value) may return a reason to refuse.
exports.action = (c, p, a, name, groups, allow = () => null) => {
  if (c.lead !== p) return;
  if (
    typeof a.v === 'string' &&
    Object.hasOwn(groups, a.set) &&
    Object.hasOwn(groups[a.set], a.v) &&
    shown(name, a.set)
  ) {
    const no = allow(a.set, a.v);
    if (no) return no;
    const { opt } = c.g,
      list = opt[a.set],
      not = {};
    if (!Array.isArray(list)) opt[a.set] = a.v;
    else if (!list.includes(a.v)) list.push(a.v);
    else if (list.length < 2) return say('Keep at least one');
    else opt[a.set] = list.filter(v => v !== a.v);
    for (const key of Object.keys(groups))
      if (Array.isArray(opt[key])) not[key] = Object.keys(groups[key]).filter(v => !opt[key].includes(v));
    c.S.prefs[name] = Object.keys(not).length ? { ...opt, not } : { ...opt };
  }
  if (a.go) enter(c, 'intro', INTRO);
};
exports.picks = (c, groups) =>
  Object.entries(groups)
    .filter(([key]) => shown(c.S.gameId, key))
    .map(([key, values]) => {
      const now = c.g.opt[key],
        many = Array.isArray(now);
      return {
        key,
        many,
        options: Object.keys(values).map(v => ({
          v,
          label: values[v].label,
          sub: values[v].sub,
          on: many ? now.includes(v) : now === v,
        })),
      };
    });
// For tick(c) while the phase is 'setup': the rules come next.
exports.tick = c => {
  if (late(c)) enter(c, 'intro', INTRO);
};
// What the TV says meanwhile, and the button that ends it.
exports.choosing = c => (c.lead ? say('{name} is choosing', { name: c.lead.name }) : say('The host is choosing'));
exports.go = (label = say('Let’s go!')) => ({ label, send: { t: 'act', a: { go: 1 } } });
exports._ = { fits, known, shown, standards, use: options => (given = options) };
