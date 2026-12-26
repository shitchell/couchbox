// Switches and choices on the Settings screen.
// ROOM ones are for everybody and only the host can see or change them: read them as c.settings.<id>.
// MINE ones belong to one player, on every device they play on: read them as player.prefs.<id>.
// An item with options is a choice; the first option is the default. The rest are on/off switches, on unless default is false.
exports.ROOM = [
  { id: 'sabotage', label: 'Sabotage', sub: 'Pay to mess with somebody' },
  { id: 'powerups', label: 'Power-ups', sub: 'Pay for a little edge' },
  { id: 'bets', label: 'Side bets', sub: 'Bet on who wins while the rules are up' },
  { id: 'wagers', label: 'Wager round', sub: 'Last question in Brain Freeze' },
  { id: 'horns', label: 'Horns', sub: 'The honk button' },
  { id: 'shake', label: 'Screen shake', sub: 'When someone honks like mad' },
  {
    id: 'tvUnits',
    label: 'Distances on the TV',
    options: { host: 'Same as mine', imperial: 'Miles', metric: 'Kilometers' },
  },
];
exports.MINE = [
  { id: 'units', label: 'Distances on my phone', options: { auto: 'Local', imperial: 'Miles', metric: 'Kilometers' } },
];
const standard = item => (item.options ? Object.keys(item.options)[0] : item.default !== false);
exports.defaults = list => Object.fromEntries(list.map(item => [item.id, standard(item)]));
// The value if it's allowed for this setting, or undefined. (Phones can send anything.)
exports.check = (list, id, value) => {
  const item = list.find(x => x.id === id);
  if (!item) return undefined;
  if (!item.options) return typeof value === 'boolean' ? value : undefined;
  return Object.hasOwn(item.options, value) ? value : undefined;
};
// What the Settings screen shows.
exports.show = (list, values) =>
  list.map(({ id, label, sub, options }) => ({
    id,
    label,
    sub,
    ...(options
      ? { options: Object.keys(options).map(v => ({ v, label: options[v], on: values[id] === v })) }
      : { on: !!values[id] }),
  }));
