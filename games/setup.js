// The options screen before a game (speed, edges, theme). What the options are: types.js. What they are right now,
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
