// The room's settings and each player's own: options, as a game has them (types.js). options.js decides what they are.
// ROOM ones are for everybody and only the host can see or change them: read them as c.settings.<id>. What they are can depend on
// games/options.json, and on the rules at the end of this file.
// MINE ones belong to one player, on every device they play on: read them as player.prefs.<id>.
const say = require('./say'),
  { check, draw, only, standard } = require('./types'),
  { COUNTRIES } = require('./people');
const GROWN_UPS = {
  title: say('Only grown-ups here?'),
  note: say(
    'Questions and words may not be for children. It goes back by itself when everybody has been gone for a while.'
  ),
  yes: say('Yes, only grown-ups'),
};
exports.ROOM = [
  {
    // How grown-up it may get, by the ratings in labels.js: what's asked (items.js) and which typed words are hidden (censor.js)
    id: 'level',
    type: 'choice',
    label: say('Who’s playing?'),
    sub: say('Decides which questions come up, and which words are hidden'),
    values: {
      G: { label: say('Small children too'), sub: say('No betting or mean tricks') },
      PG: { label: say('Children from about 8'), sub: say('No betting or mean tricks') },
      'PG-13': { label: say('Teenagers and up') },
      R: { label: say('Only grown-ups'), sub: say('Rude words are fine'), confirm: GROWN_UPS },
      'NC-17': { label: say('Grown-ups, no limits'), when: '"NC-17" in questions.ratings', confirm: GROWN_UPS },
    },
    default: 'PG-13',
  },
  {
    id: 'censor',
    type: 'choice',
    label: say('Rude words people type'),
    sub: say('Those that don’t suit who’s playing'),
    values: {
      stars: say('Stars: f***'),
      silly: say('Silly words: banana'),
      block: say('Don’t let them send it'),
      off: say('Leave them'),
    },
  },
  {
    id: 'botSkill',
    type: 'choice',
    label: say('How good the next bot is'),
    values: { easy: say('Easy'), normal: say('Normal'), hard: say('Hard') },
    default: 'normal',
  },
  { id: 'sabotage', type: 'switch', label: say('Sabotage'), sub: say('Pay to mess with somebody') },
  { id: 'powerups', type: 'switch', label: say('Power-ups'), sub: say('Pay for a little edge') },
  {
    id: 'spend',
    type: 'choice',
    label: say('Points to bet and spend'),
    sub: say('Points Poker always uses all of them'),
    values: { all: say('All your points'), game: say('Only from this game') },
  },
  { id: 'bets', type: 'switch', label: say('Side bets'), sub: say('Bet on who wins while the rules are up') },
  { id: 'roundBets', type: 'switch', label: say('Round bets'), sub: say('Bet on who gets the most points in a round') },
  { id: 'secretBets', type: 'switch', label: say('Secret bets'), sub: say('Only show who bet what once it’s over') },
  { id: 'wagers', type: 'switch', label: say('Wager round'), sub: say('Last question in Brain Freeze') },
  { id: 'horns', type: 'switch', label: say('Horns'), sub: say('The honk button') },
  {
    id: 'shake',
    type: 'switch',
    label: say('Screen shake'),
    sub: say('When someone honks like mad'),
    when: 'room.horns',
  },
  {
    id: 'tvUnits',
    type: 'choice',
    label: say('Distances on the TV'),
    values: { host: say('Same as mine'), imperial: say('Miles'), metric: say('Kilometers') },
  },
  {
    id: 'tvLang',
    type: 'choice',
    label: say('Language on the TV'),
    values: { host: say('Same as mine'), ...say.LANGUAGES },
  },
  {
    id: 'places',
    type: 'choice',
    label: say('Questions about a place'),
    sub: say('Some questions only make sense if you grew up there'),
    values: { mix: say('Mix everyone’s'), all: say('Only ones we all know') },
  },
];
exports.MINE = [
  { id: 'lang', type: 'choice', label: say('Language'), values: say.LANGUAGES },
  {
    id: 'from',
    type: 'many',
    label: say('Where I’m from'),
    sub: say('For better questions. Pick all that fit'),
    values: COUNTRIES,
  },
  {
    id: 'units',
    type: 'choice',
    label: say('Distances on my phone'),
    values: { auto: say('Automatic'), imperial: say('Miles'), metric: say('Kilometers') },
  },
];
// These are off while children are playing. The host's own choices stay saved below that, and are back afterwards. It's
// a rule like the ones in options.json, but it comes after those, so that none of them can switch betting on again by accident.
const NOT_FOR_KIDS = ['sabotage', 'bets', 'roundBets', 'shake'];
exports.RULES = [
  {
    when: 'room.level in ["G", "PG"]',
    set: Object.fromEntries(NOT_FOR_KIDS.map(id => ['room.' + id, false])),
    why: say('Off while kids are playing'),
  },
];
exports.defaults = list => Object.fromEntries(list.map(item => [item.id, standard(item)]));
// Whichever of these are real choices, each once.
exports.only = only;
// The value if it's allowed for this setting, or undefined. (Phones can send anything.)
exports.check = (list, id, value) => {
  const item = list.find(x => x.id === id);
  return item && check(item, value);
};
// A player's own ones, for the Settings screen. The room's: roomForms in options.js.
exports.show = (list, values) => list.map(item => ({ id: item.id, ...draw(item, values[item.id]) }));
