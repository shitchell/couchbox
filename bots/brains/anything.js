// For a game that has no brain of its own: does something with whatever its phone shows, at a person's pace. So a new game can be
// played against bots right away. In a game on a field (games/arena.js) it goes for what's good there and keeps away from what isn't.
const press = require('../random');
const KINDS = Object.keys(press.ANSWERS).filter(k => k !== 'buttons'), // those are often the room's
  THUMBS = Object.keys(press.THUMBS),
  LOOK = 300, // how far it sees a danger, in the field's own measure
  moves = v => (v.buttons || []).filter(x => x.send && x.send.a && x.send.a.do),
  closest = (list, me) =>
    list.sort((a, b) => Math.hypot(a[1] - me[1], a[2] - me[2]) - Math.hypot(b[1] - me[1], b[2] - me[2]))[0];

// Where to go on this field, or null when we aren't on one.
function wish(b) {
  const { v, f } = b.board,
    { kinds } = (v && v.field) || {},
    me = kinds && f && f.b && f.b.find(x => x[0] === b.me.id);
  if (!me) return null;
  // Somewhere else each time, rather than into a corner
  const around = () => ({ x: Math.random() * v.field.w - me[1], y: Math.random() * v.field.h - me[2] });
  if (!b.chance(0.4 + 0.6 * b.skill)) return around();
  const names = Object.keys(kinds),
    all = f.o || [],
    of = what => all.filter(o => kinds[names[o[3]]][what]),
    bad = closest(of('bad'), me),
    good = closest(of('good'), me);
  if (bad && Math.hypot(bad[1] - me[1], bad[2] - me[2]) < LOOK * b.skill)
    return { x: me[1] - bad[1], y: me[2] - bad[2] };
  return good ? { x: good[1] - me[1], y: good[2] - me[2] } : around();
}
module.exports = {
  games: [],
  delay: [1.5, 6],
  asks({ v }) {
    const kind = KINDS.find(k => v[k]) || (moves(v).length && 'buttons');
    return kind ? 'anything ' + kind + ' ' + v.title + JSON.stringify(v[kind]).slice(0, 80) : undefined;
  },
  answer(b) {
    const out = [];
    press.answers({ v: b.v, name: b.me.name, send: m => out.push(m) }); // moving is for steer(), and room.js bets and buys
    return out;
  },
  steers: ({ v }) => THUMBS.some(k => v[k]),
  steer(b) {
    const now = Date.now() * b.speed;
    if (now < (b.mem.turn || 0)) return;
    b.mem.turn = now + 300 + Math.random() * 900;
    if (b.v.tap) return { tap: 1, k: b.v.tap.key, ms: 200 + Math.round(Math.random() * 400) };
    const other = THUMBS.find(k => b.v[k] && k !== 'stick' && k !== 'swipe'); // one we have no plan for
    if (other) return press.THUMBS[other].move(b.v[other]);
    const to = wish(b),
      a = Math.random() * 6.28,
      way = to || { x: Math.cos(a), y: Math.sin(a) },
      far = Math.hypot(way.x, way.y) || 1;
    if (!b.v.swipe) {
      const push = { x: way.x / far, y: way.y / far };
      return b.v.stick && b.v.stick.button && b.chance(0.5) ? [push, { d: 1 }] : push;
    }
    return Math.abs(way.x) > Math.abs(way.y) ? { x: Math.sign(way.x), y: 0 } : { x: 0, y: Math.sign(way.y) || 1 };
  },
};
