// The room's settings and each player's own: options, as a game has them (types.js). options.js decides what they are.
// ROOM ones are for everybody and only the host can see or change them: read them as c.settings.<id>. What they are can depend on
// games/options.json, and on the rules at the end of this file.
// MINE ones belong to one player, on every device they play on: read them as player.prefs.<id>.
const say = require('./say'),
  { check, draw, only, standard } = require('./types'),
  { COUNTRIES } = require('./people');
exports.ROOM = [
  {
    id: 'kids',
    type: 'switch',
    label: say('Kids are playing'),
    sub: say('No betting or mean tricks, and only questions that suit them'),
    default: false,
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
    id: 'snaps',
    type: 'switch',
    label: say('Pictures of your games'),
    sub: say('On the rules, next time. They never leave the TV'),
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
// "Kids are playing" switches these off for as long as it's on. The host's own choices stay saved below that, and are back afterwards. It's
// a rule like the ones in options.json, but it comes after those, so that none of them can switch betting on again by accident.
const NOT_FOR_KIDS = ['sabotage', 'bets', 'roundBets', 'shake'];
exports.RULES = [
  {
    when: 'room.kids',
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
