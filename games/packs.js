// Which packs are on in a room, and so which games are on its menu. A pack's switch is an option like any other (options.js), in the scope
// "packs": options.json can say where it starts or lock it, the host's phone has it in Settings, and conditions can ask for packs.farm.
// The packs themselves: packs.js, next to server.js.
const say = require('./say'),
  options = require('./options');
let all = {}; // id -> {name, about, on, games}
let owner = { __proto__: null }; // a game's id -> its pack. The others are the core
// packs: from packs.js. games: all there are. odd(text) hears what makes no sense
exports.use = (packs, games, odd = () => {}) => {
  all = packs;
  owner = { __proto__: null };
  for (const [id, { name, games: its }] of Object.entries(packs))
    for (const g of its) {
      if (!(g in games)) odd(name + ' has a game that isn’t there: ' + g);
      else if (owner[g]) odd(g + ' is in two packs, so it counts for ' + owner[g] + ' and not for ' + id);
      else owner[g] = id;
    }
  const defs = {};
  for (const [id, { name, about, on }] of Object.entries(packs)) {
    const its = gamesOf(id);
    defs[id] = {
      type: 'switch',
      label: name,
      sub: say.join(' \u00b7 ', about ? say.about(about) : '', its.map(g => games[g].name).join(', ')),
      default: on === true,
      ...(typeof on === 'string' && { defaultWhen: on }),
      // What this room has ever played stays on its menu, whatever we or the server's file think is usual.
      keep: S => its.some(g => Object.hasOwn(Object(S.plays), g)),
    };
  }
  options.add('packs', defs);
};
const gamesOf = id => Object.keys(owner).filter(g => owner[g] === id);
// Is this game on the menu? c.packs: {pack: on}, from options.js
const isOn = (c, game) => !owner[game] || !c.packs || c.packs[owner[game]] !== false;
exports.isOn = isOn;
// The pack a game is in, or undefined: it's in the core.
exports.of = game => owner[game];
exports.names = () => Object.values(all).map(p => p.name);
// Can the host start it? Also when its pack is off, as they could switch it on, unless whoever runs the server says it stays off.
exports.canStart = (c, game) => {
  if (isOn(c, game)) return true;
  const { shown, fixed } = options.decide(c).about['packs.' + owner[game]];
  return shown && !fixed;
};
// For the host's menu: what could be switched on as well, or null.
exports.more = c => {
  const { about } = options.decide(c),
    off = Object.keys(all).filter(id => {
      const { value, shown, fixed } = about['packs.' + id];
      return !value && shown && !fixed && gamesOf(id).length;
    });
  if (!off.length) return null;
  return {
    label: say('More games'),
    sub: off
      .map(
        id =>
          all[id].name +
          ': ' +
          gamesOf(id)
            .map(g => c.games[g].name)
            .join(', ')
      )
      .join(' \u00b7 '),
    open: 'packs',
  };
};
