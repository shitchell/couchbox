// The skilled bot of the tests (battle-skilled.js) plays as people who are good at Paper Army do: it stays behind cover, pops out, fires,
// and is back before its turn is over. And the bench (battle-fair.js) measures a sheet as it should.
const { assert } = require('./helpers'),
  { on, onFoot, seenFrom, reach, think } = require('./battle-skilled')._,
  { bases, order, MAPS } = require('./battle-fair'),
  paper = require('../games/paper'),
  { R, DASH, SHOT, DASHES } = require('../games/battle')._,
  PAPER = { r: R, dash: DASH, shot: SHOT };
on(PAPER);
// A wall down the middle with us close behind it, and an enemy on the other side that has a long way around
const WALL = [700, 200, 700, 700],
  ink = [['l', 0, ...WALL], ['c', 0, 0, 640, 250], ['c', 1, 1, 1150, 300]]; // prettier-ignore
const view = (more = {}) => ({
  ink,
  me: 0,
  left: DASHES,
  shot: false,
  half: false,
  coffee: null,
  health: null,
  ...more,
});
const { ink: cells, room } = paper.build([WALL]),
  sheet = { ink: cells, room, mine: [], others: [{ i: 1, w: 1, x: 1150, y: 300, s: 0 }] },
  far = onFoot(sheet, sheet.others);

// ---- how far it is on foot: straight in the open, around the wall otherwise
{
  const at = (x, y) => far[paper.cellAt(x, y)];
  assert(Math.abs(at(1150, 700) - 400) < 15, at(1150, 700));
  assert(at(640, 450) > Math.hypot(510, 150) + 100, 'through the wall: ' + at(640, 450));
}
// ---- who can see a place, and how soon
{
  assert.equal(seenFrom(sheet, 1150, 600, far).dashes, 0, 'in the open');
  const behind = seenFrom(sheet, 640, 450, far),
    before = seenFrom(sheet, 760, 450, far);
  assert(behind.dashes > 1 && behind.risk < before.risk, JSON.stringify([behind, before]));
  assert.equal(seenFrom(sheet, 640, 450, far, [], 0).risk, 0, 'seen through a wall');
}
// ---- where a piece gets with so many dashes
{
  const m = { i: 0, x: 640, y: 450 },
    all = reach(sheet, m, 3);
  assert(
    all.every(q => paper.dist(q.x, q.y, m.x, m.y) <= 3 * DASH + 1 && q.x < 700),
    'through the wall'
  );
  assert.deepEqual([...new Set(all.map(q => q.n))], [0, 1, 2, 3]);
}
// ---- a whole turn, without luck: out from behind the wall, a shot, and back out of sight
{
  let v = view(),
    { x, y } = { x: 640, y: 250 },
    fired = null,
    dashes = 0;
  for (let i = 0; i < 9; i++) {
    const { fire, dash } = think(v, PAPER);
    if (fire) {
      assert(!fired, 'twice');
      fired = { x, y, dashes };
      v = { ...v, shot: true };
    } else if (dash) {
      const X = Math.round(x + Math.cos(dash.a) * DASH),
        Y = Math.round(y + Math.sin(dash.a) * DASH);
      v = { ...v, left: v.left - 1, ink: [...v.ink, ['d', 0, 0, x, y, X, Y]] };
      [x, y] = [X, Y];
      dashes++;
    } else break;
  }
  assert(fired && fired.dashes >= 1 && fired.dashes <= 3, 'it came out and fired: ' + JSON.stringify(fired));
  assert(dashes > fired.dashes, 'it stayed where it fired');
  const risk = seenFrom(sheet, x, y, far).risk,
    there = seenFrom(sheet, fired.x, fired.y, far).risk;
  assert(risk < there, `no safer than where it fired: ${risk}, ${there}`);
}
// In the very first turn, when it's one or the other, it doesn't walk out to where it can't fire any more
{
  const { dash } = think(view({ half: true }), PAPER);
  if (dash) {
    const x = 640 + Math.cos(dash.a) * DASH,
      y = 250 + Math.sin(dash.a) * DASH;
    assert(seenFrom(sheet, x, y, far).risk <= seenFrom(sheet, 640, 250, far).risk + 0.01, 'into the open');
  }
}
// ---- the bench: a base right behind the wall, and one in the open
{
  const men = [[640, 450, 0], [1390, 450, 1]].map(([x, y, w]) => ({ x, y, w, s: 0 })), // prettier-ignore
    open = [[1000, 450, 0], [1200, 450, 1]].map(([x, y, w]) => ({ x, y, w, s: 0 })); // prettier-ignore
  const [a] = bases({ ink: [['l', 0, ...WALL]], men, opt: {} }),
    [b] = bases({ ink: [['l', 0, ...WALL]], men: open, opt: {} });
  assert(a.seen > 3 && !b.seen && b.risk > 0.5 && !b.hidden, JSON.stringify([a, b]));
  // And battles with it end
  const r = order(2, 'good', {}, require('./battle-skilled'), 2);
  assert(Math.abs(r.wins[0] + r.wins[1] - 1) < 1e-9 && r.rounds > 1);
  for (const n of [2, 4, 8]) assert.equal(MAPS.good(n).length, 2 * n);
}
console.log('skilled bots use cover');
