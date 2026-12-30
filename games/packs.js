// Which packs are on in a room, and so which games are on its menu. A pack's switch is an option like any other (options.js), in the scope
// "packs": options.json can say where it starts or lock it, the host's phone has it in Settings, and conditions can ask for packs.farm.
// The packs themselves: packs.js, next to server.js.
const say = require('./say'),
  options = require('./options'),
  { count } = require('./pools');
const LOTS = '_lots'; // the switch below a pack with questions: packs.usa_lots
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
    const its = gamesOf(id),
      n = count(id);
    defs[id] = {
      type: 'switch',
      label: name,
      sub: say.join(
        ' \u00b7 ',
        about ? say.about(about) : '',
        its.map(g => games[g].name).join(', '),
        n ? say('{n} questions', { n }) : ''
      ),
      default: on === true,
      ...(typeof on === 'string' && { defaultWhen: on }),
      // What this room has ever played stays on its menu, whatever we or the server's file think is usual.
      keep: S => its.some(g => Object.hasOwn(Object(S.plays), g)),
    };
    if (n)
      defs[id + LOTS] = {
        type: 'switch',
        label: say('Lots of them'),
        sub: say('About every second question'),
        default: false,
        when: 'packs.' + id,
      };
  }
  options.add('packs', defs);
};
const gamesOf = id => Object.keys(owner).filter(g => owner[g] === id);
// Is this game on the menu? c.packs: {pack: on}, from options.js
const isOn = (c, game) => !owner[game] || !c.packs || c.packs[owner[game]] !== false;
exports.isOn = isOn;
// May this question be asked? pack: labels.packOf(its text)
exports.asks = (c, pack) => !pack || !c.packs || c.packs[pack] !== false;
// How much of what's asked each pack should at least have here: {pack: 0.2}. All of them together leave room for the others.
exports.shares = c => {
  const out = {};
  let lots = false;
  for (const id of Object.keys(all)) {
    if (!c.packs || !c.packs[id]) continue;
    const more = c.packs[id + LOTS];
    lots = lots || more;
    if (more || all[id].share) out[id] = more ? 0.5 : all[id].share;
  }
  return { wanted: out, most: lots ? 0.8 : 0.5 };
};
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
