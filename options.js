// `npm run options`: every option that games have before they start, what it is until somebody chooses, and whether people see it. Change
// that in games/options.json, as {"game": {"option": {"default": "value", "show": false}}}. Saving it is enough: no restart.
const { games } = require('./games'),
  setup = require('./games/setup'),
  say = require('./games/say'),
  { known, shown, standards } = setup._;
for (const [id, game] of Object.entries(games)) {
  // Only games with options call setup.open(), and right at the start.
  const p = { id: 'p', name: 'P', score: 0, bank: 2000, prefs: {} },
    c = {
      S: { gameId: id, prefs: {} },
      g: { ids: ['p'], n: 0 },
      now: 0,
      speed: 1,
      players: [p],
      here: [p, p, p],
      lead: p,
    };
  try {
    game.start(c);
  } catch {
    // it wants a real room, so it has no options, or has shown them by now
  }
  if (!known[id]) continue;
  const { groups, defaults } = known[id],
    now = standards(id, groups, defaults);
  console.log(`\n${id}  (${say.render('en', game.name)})`);
  for (const [key, values] of Object.entries(groups)) {
    const on = v => [].concat(now[key]).includes(v);
    console.log(
      `  ${key.padEnd(10)} ${shown(id, key) ? 'shown ' : 'hidden'}  ` +
        Object.keys(values)
          .map(v => (on(v) ? `[${v}]` : v))
          .join('  ')
    );
  }
}
console.log('\n[ ] is the default.');
