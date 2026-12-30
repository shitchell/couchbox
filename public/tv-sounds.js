// Funny noises for the TV, made on the spot like the horns (horns.js), next to tone(): sound('boing').
// Each note: [wave, start, length, frequencies to glide through, volume]. 'noise' is a hiss around those frequencies.
var SOUNDS = {
  // ---- slapstick: silly() plays one of these
  slideDown: { n: [['sine', 0, 0.55, [1500, 260], 0.4]] },
  slideUp: {
    n: [
      ['sine', 0, 0.4, [300, 1500], 0.35],
      ['sine', 0.42, 0.09, [1900, 1700], 0.35],
    ],
  },
  boing: { n: [['triangle', 0, 0.75, [140, 480, 170, 420, 190, 330, 215, 270], 0.6]] },
  splat: {
    n: [
      ['noise', 0, 0.28, [1600, 300], 1],
      ['sine', 0, 0.2, [260, 60], 0.6],
    ],
  },
  honk: {
    n: [
      ['sawtooth', 0, 0.13, [420, 330], 0.35],
      ['sawtooth', 0.17, 0.24, [440, 300], 0.35],
    ],
    band: 900,
  },
  raspberry: { n: [['sawtooth', 0, 0.55, [130, 90, 120, 78, 105, 60, 50], 0.6]], low: 700 },
  spring: {
    n: [
      ['triangle', 0, 0.12, [300, 900], 0.5],
      ['triangle', 0.12, 0.12, [350, 1050], 0.4],
      ['triangle', 0.24, 0.12, [400, 1200], 0.3],
      ['triangle', 0.36, 0.2, [450, 1500], 0.2],
    ],
  },
  bonk: {
    n: [
      ['sine', 0, 0.16, [820, 520], 0.6],
      ['sine', 0.03, 0.3, [1240, 1180], 0.15],
      ['noise', 0, 0.04, [2500], 0.6],
    ],
  },
  whistleFall: {
    n: [
      ['sine', 0, 0.5, [1300, 500], 0.3],
      ['noise', 0.5, 0.2, [500, 200], 1],
    ],
  },
  // ---- the farm
  giggle: {
    n: [
      ['triangle', 0, 0.09, [620, 820], 0.3],
      ['triangle', 0.12, 0.09, [660, 880], 0.3],
      ['triangle', 0.24, 0.09, [620, 820], 0.28],
      ['triangle', 0.36, 0.14, [560, 740, 520], 0.25],
    ],
  },
  laugh: {
    n: [
      ['triangle', 0, 0.12, [520, 760, 480], 0.35],
      ['triangle', 0.15, 0.12, [560, 820, 500], 0.35],
      ['triangle', 0.3, 0.12, [520, 760, 460], 0.35],
      ['triangle', 0.45, 0.12, [480, 700, 430], 0.35],
      ['triangle', 0.6, 0.26, [440, 640, 380], 0.35],
    ],
  },
  cluck: {
    n: [
      ['sawtooth', 0, 0.07, [700, 950], 0.35],
      ['sawtooth', 0.1, 0.07, [700, 950], 0.35],
      ['sawtooth', 0.2, 0.22, [800, 1350, 900], 0.4],
    ],
    band: 1500,
  },
  splash: {
    n: [
      ['noise', 0, 0.4, [600, 2400, 1200], 0.9],
      ['sine', 0.1, 0.08, [500, 900], 0.2],
      ['sine', 0.22, 0.08, [600, 1100], 0.18],
    ],
  },
  thud: { n: [['sine', 0, 0.12, [170, 70], 0.45]] },
  bump: { n: [['triangle', 0, 0.25, [220, 330, 200, 280], 0.4]] },
  hop: { n: [['sine', 0, 0.2, [280, 720], 0.3]] },
  toot: {
    n: [
      ['square', 0, 0.12, [330], 0.14],
      ['square', 0, 0.12, [415], 0.14],
      ['square', 0.16, 0.24, [330], 0.14],
      ['square', 0.16, 0.24, [415], 0.14],
    ],
    low: 1500,
  },
  hooray: {
    n: [
      ['triangle', 0, 0.14, [523], 0.4],
      ['triangle', 0.14, 0.14, [659], 0.4],
      ['triangle', 0.28, 0.14, [784], 0.4],
      ['triangle', 0.42, 0.5, [1047], 0.4],
      ['triangle', 0.42, 0.5, [659], 0.3],
    ],
  },
};
// ---- for any game
SOUNDS.pop = { n: [['sine', 0, 0.09, [420, 1100], 0.4]] };
SOUNDS.ding = {
  n: [
    ['triangle', 0, 0.1, [988], 0.3],
    ['triangle', 0.08, 0.3, [1319], 0.3],
  ],
};
SOUNDS.boom = {
  n: [
    ['noise', 0, 0.55, [900, 90], 1],
    ['sine', 0, 0.4, [150, 40], 0.8],
  ],
};
SOUNDS.cheer = {
  n: [
    ['triangle', 0, 0.1, [659], 0.3],
    ['triangle', 0.09, 0.1, [784], 0.3],
    ['triangle', 0.18, 0.1, [988], 0.3],
    ['triangle', 0.27, 0.35, [1319], 0.35],
    ['sine', 0.27, 0.45, [1319, 2637], 0.12],
  ],
};
SOUNDS.zap = { n: [['sawtooth', 0, 0.22, [1500, 180], 0.25]] };
SOUNDS.tick = { n: [['square', 0, 0.03, [1000], 0.12]] };
SOUNDS.crunch = {
  n: [
    ['noise', 0, 0.07, [2400], 0.8],
    ['noise', 0.09, 0.09, [1700], 0.8],
  ],
};
SOUNDS.whistle = {
  n: [
    ['sine', 0, 0.12, [2100, 2300], 0.25],
    ['sine', 0.15, 0.4, [2300, 2250], 0.25],
  ],
};
SOUNDS.quack = {
  n: [
    ['sawtooth', 0, 0.13, [420, 330], 0.4],
    ['sawtooth', 0.17, 0.16, [400, 290], 0.4],
  ],
  band: 1100,
};
SOUNDS.sad = {
  n: [
    ['triangle', 0, 0.2, [392], 0.3],
    ['triangle', 0.22, 0.2, [349], 0.3],
    ['triangle', 0.44, 0.5, [311, 290], 0.3],
  ],
};
var SILLY = ['slideDown', 'slideUp', 'boing', 'splat', 'honk', 'raspberry', 'spring', 'bonk', 'whistleFall'];
var sounded = {}; // name -> when it last did

// pitch: 1 as written, 2 an octave higher. The same one twice within a moment is only heard once.
function sound(name, pitch) {
  var now = Date.now();
  if (!ac || ac.state !== 'running' || now - (sounded[name] || 0) < 90) return;
  sounded[name] = now;
  try {
    playNotes(ac, loudness(), SOUNDS[name], pitch);
  } catch (e) {}
}
// One of SILLY, and never the same twice in a row. Returns which.
var lastSilly = -1;
function silly(pitch) {
  var i = Math.floor(Math.random() * (SILLY.length - 1));
  if (i >= lastSilly && lastSilly >= 0) i++;
  lastSilly = i;
  sound(SILLY[i], pitch);
  return SILLY[i];
}
