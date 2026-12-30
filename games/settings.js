// The room's settings and each player's own: options, as a game has them (types.js). options.js decides what they are.
// ROOM ones are for everybody and only the host can see or change them: read them as c.settings.<id>. What they are can depend on
// games/options.json, and on the rules at the end of this file.
// MINE ones belong to one player, on every device they play on: read them as player.prefs.<id>.
const say = require('./say'),
  { check, draw, only, standard } = require('./types'),
  { FROM } = require('./people');
// The sections of Settings, in order. An option says in its section which one it's in; one without, or with one that isn't here, comes in the
// last. Only those with something in them are shown. The page adds the bots, and where everybody is from (public/play-settings.js).
// short: what an option is called in the line that sums up its section, if its label is long. '' for just what it is.
exports.SECTIONS = [
  { id: 'people', label: say('Who’s playing') },
  { id: 'packs', label: say('Packs') },
  { id: 'bets', label: say('Bets and points') },
  { id: 'tricks', label: say('Tricks and noise') },
  { id: 'tv', label: say('The TV') },
  { id: 'bots', label: say('Bots') },
  { id: 'other', label: say('Other') },
];
exports.sectionOf = def => (exports.SECTIONS.some(s => s.id === def.section) ? def.section : 'other');
exports.ROOM = [
  {
    id: 'kids',
    section: 'people',
    short: say('Kids'),
    type: 'switch',
    label: say('Kids are playing'),
    sub: say('No betting or mean tricks, and only questions that suit them'),
    default: false,
  },
  {
    id: 'botSkill',
    section: 'bots',
    short: say('Skill'),
    type: 'choice',
    label: say('How good the next bot is'),
    values: { easy: say('Easy'), normal: say('Normal'), hard: say('Hard') },
    default: 'normal',
  },
  { id: 'sabotage', section: 'tricks', type: 'switch', label: say('Sabotage'), sub: say('Pay to mess with somebody') },
  { id: 'powerups', section: 'tricks', type: 'switch', label: say('Power-ups'), sub: say('Pay for a little edge') },
  {
    id: 'spend',
    section: 'bets',
    short: say('To spend'),
    type: 'choice',
    label: say('Points to bet and spend'),
    sub: say('Points Poker always uses all of them'),
    values: { all: say('All your points'), game: say('Only from this game') },
  },
  {
    id: 'bets',
    section: 'bets',
    type: 'switch',
    label: say('Side bets'),
    sub: say('Bet on who wins while the rules are up'),
  },
  {
    id: 'roundBets',
    section: 'bets',
    type: 'switch',
    label: say('Round bets'),
    sub: say('Bet on who gets the most points in a round'),
  },
  {
    id: 'secretBets',
    section: 'bets',
    type: 'switch',
    label: say('Secret bets'),
    sub: say('Only show who bet what once it’s over'),
  },
  {
    id: 'wagers',
    section: 'bets',
    type: 'switch',
    label: say('Wager round'),
    sub: say('Last question in Brain Freeze'),
  },
  { id: 'horns', section: 'tricks', type: 'switch', label: say('Horns'), sub: say('The honk button') },
  {
    id: 'shake',
    section: 'tricks',
    type: 'switch',
    label: say('Screen shake'),
    sub: say('When someone honks like mad'),
    when: 'room.horns',
  },
  {
    id: 'tvUnits',
    section: 'tv',
    short: say('Distances'),
    type: 'choice',
    label: say('Distances on the TV'),
    values: { host: say('Same as mine'), imperial: say('Miles'), metric: say('Kilometers') },
  },
  {
    id: 'tvLang',
    section: 'tv',
    short: say('Language'),
    type: 'choice',
    label: say('Language on the TV'),
    values: { host: say('Same as mine'), ...say.LANGUAGES },
  },
  {
    id: 'snaps',
    section: 'tv',
    type: 'switch',
    label: say('Pictures of your games'),
    sub: say('On the rules, next time. They never leave the TV'),
  },
  {
    id: 'places',
    section: 'people',
    short: say('Places'),
    type: 'choice',
    label: say('Questions about a place'),
    sub: say('Some questions only make sense if you grew up there'),
    values: { mix: say('Mix everyone’s'), all: say('Only ones we all know') },
  },
];
exports.MINE = [
  { id: 'lang', type: 'choice', short: '', label: say('Language'), values: say.LANGUAGES },
  {
    ...FROM,
    id: 'from',
    short: '',
    label: say('Where I’m from'),
    sub: say('For better questions. Pick all that fit'),
  },
  {
    id: 'units',
    short: say('Distances'),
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
// A player's own ones, for the Settings screen. The room's: forms in options.js.
exports.mine = (c, p) =>
  exports.MINE.map(item => ({
    id: item.id,
    short: item.short,
    ...draw(item, p.prefs[item.id], { of: 'mine.' + item.id, none: item.none && item.none(c, p) }),
  }));
