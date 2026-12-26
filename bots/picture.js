// A drawing (strokes, as in games/lib.js) as a small PNG, for Claude to look at. Several are put side by side.
const zlib = require('zlib');
const INK = ['#1b1b2f', '#e6194b', '#2f7fff', '#14a44d', '#f7b500', '#8b5a2b'].map(c => parseInt(c.slice(1), 16)), // public/common.js
  WHITE = 0xffffff,
  LINE = 12, // of 1000, as on the screens
  FINE = 2; // drawn this much bigger, then shrunk, for smooth edges

function paint(drawing, size) {
  const big = size * FINE,
    k = big / 1000,
    px = new Uint32Array(big * big).fill(WHITE),
    r = Math.max(1, (LINE * k) / 2);
  const dot = (x, y, color) => {
    for (let j = Math.ceil(y - r); j <= y + r; j++)
      for (let i = Math.ceil(x - r); i <= x + r; i++)
        if (i >= 0 && j >= 0 && i < big && j < big && (i - x) ** 2 + (j - y) ** 2 <= r * r) px[j * big + i] = color;
  };
  for (const { c, p } of drawing) {
    const color = INK[c] === undefined ? INK[0] : INK[c];
    dot(p[0] * k, p[1] * k, color);
    for (let i = 2; i < p.length; i += 2) {
      const [x, y] = [p[i - 2] * k, p[i - 1] * k],
        [dx, dy] = [p[i] * k - x, p[i + 1] * k - y],
        steps = Math.ceil(Math.hypot(dx, dy) / r);
      for (let s = 1; s <= steps; s++) dot(x + (dx * s) / steps, y + (dy * s) / steps, color);
    }
  }
  return px;
}
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]),
    out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length);
  body.copy(out, 4);
  out.writeUInt32BE(zlib.crc32(body), body.length + 4);
  return out;
}
module.exports = (drawings, size = 320) => {
  const list = Array.isArray(drawings[0]) ? drawings : [drawings],
    painted = list.map(d => paint(d, size)),
    w = size * list.length,
    big = size * FINE,
    rows = Buffer.alloc((w * 3 + 1) * size); // each row starts with a 0: "not filtered"
  for (let y = 0; y < size; y++)
    for (let x = 0; x < w; x++) {
      const px = painted[Math.floor(x / size)],
        left = (x % size) * FINE,
        edge = x % size === 0 && x > 0; // a thin line between two drawings
      for (let rgb = 0; rgb < 3; rgb++) {
        let sum = 0;
        for (let j = 0; j < FINE; j++)
          for (let i = 0; i < FINE; i++) sum += (px[(y * FINE + j) * big + left + i] >> (16 - 8 * rgb)) & 255;
        rows[y * (w * 3 + 1) + 1 + x * 3 + rgb] = edge ? 128 : sum / FINE ** 2;
      }
    }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(size, 4);
  head[8] = 8; // bits
  head[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', zlib.deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};
