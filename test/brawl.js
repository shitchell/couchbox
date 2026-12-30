// Going over the edge: carry on the same way, slower and smaller. The winner glides to a stop and stays on.
const { assert, english } = require('./helpers'),
  { games } = require('../games'),
  brawl = games.brawl;
const players = ['a', 'b'].map(id => ({ id, name: id, color: '#000000', score: 0, prefs: {} })),
  g = { ids: ['a', 'b'], phase: 'intro', deadline: 0 },
  c = { S: {}, g, now: 1, players, here: players, speed: 1, settings: {}, isOn: () => true, finish() {} };
c.byId = id => players.find(p => p.id === id);
brawl.start(c);
brawl.tick(c);
g.phase = 'fight';
g.deadline = 1e9;
Object.assign(g.b.a, { x: 960, y: 0, vx: 900, vy: 300 });
Object.assign(g.b.b, { x: 500, y: -400, vx: 1300, vy: -900 }); // winning, but hurtling toward the edge
const seen = [];
let round = null;
for (let i = 0; i < 60 && g.phase === 'fight'; i++) {
  const f = brawl.frame(c, 1 / 30),
    [a, b] = ['a', 'b'].map(id => f.b.find(x => x[0] === id));
  if (g.b.a.out) seen.push({ x: a[1], y: a[2], size: a[3], bx: b[1], by: b[2], R: f.R });
  brawl.tick(c);
  round = g.phase;
}
assert(seen.length > 20 && round === 'reveal', 'the fall was cut short');
const steps = seen.slice(1).map((s, i) => Math.hypot(s.x - seen[i].x, s.y - seen[i].y));
assert(steps[0] > 20, 'stopped dead at the edge');
steps.slice(1, 24).forEach((d, i) => assert(d <= steps[i] + 1.5, 'sped up while falling'));
assert(steps[20] < steps[0] * 0.5, 'should be slowing');
const [first, later] = [seen[0], seen[15]];
assert(Math.abs((later.y - first.y) / (later.x - first.x) - 300 / 900) < 0.05, 'changed direction');
seen.slice(1).forEach((s, i) => assert(s.size <= seen[i].size));
assert.equal(seen.at(-1).size, 0, 'never quite disappeared');
assert(Math.hypot(seen[1].bx - seen[0].bx, seen[1].by - seen[0].by) > 5, 'the winner froze');
for (const s of seen) assert(Math.hypot(s.bx, s.by) < s.R, 'the winner rolled off after winning');
assert.equal(g.winner, 'b');
// What phones say about the next round, while there is one: won points, fell off, just joined.
const notes = () => {
  const late = { id: 'late', color: '#000000' },
    say = (phase, p) => english(brawl.phone({ ...c, g: { ...g, phase } }, p)).note;
  return [say('reveal', players[1]), say('fight', players[0]), say('fight', late)];
};
assert.deepEqual(notes(), ['Next round coming up', 'You’re out until the next round.', 'You start next round.']);
g.n = 5;
assert.deepEqual(notes(), ['Look at the TV!', 'Look at the TV!', 'This is the last round, so enjoy the show.']);
// The dash: which way, and how often.
{
  const g = { ids: ['a', 'b'], phase: 'intro', deadline: 0 },
    w = { all: players, c: { ...c, g } },
    [a] = players,
    dash = () => {
      const { vx, vy } = g.b.a;
      brawl.input(w.c, a, { d: 1 });
      return [g.b.a.vx - vx, g.b.a.vy - vy].map(Math.round);
    };
  brawl.start(w.c);
  brawl.tick(w.c);
  Object.assign(g.b.a, { x: 0, y: 0 });
  brawl.input(w.c, a, { x: 1, y: 0 });
  assert.deepEqual(dash(), [0, 0], 'during 3-2-1');
  assert.equal(brawl.phone(w.c, a).press.off, true);
  g.phase = 'fight';
  assert.deepEqual(brawl.phone(w.c, a).press, { n: 0, secs: 2, off: false });
  brawl.input(w.c, a, { x: 0, y: 0 });
  assert.deepEqual(dash(), [950, 0], 'the other thumb is up: the way it pushed last');
  assert.deepEqual(brawl.phone(w.c, a).press, { n: 1, secs: 2, off: false });
  brawl.input(w.c, a, { x: 0, y: -1 });
  g.t = 1.8;
  assert.deepEqual(dash(), [0, 0], 'too soon');
  g.t = 1.9; // a message that was quicker than the one before it
  assert.deepEqual(dash(), [0, -950]);
  g.t = 3.8;
  assert.deepEqual(dash(), [0, 0], 'being early makes the next wait shorter');
  g.t = 4;
  assert.deepEqual(dash(), [0, -950]);
  g.fx = { turbo: { a: 1 } };
  assert.equal(brawl.phone(w.c, a).press.secs, 0.8);
  // Somebody who hasn't touched the joystick yet dashes to the middle.
  const b = g.b.b,
    far = Math.hypot(b.x, b.y);
  brawl.input(w.c, w.all[1], { d: 1 });
  brawl.frame(w.c, 0.1);
  assert(Math.hypot(b.x, b.y) < far - 50);
}
console.log('PASS');
