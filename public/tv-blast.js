// Blast Radius on the TV.
var SHOT = [
  ['#ff5a3c', 6],
  ['#2e8b57', 8],
  ['#8e44ad', 8],
  ['#222', 13],
  ['#8a5a2b', 9],
  ['#3cd6ff', 7],
  ['#8e44ad', 5],
]; // color, size: same order as the weapons

function warCanvas() {
  var cv = el('canvas');
  cv.width = 960;
  cv.height = 540;
  cv.getContext('2d', { alpha: false }); // nothing to see through, so it's copied faster
  return cv;
}
// Sky and ground, drawn again only when something dug a hole. The sky is the page's, going on behind the field.
function paintLand(R, land) {
  var x,
    i,
    n = land.length / 2,
    k = 0.6,
    ys = [],
    g;
  R.land = land;
  if (!R.cv) {
    R.cv = warCanvas();
    R.sky = warCanvas();
    pageUnder(R.sky.getContext('2d'));
  }
  x = R.cv.getContext('2d');
  x.drawImage(R.sky, 0, 0);
  for (i = 0; i < n; i++) ys.push(parseInt(land.substr(i * 2, 2), 36) * k);
  // Along the ground, so much lower
  function edge(down) {
    x.beginPath();
    x.moveTo(-5, ys[0] + down);
    for (i = 0; i < n; i++) x.lineTo(((i + 0.5) * 960) / n, ys[i] + down);
    x.lineTo(965, ys[n - 1] + down);
  }
  function fill(down, color) {
    edge(down);
    x.lineTo(965, 560);
    x.lineTo(-5, 560);
    x.fillStyle = color;
    x.fill();
  }
  g = x.createLinearGradient(0, 180, 0, 540);
  g.addColorStop(0, '#a8683a');
  g.addColorStop(1, '#6b3d22');
  fill(0, g);
  fill(38, 'rgba(60,25,20,.28)'); // layers
  fill(92, 'rgba(50,20,25,.3)');
  for (i = 0; i < 70; i++) {
    g = Math.floor(lookChance(i) * n);
    disc(x, i % 3 ? 'rgba(40,18,15,.3)' : 'rgba(255,210,160,.22)', ((g + 0.5) * 960) / n, ys[g] + 20 + 230 * lookChance(i + 0.5), 3 + 4 * lookChance(i + 3), 2.5); // prettier-ignore
  }
  x.lineJoin = 'round';
  edge(3);
  x.lineWidth = 11;
  x.strokeStyle = '#2f7d3a';
  x.stroke();
  edge(0);
  x.lineWidth = 5;
  x.strokeStyle = '#7ed957';
  x.stroke();
}

// Somebody's tank, 100 wide, standing on 0, 0. Its barrel and its driver's icon are drawn apart.
PICTURES.tank = function (x, w) {
  x.beginPath();
  x.arc(0, -30, 33, Math.PI, 0);
  x.closePath();
  x.fillStyle = w.color;
  x.strokeStyle = '#fff';
  x.lineWidth = 7;
  x.stroke();
  x.fill();
  boxy(x, '#fff', -48, -32, 96, 34, 16);
  boxy(x, '#2c2840', -44, -28, 88, 27, 13);
  [-29, -10, 10, 29].forEach(function (X) {
    disc(x, '#8d87a8', X, -14.5, 7);
  });
};
PICTURES.aimDot = function (x, o) {
  disc(x, '#fff', 0, 0, 50);
  disc(x, o.color, 0, 0, 34);
};
PICTURES.grave = function (x) {
  boxy(x, 'rgba(30,20,50,.7)', -29, -72, 58, 74, 24);
  boxy(x, '#cfd3da', -25, -68, 50, 68, 21);
  x.fillStyle = '#55596a';
  x.font = 'bold 22px sans-serif';
  x.textAlign = 'center';
  x.fillText(T('RIP'), 0, -28, 44);
};
var TANK = 34; // across. Hits count as far as about 12 from its middle, so not much larger

