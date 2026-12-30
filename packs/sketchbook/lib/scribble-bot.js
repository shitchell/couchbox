// Scribble Swap: a little start, and then something simple around somebody else's: a face, wheels, a flower pot...
const STARTS = require('./scribble-starts');
module.exports = ({ doodles: { strokes }, forms: { sketch } }) => {
  const mine = x => x && x.key.startsWith('scr ');
  // Somewhere else, a bit larger or smaller, and not as neat.
  function start(b) {
    const size = 0.7 + Math.random() * 0.5,
      [dx, dy] = [0, 1].map(() => (Math.random() - 0.5) * 160),
      f = 0.02 + Math.random() * 0.02;
    return b.pick(STARTS).map(({ c, p }) => ({
      c,
      p: p.map((v, i) => Math.round(500 + (v - 500) * size + (i % 2 ? dy : dx) + 9 * Math.sin(v * f))),
    }));
  }
  const turned = (list, n) =>
    n
      ? turned(
          list.map(({ c, p }) => ({ c, p: p.map((v, i) => (i % 2 ? p[i - 1] : 1000 - p[i + 1])) })),
          n - 1
        )
      : list;
  // Where the start is, on the 0-100 square that doodles.js draws on: its middle, half its width and height, and its edges.
  function where(list) {
    const p = list.flatMap(s => s.p),
      of = odd => p.filter((_, i) => i % 2 === odd).map(v => v / 10),
      [xs, ys] = [of(0), of(1)],
      [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return {
      x: (left + right) / 2,
      y: (top + bottom) / 2,
      w: (right - left) / 2,
      h: (bottom - top) / 2,
      left,
      right,
      top,
      bottom,
    };
  }
  const eyes = (x, y, gap) =>
      [-1, 1].flatMap(k => [`0 o ${x + k * gap} ${y} 5 6`, `0 o ${x + k * gap + 1} ${y + 1} 1.5 2`]),
    sun = ['4 o 87 12 7 7', '4 l 74 12 78 13', '4 l 78 22 81 19', '4 l 87 26 87 21'],
    grass = y => [`3 l 2 ${y} 25 ${y - 2} 50 ${y + 1} 75 ${y - 1} 98 ${y}`];
  const IDEAS = [
    // a creature with it as its body
    ({ x, y, w, top, bottom, left, right }) => [
      ...eyes(x, y - 4, Math.max(6, w * 0.35)),
      `1 a ${x} ${y + 4} ${Math.max(6, w * 0.35)} 7 15 165`,
      ...[-1, 1].map(
        k =>
          `5 l ${x + k * w * 0.4} ${bottom} ${x + k * w * 0.4} ${Math.min(95, bottom + 16)} ${x + k * (w * 0.4 + 6)} ${Math.min(95, bottom + 16)}`
      ),
      `5 l ${left} ${y} ${left - 9} ${y + 8}`,
      `5 l ${right} ${y} ${right + 9} ${y - 8}`,
      ...[-6, 0, 6].map(k => `0 l ${x + k} ${top} ${x + k * 1.6} ${top - 9}`),
    ],
    // something on wheels
    ({ x, w, left, right, bottom, y }) => [
      `1 l ${left - 6} ${bottom + 2} ${right + 6} ${bottom + 2}`,
      ...[-0.6, 0.6].flatMap(k => [`0 o ${x + k * w} ${bottom + 9} 7 7`, `0 o ${x + k * w} ${bottom + 9} 2 2`]),
      ...grass(Math.min(97, bottom + 17)),
      ...[0, 1, 2].map(i => `2 l ${left - 10} ${y + i * 7} ${left - 22} ${y + i * 7}`),
    ],
    // a hat, or hair, on somebody
    ({ x, w, bottom }) => {
      const r = Math.max(12, Math.min(w * 0.8, (96 - bottom) * 0.6, 24)),
        y = Math.min(bottom + r * 0.8, 96 - r);
      return [
        `5 o ${x} ${y} ${r} ${r}`,
        ...eyes(x, y - r * 0.2, r * 0.4),
        `1 a ${x} ${y + r * 0.2} ${r * 0.5} ${r * 0.4} 10 170`,
      ];
    },
    // a plant
    ({ x, w, top, bottom, y }) => [
      `3 l ${x} ${bottom} ${x + 2} ${Math.min(80, bottom + 14)} ${x} 86`,
      `3 a ${x + 8} ${Math.min(78, bottom + 12)} 8 4 0 360`,
      `5 z ${x - 12} 84 ${x + 12} 84 ${x + 8} 97 ${x - 8} 97`,
      ...[0, 1, 2, 3, 4, 5].map(
        i => `1 o ${x + (w + 5) * Math.cos(i * 1.05)} ${y + ((bottom - top) / 2 + 5) * Math.sin(i * 1.05)} 5 5`
      ),
      ...sun,
    ],
    // a boat, or whatever it is, at sea
    ({ left, right, bottom, x }) => [
      `5 z ${left - 8} ${bottom + 1} ${right + 8} ${bottom + 1} ${right} ${bottom + 12} ${left} ${bottom + 12}`,
      ...[14, 21].map(
        d =>
          `2 l ${[...Array(13)].map((_, i) => `${3 + i * 8} ${Math.min(97, bottom + d) + (i % 2 ? 3 : 0)}`).join(' ')}`
      ),
      ...sun,
      `0 l ${x - 30} 14 ${x - 25} 10 ${x - 20} 14 ${x - 15} 10 ${x - 10} 14`,
    ],
  ];
  function finish(b) {
    const turn = b.chance(0.4) ? 1 + Math.floor(Math.random() * 3) : 0,
      from = where(turned(b.v.draw.start.drawing, turn)),
      m = sketch(b, strokes(b.pick(IDEAS)(from), { wobble: 5 }));
    m.a.turn = turn;
    return m;
  }
  return {
    delay: b => (b.v.draw ? (b.v.draw.start ? [12, 40] : [3, 9]) : b.v.pictures.hearts ? [6, 12] : [2, 6]),
    asks(b) {
      const { draw, pictures } = b.v;
      if (mine(draw)) return draw.key;
      if (pictures) return 'scribble ' + (pictures.hearts ? 'hearts ' : 'pick ') + pictures.k;
    },
    answer(b) {
      const { draw, pictures } = b.v;
      if (draw) return draw.start ? finish(b) : sketch(b, start(b));
      const { k, hearts, list } = pictures,
        free = list.filter(x => !x.off);
      if (!free.length) return;
      if (!hearts) return { t: 'act', a: { k, take: b.pick(free).i } };
      // Asked again every few seconds, so now and then one
      if (b.chance(0.7)) return { t: 'act', a: { k, heart: b.pick(free).i, taps: b.chance(0.25) ? 3 : 1 } };
    },
  };
};
