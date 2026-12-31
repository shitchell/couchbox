// Which packs are on in a room, and so which games are on its menu. A pack's switch is an option like any other (options.js), in the scope
// "packs": options.json can say where it starts or lock it, the host's phone has it in Settings, and conditions can ask for packs.farm.
// The packs themselves: packs.js, next to server.js.
//
// A pack with questions has more than two positions: off, on (some of its questions, see share), lots (about every second one) and only.
// In conditions that's false, true, "lots" and "only", so packs.usa holds in all but the first.
const say = require('./say'),
  options = require('./options'),
  labels = require('./labels'),
  pools = require('./pools'),
  cast = require('./cast');
const HOW = { off: say('Off'), on: say('On'), lots: say('Lots'), only: say('Only') },
  BARE = { off: false, on: true };
// What the host reads about a pack without what it needs: unmet() in needs.js, next to server.js
const missing = ({ name }) => say('Needs {pack}', { pack: name }),
  NEEDS = {
    missing,
    aside: missing,
    old: ({ name }) => say('Needs a newer {pack}', { pack: name }),
    new: ({ name }) => say('Needs an older {pack}', { pack: name }),
  };
const titled = id => id[0].toUpperCase() + id.slice(1);
let all = {}; // id -> {name, about, on, games, texts: its questions, by pool}
let owner = { __proto__: null }; // a game's id -> its pack. The others are the core
// packs: from packs.js. games: all there are. odd(text) hears what makes no sense, and note(text) what merely has no effect
exports.use = (packs, games, odd = () => {}, note = () => {}) => {
  all = Object.fromEntries(Object.entries(packs).map(([id, p]) => [id, { ...p, texts: pools.of(id) }]));
  owner = { __proto__: null };
  for (const [id, { name, games: its }] of Object.entries(all))
    for (const g of its) {
      if (!(g in games)) odd(name + ' has a game that isn’t there: ' + g);
      else if (owner[g]) odd(g + ' is in two packs, so it counts for ' + owner[g] + ' and not for ' + id);
      else owner[g] = id;
    }
  const takers = Object.keys(pools.POOLS).join(', ');
  for (const { pool, file } of pools.waiting)
    if (pool in games) odd(file + ' has no effect: ' + games[pool].name + ' takes no questions. These do: ' + takers);
    else note(file + ' waits for a game called ' + pool + ', which isn’t here. These take questions: ' + takers);
  const defs = {};
  for (const [id, { name, about, on, texts, no }] of Object.entries(all)) {
    const its = gamesOf(id),
      n = no ? 0 : Object.values(texts).flat().length, // without what it needs it's just a switch that's off
      waits = pools.waiting.filter(x => x.pack === id && !(x.pool in games)).map(x => titled(x.pool)),
      sub = [
        about ? say.about(about) : '',
        its.map(g => games[g].name).join(', '),
        n ? say('{n} questions', { n }) : '',
        waits.length ? say('Some of it is for {game}, which isn’t here', { game: waits.join(', ') }) : '',
      ];
    defs[id] = {
      ...(n ? { type: 'choice', values: HOW, bare: BARE, default: on === true ? 'on' : 'off' } : { type: 'switch', default: on === true }), // prettier-ignore
      label: name,
      sub: n
        ? (c, how) => say.join('\n', say.join(' \u00b7 ', ...sub), now(c, id, how, games))
        : say.join(' \u00b7 ', ...sub),
      ...(typeof on === 'string' && { defaultWhen: on }),
      ...(no && { no: NEEDS[no.why](no) }),
      // What this room has ever played stays on its menu, whatever we or the server's file think is usual.
      keep: S => its.some(g => Object.hasOwn(Object(S.plays), g)),
    };
  }
  options.add('packs', defs);
};
// What its questions do in this room right now, for the host.
function now(c, id, how, games) {
  const { texts } = all[id],
    level = c.settings.level;
  if (
    !Object.values(texts)
      .flat()
      .some(t => labels.within(labels.of(t), level))
  )
    return say('Not at tonight’s level: see “Suitable for”');
  if (how === 'off') return '';
  if (how !== 'only') {
    const [first] = only(c);
    if (first) return say('Not now, as {pack} is on “Only”', { pack: all[first].name });
    return how === 'lots' ? say('About every second question') : '';
  }
  const { S = {}, near = [] } = c,
    // Between games it's about everybody who'd play the next one
    who = S.screen === 'game' ? c : Object.create(c, { here: { value: near.filter(p => !p.sit) } }),
    left = Object.entries(texts)
      .map(([pool, its]) => [
        games[pool].name,
        require('./items').left(
          who,
          its.filter(t => peopled(who, pool, t))
        ),
      ])
      .filter(([, n]) => n);
  return left.length
    ? say('Still new here: {list}. After that the usual ones', { list: left.map(x => x.join(' ')).join(', ') })
    : say('Nothing new here for you, so the usual ones come');
}
// Are there enough people here for those that a question draws (cast.js)? A host who's still alone needn't hear that there aren't.
function peopled(c, pool, text) {
  const { near = [] } = c;
  if (near.length < 2 || !pools.POOLS[pool].people) return true;
  const item = pools.POOLS[pool].items.get(text);
  return cast.works(c, text, pools.choices(pool, item), near.find(p => !p.sit) || near[0]);
}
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
    const more = c.packs[id] !== true;
    lots = lots || more;
    if (more || all[id].share) out[id] = more ? 0.5 : all[id].share;
  }
  return { wanted: out, most: lots ? 0.8 : 0.5 };
};
// The packs that are on "Only", if there are any. Two of them share.
const only = c => Object.keys(all).filter(id => c.packs && c.packs[id] === 'only');
exports.only = only;
// The pack a game is in, or undefined: it's in the core.
exports.of = game => owner[game];
// The scripts and styles that a game's pack has for a page, 'tv' or 'play': [address], what both need first. undefined: none.
exports.scripts = (game, page) => {
  const { base, files } = (owner[game] && all[owner[game]].pages) || { files: [] },
    code = files.filter(f => /\.(js|css)$/.test(f)),
    list = [...code.filter(f => !/^(tv|play)/.test(f)), ...code.filter(f => f.startsWith(page))];
  return list.length ? list.map(f => base + f) : undefined;
};
// Where a picture of a game is: in its pack, or with ours in public/
exports.address = (game, file) => {
  const { base, files } = (owner[game] && all[owner[game]].pages) || { files: [] };
  return (files.includes(file) ? base : '/') + file;
};
// For the log: "Arcade 1.0, USA 1.0 (127 questions)"
exports.summary = () =>
  Object.values(all)
    .filter(p => !p.no)
    .map(({ name, version, texts }) => {
      const n = Object.values(texts).flat().length;
      return name + (version ? ' ' + version : '') + (n ? ' (' + n + ' questions)' : '');
    })
    .join(', ');
exports.names = () => Object.values(all).map(p => p.name);
// Can the host start it? Also when its pack is off, as they could switch it on, unless whoever runs the server says it stays off.
exports.canStart = (c, game) => {
  if (isOn(c, game)) return true;
  const { shown, fixed } = options.decide(c).about['packs.' + owner[game]];
  return shown && !fixed;
};
// Packs with games that are off and that the host could switch on: [{name, games: their names}]
exports.off = c => {
  const { about } = options.decide(c);
  return Object.keys(all)
    .filter(id => {
      const { value, shown, fixed } = about['packs.' + id];
      return [false, 'off'].includes(value) && shown && !fixed && gamesOf(id).length;
    })
    .map(id => ({ name: all[id].name, games: gamesOf(id).map(g => c.games[g].name) }));
};
// The same for the host's menu, or null.
exports.more = c => {
  const off = exports.off(c);
  if (!off.length) return null;
  return {
    label: say('More games'),
    sub: off.map(p => p.name + ': ' + p.games.join(', ')).join(' \u00b7 '),
    open: 'packs',
  };
};
