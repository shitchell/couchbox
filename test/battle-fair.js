// Usage: node test/battle-fair.js [battles for each line, default 100] [what: order, skill, maps] [players, such as 2,4]
// Is Paper Army fair, among people who know what they're doing? Bots that use cover (test/battle-skilled.js) and the usual ones, on
// sheets with good cover, as the usual bots draw them, and with hardly any. Not part of npm test, but battle-skill.js uses it.
const { battle } = require('./battle-bench'),
  usual = require('../bots/brains/battle'),
  skilled = require('./battle-skilled'),
  paper = require('../games/paper'),
  { DASHES } = require('../games/battle')._;
const { W, H } = paper,
  any = (a, b) => a + Math.random() * (b - a);

// ---- sheets: what n players draw, two shapes each
const MAPS = {
  // Walls with a bend, all over the sheet: something to stand behind, and an end to look around
  good(n) {
    const spots = [];
    for (let far = 330; spots.length < 2 * n; far *= 0.97) {
      const p = [any(170, W - 170), any(150, H - 150)];
      if (spots.every(q => paper.dist(...p, ...q) > far)) spots.push(p);
    }
    return spots.map(([x, y]) => {
      const a = any(0, 6.28),
        turn = any(1, 1.9) * (Math.random() < 0.5 ? -1 : 1),
        arm = any(110, 190) * (n > 4 ? 0.75 : 1),
        p = [];
      for (let k = 6; k >= 0; k--) p.push(x + (Math.cos(a) * arm * k) / 6, y + (Math.sin(a) * arm * k) / 6);
      for (let k = 1; k <= 6; k++) p.push(x + (Math.cos(a + turn) * arm * k) / 6, y + (Math.sin(a + turn) * arm * k) / 6); // prettier-ignore
      return p.map((v, i) => Math.round(Math.max(8, Math.min((i % 2 ? H : W) - 8, v))));
    });
  },
  usual: () => null,
  // Pebbles
  bare: n =>
    Array.from({ length: 2 * n }, () => {
      const x = any(80, W - 80),
        y = any(80, H - 80),
        r = any(16, 26);
      return Array.from({ length: 13 }, (_, k) => [x + r * Math.cos(k / 1.9), y + r * Math.sin(k / 1.9)]).flat().map(Math.round); // prettier-ignore
    }),
};
const pct = (x, digits = 0) => (100 * x).toFixed(digits) + '%';
// n players, all as good as each other: who wins, by their place in the order
function order(n, map, opt, brain, games) {
  const wins = Array(n).fill(0);
  let secs = 0,
    rounds = 0,
    ties = 0;
  for (let k = 0; k < games; k++) {
    const r = battle(n, { shapes: '2', placing: 'base', ...opt }, 0.6, { as: () => ({ brain }), lines: MAPS[map](n) });
    r.won.forEach(id => (wins[r.g.order.indexOf(id)] += 1 / r.won.length));
    secs += r.secs / games;
    rounds += r.rounds / games;
    ties += r.tie / games;
  }
  return { wins: wins.map(x => x / games), secs, rounds, ties, off: Math.sqrt((1 / n) * (1 - 1 / n) / games) }; // prettier-ignore
}
// One of n plays differently than the rest: how often that one wins
function skill(n, map, opt, one, rest, games) {
  let won = 0;
  for (let k = 0; k < games; k++) {
    const r = battle(n, { shapes: '2', placing: 'base', ...opt }, 0.6, { as: i => (i ? rest : one), lines: MAPS[map](n) }); // prettier-ignore
    if (r.won.includes('p0')) won += 1 / r.won.length;
  }
  return won / games;
}
// What Shaun looks for in a base, for every piece right after everybody has placed theirs: {risk: the best shot an enemy has in their
// next turn, seen: how many dashes until one can see it, hidden: nobody can within a turn, or only from where a hit is unlikely,
// pop: how many dashes until it has a shot worth trying, and back: and from there into cover}
function bases(g) {
  const { onFoot, seenFrom, reach, bestShot } = skilled._,
    { ink, room } = paper.build(g.ink.filter(t => t[0] === 'l').map(t => t.slice(2))),
    men = g.men.map((m, i) => ({ ...m, i }));
  return men.map(m => {
    const s = { ink, room, mine: men.filter(q => q.w === m.w), others: men.filter(q => q.w !== m.w) },
      far = onFoot(s, s.others),
      { risk, dashes } = seenFrom(s, m.x, m.y, far),
      out = reach(s, m, DASHES).filter(q => bestShot(s, q.x, q.y).p > 0.25)[0],
      back = out && reach(s, { ...m, ...out, i: m.i }, 3).find(q => seenFrom(s, q.x, q.y, far).risk < 0.25);
    return { risk, seen: dashes, hidden: risk < 0.25, pop: out ? out.n : Infinity, back: back ? back.n : Infinity };
  });
}
function maps(n, map, brain, games) {
  const all = [],
    share = f => all.filter(f).length / all.length;
  for (let k = 0; k < games; k++) {
    const stop = new Error('enough');
    try {
      battle(n, { shapes: '2', placing: 'base' }, 0.6, { as: () => ({ brain }), lines: MAPS[map](n), placed: g => { all.push(...bases(g)); throw stop; } }); // prettier-ignore
    } catch (e) {
      if (e !== stop) throw e;
    }
  }
  return { hidden: share(m => m.hidden), far: share(m => m.seen > DASHES), ideal: share(m => m.hidden && m.pop <= 2 && m.back <= 2), pop: share(m => m.pop <= 2 && m.back <= 2) }; // prettier-ignore
}
module.exports = { MAPS, order, skill, maps, bases };

if (require.main === module) {
  const games = +process.argv[2] || 100,
    what = process.argv[3] || 'maps,skill,order',
    players = (process.argv[4] || '2,3,4,6,8').split(',').map(Number),
    brains = { skilled, usual };
  for (const n of players) {
    if (what.includes('maps'))
      for (const map of Object.keys(MAPS))
        for (const [name, brain] of Object.entries(brains)) {
          const r = maps(n, map, brain, Math.ceil(games / 3));
          console.log(`maps  ${n} players, ${map.padEnd(5)} sheet, ${name.padEnd(7)} bases: safe in the first turn ${pct(r.hidden)}, unseen for over ${DASHES} dashes ${pct(r.far)}, out in 1-2 and back in 1-2 ${pct(r.pop)}, safe and that ${pct(r.ideal)}`); // prettier-ignore
        }
    if (what.includes('skill'))
      for (const map of Object.keys(MAPS)) {
        const a = skill(n, map, {}, { brain: skilled }, {}, games),
          b = skill(n, map, {}, { skill: 0.95 }, { skill: 0.35 }, games);
        console.log(`skill ${n} players, ${map.padEnd(5)} sheet, fair ${pct(1 / n)}: the one who uses cover wins ${pct(a)}, the one with the steady hand ${pct(b)}`); // prettier-ignore
      }
    if (what.includes('order'))
      for (const map of Object.keys(MAPS))
        for (const [name, brain] of Object.entries(brains))
          for (const opening of ['half', 'full']) {
            const r = order(n, map, { opening }, brain, games);
            console.log(`order ${n} players, ${map.padEnd(5)} sheet, ${name.padEnd(7)}, first turn ${opening}, fair ${pct(1 / n)} (+-${pct(r.off, 1)}): ${r.wins.map(x => pct(x, 1)).join(' ')}; rounds ${r.rounds.toFixed(1)}, minutes ${(r.secs / 60).toFixed(1)}, ties ${pct(r.ties)}`); // prettier-ignore
          }
  }
}
