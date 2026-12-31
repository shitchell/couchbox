// Usage: node test/battle-bench.js [games, default 200]. Paper Army without a server or screens: how often do people hit with a flick,
// at which distance, and who wins? For tuning the numbers at the top of games/battle.js. Not part of npm test, but battle.js uses it.
const { ROOT } = require('./helpers'),
  { fakeGame } = require('./fake'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const G = require('../games/battle'),
  brain = require('../bots/brains/battle'),
  coffee = require('../games/coffee'),
  paper = require('../games/paper');
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.random() * 6.283);

// ---- a thumb. It means to go in direction a, over so many px, and is off by a few degrees; it speeds up and slows down again,
// bends a little like anything that turns around a joint, trembles, and the phone looks at it so many times a second.
const page = vm.createContext({ Math });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/play-flick.js'), 'utf8'), page);
const HANDS = {
  careful: { off: 0.045, bend: 0.06, tremble: 0.6 },
  usual: { off: 0.075, bend: 0.1, tremble: 0.8 },
  child: { off: 0.13, bend: 0.16, tremble: 1.5 },
};
function thumb(a, speed, hand = HANDS.usual, hz = [60, 90, 120][Math.floor(Math.random() * 3)]) {
  const ms = 90 + Math.random() * 90,
    fastest = speed * (1 + gauss() * 0.18), // px per ms
    far = (fastest * ms) / 1.6, // of a movement with this course, the fastest part is about 1.6 times the average
    b = a + gauss() * hand.off,
    bend = gauss() * hand.bend,
    track = [],
    stop = 0.86 + Math.random() * 0.14; // it's lifted before it has come to rest
  for (let t = Math.random() * 4; t < ms * stop; t += 1000 / hz) {
    const f = t / ms,
      s = f * f * f * (10 - 15 * f + 6 * f * f) * far,
      c = b + bend * (f - 0.5);
    track.push([s * Math.cos(c) + gauss() * hand.tremble * 0.3, s * Math.sin(c) + gauss() * hand.tremble * 0.3, t]);
  }
  return page.readFlick(track, ms * stop + 6);
}
thumb.read = (track, up) => page.readFlick(track, up);

// ---- a room without a room
function world(n, opt = {}) {
  const w = fakeGame({
    n,
    game: 'battle',
    g: {
      opt: { pieces: '3', shapes: '1', placing: 'each', map: true, coffee: true, flavor: 'spills', every: 1, ...opt },
    },
    isOn: p => !p.off,
  });
  w.ps = w.all;
  w.wait = (ms = 200) => {
    w.now += ms;
    G.tick(w.c);
  };
  w.secs = () => w.now / 1000;
  return w;
}
// How often a flick at somebody this far away kills, and how often it only touches.
function aim(d, hand, n = 4000) {
  const r = { hit: 0, box: 0, none: 0 },
    { R, FLICK, SHOT } = G._;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283,
      // People flick harder than they have to, and never very slowly
      want = Math.max(0.9, FLICK[0] + ((d * 1.3 - SHOT[0]) / (SHOT[1] - SHOT[0])) * (FLICK[1] - FLICK[0])),
      f = thumb(a, want, hand);
    if (f.a == null) {
      r.none++;
      continue;
    }
    const line = G._.stroke(0, 0, f.a, f.v),
      off = paper.nearest(line, Math.cos(a) * d, Math.sin(a) * d).d;
    if (off < R * G._.DEAD) r.hit++;
    else if (off < R + G._.TOUCH) r.box++;
  }
  const shots = n - r.none;
  return { hit: r.hit / shots, box: r.box / shots, none: r.none / n };
}
// How much of the sheet is wet
const { SIZE, middle } = paper;
function wetPart(g) {
  const stains = G._.stainsAt(g);
  let n = 0;
  for (let i = 0; i < SIZE; i += 13) if (coffee.wet(stains, ...middle(i))) n++;
  return n / Math.ceil(SIZE / 13);
}
// A whole battle between bots of one skill. Returns who won, as a place in the order, and how it went.
// Or between different ones: as(i, g) is {brain, skill} for the i-th player, lines what's drawn, placed(g) is called when all are
// there, round(g) when a new round has begun. toPlace: only until then.
function battle(n, opt, skill = 0.6, { as = () => ({}), lines, placed, round, toPlace } = {}) {
  const w = world(n, opt),
    { g, c } = w,
    b = {
      skill,
      mem: {},
      tries: 0,
      chance: p => Math.random() < p,
      pick: l => l[Math.floor(Math.random() * l.length)],
    },
    asked = {},
    due = {}; // when each of them has thought about it
  // Who the coffee gets: whoever is gone without a shot right before that
  let wet = 0,
    seen = 0;
  const soaked = [], // the places in the order of those who lost them
    parts = [], // how much was wet after each spill
    count = fired => {
      for (let shot = false; seen < g.ink.length; seen++) {
        const [kind, w] = g.ink[seen];
        if (kind === 's') shot = fired;
        if (kind === 'x' && !shot) {
          wet++;
          soaked.push(g.order.indexOf(g.who[w]));
        }
      }
      if (g.coffee && g.coffee.times > parts.length) parts.push(wetPart(g));
    };
  // Placing at once: who had to pick again, and whose army was moved in the end
  const again = new Set();
  let moved = [];
  let first = null,
    told = !placed,
    refused = 0,
    turns = 0,
    seq = 0,
    rounds = 0;
  while (!w.over && !(toPlace && g.phase === 'turn')) {
    w.wait(200);
    if (g.ink) count(false);
    if (g.moved) moved = g.moved;
    if (w.over || !g.who) continue;
    if (g.phase === 'turn' && first === null) first = g.t.id;
    if (g.phase === 'turn' && !told) {
      told = true;
      placed(g);
    }
    if (round && g.phase === 'turn' && rounds !== g.round) {
      rounds = g.round;
      round(g);
    }
    if (g.phase === 'turn' && seq !== g.n) {
      seq = g.n;
      turns++;
    }
    for (const p of w.ps) {
      b.v = G.phone(c, p);
      const who = as(w.all.indexOf(p), g),
        mind = who.brain || brain,
        key = mind.asks(b);
      b.skill = who.skill || skill;
      if (!key) continue;
      const [from, to] = mind.delay(b),
        id = key + p.id;
      due[id] = due[id] || w.secs() + from + Math.random() * (to - from);
      if (w.secs() < due[id]) continue;
      delete due[id];
      b.tries = asked[key + p.id] = (asked[key + p.id] || 0) + 1;
      if (lines && g.phase === 'draw') {
        if (lines.length && G.action(c, p, { line: lines.shift() })) refused++;
      } else if (G.action(c, p, mind.answer(b).a)) refused++;
      count(true);
      if (g.spots && g.spots[p.id] && g.spots[p.id].no) again.add(p.id);
    }
  }
  const won = g.winners || [];
  return { won, first: won.includes(first) ? 1 / won.length : 0, last: won.includes(g.order.at(-1)) ? 1 / won.length : 0, secs: w.secs(), rounds: g.round, tie: won.length !== 1, refused, turns, wet, soaked, places: won.map(id => g.order.indexOf(id)), gone: g.men.filter(m => m.s === 2).length, parts, again: again.size, moved: moved.length, g, ps: w.ps }; // prettier-ignore
}
module.exports = { HANDS, thumb, world, aim, battle };

