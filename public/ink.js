// Ink on paper, for games that look as if somebody plays them with a pen: lines that draw themselves one after another, a little
// wobbly, with the scratch of the pen. Used by the TV and phones; only pages with sound (ac, in tv-effects.js) make any.
//
//   B = inkBoard(1440, 900, 0.8)   a sheet of that size, on a canvas of its own (B.cv) with 0.8 pixels per unit
//   inkLine(B, [x, y, x, y...], { color, width, speed, ... })   draw this after what's still being drawn
//   inkWait(B, secs, during, after)   something else in between: during(part, 0 to 1) and after() are called. If a pen draws it,
//                                 during returns where that is: {x, y, color, speed}
//   inkStep(B, secs)   goes on drawing, and returns where the pen is: {x, y, color}, or null. Call it for every frame
//   inkFinish(B)   everything that's waiting, at once
// Finished ink stays on B.cv and is never drawn again, so a full sheet is as fast as an empty one, also on an old TV.
// A line gets the same wobbles on every screen and after a reload, as they follow from where it is.

// 0 to 1, always the same for the same number.
function inkChance(n) {
  var v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}
// -1 to 1, changing slowly along t.
function inkWave(seed, t) {
  var i = Math.floor(t),
    f = t - i;
  f = f * f * (3 - 2 * f);
  return (inkChance(seed + i) * (1 - f) + inkChance(seed + i + 1) * f) * 2 - 1;
}
// Points close together along a line, off by a hair: [[x, y, how thick (around 1)]].
// o.smooth: round off its corners. o.steady: less wobble (0 to 1). o.flick: it ends thin, as the pen leaves the paper at speed
function inkPath(p, o) {
  var out = [],
    seed = Math.round(p[0] * 3 + p[1] * 7 + p.length),
    shake = 1.5 * (1 - (o.steady || 0)),
    step = 6,
    gone = 0,
    total,
    i,
    k,
    n;
  function at(j) {
    j = Math.max(0, Math.min(p.length / 2 - 1, j)) * 2;
    return [p[j], p[j + 1]];
  }
  function curve(a, b, c, d, t) {
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  }
  for (i = 0; i < p.length / 2 - 1; i++) {
    var a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      d = at(i + 2),
      l = Math.sqrt((c[0] - b[0]) * (c[0] - b[0]) + (c[1] - b[1]) * (c[1] - b[1]));
    n = Math.max(1, Math.ceil(l / step));
    for (k = i ? 1 : 0; k <= n; k++) {
      var t = k / n,
        s = (gone + l * t) / 38,
        x = o.smooth ? curve(a[0], b[0], c[0], d[0], t) : b[0] + (c[0] - b[0]) * t,
        y = o.smooth ? curve(a[1], b[1], c[1], d[1], t) : b[1] + (c[1] - b[1]) * t;
      out.push([
        x + shake * (inkWave(seed, s) + 0.4 * inkWave(seed + 50, s * 3)),
        y + shake * (inkWave(seed + 99, s) + 0.4 * inkWave(seed + 150, s * 3)),
        1 + 0.22 * inkWave(seed + 200, s * 1.7),
      ]);
    }
    gone += l;
  }
  total = out.length;
  for (i = 0; i < total; i++) {
    if (i < 3) out[i][2] *= 0.75 + i * 0.08; // the pen comes down
    if (o.flick) out[i][2] *= 1.15 - 0.75 * Math.pow(i / total, 2);
  }
  return out;
}

