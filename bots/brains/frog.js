// Leap Frog: as quick as a person. Now and then it falls for something that isn't the frog.
const { between, clock, gauss } = require('../moving');
module.exports = {
  games: ['frog'],
  steers: b => !!b.v.tap,
  steer(b) {
    const { key } = b.v.tap,
      m = b.mem,
      now = clock(b),
      big = (b.board.v && b.board.v.big) || {},
      go = / go$/.test(key) || big.picture === 'frog', // without a TV the button says so
      what = key + big.picture;
    if (m.what !== what) {
      m.what = what;
      m.took = Math.max(0.17, between(b, 0.62, 0.3) + gauss() * 0.09);
      m.at = now + m.took;
      m.press = go || (big.picture !== 'flower' && big.picture && b.chance(between(b, 0.3, 0.04)));
    }
    if (!m.press || now < m.at) return;
    m.press = false;
    return { tap: 1, k: key, ms: Math.round((m.took * 1000) / b.speed) };
  },
};
