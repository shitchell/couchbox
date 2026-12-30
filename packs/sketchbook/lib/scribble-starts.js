// Built-in little starts for Scribble Swap, as drawings (see lib.js): for whoever plays alone, whoever drew nothing in time, and bots.
// Anything goes that could become ten different things, also on its side. None of them is meant to be something already.
const line = (...p) => p,
  // Part of an oval, in degrees, clockwise from the right.
  arc = (x, y, rx, ry, from, to) =>
    Array.from({ length: 25 }, (_, i) => ((from + ((to - from) * i) / 24) * Math.PI) / 180).flatMap(a => [
      Math.round(x + rx * Math.cos(a)),
      Math.round(y + ry * Math.sin(a)),
    ]),
  // Turns while moving to the right: a spiral, or a row of loops.
  curl = (turns, at) =>
    Array.from({ length: 90 }, (_, i) => at(i / 89, (i / 89) * turns * 2 * Math.PI)).flatMap(([x, y]) => [
      Math.round(x),
      Math.round(y),
    ]);
module.exports = [
  [line(350, 250, 350, 750), line(650, 260, 350, 520, 660, 750)],
  [[...arc(470, 370, 150, 125, -150, 90), ...arc(470, 635, 170, 140, -90, 150)]],
  [line(200, 600, 350, 390, 500, 600, 650, 390, 800, 600)],
  [curl(3, (t, a) => [500 + 230 * t * Math.cos(a), 500 + 230 * t * Math.sin(a)])],
  [curl(3, (t, a) => [220 + 560 * t - 90 * Math.sin(a), 500 + 130 * Math.cos(a)])],
  [[...arc(500, 380, 140, 125, -30, -270), ...arc(500, 630, 140, 125, -90, 150)]],
  [[320, 300, ...arc(500, 520, 180, 200, 180, 0), 680, 300]],
  [arc(480, 420, 170, 160, -90, 280), line(600, 540, 760, 740)],
  [[...arc(360, 560, 130, 200, 180, 360), ...arc(620, 560, 130, 200, 180, 360)]],
  [line(300, 300, 700, 300, 440, 760)],
  [line(500, 270, 730, 690, 270, 690, 500, 270)],
  [curl(2, (t, a) => [160 + 680 * t, 500 + 120 * Math.sin(a)])],
  [line(400, 280, 400, 720), line(600, 280, 600, 720), line(400, 500, 600, 500)],
  [arc(350, 450, 80, 80, -90, 280), arc(650, 450, 80, 80, -90, 280)],
].map(strokes => strokes.map(p => ({ c: 0, p })));
