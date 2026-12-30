// Tag: whoever is it goes for the closest one, and the others run from it, or to a lightning when it's far away.
const { between, clock } = require('../moving');
const FAR = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2]);
module.exports = {
  games: ['tag'],
  steers: b => !!(b.v.stick && b.board.v && b.board.v.field),
  steer(b) {
    const { f, v } = b.board,
      m = b.mem,
      now = clock(b);
    if (!f || !f.b || v.count || now < (m.next || 0)) return;
    m.next = now + between(b, 0.55, 0.15) * (0.7 + Math.random() * 0.6); // how often it looks up
    const me = f.b.find(x => x[0] === b.me.id),
      near = list => list.filter(x => x !== me).sort((x, y) => FAR(x, me) - FAR(y, me))[0];
    if (!me) return;
    const { w, h } = v.field,
      it = near(f.b.filter(x => x[3])),
      other = near(f.b.filter(x => !x[3])),
      bolt = near(f.o || []);
    let to;
    if (me[3]) to = other && [other[1] - me[1], other[2] - me[2]];
    else if (bolt && (!it || FAR(it, me) > 450)) to = [bolt[1] - me[1], bolt[2] - me[2]];
    // Away, but not into a corner: the closer to the edge, the more back to the middle.
    else if (it)
      to = [
        (me[1] - it[1]) / FAR(it, me) - ((me[1] / w) * 2 - 1) ** 3 * 1.2,
        (me[2] - it[2]) / FAR(it, me) - ((me[2] / h) * 2 - 1) ** 3 * 1.2,
      ];
    if (!to) return { x: 0, y: 0 };
    const a = Math.atan2(to[1], to[0]) + (Math.random() - 0.5) * between(b, 1.4, 0.2);
    return { x: Math.round(Math.cos(a) * 100) / 100, y: Math.round(Math.sin(a) * 100) / 100 };
  },
};
