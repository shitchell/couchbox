// Paper Army's sheet, on the TV and on phones: turns the list of what was drawn (g.ink in games/battle.js, which says what each item
// is) into ink, and keeps the pieces, which stay on top because they move.
var OLD_INK = '#3b3a4a'; // for crosses and boxes: nobody's own color

// on(what, x, y): called when something happens that you should hear or see: 'poof', 'box', 'dash', 'down', 'soak' (a piece is in coffee), 'coffee' (with x and y
// if it's a spill)
function battleSheet(sizes, scale, on) {
  return {
    z: sizes,
    B: inkBoard(sizes.w, sizes.h, scale),
    on: on || function () {},
    e: null, // which sheet this is: it starts over when somebody rubs something out
    n: 0, // how many items we have
    men: [], // {w, x, y, s: 1 boxed in, 2 gone, grown: 0 to 1}
    who: [],
    health: null, // of the pieces that aren't well and dry: see healthFor in games/battle.js
    crossOut: null, // the place a piece has just left
    shot: null, // the latest, which goes over the pieces
    stains: [], // the coffee that's there: see below
    drops: [], // what splashed next to a new spill: [x, y, r]
    brew: null, // for stains that grow by themselves: {at, t, speed, per}, see sheetFor in games/battle.js
    reached: {}, // which pieces those have got to
    soaking: null, // the coffee that's spreading right now: {steps: [[before, after]], part: 0 to 1}
    wet: null, // all of that as a picture of its own: {cv, key: what's on it}
    given: {}, // whose lines have been here already, as they were drawn
    strokes: {}, // whose dash we've seen being drawn: its points, until we hear what came of it
    easing: [], // those on their way from how they were drawn to how they fit: {from, to: points, part: 0 to 1, color}
  };
}
// What the server says the sheet is now. New items draw themselves, unless this is the first we see of it.
function battleNews(S, v) {
  var first = S.e === null,
    again = !first && (S.e !== v.e || v.ink.length < S.n),
    n,
    i;
  S.who = v.who;
  if (again) {
    inkClear(S.B);
    S.n = 0;
    S.men = [];
    S.shot = S.crossOut = null;
    S.stains = [];
    S.drops = [];
    S.easing = [];
    S.reached = {};
    S.soaking = null;
  }
  S.e = v.e;
  S.brew = v.brew;
  for (i = S.n; i < v.ink.length; i++) {
    n = togetherFrom(v.ink, i);
    if (n) allAtOnce(S, v.ink.slice(i, i + n));
    if (n) i += n - 1;
    else battleItem(S, v.ink[i]);
  }
  S.n = v.ink.length;
  // Somebody has just got into the coffee
  if (
    !first &&
    v.health &&
    v.health.men.some(function (h) {
      return h[2] === 1 && !healthOf(S, h[0]).wet;
    })
  )
    S.on('soak');
  S.health = v.health;
  if (first || again) {
    var on = S.on;
    S.on = function () {};
    inkFinish(S.B);
    S.on = on;
    S.shot = null;
  }
}
// How many pieces of several people come from item i on, one right after another: those are shown at the same moment. Else 0
function togetherFrom(ink, i) {
  var n = 0,
    several = false;
  while (ink[i + n] && ink[i + n][0] === 'c') {
    several = several || ink[i + n][1] !== ink[i][1];
    n++;
  }
  return several ? n : 0;
}
// Everybody's army was a secret until now: a moment of nothing but a drum, then all of them drop on the paper.
var DROP = { drum: 1.1, fall: 0.35 }; // seconds
function allAtOnce(S, items) {
  var men = [],
    beats = 0;
  items.forEach(function (t) {
    men.push((S.men[t[2]] = { w: t[1], x: t[3], y: t[4], s: 0, grown: 0 }));
  });
  inkWait(S.B, DROP.drum, function (part) {
    if (part < 1 && part * 8 >= beats) {
      beats++;
      S.on('drum', null, beats / 8);
    }
  });
  inkWait(
    S.B,
    DROP.fall,
    function (part) {
      men.forEach(function (m) {
        m.grown = 1;
        m.high = 1 - part * part; // faster and faster
      });
    },
    function () {
      men.forEach(function (m) {
        delete m.high;
      });
      S.on('land', men);
    }
  );
}
function battleItem(S, t) {
  var B = S.B,
    z = S.z,
    R = z.r,
    kind = t[0],
    who = S.who[t[1]],
    color = who ? who.color : OLD_INK;
  function man() {
    return S.men[t[2]];
  }
  if (kind === 'l') {
    inkLine(B, t.slice(2), { color: color, width: 6.5, smooth: true, speed: S.given[t[1]] ? 0 : 1500 });
    if (S.given[t[1]])
      inkWait(B, 0, null, function () {
        delete S.given[t[1]];
      });
  }
  if (kind === 'h') {
    var all = 0;
    t.slice(2).forEach(function (p) {
      for (var i = 2; i < p.length; i += 2) all += Math.abs(p[i] - p[i - 2]) + Math.abs(p[i + 1] - p[i - 1]);
    });
    t.slice(2).forEach(function (p) {
      inkLine(B, p, { color: color, width: 4.5, speed: Math.max(2600, all / 1.3) });
    });
  }
  if (kind === 'p')
    inkLine(B, t.slice(2), { color: paler(color), width: 3, smooth: true, speed: S.given[t[1]] ? 0 : 900 });
  if (kind === 'c') {
    S.men[t[2]] = { w: t[1], x: t[3], y: t[4], s: 0, grown: 0 };
    inkWait(
      B,
      0.4,
      function (part) {
        man().grown = part;
        var a = -1.5 + part * 6.6;
        return { x: man().x + R * Math.cos(a), y: man().y + R * Math.sin(a), color: color, speed: 700 };
      },
      function () {
        S.on('down', man().x, man().y);
      }
    );
  }
  if (kind === 'o')
    // the old place
    inkWait(B, 0, null, function () {
      paintMan(B.x, S, { w: t[1], x: t[3], y: t[4], s: 2, grown: 1 });
      S.crossOut = [t[3], t[4]];
    });
  if (kind === 'd') {
    // One that was flicked has two points, and doesn't go quite from piece to piece: there's a gap between dashes. One that was drawn by
    // hand looks as the finger made it.
    var way = t.slice(3),
      byHand = way.length > 4,
      route = null, // of the piece, from where it stands
      l = wayLong(way) || 1,
      gap = Math.min(11, l / 4) / l,
      seen = byHand ? way : wayPart(way, gap, 1 - gap),
      drawn = S.strokes[t[1]];
    delete S.strokes[t[1]];
    inkWait(B, 0, null, function () {
      S.shot = null;
      S.on('dash', t[3], t[4]);
    });
    // Somebody has just drawn it by hand, on this screen too: their own line becomes this one.
    if (drawn && drawn.length > 3) {
      drawn = { from: drawn, to: seen, part: 0, color: color };
      S.easing.push(drawn);
      inkWait(
        B,
        0.18,
        function (part) {
          drawn.part = part;
        },
        function () {
          S.easing.splice(S.easing.indexOf(drawn), 1);
        }
      );
    }
    inkLine(B, seen, { color: color, width: 5.5, smooth: byHand, steady: byHand ? 1 : 0, speed: drawn ? 0 : 420 });
    // The piece hops after the pen.
    inkWait(
      B,
      0.13,
      function (part) {
        route = route || [man().x, man().y].concat(byHand ? way : way.slice(2));
        var at = wayAt(route, part);
        man().x = at[0];
        man().y = at[1] - Math.sin(part * 3.14) * 9;
      },
      function () {
        if (S.crossOut) cross(S.crossOut[0], S.crossOut[1], color, true);
        S.crossOut = null;
      }
    );
  }
  if (kind === 's') {
    var o = { color: color, width: 5.5, smooth: true, steady: 0.5, flick: true, speed: 2300 },
      path = inkPath(t.slice(2), o);
    inkWait(B, 0, null, function () {
      S.shot = { path: path, o: o, now: B.todo[0] };
    });
    inkLine(B, t.slice(2), o);
  }
  if (kind === 'x')
    inkWait(B, 0, null, function () {
      var m = man();
      if (!m) return;
      m.s = 2;
      m.grown = 1;
      paintMan(B.x, S, m); // it's part of the paper now
      if (S.shot) inkPart(B.x, S.shot.path, S.shot.o, 0, S.shot.path.length);
      S.on('poof', m.x, m.y);
      smoke(m.x, m.y - R * 0.6);
      cross(m.x, m.y, OLD_INK);
    });
  if (kind === 'b')
    inkWait(B, 0, null, function () {
      var m = man(),
        r = R * 1.36;
      if (!m) return;
      S.on('box', m.x, m.y);
      first([
        [
          [
            m.x - r,
            m.y - r,
            m.x + r,
            m.y - r + 2,
            m.x + r - 1,
            m.y + r,
            m.x - r - 1,
            m.y + r - 1,
            m.x - r + 1,
            m.y - r - 4,
          ],
          { color: OLD_INK, width: 5, speed: 900 },
        ],
      ]);
      m.s = 1;
    });
  if (kind === 't') {
    // Everything that spreads at the same time does so together.
    var last = B.todo[B.todo.length - 1];
    if (last && last.steps && !last.gone) return last.steps.push([t[2], t[3]]);
    var steps = [[t[2], t[3]]];
    // It soaks in: quick at first, then slower and slower.
    inkWait(
      B,
      2.2,
      function (part) {
        if (!S.soaking)
          steps.forEach(function (s) {
            S.on('coffee', s[1][0] === 'c' ? s[1][1] : null, s[1][2]);
          });
        S.soaking = { steps: steps, part: soakedAt(part) };
      },
      function () {
        S.soaking = null;
        steps.forEach(function (s) {
          S.stains = stainsAfter(S.stains, s[0], s[1]);
          if (!s[0] && s[1][0] === 'c') S.drops = S.drops.concat(stainDrops(s[1]));
        });
      }
    );
    B.todo[B.todo.length - 1].steps = steps;
  }
  // Before whatever else is waiting: this belongs to what has just been drawn. What's called last goes first.
  function first(lines) {
    var rest = B.todo.splice(0);
    lines.forEach(function (l) {
      inkLine(B, l[0], l[1]);
    });
    B.todo = B.todo.concat(rest);
  }
  function cross(x, y, ink, light) {
    var r = R * (light ? 0.8 : 1.15),
      o = { color: ink, width: light ? 4.5 : 7, speed: light ? 1000 : 700 };
    first([
      [[x - r, y - r, x + r, y + r], o],
      [[x + r, y - r, x - r, y + r], o],
    ]);
  }
  // Three curls that rise from it
  function smoke(x, y) {
    var curls = [];
    [-14, 6, 20].forEach(function (off, i) {
      var p = [],
        k,
        a;
      for (k = 0; k <= 14; k++) {
        a = k * 0.75 + i;
        p.push(x + off + Math.sin(a) * (3 + k * 0.7), y - 6 - k * (3.4 + i * 0.6) + Math.cos(a) * 3);
      }
      curls.push([p, { color: '#8b8a94', width: 3.2, smooth: true, speed: 900 }]);
    });
    first(curls);
  }
}
// ---- lines as lists of points: how long, where this part of the way along (0 to 1), and what's between two of those
function wayLong(p) {
  var l = 0,
    i;
  for (i = 2; i < p.length; i += 2)
    l += Math.sqrt((p[i] - p[i - 2]) * (p[i] - p[i - 2]) + (p[i + 1] - p[i - 1]) * (p[i + 1] - p[i - 1]));
  return l;
}
function wayAt(p, part) {
  var left = part * wayLong(p),
    i,
    l;
  for (i = 2; i < p.length; i += 2) {
    l = wayLong(p.slice(i - 2, i + 2));
    if (l && l >= left)
      return [p[i - 2] + ((p[i] - p[i - 2]) * left) / l, p[i - 1] + ((p[i + 1] - p[i - 1]) * left) / l];
    left -= l;
  }
  return p.slice(-2);
}
function wayPart(p, from, to) {
  var n = p.length > 4 ? 12 : 1,
    out = [],
    i;
  for (i = 0; i <= n; i++) out = out.concat(wayAt(p, from + ((to - from) * i) / n));
  return out;
}
// Halfway from one line to another. It starts quickly and lands softly.
function wayBetween(a, b, part) {
  var out = [],
    s = 1 - (1 - part) * (1 - part),
    i,
    p,
    q;
  for (i = 0; i <= 32; i++) {
    p = wayAt(a, i / 32);
    q = wayAt(b, i / 32);
    out.push(p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s);
  }
  return out;
}
// A color as a pencil would give it.
function paler(color) {
  var n = parseInt(color.slice(1), 16);
  return (
    'rgb(' +
    [n >> 16, (n >> 8) & 255, n & 255]
      .map(function (v) {
        return Math.round(v * 0.55 + 235 * 0.45);
      })
      .join() +
    ')'
  );
}

