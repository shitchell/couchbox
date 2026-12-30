// Switches and choices on the Settings screen.
// ROOM ones are for everybody and only the host can see or change them: read them as c.settings.<id>.
// MINE ones belong to one player, on every device they play on: read them as player.prefs.<id>.
// An item with options is a choice; the first option is the default, unless default says otherwise. The rest are on/off switches, on unless default is false.
// One with many is a list of choices, none at first.
const say = require('./say'),
  { COUNTRIES } = require('./people');
exports.ROOM = [
  {
    id: 'kids',
    label: say('Kids are playing'),
    sub: say('No betting or mean tricks, and only questions that suit them'),
    default: false,
  },
  {
    id: 'botSkill',
    label: say('How good the next bot is'),
    options: { easy: say('Easy'), normal: say('Normal'), hard: say('Hard') },
    default: 'normal',
  },
  { id: 'sabotage', label: say('Sabotage'), sub: say('Pay to mess with somebody') },
  { id: 'powerups', label: say('Power-ups'), sub: say('Pay for a little edge') },
  {
    id: 'spend',
    label: say('Points to bet and spend'),
    sub: say('Points Poker always uses all of them'),
    options: { all: say('All your points'), game: say('Only from this game') },
  },
  { id: 'bets', label: say('Side bets'), sub: say('Bet on who wins while the rules are up') },
  { id: 'roundBets', label: say('Round bets'), sub: say('Bet on who gets the most points in a round') },
  { id: 'secretBets', label: say('Secret bets'), sub: say('Only show who bet what once it’s over') },
  { id: 'wagers', label: say('Wager round'), sub: say('Last question in Brain Freeze') },
  { id: 'horns', label: say('Horns'), sub: say('The honk button') },
  { id: 'shake', label: say('Screen shake'), sub: say('When someone honks like mad') },
  { id: 'snaps', label: say('Pictures of your games'), sub: say('On the rules, next time. They never leave the TV') },
  {
    id: 'tvUnits',
    label: say('Distances on the TV'),
    options: { host: say('Same as mine'), imperial: say('Miles'), metric: say('Kilometers') },
  },
  { id: 'tvLang', label: say('Language on the TV'), options: { host: say('Same as mine'), ...say.LANGUAGES } },
  {
    id: 'places',
    label: say('Questions about a place'),
    sub: say('Some questions only make sense if you grew up there'),
    options: { mix: say('Mix everyone’s'), all: say('Only ones we all know') },
  },
];
exports.MINE = [
  { id: 'lang', label: say('Language'), options: say.LANGUAGES },
  { id: 'from', label: say('Where I’m from'), sub: say('For better questions. Pick all that fit'), many: COUNTRIES },
  {
    id: 'units',
    label: say('Distances on my phone'),
    options: { auto: say('Automatic'), imperial: say('Miles'), metric: say('Kilometers') },
  },
];
// What "Kids are playing" switches off for as long as it's on. The host's own choices stay saved below it, and are back afterwards.
const NOT_FOR_KIDS = ['sabotage', 'bets', 'roundBets', 'shake'];
// The room's settings as they count right now: c.settings.
exports.now = saved => (saved.kids ? { ...saved, ...Object.fromEntries(NOT_FOR_KIDS.map(id => [id, false])) } : saved);
const standard = item =>
  item.many ? [] : item.options ? item.default || Object.keys(item.options)[0] : item.default !== false;
exports.defaults = list => Object.fromEntries(list.map(item => [item.id, standard(item)]));
// Only text will do: ['en'] would pass for 'en' otherwise.
const isKey = (choices, v) => typeof v === 'string' && Object.hasOwn(choices, v);
// Whichever of these are real choices, each once.
exports.only = (list, choices) => [...new Set(list)].filter(v => isKey(choices, v));
// The value if it's allowed for this setting, or undefined. (Phones can send anything.)
exports.check = (list, id, value) => {
  const item = list.find(x => x.id === id);
  if (!item) return undefined;
  if (item.many) return Array.isArray(value) ? exports.only(value, item.many) : undefined;
  if (!item.options) return typeof value === 'boolean' ? value : undefined;
  return isKey(item.options, value) ? value : undefined;
};
// What the Settings screen shows.
exports.show = (list, values) =>
  list.map(({ id, label, sub, options, many }) => ({
    id,
    label,
    ...(values.kids && NOT_FOR_KIDS.includes(id) ? { sub: say('Off while kids are playing'), fixed: true } : { sub }),
    ...(many
      ? { many: Object.keys(many).map(v => ({ v, label: many[v], on: values[id].includes(v) })) }
      : options
        ? { options: Object.keys(options).map(v => ({ v, label: options[v], on: values[id] === v })) }
        : { on: !!values[id] }),
  }));