function paintWar(A) {
  var R = A.war,
    x = A.x,
    B = A.b,
    k = 0.6,
    now = Date.now(),
    t = Math.min(1, (now - A.at) / 40),
    i,
    j,
    p,
    q,
    w,
    X,
    Y,
    r,
    d,
    f,
    up,
    prevShots = {};
  if (B.land !== R.land) paintLand(R, B.land);
  x.drawImage(R.cv, 0, 0);
  x.lineJoin = 'round';
  for (i = 0; i < A.a.s.length; i++) prevShots[A.a.s[i][0]] = A.a.s[i];
  for (i = 0; i < B.b.length; i++) {
    q = B.b[i];
    w = A.who[q[0]];
    if (!w) continue;
    p = A.a.b[i] && A.a.b[i][0] === q[0] ? A.a.b[i] : q;
    X = (p[1] + (q[1] - p[1]) * t) * k;
    Y = (p[2] + (q[2] - p[2]) * t) * k;
    if (q[3] <= 0) {
      if (q[2] < B.y) stamp(x, 'grave', X, Y, TANK, T('RIP'));
      continue;
    }
    // Where it aims, or a bit up to the middle
    d = q[4] || q[5] ? Math.atan2(q[5], q[4]) : X < 480 ? -0.6 : -2.54;
    x.lineCap = 'round';
    stroke(x, '#fff', 9, [X, Y - 14, X + Math.cos(d) * 20, Y - 14 + Math.sin(d) * 20]);
    stroke(x, '#2c2840', 5, [X, Y - 14, X + Math.cos(d) * 20, Y - 14 + Math.sin(d) * 20]);
    stamp(x, 'tank', X, Y, TANK, w.color, w);
    stampFace(x, w, X, Y - 14.5, 15);
    if (q[4] || q[5])
      for (j = 1; j < 9; j++) {
        d = j * 0.062;
        stamp(x, 'aimDot', (q[1] + (q[4] / 100) * R.z.power * d) * k, (q[2] - 14 + (q[5] / 100) * R.z.power * d + (R.z.grav * d * d) / 2) * k, 11 - j * 0.7, w.color, w); // prettier-ignore
      }
    up = Y - 38;
    paintLabel(x, w.name, X, up - 9, 17, '#fff');
    x.fillStyle = 'rgba(20,10,40,.8)';
    x.fillRect(X - 21, up, 42, 7);
    x.fillStyle = q[3] > 50 ? '#4be07a' : q[3] > 25 ? '#ffd23f' : '#ff5a3c';
    x.fillRect(X - 20, up + 1, (40 * q[3]) / 100, 5);
    if (q[6]) {
      disc(x, '#1b7f3f', X + 29, up + 3, 7); // ready: a tick
      stroke(x, '#fff', 2.5, [X + 25.5, up + 3, X + 28, up + 6, X + 32.5, up + 0.5]);
    }
  }
  for (i = 0; i < B.s.length; i++) {
    q = B.s[i];
    p = prevShots[q[0]] || q;
    X = (p[2] + (q[2] - p[2]) * t) * k;
    Y = (p[3] + (q[3] - p[3]) * t) * k;
    x.fillStyle = SHOT[q[1]][0];
    x.strokeStyle = '#fff';
    x.lineWidth = 1.5;
    x.beginPath();
    if (Y < 6) {
      x.moveTo(X, 3);
      x.lineTo(X - 7, 14);
      x.lineTo(X + 7, 14);
      x.closePath();
    } else x.arc(X, Y, SHOT[q[1]][1], 0, 7);
    x.fill();
    x.stroke();
  }
  R.fx = R.fx.filter(function (o) {
    return now - o.at < 650;
  });
  R.fx.forEach(function (o) {
    d = (now - o.at) / 650;
    X = o.e[0] * k;
    Y = o.e[1] * k;
    r = o.e[2] * k;
    x.globalAlpha = 1 - d;
    if (o.e[3] === 'b' || o.e[3] === 'x') {
      x.fillStyle = '#ff8c2b';
      x.beginPath();
      x.arc(X, Y, r * Math.min(1, d * 4), 0, 7);
      x.fill();
      x.fillStyle = '#fff3b0';
      x.beginPath();
      x.arc(X, Y, r * 0.6 * Math.min(1, d * 4), 0, 7);
      x.fill();
    }
    x.fillStyle = { b: '#5a3517', d: '#8a5a2b', s: '#bfe6ff', w: '#3cd6ff', x: '#fff' }[o.e[3]];
    for (j = 0; j < 9; j++) {
      q = j * 0.7 + o.e[0];
      x.beginPath();
      x.arc(X + Math.cos(q) * r * d * 1.5, Y - Math.abs(Math.sin(q)) * r * 1.4 * d + 60 * d * d, 4 * (1 - d) + 1, 0, 7);
      x.fill();
    }
    x.globalAlpha = 1;
  });
  x.fillStyle = 'rgba(48,96,190,.78)';
  x.beginPath();
  x.moveTo(0, 540);
  for (i = 0; i <= 24; i++) x.lineTo(i * 40, B.y * k + Math.sin(i * 0.9 + now / 400) * 3);
  x.lineTo(960, 540);
  x.closePath();
  x.fill();
  paintWind(x, B);
}
// The turn, and the wind as an arrow that's longer when it's stronger: kept as a picture until one of them changes.
var windSign = { key: '', cv: null };
function paintWind(x, B) {
  var key = B.turn + ' ' + B.wind + T('no wind'),
    c,
    far,
    f;
  if (key !== windSign.key) {
    windSign.key = key;
    windSign.cv = el('canvas');
    windSign.cv.width = 240;
    windSign.cv.height = 62;
    c = windSign.cv.getContext('2d');
    boxy(c, '#ff9a5c', 0, 0, 240, 62, 13);
    boxy(c, '#2c2345', 3, 3, 234, 56, 11);
    c.textAlign = 'center';
    c.font = 'bold 20px sans-serif';
    c.fillStyle = '#ffd98a';
    c.fillText(B.turn ? T('Turn {n}', { n: B.turn }) + (B.wind ? '' : '  \u00b7  ' + T('no wind')) : T('Get ready'), 120, B.wind ? 24 : 38, 220); // prettier-ignore
    if (B.wind) {
      far = 18 + (Math.abs(B.wind) / 140) * 80;
      f = B.wind < 0 ? -1 : 1;
      c.lineCap = c.lineJoin = 'round';
      stroke(c, '#7fd8ff', 7, [120 - f * far, 43, 120 + f * far, 43]);
      stroke(c, '#7fd8ff', 7, [120 + f * (far - 10), 34, 120 + f * far, 43, 120 + f * (far - 10), 52]);
    }
  }
  x.drawImage(windSign.cv, 360, 31); // just below the hint that the sound is off
}
PAINTERS.war = {
  paint: paintWar,
  prep: function (z) {
    return { z: z, fx: [], land: '', cv: null };
  },
  moved: function (R, before, now) {
    (now.e || []).forEach(function (e) {
      R.fx.push({ e: e, at: Date.now() });
    });
  },
};
