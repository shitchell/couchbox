// Hay Hop: presses when the next bale is near, and all of them are often too early or too late, so that a small child can win too.
const { between, clock, gauss } = require('../moving');
const TOUCH = 46, // from games/hop.js: half of WIDE
  AIM = 0.22; // seconds before touching
module.exports = {
  games: ['hop'],
  steers: b => !!(b.v.tap && b.board.v && b.board.v.hop),
  steer(b) {
    const { f, at, v } = b.board,
      m = b.mem,
      now = clock(b);
    if (!f || !f.t || v.count || v.hop.cheer) return;
    const me = f.t.find(t => v.hop.order[t[0]] === b.me.id);
    if (!me) return;
    // How fast we go, from where we were a moment ago. After a tumble that starts again.
    const seen = (at * b.speed) / 1000;
    if (!m.was || me[1] < m.was.x || seen - m.was.t > 1) m.was = { x: me[1], t: seen };
    if (seen - m.was.t > 0.2) {
      m.fast = Math.max(150, (me[1] - m.was.x) / (seen - m.was.t));
      m.was = { x: me[1], t: seen };
    }
    if (me[2] || me[3]) return;
    const bale = me[4].find(x => x[1] > me[1] - TOUCH);
    if (!bale) return;
    if (m.bale !== bale[0])
      Object.assign(m, { bale: bale[0], aim: AIM + gauss() * between(b, 0.5, 0.34), done: false });
    if (m.done || (bale[1] - TOUCH - me[1]) / (m.fast || 230) - (now - seen) > m.aim) return;
    m.done = true;
    return { tap: 1 };
  },
};
