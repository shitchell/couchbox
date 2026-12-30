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

function paintLand(R, land) {
  var x,
    i,
    n = land.length / 2,
    k = 0.6,
    g;
  R.land = land;
  if (!R.cv) {
    R.cv = el('canvas');
    R.cv.width = 960;
    R.cv.height = 540;
  }
  x = R.cv.getContext('2d');
  g = x.createLinearGradient(0, 0, 0, 540);
  g.addColorStop(0, '#3b6fc4');
  g.addColorStop(1, '#f7c99b');
  x.fillStyle = g;
  x.fillRect(0, 0, 960, 540);
  function edge() {
    x.beginPath();
    for (i = 0; i < n; i++) {
      var Y = parseInt(land.substr(i * 2, 2), 36) * k,
        X = ((i + 0.5) * 960) / n;
      if (!i) x.moveTo(-5, Y);
      x.lineTo(X, Y);
      if (i === n - 1) x.lineTo(965, Y);
    }
  }
  edge();
  x.lineTo(965, 560);
  x.lineTo(-5, 560);
  x.closePath();
  g = x.createLinearGradient(0, 180, 0, 540);
  g.addColorStop(0, '#9a6434');
  g.addColorStop(1, '#4b2d16');
  x.fillStyle = g;
  x.fill();
  edge();
  x.lineWidth = 7;
  x.lineJoin = 'round';
  x.strokeStyle = '#4caf50';
  x.stroke();
}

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
      if (q[2] < B.y) {
        x.fillStyle = '#cfd3da';
        x.fillRect(X - 6, Y - 15, 12, 15);
        x.fillStyle = '#555';
        x.font = 'bold 9px sans-serif';
        x.textAlign = 'center';
        x.fillText(T('RIP'), X, Y - 5);
      }
      continue;
    }
    f = q[4] < 0 ? -1 : 1;
    x.fillStyle = w.color;
    x.strokeStyle = '#fff';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(X - 9, Y);
    x.lineTo(X + 9, Y);
    x.lineTo(X + 7, Y - 14);
    x.arc(X, Y - 15, 7.5, 0, Math.PI, true);
    x.closePath();
    x.fill();
    x.stroke();
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(X + f * 1 - 2.6, Y - 16, 2.6, 0, 7);
    x.arc(X + f * 1 + 2.8, Y - 16, 2.6, 0, 7);
    x.fill();
    x.fillStyle = '#111';
    x.beginPath();
    x.arc(X + f * 2 - 2.6, Y - 16, 1.2, 0, 7);
    x.arc(X + f * 2 + 2.8, Y - 16, 1.2, 0, 7);
    x.fill();
    if (q[4] || q[5])
      for (j = 1; j < 9; j++) {
        d = j * 0.062;
        x.fillStyle = w.color;
        x.strokeStyle = '#fff';
        x.lineWidth = 1.5;
        x.beginPath();
        x.arc(
          (q[1] + (q[4] / 100) * R.z.power * d) * k,
          (q[2] - 14 + (q[5] / 100) * R.z.power * d + (R.z.grav * d * d) / 2) * k,
          4.2 - j * 0.3,
          0,
          7
        );
        x.fill();
        x.stroke();
      }
    up = Y - 34;
    x.textAlign = 'center';
    x.font = 'bold 15px sans-serif';
    x.lineWidth = 3.5;
    x.strokeStyle = 'rgba(20,10,40,.85)';
    x.strokeText(w.name, X, up - 6);
    x.fillStyle = '#fff';
    x.fillText(w.name, X, up - 6);
    x.fillStyle = 'rgba(20,10,40,.7)';
    x.fillRect(X - 19, up, 38, 6);
    x.fillStyle = q[3] > 50 ? '#4be07a' : q[3] > 25 ? '#ffd23f' : '#ff5a3c';
    x.fillRect(X - 18, up + 1, (36 * q[3]) / 100, 4);
    if (q[6]) {
      x.fillStyle = 'var(--accent)';
      x.beginPath();
      x.arc(X + 25, up + 3, 4, 0, 7);
      x.fill();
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
  x.fillStyle = 'rgba(38,120,210,.72)';
  x.beginPath();
  x.moveTo(0, 540);
  for (i = 0; i <= 24; i++) x.lineTo(i * 40, B.y * k + Math.sin(i * 0.9 + now / 400) * 3);
  x.lineTo(960, 540);
  x.closePath();
  x.fill();
  x.textAlign = 'center';
  x.font = 'bold 15px sans-serif';
  x.fillStyle = 'rgba(20,10,40,.55)';
  x.fillRect(395, 8, 170, 38);
  x.fillStyle = '#fff';
  x.fillText(
    B.turn ? T('Turn {n}', { n: B.turn }) + (B.wind ? '' : '  \u00b7  ' + T('no wind')) : T('Get ready'),
    480,
    B.wind ? 23 : 32,
    160
  );
  if (B.wind) {
    d = (B.wind / 140) * 65;
    x.strokeStyle = 'var(--accent)';
    x.lineWidth = 5;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(480 - d / 2, 35);
    x.lineTo(480 + d / 2, 35);
    f = d < 0 ? -1 : 1;
    x.moveTo(480 + d / 2 - f * 6, 30);
    x.lineTo(480 + d / 2, 35);
    x.lineTo(480 + d / 2 - f * 6, 40);
    x.stroke();
  }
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
