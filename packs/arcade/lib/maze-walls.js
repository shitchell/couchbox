// The maze of Lights Out, for the game and for bots: which cells can be reached from this one?
// open[cell]: bit 1 = way through to the right, bit 2 = way through downwards
function neighbors(m, i) {
  const x = i % m.w,
    y = (i / m.w) | 0,
    o = [];
  if (x < m.w - 1 && m.open[i] & 1) o.push(i + 1);
  if (x && m.open[i - 1] & 1) o.push(i - 1);
  if (y < m.h - 1 && m.open[i] & 2) o.push(i + m.w);
  if (y && m.open[i - m.w] & 2) o.push(i - m.w);
  return o;
}
module.exports = { neighbors };
