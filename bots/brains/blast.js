// Blast Radius: tries shots in its head with the game's own rules, keeps improving the best one while the clock runs, and
// fires with an unsteady hand: that's where skill shows. Walks uphill when the water comes.
const blast = require('../../games/blast'),
  { W, WEAPONS, ground } = blast._,
  { between, gauss, imagine } = require('../moving');
const BODY = 14, // these four are from games/blast.js
  FUEL = 170, // how far you can walk in a turn
  STEEP = 2.2, // uphill, at most this much per unit walked
  RISES = 4, // the water rises after this many turns
  COARSE = 120, // shots tried all over the place,
  FINE = 80, // then small changes to the best one
  SPEND = { big: 200, cluster: 80, warp: 150, dirt: 1000 }; // what a shot must be worth to use up one of these

// The TV's frame: people still alive, and the land. ammo comes from our own phone.
const read = (f, me, ammo) => ({
  me,
  ammo,
  wind: f.wind,
  water: f.y,
  turn: f.turn,
  land: f.land.match(/../g).map(x => parseInt(x, 36)),
  who: f.b.filter(x => x[3] > 0).map(([id, x, y, hp]) => ({ id, x, y, hp })),
});
// Being low is only a worry once the water moves.
const wet = (s, y) => (s.turn < RISES - 1 ? 0 : Math.max(0, 130 - (s.water - y + BODY)) * 5);

function worth(s, shot) {
  const b = {};
  for (const p of s.who)
    b[p.id] = { ...p, vx: 0, vy: 0, ax: 0, ay: 0, w: 'rocket', ammo: {}, walk: 0, fuel: 0, fired: true, by: null };
  Object.assign(b[s.me], { ax: shot.x, ay: shot.y, w: shot.weapon });
  const c = imagine(
      s.who.map(p => p.id),
      { phase: 'aim', deadline: 1e9, n: 1, turn: s.turn, sid: 0, b, land: s.land.slice(), shots: [], ev: [] }
    ),
    { g } = c,
    booms = [];
  Object.assign(g, { wind: s.wind, water: s.water, died: null });
  blast.tick(c); // everybody is ready: launch
  do booms.push(...blast.frame(c, 0.5).e.filter(e => e[3] === 'b'));
  while (g.busy && g.t < 9);
  const me = s.who.find(p => p.id === s.me),
    now = b[s.me];
  let sum = c.byId(s.me).score - (me.hp - now.hp) * 12 - (SPEND[shot.weapon] || 0);
  if (now.hp <= 0) return sum - 1500;
  sum += wet(s, me.y) - wet(s, now.y);
  if (shot.weapon === 'warp') return sum;
  // A miss is better the closer it was, and nobody aims next to their own feet.
  let miss = 1500;
  for (const [x, y, r] of booms) {
    for (const p of s.who) if (p !== me) miss = Math.min(miss, Math.hypot(p.x - x, p.y - y));
    if (Math.hypot(me.x - x, me.y - y) < r + 50) sum -= 250;
  }
  return sum - miss * 0.2;
}
const polar = (weapon, a, power) => ({ weapon, a, power, x: Math.cos(a) * power, y: Math.sin(a) * power });
// Try n more shots; best is what an earlier call returned.
function search(s, best, n) {
  best = best || { score: -Infinity, tried: 0 };
  const weapons = Object.keys(WEAPONS).filter(k => k !== 'dirt' && s.ammo[k] !== 0);
  while (n--) {
    const fine = best.tried++ >= COARSE,
      wide = fine ? 0.12 * (1 - (best.tried - COARSE) / (FINE * 1.1)) : 0,
      shot = fine
        ? polar(best.shot.weapon, best.shot.a + gauss() * wide, Math.min(1, best.shot.power + gauss() * wide))
        : polar(
            weapons[Math.floor(Math.random() * weapons.length)],
            -Math.PI * (Math.random() * 1.1 - 0.05),
            0.3 + Math.random() * 0.7
          ),
      score = worth(s, shot);
    if (score > best.score) Object.assign(best, { score, shot });
  }
  return best;
}
// Where to walk: the highest ground in reach when the water is coming, otherwise stay.
function walkTo(s) {
  const me = s.who.find(p => p.id === s.me);
  let to = me.x,
    top = me.y - 15; // not worth it for less
  if (!wet(s, me.y)) return to;
  for (const way of [-1, 1])
    for (let d = 4; d < FUEL - 10; d += 4) {
      const x = me.x + way * d,
        y = ground(s, x);
      if (x < BODY || x > W - BODY || ground(s, x - way * 4) - y > 4 * STEEP) break;
      if (y < top) [to, top] = [x, y];
    }
  return to;
}
const hand = b => between(b, 0.17, 0.06); // how far off a shot is, in radians and in share of full power

module.exports = {
  games: ['blast'],
  delay: b => [between(b, 9, 7), between(b, 18, 14)],
  asks: b => b.v.sling && 'sling ' + b.v.sling.k,
  answer(b) {
    const { k } = b.v.sling,
      { shot } = (b.mem.k === k && b.mem.best) || {};
    if (!shot) return { t: 'act', a: { fire: 1, k, weapon: 'rocket', x: b.pick([-0.5, 0.5]), y: -0.6 } }; // no TV to look at
    const { weapon, x, y } = polar(
      shot.weapon,
      shot.a + gauss() * hand(b),
      Math.max(0.1, Math.min(1, shot.power * (1 + gauss() * hand(b))))
    );
    return { t: 'act', a: { fire: 1, k, weapon, x, y } };
  },
  steers: b => !!b.v.sling,
  steer(b) {
    const { f } = b.board,
      m = b.mem,
      { k, weapons } = b.v.sling;
    if (!f || !f.land) return;
    const s = read(f, b.me.id, Object.fromEntries(weapons.map(x => [x.id, x.left]))),
      me = s.who.find(p => p.id === s.me);
    if (!me || s.who.length < 2) return;
    if (m.k !== k) Object.assign(m, { k, best: null, to: walkTo(s), x: null, still: 0 });
    // Walk first, until we're there or stuck.
    if (m.to !== null) {
      m.still = m.x === me.x ? m.still + 1 : 0;
      m.x = me.x;
      if (Math.abs(m.to - me.x) > 6 && m.still < 8) return { w: Math.sign(m.to - me.x) };
      m.to = null;
      return { w: 0 };
    }
    if (m.best && m.best.tried >= COARSE + FINE) return;
    m.best = search(s, m.best, Math.min(40, Math.ceil(5 * b.speed)));
    if (m.best.tried > COARSE) return { x: m.best.shot.x, y: m.best.shot.y };
  },
  _: { read, search, worth, walkTo, polar },
};
