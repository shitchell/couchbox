// `npm run options`: every option that games have before they start, and the room's settings: what each can be, what it is now, and why. And
// what's wrong with games/options.json, which is where to change that (docs/NOTES.md, Options). Saving it is enough: no restart.
//   npm run options -- snake room packs                only these. packs: which are on (packs.js)
//   npm run options -- battle players.count=8          what if there were eight? room.level=G and options.pieces=5 are as if chosen by hand
//   npm run options -- ABCD                            as it is in that room, with what people chose there
const fs = require('fs'),
  path = require('path'),
  { censor, games, labels, options, optionsCheck, say } = require('./games');
const { check } = require('./games/types');
const words = process.argv.slice(2),
  stop = why => {
    console.error(why);
    process.exit(1);
  },
  en = v => say.render('en', v),
  show = v => (typeof v === 'string' ? v : JSON.stringify(v));

// ---- what was asked for
let S = { screen: 'menu', settings: {}, chosen: {}, players: [] },
  code = null;
const only = [],
  assume = { players: {}, tv: { on: true } },
  byHand = { room: {}, packs: {}, options: {} }; // options: for whichever games are listed
for (const w of words) {
  const [, name, value] = /^([\w.-]+)=(.*)$/s.exec(w) || [];
  if (name) {
    let v = value;
    try {
      v = JSON.parse(value);
    } catch {
      // a word, such as snake
    }
    const [first, second] = name.split('.');
    if ((options.ALWAYS.includes(first) && options.known[first][second]) || (first === 'options' && second))
      byHand[first][second] = v;
    else if (Object.hasOwn(options.ABOUT, name)) (assume[first] = assume[first] || {})[second] = v;
    else stop('There’s no ' + name + '. There’s room.*, packs.*, options.*, ' + Object.keys(options.ABOUT).join(', '));
  } else if (options.ALWAYS.includes(w) || Object.hasOwn(games, w)) only.push(w);
  else if (/^[A-Z]{4}$/.test(w)) {
    code = w;
    const file = path.join(process.env.ROOMS || path.join(__dirname, 'rooms'), w + '.json');
    if (!fs.existsSync(file)) stop('No room ' + w + ' in ' + path.dirname(file));
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    S = {
      ...saved,
      settings: saved.chosen ? saved.settings : options.onlyChosen(saved.settings),
    };
    delete assume.tv.on;
  } else
    stop(
      'What’s ' + w + '? A game (' + Object.keys(games).join(', ') + '), room, packs, a room’s code, or players.count=8'
    );
}
S.settings = { ...S.settings, ...byHand.room };
S.chosen = { ...S.chosen, packs: { ...(S.chosen || {}).packs, ...byHand.packs } };
// Without a room, four made-up people, or as many as asked for: games count them themselves too. In a room, whoever was there.
const { count, people, bots = 0, locked = 0 } = assume.players,
  crowd = Array.from({ length: count ?? (people ?? 4 - bots) + bots }, (_, i) => ({
    id: 'p' + i,
    name: 'P' + i,
    prefs: {},
    bot: i < bots,
    little: i >= bots && i < bots + locked,
  })),
  near = code && count === undefined && people === undefined ? S.players.filter(p => !p.left) : crowd,
  c = {
    S,
    near,
    here: near.filter(p => !p.sit),
    players: near,
    assume,
    host: S.players.find(p => p.id === S.hostId) || near[0],
  };

// ---- the options
const WHY = {
  ours: () => '',
  start: () => 'as the server was started',
  kept: () => 'played in this room before',
  file: () => 'default in options.json',
  hand: () => (code ? 'chosen in this room' : 'as if chosen by hand'),
  default: r =>
    r.evening ? 'as the evening is “' + r.evening + '”' : 'default of rule ' + r.n + ': ' + (r.when || 'always'),
  set: r => (r.n ? 'set by rule ' + r.n : 'set') + ': ' + (r.when || 'always'),
  no: () => 'it lacks what it needs: npm run packs',
  left: () => 'nothing else is possible',
};
function list(scope, title) {
  const defs = options.known[scope],
    always = options.ALWAYS.includes(scope),
    hand =
      !always && Object.keys(byHand.options).length
        ? { [scope]: { ...(S.chosen || {})[scope], ...byHand.options } }
        : {},
    at = { ...c, S: { ...S, chosen: { ...S.chosen, ...hand } } },
    { about } = options.decide(at, always ? undefined : scope),
    wide = Math.max(...Object.keys(defs).map(k => k.length));
  console.log('\n' + scope + '  (' + title + ')');
  for (const [key, v] of Object.entries(always ? byHand[scope] : byHand.options))
    if (defs[key] && check(defs[key], v) === undefined)
      console.log('  !! ' + key + ' can’t be ' + show(v) + ', only ' + options.range(defs[key]));
  for (const [key, def] of Object.entries(defs)) {
    const { value, there, shown, by, rule } = about[scope + '.' + key],
      is = v => [].concat(value).includes(v),
      all = def.values
        ? Object.keys(def.values).map(v => (is(v) ? '[' + v + ']' : v)).join('  ') // prettier-ignore
        : def.type === 'switch'
          ? value ? '[on]  off' : 'on  [off]' // prettier-ignore
          : '[' + value + ']  ' + options.range(def).replace('a number ', '');
    const why = there ? WHY[by](rule) : '';
    console.log(
      '  ' +
        [
          key.padEnd(wide),
          def.type.padEnd(6),
          !there ? 'not now' : shown ? 'shown  ' : 'hidden ',
          there ? all : 'only when ' + def.when,
        ].join('  ') + // prettier-ignore
        (why ? '    <- ' + why : '')
    );
  }
}
const wanted = id => !only.length || only.includes(id);
if (wanted('room')) list('room', 'Settings, for everyone');
if (wanted('packs')) list('packs', 'Settings, Packs');
for (const [id, game] of Object.entries(games)) if (wanted(id) && game.options) list(id, en(game.name));
console.log('\n[ ] is what it is now.' + (code ? '' : ' "shown" is on the host’s phone, and can be changed there.'));

// ---- conditions, and what's wrong
const world = options.look(c);
console.log('\nIn conditions: room.*, packs.*, options.* (of the game that’s being chosen), and these, which are now');
for (const [name, about] of Object.entries(options.ABOUT)) {
  const [first, second] = name.split('.');
  console.log('  ' + name.padEnd(18) + show(world[first][second] ?? null).padEnd(8) + ' ' + about);
}
for (const what of [...labels.wrong, ...censor.wrong.map(l => 'censor.txt has a line nobody can read: ' + l)])
  console.log('\n!! ' + what);
const wrong = optionsCheck.problems(games);
console.log(
  wrong.length ? '\n!! games/options.json:\n' + wrong.map(w => '  - ' + w).join('\n') : '\ngames/options.json is fine.'
);
