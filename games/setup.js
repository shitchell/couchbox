// The options screen before a game (Mind Reader, Pin Drop, Points Poker, Snake Pit). Choices are remembered for next time.
// groups: {key: {value: {label, ...}}}. defaults: {key: value}, or {key: [values]} if any number of them can be on.
const { enter, INTRO, late } = require('./lib'),
  say = require('./say');
exports.open = (c, name, groups, defaults) => {
  const prefs = (c.S.prefs = c.S.prefs || {}),
    last = prefs[name] || {},
    known = key => Object.hasOwn(groups[key], last[key]),
    // For a list we remember what was left out, so whatever an update adds is on.
    several = key => {
      const left = defaults[key].filter(v => !((last.not || {})[key] || []).includes(v));
      return left.length ? left : defaults[key];
    };
  c.g.opt = Object.fromEntries(
    Object.keys(groups).map(key => [
      key,
      Array.isArray(defaults[key]) ? several(key) : known(key) ? last[key] : defaults[key],
    ])
  );
  enter(c, 'setup', 60);
};
// allow(key, value) may return a reason to refuse.
exports.action = (c, p, a, name, groups, allow = () => null) => {
  if (c.lead !== p) return;
  if (typeof a.v === 'string' && Object.hasOwn(groups, a.set) && Object.hasOwn(groups[a.set], a.v)) {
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
  Object.entries(groups).map(([key, values]) => {
    const now = c.g.opt[key],
      many = Array.isArray(now);
    return {
      key,
      many,
      options: Object.keys(values).map(v => ({ v, label: values[v].label, on: many ? now.includes(v) : now === v })),
    };
  });
// For tick(c) while the phase is 'setup': the rules come next.
exports.tick = c => {
  if (late(c)) enter(c, 'intro', INTRO);
};
// What the TV says meanwhile, and the button that ends it.
exports.choosing = c => (c.lead ? say('{name} is choosing', { name: c.lead.name }) : say('The host is choosing'));
exports.go = (label = say('Let’s go!')) => ({ label, send: { t: 'act', a: { go: 1 } } });