// A player's icon in ink: their color, on nothing.
var inkFaces = {};
function paintInkFace(x, who, X, Y, size) {
  var key = who.icon + who.color,
    img = inkFaces[key];
  if (!img) {
    img = inkFaces[key] = new Image();
    img.src =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" fill="' +
          who.color.replace(/[^#\w]/g, '') +
          '">' +
          (owns(AVATARS, who.icon) ? AVATARS[who.icon] : AVATARS.ghost).replace(/class="k"/g, 'fill="#fbf5e4"') +
          '</svg>'
      );
  }
  if (img.complete && img.width) x.drawImage(img, X - size / 2, Y - size / 2, size, size);
  return img.complete;
}
// One piece: a circle in ink around the player's icon. Gone ones are faded, for under their cross. o: {mine: solid, so you find it,
// lit: highlighted}
function paintMan(x, S, m, o) {
  var who = S.who[m.w],
    R = S.z.r,
    i,
    a,
    r,
    done = m.grown == null ? 1 : m.grown;
  if (!who || !done) return true;
  o = o || {};
  x.save();
  if (m.high) {
    // On its way down: larger, and not all there yet
    x.translate(m.x, m.y);
    x.scale(1 + 2.2 * m.high, 1 + 2.2 * m.high);
    x.translate(-m.x, -m.y);
    x.globalAlpha = 1 - 0.7 * m.high;
  }
  if (o.lit) {
    x.fillStyle = 'rgba(255,214,40,.55)'; // a highlighter
    x.beginPath();
    x.arc(m.x, m.y, R * 1.55, 0, 7);
    x.fill();
  }
  if (m.s === 2) x.globalAlpha = 0.4;
  else {
    x.fillStyle = o.mine ? who.color : 'rgba(255,252,240,.72)';
    x.globalAlpha = m.high ? 1 - 0.7 * m.high : done;
    x.beginPath();
    x.arc(m.x, m.y, R, 0, 7);
    x.fill();
    if (!m.high) x.globalAlpha = 1;
  }
  // Twice around, not quite on the same line, as people do
  x.strokeStyle = o.mine ? OLD_INK : who.color;
  x.lineWidth = 4.5;
  x.lineCap = x.lineJoin = 'round';
  x.beginPath();
  for (i = 0; i <= 44 * done; i++) {
    a = -1.5 + (i / 44) * 7.6;
    r = R + 1.6 * inkWave(m.w * 13 + 5, i / 5);
    x[i ? 'lineTo' : 'moveTo'](m.x + r * Math.cos(a), m.y + r * Math.sin(a));
  }
  x.stroke();
  if (done > 0.6) {
    if (o.mine) paintFace(x, who, m.x, m.y, R * 1.45);
    else paintInkFace(x, who, m.x, m.y, R * 1.45);
  }
  x.restore();
}
// How well piece i is right now: {h: 1 to 0, wet, moving: whether that's changing}. The server says how it was at some moment and how fast
// it goes, and we go on from there. Its clock stands still between turns.
function healthOf(S, i) {
  var H = S.health,
    m =
      H &&
      H.men.filter(function (m) {
        return m[0] === i;
      })[0],
    ms,
    h;
  if (!m) return { h: 1, wet: false, early: false, moving: false };
  ms = H.at ? Math.max(0, net.now() - H.at) : 0;
  h = m[2] ? Math.min(ms, m[3]) : ms; // so long it's dry
  h = Math.min(1, m[1] + H.up * h) - H.down * (ms - h);
  h = Math.max(0, Math.min(1, h));
  return {
    h: h,
    wet: m[2] === 1 || (!!m[2] && ms >= m[3]),
    early: !!m[2] && ms < m[3],
    moving: !!H.at && !net.paused() && (m[2] && ms >= m[3] - 100 ? h > 0 : h < 1 && H.up > 0),
  };
}
// Does anybody's ring change by itself?
function healthMoves(S) {
  return (
    !!S.health &&
    S.health.men.some(function (m) {
      return healthOf(S, m[0]).moving;
    })
  );
}
// A ring around a piece that empties like a clock, and a drop while it stands in coffee. "!" instead of the drop when little is left.
// Nothing around one that's well and dry.
function paintHealth(x, S, m, i) {
  var now = healthOf(S, i),
    r = 36, // around a piece of 28, and as much larger or smaller as that is on this paper
    top = -Math.PI / 2,
    X = r * 0.78,
    Y = -r * 0.78,
    danger = now.wet && now.h < 0.5;
  // Growing coffee has just got to it
  if (now.wet && !now.early && !S.reached[i]) {
    if (S.reached[i] === false && S.brew) S.on('soak');
    S.reached[i] = true;
  }
  if (!now.wet) S.reached[i] = false;
  if (now.h > 0.995 && (!now.wet || now.early)) return; // the coffee isn't there yet
  x.save();
  x.translate(m.x, m.y);
  x.scale(S.z.r / 28, S.z.r / 28);
  x.lineCap = 'butt';
  ring(OLD_INK, 13, 1);
  ring('#fffaf0', 9, 1);
  if (now.h > 0.005) ring(now.h > 0.67 ? '#2c9c58' : now.h > 0.34 ? '#e8920c' : '#d62f2f', 9, now.h);
  if (now.wet && !now.early) {
    x.fillStyle = danger ? '#d62f2f' : '#7a4818';
    x.strokeStyle = '#fffaf0';
    x.lineWidth = 3;
    x.beginPath();
    x.arc(X, Y, 14, 0, 7);
    x.fill();
    x.stroke();
    x.fillStyle = '#fffaf0';
    x.beginPath();
    if (danger) {
      x.rect(X - 2.5, Y - 9, 5, 11);
      x.rect(X - 2.5, Y + 4.5, 5, 5);
    } else {
      x.moveTo(X, Y - 10);
      x.quadraticCurveTo(X + 7, Y, X + 5, Y + 4);
      x.quadraticCurveTo(X, Y + 11, X - 5, Y + 4);
      x.quadraticCurveTo(X - 7, Y, X, Y - 10);
    }
    x.fill();
  }
  x.restore();
  function ring(color, wide, part) {
    x.strokeStyle = color;
    x.lineWidth = wide;
    x.beginPath();
    x.arc(0, 0, r, top, top + part * 2 * Math.PI);
    x.stroke();
  }
}
// ---- coffee. A stain is ['b', x0, y0, x1, y1], everything outside that box, or ['c', x, y, r, seed], a rough round one: see
// games/coffee.js, which has the same formula for the rim, so what looks dry is. All stains together are one puddle with one border: it's
// drawn anew when it changes, on a canvas of its own over the ink, so nothing stays of what it looked like before.
function stainRim(seed, a) {
  return 1 + 0.11 * Math.sin(2 * a + seed) + 0.08 * Math.sin(3 * a + seed * 1.7) + 0.05 * Math.sin(5 * a + seed * 2.3);
}
// back: a box the other way around, for a hole
function stainEdge(x, S, s, back) {
  var i,
    k,
    a,
    r,
    n = 120,
    w,
    h,
    q;
  if (s[0] === 'c') {
    for (i = 0; i < n; i++) {
      a = (i / n) * 6.2832;
      r = s[3] * stainRim(s[4], a) + 4 * inkWave(s[1] + s[2], i * 0.9) * (i < n - 4 ? 1 : 0);
      x[i ? 'lineTo' : 'moveTo'](s[1] + r * Math.cos(a), s[2] + r * Math.sin(a));
    }
    return x.closePath();
  }
  w = s[3] - s[1];
  h = s[4] - s[2];
  // Along the box, wavy where that isn't the edge of the sheet
  function wave(i, off) {
    return off ? 9 * inkWave(77, i * 0.7) + 5 * inkWave(31, i * 1.9) : 0;
  }
  for (k = 0; k < n; k++) {
    i = back ? n - 1 - k : k;
    a = (i / n) * 4;
    r = a % 1;
    q =
      a < 1
        ? [s[1] + w * r, s[2] + wave(i, s[2] > 0)]
        : a < 2
          ? [s[3] - wave(i, s[3] < S.z.w), s[2] + h * r]
          : a < 3
            ? [s[3] - w * r, s[4] - wave(i, s[4] < S.z.h)]
            : [s[1] + wave(i, s[1] > 0), s[4] - h * r];
    x[k ? 'lineTo' : 'moveTo'](q[0], q[1]);
  }
  x.closePath();
}
// How far it has got after a part of its time: quick at first. Pieces start to lose health when it gets to them, so games/coffee.js has
// both of these too.
function soakedAt(t) {
  return 1 - Math.pow(1 - Math.min(1, t), 2.5);
}
// Halfway from one to the other
function stainBetween(S, before, after, part) {
  before = before || (after[0] === 'c' ? [after[0], after[1], after[2], 0, after[4]] : ['b', 0, 0, S.z.w, S.z.h]);
  return after.map(function (v, i) {
    // A box that's gone in the end shrinks to its own middle.
    if (after[0] === 'b' && i && !after[3]) v = i % 2 ? (before[1] + before[3]) / 2 : (before[2] + before[4]) / 2;
    return !i || (after[0] === 'c' && i > 3) ? v : before[i] + (v - before[i]) * part;
  });
}
// The stains as they are at this moment, on the same clock as everybody's health: some grow by themselves. In whole px, so there's only
// something to draw when it can be seen.
function stainsNow(S, stains) {
  var b = S.brew,
    t;
  if (!b) return stains;
  t = b.t + (b.at ? Math.max(0, net.now() - b.at) * b.per : 0);
  return stains.map(function (s) {
    return s && s.length > 5 ? [s[0], s[1], s[2], Math.round(s[3] + b.speed * Math.max(0, t - s[5])), s[4]] : s;
  });
}
function coffeeGrows(S) {
  return (
    !!S.brew &&
    !!S.brew.at &&
    !net.paused() &&
    S.stains.some(function (s) {
      return s.length > 5;
    })
  );
}
// The list with one of them grown, or with a new one
function stainsAfter(stains, before, after) {
  var key = JSON.stringify(before);
  return stains
    .filter(function (s) {
      return JSON.stringify(s) !== key;
    })
    .concat([after]);
}
// A new spill splashed: a few drops around it. They stay where they are until it has grown over them.
function stainDrops(s) {
  var drops = [],
    i,
    a,
    r;
  for (i = 0; i < 9; i++) {
    a = i * 0.7 + s[4];
    r = s[3] * stainRim(s[4], a) + 12 + 34 * inkChance(i + s[4]);
    drops.push([s[1] + r * Math.cos(a), s[2] + r * Math.sin(a), 2.5 + 5 * inkChance(i + s[1])]);
  }
  return drops;
}
// Everything that's wet, as one path, or all of it that's at least so far from the border
function puddle(x, S, stains, inside) {
  var box = stains.filter(function (s) {
    return s[0] === 'b';
  })[0];
  x.beginPath();
  if (box) {
    // There's only one box. It's a hole, and what splashed into it is filled again. No box at all: the last bit has gone.
    x.rect(0, 0, S.z.w, S.z.h);
    if (box[3] > box[1] && box[4] > box[2])
      stainEdge(x, S, ['b', box[1] - inside, box[2] - inside, box[3] + inside, box[4] + inside], true);
  }
  stains.forEach(function (s) {
    if (s[0] === 'c' && s[3] > inside) stainEdge(x, S, ['c', s[1], s[2], s[3] - inside, s[4]]);
  });
  x.fill();
}
// The picture of all coffee, on its own canvas. next: where it goes, as paintNextCoffee has it, or null
function paintPuddle(S, next) {
  var W = S.wet,
    stains = stainsNow(S, S.stains),
    drops = S.drops,
    x;
  if (S.soaking) {
    next = null;
    S.soaking.steps.forEach(function (s) {
      var from = stainsNow(S, [s[0]])[0],
        now = stainBetween(S, from, s[1], S.soaking.part);
      stains = stainsAfter(stains, from, now);
      if (!s[0] && now[0] === 'c') drops = drops.concat(stainDrops(now));
    });
  }
  if (!W) {
    W = S.wet = { cv: document.createElement('canvas') };
    W.cv.width = S.B.cv.width;
    W.cv.height = S.B.cv.height;
    W.x = W.cv.getContext('2d');
  }
  x = W.x;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, W.cv.width, W.cv.height);
  x.setTransform(S.B.scale, 0, 0, S.B.scale, 0, 0);
  if (next) paintNextCoffee(x, S, next);
  x.fillStyle = 'rgba(110,62,18,.5)';
  drops.forEach(function (d) {
    x.beginPath();
    x.arc(d[0], d[1], d[2], 0, 7);
    x.fill();
  });
  // It dries darkest at its edge: from the outside in, each taking the place of the one before.
  if (stains.length)
    [
      [0, 'rgba(96,52,14,.74)'],
      [5, 'rgba(114,66,21,.47)'],
      [16, 'rgba(122,72,24,.4)'],
    ].forEach(function (band) {
      x.globalCompositeOperation = 'destination-out';
      x.fillStyle = '#000';
      puddle(x, S, stains, band[0]);
      x.globalCompositeOperation = 'source-over';
      x.fillStyle = band[1];
      puddle(x, S, stains, band[0]);
    });
}
// The coffee, over finished ink. Only when it has changed is there more to do than to put its picture there.
function paintCoffee(x, S, next) {
  var key,
    sheet = JSON.stringify([S.e, S.stains, next]),
    now;
  if (!S.stains.length && !S.soaking && !next) return;
  key = S.soaking ? null : JSON.stringify([S.e, stainsNow(S, S.stains), next]);
  // What only grows can wait: a dozen stains are much work for an old TV, which then has nearly all of its time for the rest.
  if (!S.wet || !key || (S.wet.key !== key && !(S.wet.sheet === sheet && Date.now() < S.wet.next && coffeeGrows(S)))) {
    now = Date.now();
    paintPuddle(S, next);
    S.wet.key = key;
    S.wet.sheet = sheet;
    S.wet.next = Date.now() + Math.max(100, Math.min(1000, (Date.now() - now) * 15));
  }
  x.drawImage(S.wet.cv, 0, 0, S.z.w, S.z.h);
}
// Whose turn it is, and when the coffee comes that's announced: after somebody's turn, so everybody knows who's next then
function turnTitle(v) {
  var name = v.turn >= 0 ? v.who[v.turn].name : '',
    last = v.coffee && v.who[v.coffee.after];
  if (!last || !name) return name && T('{name}’s turn', { name: name });
  return v.coffee.soon
    ? T('{name}’s turn, then coffee!', { name: name })
    : T('{name}’s turn. Coffee after {who}’s!', { name: name, who: last.name });
}
// Who places something, and who comes next. Whoever places first plays last, and the other way round: that's said of those two.
// v.next isn't there in a battle that comes from an older server.
function placeTitle(v) {
  if (v.hide) return T('Place your army in secret! Everybody at once');
  var next = v.who[v.next],
    o = { name: v.who[v.turn].name, who: next && next.name };
  if (v.end === 2) return T('{name} places last, plays first', o);
  if (!next || v.next === v.turn) return v.base ? T('{name} sets up an army', o) : T('{name} places a piece', o);
  if (v.next === v.me)
    return v.base ? T('{name} sets up an army. You’re next!', o) : T('{name} places a piece. You’re next!', o);
  if (v.end === 1 && next) return T('{name} places first, plays last. Next: {who}', o);
  return v.base ? T('{name} sets up an army. Next: {who}', o) : T('{name} places a piece. Next: {who}', o);
}
// Is (x, y) in a stain?
function stainHas(s, x, y) {
  var dx = x - s[1],
    dy = y - s[2];
  return s[0] === 'b'
    ? !(x > s[1] && y > s[2] && x < s[3] && y < s[4])
    : Math.sqrt(dx * dx + dy * dy) < s[3] * stainRim(s[4], Math.atan2(dy, dx));
}
// Where it goes next: a dashed line, bolder when that's right after this turn, and the first drips of a new spill
function paintNextCoffee(x, S, next) {
  x.save();
  next.next.forEach(function (step) {
    var s = step[1],
      i;
    x.strokeStyle = next.soon ? 'rgba(110,58,14,.85)' : 'rgba(122,72,24,.45)';
    x.lineWidth = next.soon ? 5 : 3.5;
    if (x.setLineDash) x.setLineDash([16, 16]);
    x.beginPath();
    if (s[0] === 'b' && !s[3]) s = ['b', S.z.w / 2 - 1, S.z.h / 2 - 1, S.z.w / 2 + 1, S.z.h / 2 + 1]; // all of it
    stainEdge(x, S, s);
    x.stroke();
    if (s[0] !== 'c' || step[0]) return;
    x.fillStyle = 'rgba(110,62,18,.5)';
    for (i = 0; i < 7; i++) {
      x.beginPath();
      x.arc(
        s[1] + (inkChance(i + s[1]) - 0.5) * s[3] * 0.9,
        s[2] + (inkChance(i + s[2] + 9) - 0.5) * s[3] * 0.9,
        4 + 9 * inkChance(i + s[4]),
        0,
        7
      );
      x.fill();
    }
  });
  x.restore();
}
// Everything that isn't finished ink, over the sheet. x is in the sheet's units. o: {me: my place in who, lit: whose pieces are
// highlighted}. The coffee goes below it: paintCoffee.
function paintOver(x, S, o) {
  S.easing.forEach(function (e) {
    inkPart(
      x,
      inkPath(wayBetween(e.from, e.to, e.part), { smooth: true, steady: 1 }),
      { color: e.color, width: 5.5 },
      0,
      1e9
    );
  });
  S.men.forEach(function (m) {
    if (m && m.s < 2) paintMan(x, S, m, { mine: o.me === m.w, lit: o.lit === m.w });
  });
  S.men.forEach(function (m, i) {
    if (m && m.s < 2) paintHealth(x, S, m, i);
  });
  if (S.shot && S.shot.now) inkPart(x, S.shot.path, S.shot.o, Math.ceil(S.z.r / 6), S.shot.now.i); // from its edge, or it hides the face
}