function inkBoard(w, h, scale) {
  var cv = document.createElement('canvas'),
    B = { w: w, h: h, scale: scale, cv: cv, todo: [], tip: null };
  cv.width = Math.round(w * scale);
  cv.height = Math.round(h * scale);
  B.x = cv.getContext('2d');
  inkClear(B);
  return B;
}
// A new sheet: cream, with the pale squares of a school notebook.
function inkClear(B) {
  var x = B.x,
    i;
  B.todo = [];
  B.tip = null;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalAlpha = 1;
  x.fillStyle = '#fbf5e4';
  x.fillRect(0, 0, B.cv.width, B.cv.height);
  x.setTransform(B.scale, 0, 0, B.scale, 0, 0);
  x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = '#dfe6e6';
  x.lineWidth = 1.4;
  x.beginPath();
  for (i = 45; i < B.w; i += 45) {
    x.moveTo(i, 0);
    x.lineTo(i, B.h);
  }
  for (i = 45; i < B.h; i += 45) {
    x.moveTo(0, i);
    x.lineTo(B.w, i);
  }
  x.stroke();
  // Specks, as in real paper
  for (i = 0; i < 260; i++) {
    x.fillStyle = i % 2 ? 'rgba(120,90,40,.07)' : 'rgba(255,255,255,.6)';
    x.fillRect(inkChance(i) * B.w, inkChance(i + 500) * B.h, 2 + 3 * inkChance(i + 900), 2);
  }
}
// o: color; width; speed: units per second (0: it's just there); smooth, steady, flick: see inkPath; quiet: no pen to see or hear;
// after(): once it's there
function inkLine(B, p, o) {
  var path = inkPath(p, o);
  B.todo.push({ path: path, o: o, i: 0, secs: o.speed ? (path.length * 6) / o.speed : 0, gone: 0 });
}
function inkWait(B, secs, during, after) {
  B.todo.push({ secs: secs, gone: 0, during: during, after: after });
}
// Draws the part of a path from point i to point j. x: any canvas, in the sheet's units
function inkPart(x, path, o, i, j) {
  x.strokeStyle = o.color;
  x.lineCap = 'round';
  for (i = Math.max(1, i); i <= j && i < path.length; i++) {
    x.lineWidth = o.width * path[i][2];
    x.beginPath();
    x.moveTo(path[i - 1][0], path[i - 1][1]);
    x.lineTo(path[i][0], path[i][1]);
    x.stroke();
  }
}
function inkStep(B, secs) {
  var left = secs,
    waiting = 0,
    drawn = 0,
    t,
    to;
  B.todo.forEach(function (t) {
    waiting += t.secs - t.gone;
  });
  if (waiting > 2.5) left *= waiting / 2.5; // a lot to draw: hurry up
  B.tip = null;
  while (B.todo.length) {
    t = B.todo[0];
    t.gone += left;
    left = Math.max(0, t.gone - t.secs);
    if (t.path) {
      to = t.secs ? Math.floor(Math.min(1, t.gone / t.secs) * (t.path.length - 1)) : t.path.length - 1;
      inkPart(B.x, t.path, t.o, t.i, to);
      if (!t.o.quiet && t.secs) {
        drawn += to - t.i;
        B.tip = { x: t.path[to][0], y: t.path[to][1], color: t.o.color };
      }
      t.i = to;
    } else if (t.during) {
      to = t.during(Math.min(1, t.secs ? t.gone / t.secs : 1));
      if (to && t.gone < t.secs) {
        B.tip = to;
        drawn += (to.speed * secs) / 6;
      }
    }
    if (t.gone < t.secs) break;
    B.todo.shift();
    if (t.path ? t.o.after : t.after) (t.path ? t.o.after : t.after)();
  }
  scratch(secs ? (drawn * 6) / secs : 0);
  return B.tip;
}
function inkFinish(B) {
  while (B.todo.length) inkStep(B, 1e6);
  B.tip = null;
}

// The pen's scratch: hissing noise that gets louder and higher the faster the pen goes. speed: units per second, 0 when it's lifted.
var scratching = null;
function scratch(speed) {
  if (typeof ac === 'undefined' || !ac || ac.state !== 'running') return;
  try {
    if (!scratching) {
      if (!speed) return;
      var n = ac.sampleRate,
        noise = ac.createBuffer(1, n, n),
        d = noise.getChannelData(0),
        from = ac.createBufferSource(),
        i;
      // Rough paper: the noise comes in tiny bursts.
      for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (0.55 + 0.45 * inkWave(1, i / 260));
      scratching = { gain: ac.createGain(), band: ac.createBiquadFilter() };
      from.buffer = noise;
      from.loop = true;
      scratching.band.type = 'bandpass';
      scratching.band.Q.value = 0.9;
      scratching.gain.gain.value = 0;
      from.connect(scratching.band);
      scratching.band.connect(scratching.gain);
      scratching.gain.connect(ac.destination);
      from.start(0);
    }
    var fast = Math.min(1, speed / 2200);
    scratching.gain.gain.setTargetAtTime(speed ? 0.05 + 0.13 * fast : 0, ac.currentTime, 0.015);
    scratching.band.frequency.setTargetAtTime(2100 + 2600 * fast, ac.currentTime, 0.03);
  } catch (e) {}
}

// The pen itself, writing at (X, Y). u: how large
function paintPen(x, X, Y, color, u) {
  x.save();
  x.translate(X, Y);
  x.rotate(0.62);
  x.scale(u, u);
  x.fillStyle = 'rgba(60,40,10,.16)'; // its shadow
  x.beginPath();
  x.moveTo(0, 0);
  x.lineTo(34, -28);
  x.lineTo(50, -150);
  x.lineTo(28, -156);
  x.closePath();
  x.fill();
  x.fillStyle = '#e9d3a8';
  x.beginPath();
  x.moveTo(0, 0);
  x.lineTo(-9, -30);
  x.lineTo(9, -30);
  x.closePath();
  x.fill();
  x.fillStyle = color;
  x.fillRect(-9, -160, 18, 130);
  x.beginPath();
  x.moveTo(0, 0);
  x.lineTo(-3, -10);
  x.lineTo(3, -10);
  x.closePath();
  x.fill();
  x.fillStyle = 'rgba(255,255,255,.35)';
  x.fillRect(-5, -160, 5, 130);
  x.fillStyle = '#4a4a55';
  x.fillRect(-9, -172, 18, 14);
  x.restore();
}