if (require.main === module) {
  const pct = x => (100 * x).toFixed(0).padStart(3) + '%';
  console.log('flicks: through it / only its edge / not a flick at all');
  for (const [name, hand] of Object.entries(HANDS))
    console.log(' ', name.padEnd(8), [150, 250, 350, 500, 700].map(d => { const r = aim(d, hand); return d + ': ' + pct(r.hit) + pct(r.box) + pct(r.none); }).join('   ')); // prettier-ignore
  const games = +process.argv[2] || 200;
  console.log('battles between equal bots: how often the first and the last in the order win');
  const usual = { shapes: '2', placing: 'base' }, // as it comes; coffee is on in world()
    flavors = ['spills', 'wander', 'edges', 'drip'].map(flavor => ({ ...usual, flavor })),
    tables = [
      ...flavors.map(o => [2, o]),
      [2, { ...usual, pieces: '5' }],
      [2, { ...usual, every: 3 }],
      [2, { ...usual, coffee: false }],
      [3, usual],
      ...flavors.map(o => [4, o]),
      ...flavors.map(o => [8, o]),
    ];
  for (const [n, opt] of tables) {
    // prettier-ignore
    const all = Array.from({ length: Math.ceil(games / n) * 2 }, () => battle(n, opt)),
      mean = f => all.reduce((s, x) => s + f(x), 0) / all.length;
    console.log(
      `  ${n} players ${JSON.stringify(opt)}`.padEnd(66),
      `${all.length} games, fair ${pct(1 / n)}, first ${pct(mean(x => x.first))}, last ${pct(mean(x => x.last))}, ties ${pct(mean(x => +x.tie))},`,
      `rounds ${mean(x => x.rounds).toFixed(1)}, turns ${mean(x => x.turns).toFixed(0)} (most ${Math.max(...all.map(x => x.turns))}), minutes ${(mean(x => x.secs) / 60).toFixed(1)} (most ${(Math.max(...all.map(x => x.secs)) / 60).toFixed(1)}), lost to coffee ${mean(x => x.wet).toFixed(1)} of ${all[0].g.men.length}, ink ${(mean(x => JSON.stringify(x.g.ink).length) / 1000).toFixed(1)}k (most ${(Math.max(...all.map(x => JSON.stringify(x.g.ink).length)) / 1000).toFixed(0)}k)`
    );
  }
}
