// The options screen before a game (Mind Reader, Pin Drop, Points Poker, Snake Pit). What the options are: types.js. What they are right now,
// and what options.json has to do with it: options.js.
//
//   const before = setup('snake', { speed: { type: 'choice', values: SPEEDS, default: 'normal' }, coffee: { type: 'switch' }, ... });
//   exports.options = before.options;
//
// Then before.open(c) in start, before.tick(c) and before.action(c, p, a) while the phase is 'setup', and before.picks(c) for the lead's
// phone. c.g.opt has what they are: { speed: 'normal', coffee: true }. With nothing to choose, a game starts with the rules. From the rules
// on they stay as they are.
const { enter, INTRO, late } = require('./lib'),
  options = require('./options'),
  { fromGroups } = require('./types'),
  say = require('./say');
module.exports = (game, defs) => {
  options.add(game, defs);
  // What's possible may change at any time: somebody leaves, the host changes a setting.
  const settle = c => {
    const { options: opt, about } = options.decide(c, game);
    c.g.opt = opt;
    return about;
  };
  return {
    options: defs,
    open(c) {
      const about = settle(c);
      if (Object.keys(defs).some(key => about[game + '.' + key].shown && !about[game + '.' + key].fixed))
        enter(c, 'setup', 60);
      else enter(c, 'intro', INTRO);
    },
    action(c, p, a) {
      if (c.lead !== p) return;
      const no = a.set === undefined ? undefined : options.choose(c, game, a.set, a.v);
      settle(c);
      if (no) return no;
      if (a.go) enter(c, 'intro', INTRO);
    },
    picks: c => options.forms(c, game),
    tick(c) {
      settle(c);
      if (late(c)) enter(c, 'intro', INTRO);
    },
  };
};
// What the TV says meanwhile, and the button that ends it.
module.exports.choosing = c =>
  c.lead ? say('{name} is choosing', { name: c.lead.name }) : say('The host is choosing');
module.exports.go = (label = say('Let’s go!')) => ({ label, send: { t: 'act', a: { go: 1 } } });

// The older way, for games that still have groups: {key: {value: {label}}}, and defaults: {key: value}, or {key: [values]}.
const made = {}; // name -> what the above gives. After a restart it's only there again once somebody taps something
const older = (name, groups, defaults) => (made[name] = module.exports(name, fromGroups(groups, defaults)));
module.exports.open = (c, name, groups, defaults) => older(name, groups, defaults).open(c);
module.exports.action = (c, p, a, name, groups) => (made[name] || older(name, groups, c.g.opt)).action(c, p, a);
module.exports.picks = (c, groups) => (made[c.S.gameId] || older(c.S.gameId, groups, c.g.opt)).picks(c);
module.exports.tick = c => {
  if (made[c.S.gameId]) made[c.S.gameId].tick(c);
  else if (late(c)) enter(c, 'intro', INTRO);
};
