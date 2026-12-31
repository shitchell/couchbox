// Usage: node test/battle-fair.js [battles for each line, default 100] [what: maps,skill,order,clash] [players, such as 2,4]
//   [sheets: good,usual,bare] [bots: skilled, usual or both] [options as JSON]
// Is Paper Army fair, among people who know what they're doing? Bots that use cover (test/battle-skilled.js) and the usual ones, on
// sheets with good cover, as the usual bots draw them, and with hardly any. Not part of npm test, but battle-skill.js uses it.
const { battle } = require('./battle-bench'),
  usual = require('../bots/brains/battle'),
  skilled = require('./battle-skilled'),
  paper = require('../games/paper'),
  { DASHES, dims } = require('../games/battle')._;
// The paper, as the bot wants it
const z = g => { const { R, DASH, SHOT } = dims(g); return { r: R, dash: DASH, shot: SHOT }; }; // prettier-ignore
const { W, H } = paper,
  any = (a, b) => a + Math.random() * (b - a);

// ---- sheets: what n players draw, two shapes each
const MAPS = {
  // Bunkers: a long wall with an arm at each end, open to one side, turned any way. Room for a base, and two ends to look around
  good(n) {
    const spots = [],
      size = n > 4 ? 0.75 : 1;
    for (let far = 420; spots.length < 2 * n; far *= 0.98) {
      const p = [any(190, W - 190), any(170, H - 170)];
      if (spots.every(q => paper.dist(...p, ...q) > far)) spots.push(p);
    }
    return spots.map(([x, y]) => {
      const a = any(0, 6.28),
        [long, arm] = [any(200, 300) * size, any(90, 170) * size],
        // Along the wall, and away from it
        at = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)];
      return [at(-long / 2, arm), at(-long / 2, 0), at(0, -20), at(long / 2, 0), at(long / 2, arm * any(0.2, 1))]
        .flat()
        .map((v, i) => Math.round(Math.max(8, Math.min((i % 2 ? H : W) - 8, v))));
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
    ties = 0,
    again = 0,
    moved = 0;
  // By place in the order as well: bases that are safe in the first turn, how far the nearest enemy is then, and pieces lost by the
  // time everybody has had two turns
  const safe = Array(n).fill(0),
    near = Array(n).fill(0),
    lost = Array(n).fill(0);
  for (let k = 0; k < games; k++) {
    const r = battle(n, { shapes: '2', placing: 'base', ...opt }, 0.6, {
      as: (i, g) => ({ brain: typeof brain === 'function' ? brain(g, 'p' + i) : brain }),
      lines: MAPS[map](n),
      placed(g) {
        const all = bases(g),
          at = m => g.order.indexOf(g.who[m.w]);
        g.men.forEach((m, i) => {
          safe[at(m)] += all[i].hidden / g.size / games;
          near[at(m)] +=
            Math.min(...g.men.filter(q => q.w !== m.w).map(q => paper.dist(m.x, m.y, q.x, q.y))) / g.size / games;
        });
      },
      round(g) {
        if (g.round === 3) g.men.forEach(m => (lost[g.order.indexOf(g.who[m.w])] += (m.s === 2) / g.size / games));
      },
    });
    r.won.forEach(id => (wins[r.g.order.indexOf(id)] += 1 / r.won.length));
    secs += r.secs / games;
    rounds += r.rounds / games;
    ties += r.tie / games;
    again += r.again / games;
    moved += r.moved / games;
  }
  return { wins: wins.map(x => x / games), safe, near, lost, secs, rounds, ties, again, moved, off: Math.sqrt((1 / n) * (1 - 1 / n) / games) }; // prettier-ignore
}
// Everybody places at once: how many armies of a battle have to pick another spot, and how many are moved in the end
function clash(n, map, opt, brain, games) {
  const all = Array.from({ length: games }, () => battle(n, { shapes: '2', placing: 'base', together: 'all', ...opt }, 0.6, { as: () => ({ brain }), lines: MAPS[map](n), toPlace: true })), // prettier-ignore
    mean = k => all.reduce((s, r) => s + r[k], 0) / games;
  return { again: mean('again'), moved: mean('moved') };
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
  skilled._.on(z(g));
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
// Would a piece of the first player be safe at some place or other on this sheet, with everybody else where they are?
function anywhere(g) {
  skilled._.on(z(g));
  const { onFoot, seenFrom } = skilled._,
    { ink, room } = paper.build(g.ink.filter(t => t[0] === 'l').map(t => t.slice(2))),
    others = g.men.filter(m => m.w),
    s = { ink, room },
    far = onFoot(s, others),
    out = [];
  while (out.length < 60) {
    const x = any(40, W - 40),
      y = any(40, H - 40);
    if (room[paper.cellAt(x, y)] > z(g).r + 4 && others.every(m => paper.dist(m.x, m.y, x, y) > 60)) out.push(seenFrom(s, x, y, far).risk < 0.25); // prettier-ignore
  }
  return out;
}
function maps(n, map, brain, games, opt) {
  const all = [],
    spots = [], // anywhere on the sheet: could a base be safe there at all?
    share = f => all.filter(f).length / all.length;
  for (let k = 0; k < games; k++) {
    const stop = new Error('enough');
    try {
      battle(n, { shapes: '2', placing: 'base', ...opt }, 0.6, { as: () => ({ brain }), lines: MAPS[map](n), placed: g => { all.push(...bases(g)); spots.push(...anywhere(g)); throw stop; } }); // prettier-ignore
    } catch (e) {
      if (e !== stop) throw e;
    }
  }
  return { spots: spots.filter(Boolean).length / spots.length, hidden: share(m => m.hidden), far: share(m => m.seen > DASHES), ideal: share(m => m.hidden && m.pop <= 2 && m.back <= 2), pop: share(m => m.pop <= 2 && m.back <= 2) }; // prettier-ignore
}
module.exports = { MAPS, order, skill, clash, maps, bases };

if (require.main === module) {
  const games = +process.argv[2] || 100,
    what = process.argv[3] || 'maps,skill,order',
    players = (process.argv[4] || '2,3,4,6,8').split(',').map(Number),
    sheets = (process.argv[5] || 'good,usual,bare').split(','),
    more = JSON.parse(process.argv[7] || '{}'), // options, such as {"size":"large"}
    brains = { skilled, usual };
  if (['skilled', 'usual'].includes(process.argv[6]))
    for (const name of Object.keys(brains)) if (name !== process.argv[6]) delete brains[name];
  for (const n of players) {
    if (what.includes('maps'))
      for (const map of sheets)
        for (const [name, brain] of Object.entries(brains)) {
          const r = maps(n, map, brain, Math.ceil(games / 3), more);
          console.log(`maps  ${n} players, ${map.padEnd(5)} sheet, ${name.padEnd(7)} bases: safe in the first turn ${pct(r.hidden)}, unseen for over ${DASHES} dashes ${pct(r.far)}, out in 1-2 and back in 1-2 ${pct(r.pop)}, safe and that ${pct(r.ideal)}; safe places on the sheet ${pct(r.spots)}`); // prettier-ignore
        }
    if (what.includes('skill'))
      for (const map of sheets) {
        const a = skill(n, map, more, { brain: skilled }, {}, games),
          b = skill(n, map, more, { skill: 0.95 }, { skill: 0.35 }, games);
        console.log(`skill ${n} players, ${map.padEnd(5)} sheet, fair ${pct(1 / n)}: the one who uses cover wins ${pct(a)}, the one with the steady hand ${pct(b)}`); // prettier-ignore
      }
    if (what.includes('clash'))
      for (const map of sheets)
        for (const [name, brain] of Object.entries(brains)) {
          const r = clash(n, map, more, brain, games);
          console.log(`clash ${n} players, ${map.padEnd(5)} sheet, ${name.padEnd(7)}: of ${n} armies ${r.again.toFixed(2)} pick again, ${r.moved.toFixed(2)} are moved`); // prettier-ignore
        }
    if (what.includes('order'))
      for (const map of sheets)
        for (const [name, brain] of Object.entries(brains))
          for (const opening of ['half', 'full']) {
            const r = order(n, map, { ...more, opening }, brain, games);
            console.log(`order ${n} players, ${map.padEnd(5)} sheet, ${name.padEnd(7)}, first turn ${opening}, fair ${pct(1 / n)} (+-${pct(r.off, 1)}): ${r.wins.map(x => pct(x, 1)).join(' ')}; rounds ${r.rounds.toFixed(1)}, minutes ${(r.secs / 60).toFixed(1)}, ties ${pct(r.ties)}`); // prettier-ignore
          }
  }
}
