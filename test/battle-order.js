// Usage: node test/battle-order.js MINUTES PROCESSES cells.json. Paper Army: who wins, by place in the order, between equally skilled
// bots, in many processes at once. Not part of npm test.
// cells.json: [{n, map, opt, eager: whether whoever goes first places to shoot, had: battles there are already}], and the emptiest one is
// always next. Prints a line of JSON for each: sums that can be added to those of another run. again, moved: with {"together":"all"},
// how many had to pick another spot, and how many armies were moved in the end.
const { fork } = require('child_process'),
  fs = require('fs'),
  { order } = require('./battle-fair'),
  skilled = require('./battle-skilled');
const GAMES = 4; // at a time

if (process.send) {
  process.on('message', ({ n, map, opt, eager }) => {
    const first = skilled.as(opt.opening);
    process.send(order(n, map, opt, eager ? (g, id) => (g.order && g.order[0] === id ? first : skilled) : skilled, GAMES)); // prettier-ignore
  });
} else {
  const [minutes, processes, file] = process.argv.slice(2),
    end = Date.now() + minutes * 60000,
    cells = JSON.parse(fs.readFileSync(file, 'utf8')).map(c => ({ ...c, games: 0, sums: null })),
    FIELDS = ['wins', 'safe', 'near', 'lost'];
  let busy = 0;
  for (let i = 0; i < +processes; i++) {
    const child = fork(__filename);
    let cell = null;
    const next = () => {
      if (Date.now() > end) return child.disconnect();
      // As far from the error that's wanted as possible: a share of 1/n needs fewer battles when there are many
      const need = c => ((c.had || 0) + c.games + (c.out || 0)) / ((1 / c.n) * (1 - 1 / c.n));
      cell = cells.reduce((a, b) => (need(b) < need(a) ? b : a));
      cell.out = (cell.out || 0) + GAMES;
      child.send(cell);
    };
    child.on('message', r => {
      const s = (cell.sums = cell.sums || { ...Object.fromEntries(FIELDS.map(f => [f, Array(cell.n).fill(0)])), rounds: 0, secs: 0, ties: 0, again: 0, moved: 0 }); // prettier-ignore
      for (const f of FIELDS) r[f].forEach((x, k) => (s[f][k] += x * GAMES));
      for (const f of ['rounds', 'secs', 'ties', 'again', 'moved']) s[f] += r[f] * GAMES;
      cell.games += GAMES;
      cell.out -= GAMES;
      next();
    });
    busy++;
    child.on('exit', () => {
      if (--busy) return;
      for (const { n, map, opt, eager, games, sums } of cells) console.log(JSON.stringify({ n, map, opt, eager, games, sums })); // prettier-ignore
    });
    next();
  }
}
