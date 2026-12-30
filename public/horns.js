// Twelve synthesized horns, one per player. Each note: [wave, start, length, frequencies to glide through, volume].
var HORNS = [
  {
    name: 'car horn',
    n: [
      ['sawtooth', 0, 0.45, [370], 0.3],
      ['sawtooth', 0, 0.45, [466], 0.3],
    ],
    low: 2200,
  },
  {
    name: 'duck',
    n: [
      ['sawtooth', 0, 0.16, [620, 330], 0.7],
      ['sawtooth', 0.2, 0.2, [560, 280], 0.7],
    ],
    band: 1100,
  },
  { name: 'slide whistle', n: [['sine', 0, 0.6, [400, 1700], 0.5]] },
  {
    name: 'sad trombone',
    n: [
      ['sawtooth', 0, 0.22, [311], 0.45],
      ['sawtooth', 0.24, 0.22, [294], 0.45],
      ['sawtooth', 0.48, 0.6, [277, 240], 0.45],
    ],
    low: 1300,
  },
  { name: 'boing', n: [['triangle', 0, 0.7, [160, 520, 180, 440, 200, 340, 220], 0.7]] },
  {
    name: 'laser',
    n: [
      ['square', 0, 0.16, [1800, 180], 0.25],
      ['square', 0.17, 0.2, [1800, 140], 0.25],
    ],
  },
  { name: 'cow', n: [['sawtooth', 0, 0.95, [125, 175, 165, 105], 0.8]], low: 700 },
  {
    name: 'bike bell',
    n: [
      ['sine', 0, 0.3, [2100], 0.35],
      ['sine', 0, 0.3, [2850], 0.2],
      ['sine', 0.18, 0.5, [2100], 0.35],
      ['sine', 0.18, 0.5, [2850], 0.2],
    ],
  },
  {
    name: 'whoopee cushion',
    n: [
      ['sawtooth', 0, 0.7, [95, 120, 70, 88, 48], 0.9],
      ['square', 0, 0.7, [47, 62, 36, 45, 25], 0.5],
    ],
    low: 600,
  },
  {
    name: 'train',
    n: [
      ['square', 0, 0.75, [311], 0.14],
      ['square', 0, 0.75, [370], 0.14],
      ['square', 0, 0.75, [466], 0.14],
      ['square', 0, 0.75, [554], 0.14],
    ],
    low: 1800,
  },
  {
    name: 'robot',
    n: [
      ['square', 0, 0.07, [660], 0.25],
      ['square', 0.08, 0.07, [990], 0.25],
      ['square', 0.16, 0.07, [550], 0.25],
      ['square', 0.24, 0.07, [1320], 0.25],
      ['square', 0.32, 0.12, [880], 0.25],
    ],
  },
  { name: 'cat', n: [['sawtooth', 0, 0.65, [480, 920, 860, 420], 0.8]], band: 1500 },
];
function playHorn(ctx, dest, i) {
  return playNotes(ctx, dest, HORNS[i % HORNS.length]);
}
// h: {n: notes, low or band: a filter}, as above. A wave can also be 'noise': a hiss around those frequencies. pitch: 2 is an octave up.
var hiss = null;
function playNotes(ctx, dest, h, pitch) {
  var out = ctx.createGain(),
    into = out,
    k = pitch || 1,
    f,
    t0 = ctx.currentTime + 0.01;
  out.connect(dest);
  if (h.low || h.band) {
    f = ctx.createBiquadFilter();
    f.type = h.low ? 'lowpass' : 'bandpass';
    f.frequency.value = (h.low || h.band) * k;
    f.connect(out);
    into = f;
  }
  h.n.forEach(function (n) {
    var noise = n[0] === 'noise',
      o = noise ? ctx.createBufferSource() : ctx.createOscillator(),
      g = ctx.createGain(),
      t = t0 + n[1],
      len = n[2],
      glides = o,
      j;
    if (noise) {
      o.buffer = noiseFor(ctx);
      glides = ctx.createBiquadFilter();
      glides.type = 'bandpass';
      o.connect(glides);
    } else o.type = n[0];
    glides.frequency.setValueAtTime(n[3][0] * k, t);
    for (j = 1; j < n[3].length; j++)
      glides.frequency.linearRampToValueAtTime(n[3][j] * k, t + (len * j) / (n[3].length - 1));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(n[4], t + 0.015);
    g.gain.setValueAtTime(n[4], t + len * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    glides.connect(g);
    g.connect(into);
    o.start(t);
    o.stop(t + len + 0.02);
  });
  return out;
}
function noiseFor(ctx) {
  var i, d;
  if (hiss) return hiss;
  hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  d = hiss.getChannelData(0);
  for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return hiss;
}
