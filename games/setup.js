// The options screen before a game (Pin Drop, Points Poker). Choices are remembered for next time.
// groups: {key: {value: {label, ...}}}
const { enter, INTRO } = require('./lib');
exports.open = (c, name, groups, defaults) => {
  const prefs = (c.S.prefs = c.S.prefs || {}),
    last = prefs[name] || {},
    known = key => Object.hasOwn(groups[key], last[key]);
  c.g.opt = Object.fromEntries(Object.keys(groups).map(key => [key, known(key) ? last[key] : defaults[key]]));
  enter(c, 'setup', 60);
};
// allow(key, value) may return a reason to refuse.
exports.action = (c, p, a, name, groups, allow = () => null) => {
  if (c.lead !== p) return;
  if (Object.hasOwn(groups, a.set) && Object.hasOwn(groups[a.set], a.v)) {
    const no = allow(a.set, a.v);
    if (no) return no;
    c.g.opt[a.set] = a.v;
    c.S.prefs[name] = { ...c.g.opt };
  }
  if (a.go) enter(c, 'intro', INTRO);
};
exports.picks = (c, groups) =>
  Object.entries(groups).map(([key, values]) => ({
    key,
    options: Object.keys(values).map(v => ({ v, label: values[v].label, on: c.g.opt[key] === v })),
  }));
