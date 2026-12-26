var ac = null,
  prev = '',
  prevDone = 0,
  replay = null,
  lastSec = null;
function tone(f, d, w) {
  // silent until the browser allows audio (press any remote button once)
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') {
      ac.resume();
      return;
    }
    var o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime + (w || 0);
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + d);
  } catch (e) {}
}
document.addEventListener('keydown', function () {
  tone(520, 0.1);
});
document.addEventListener('click', function () {
  tone(520, 0.1);
});
function pill(cls, p) {
  var e = el('span', cls, p.name);
  e.style.background = p.color;
  return e;
}
function chips(list) {
  var c = clear($('chips')),
    n = 0;
  (list || []).forEach(function (p) {
    if (p.done) n++;
    put(c, pill('chip' + (p.done ? ' done' : '') + (p.off ? ' off' : ''), p));
  });
  if (n > prevDone) tone(660, 0.15);
  prevDone = n;
}
function options(v) {
  var box = el('div', 'opts');
  v.options.forEach(function (o) {
    var e = el('div', 'opt' + (o.truth ? ' truth' : ''), o.text);
    if (o.by) put(e, el('span', 'by', o.by));
    if (o.voters && o.voters.length) {
      var vs = el('div');
      o.voters.forEach(function (p) {
        put(vs, pill('v', p));
      });
      put(e, vs);
    }
    put(box, e);
  });
  return box;
}
function fit() {
  var m = $('main'),
    size = 1,
    i,
    box,
    r,
    ok;
  do {
    document.documentElement.style.fontSize = size + 'vw';
    box = m.getBoundingClientRect();
    ok = true;
    for (i = 0; i < m.children.length; i++) {
      if (m.children[i].className === 'bit') continue;
      r = m.children[i].getBoundingClientRect();
      if (r.top < box.top - 1 || r.bottom > box.bottom + 1) ok = false;
    }
    size -= 0.04;
  } while (!ok && size > 0.3);
}
window.addEventListener('resize', fit);
var arena = null;
function openArena(v, m) {
  var cv = el('canvas', 'arena'),
    names = {};
  cv.width = 960;
  cv.height = 540;
  cv.style.height = m.clientHeight + 'px';
  cv.style.width = Math.min(m.clientWidth, (m.clientHeight * 16) / 9) + 'px';
  v.who.forEach(function (p) {
    names[p.id] = p;
  });
  put(m, cv);
  arena = {
    x: cv.getContext('2d'),
    who: names,
    count: v.count,
    maze: v.maze ? prepMaze(v.maze) : null,
    war: v.war ? { z: v.war, fx: [], land: '', cv: null } : null,
    a: null,
    b: null,
    at: 0,
  };
  requestAnimationFrame(paint);
}
function frame(f) {
  if (!arena) return;
  if (f.e && arena.war)
    f.e.forEach(function (e) {
      arena.war.fx.push({ e: e, at: Date.now() });
    });
  if (f.h === 4) {
    tone(110, 0.35);
    tone(55, 0.5, 0.03);
  }
  arena.a = arena.b || f;
  arena.b = f;
  arena.at = Date.now();
  if (f.h === 1) tone(180, 0.12);
  if (f.h === 3) {
    tone(660, 0.15);
    tone(880, 0.15, 0.12);
    tone(1175, 0.35, 0.24);
  }
  if (f.h === 2) {
    tone(300, 0.2);
    tone(150, 0.4, 0.12);
  }
}
// The lit part of the maze builds up on its own canvas, so each frame only adds newly lit cells.
function prepMaze(z) {
  var s = Math.min(940 / z.w, 520 / z.h),
    cv = el('canvas'),
    x;
  cv.width = 960;
  cv.height = 540;
  x = cv.getContext('2d');
  x.fillStyle = '#0d0920';
  x.fillRect(0, 0, 960, 540);
  return { z: z, s: s, ox: (960 - z.w * s) / 2, oy: (540 - z.h * s) / 2, cv: cv, seen: '', done: {} };
}
function lightUp(M, lit) {
  var z = M.z,
    x = M.cv.getContext('2d'),
    i,
    X,
    Y,
    n = [],
    s = M.s,
    o = z.open;
  for (i = 0; i < z.w * z.h; i++)
    if (!M.done[i] && (parseInt(lit.charAt(i >> 2), 16) >> (i & 3)) & 1) {
      M.done[i] = 1;
      n.push(i);
    }
  n.forEach(function (i) {
    x.fillStyle = i === z.exit ? '#1f9d55' : '#efe6c8';
    x.fillRect(M.ox + (i % z.w) * s, M.oy + Math.floor(i / z.w) * s, s + 0.6, s + 0.6);
  });
  x.strokeStyle = '#6b3fd4';
  x.lineWidth = Math.max(3, s * 0.13);
  x.lineCap = 'round';
  x.beginPath();
  // Redraw walls of every lit cell: a neighbor's floor may have just painted over half of one.
  for (i = 0; i < z.w * z.h; i++)
    if (M.done[i]) {
      X = M.ox + (i % z.w) * s;
      Y = M.oy + Math.floor(i / z.w) * s;
      if (!(i % z.w < z.w - 1 && o.charAt(i) & 1)) {
        x.moveTo(X + s, Y);
        x.lineTo(X + s, Y + s);
      }
      if (!(i % z.w && o.charAt(i - 1) & 1)) {
        x.moveTo(X, Y);
        x.lineTo(X, Y + s);
      }
      if (!(i < z.w * (z.h - 1) && o.charAt(i) & 2)) {
        x.moveTo(X, Y + s);
        x.lineTo(X + s, Y + s);
      }
      if (!(i >= z.w && o.charAt(i - z.w) & 2)) {
        x.moveTo(X, Y);
        x.lineTo(X + s, Y);
      }
    }
  x.stroke();
}
function paintMaze(A) {
  var M = A.maze,
    x = A.x,
    s = M.s,
    t = Math.min(1, (Date.now() - A.at) / 40),
    e = M.z.exit,
    ex = M.ox + ((e % M.z.w) + 0.5) * s,
    ey = M.oy + (Math.floor(e / M.z.w) + 0.5) * s,
    i,
    p,
    q,
    w,
    X,
    Y,
    r;
  if (A.b.lit !== M.seen) {
    M.seen = A.b.lit;
    lightUp(M, A.b.lit);
  }
  x.drawImage(M.cv, 0, 0);
  x.lineJoin = 'round';
  r = s * (0.55 + 0.12 * Math.sin(Date.now() / 250));
  x.globalAlpha = 0.35;
  x.fillStyle = '#3dff9a';
  x.beginPath();
  x.arc(ex, ey, r * 1.5, 0, 7);
  x.fill();
  x.globalAlpha = 1;
  x.fillStyle = '#19c36b';
  x.beginPath();
  x.arc(ex, ey, s * 0.42, 0, 7);
  x.fill();
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.font = 'bold ' + Math.round(s * 0.32) + 'px sans-serif';
  x.fillText('EXIT', ex, ey + s * 0.11);
  for (i = 0; i < A.b.b.length; i++) {
    q = A.b.b[i];
    w = A.who[q[0]];
    if (!w || q[3]) continue;
    p = A.a.b[i] && A.a.b[i][0] === q[0] ? A.a.b[i] : q;
    X = M.ox + ((p[1] + (q[1] - p[1]) * t) / 100) * s;
    Y = M.oy + ((p[2] + (q[2] - p[2]) * t) / 100) * s;
    r = s * 0.27;
    x.fillStyle = w.color;
    x.beginPath();
    x.arc(X, Y, r, 0, 7);
    x.fill();
    x.lineWidth = 2.5;
    x.strokeStyle = '#fff';
    x.stroke();
    x.fillStyle = '#fff';
    x.font = 'bold ' + Math.round(r * 1.25) + 'px sans-serif';
    x.fillText(w.name.charAt(0).toUpperCase(), X, Y + r * 0.45);
    if (A.count) {
      x.font = 'bold 17px sans-serif';
      x.lineWidth = 4;
      x.strokeStyle = '#0d0920';
      x.strokeText(w.name, X, Y - r - 7);
      x.fillText(w.name, X, Y - r - 7);
    }
  }
  if (A.count && net.left() > 0) {
    x.font = 'bold 130px sans-serif';
    x.lineWidth = 12;
    x.strokeStyle = '#0d0920';
    x.strokeText(net.left(), 480, 315);
    x.fillStyle = '#ffd23f';
    x.fillText(net.left(), 480, 315);
  }
}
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
        x.fillText('RIP', X, Y - 5);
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
      x.fillStyle = '#ffd23f';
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
  x.fillText(B.turn ? 'Turn ' + B.turn + (B.wind ? '' : '  \u00b7  no wind') : 'Get ready', 480, B.wind ? 23 : 32);
  if (B.wind) {
    d = (B.wind / 140) * 65;
    x.strokeStyle = '#ffd23f';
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
function paint() {
  var A = arena,
    x,
    k = 540 / 2160,
    i,
    p,
    q,
    t,
    r,
    w,
    X,
    Y;
  if (!A) return;
  requestAnimationFrame(paint);
  if (!A.b) return;
  if (A.maze) {
    paintMaze(A);
    return;
  }
  if (A.war) {
    paintWar(A);
    return;
  }
  x = A.x;
  t = Math.min(1, (Date.now() - A.at) / 40); // glide between server frames
  x.fillStyle = '#241a4d';
  x.fillRect(0, 0, 960, 540);
  r = (A.a.R + (A.b.R - A.a.R) * t) * k;
  x.fillStyle = '#120c2b';
  x.beginPath();
  x.arc(480, 282, r, 0, 7);
  x.fill();
  x.fillStyle = '#7fd8ff';
  x.beginPath();
  x.arc(480, 270, r, 0, 7);
  x.fill();
  x.fillStyle = '#d8f4ff';
  x.beginPath();
  x.arc(480, 270, Math.max(0, r - 10), 0, 7);
  x.fill();
  x.textAlign = 'center';
  for (i = 0; i < A.b.b.length; i++) {
    q = A.b.b[i];
    p = A.a.b[i] && A.a.b[i][0] === q[0] ? A.a.b[i] : q;
    w = A.who[q[0]];
    if (!w || !q[3]) continue;
    X = 480 + (p[1] + (q[1] - p[1]) * t) * k;
    Y = 270 + (p[2] + (q[2] - p[2]) * t) * k;
    r = (A.b.r * k * q[3]) / 100;
    x.fillStyle = w.color;
    x.beginPath();
    x.arc(X, Y, r, 0, 7);
    x.fill();
    x.lineWidth = q[4] ? 6 : 3;
    x.strokeStyle = q[4] ? '#ffd23f' : '#fff';
    x.stroke();
    x.font = 'bold ' + Math.round((20 * q[3]) / 100) + 'px sans-serif';
    x.fillStyle = '#fff';
    x.fillText(w.name.charAt(0).toUpperCase(), X, Y + 7);
    if (q[3] === 100) {
      x.font = 'bold 15px sans-serif';
      x.fillStyle = '#241a4d';
      x.fillText(w.name, X, Y - r - 6);
    }
  }
  if (A.count && net.left() > 0) {
    x.font = 'bold 150px sans-serif';
    x.fillStyle = '#241a4d';
    x.fillText(net.left(), 480, 322);
  }
}
function place(v, m) {
  // map or photo on the left, words on the right
  var box = m.clientHeight,
    side = el('div', 'words'),
    cv,
    i;
  m.className = 'side place' + (v.rows && v.rows.length > 6 ? ' tight' : '');
  if (v.map) {
    cv = el('canvas', 'map');
    cv.width = cv.height = 900;
    cv.style.width = cv.style.height = box + 'px';
    put(m, cv);
    getMap(v.map.id, function (map) {
      var x = cv.getContext('2d'),
        s = 0.045,
        u = 1.6,
        t = v.map;
      paintMap(x, map, 900, 900, s, 450, 450, u, t.bare);
      if (t.lines) {
        x.setTransform(s, 0, 0, s, 450, 450);
        x.lineWidth = 9 / s;
        x.strokeStyle = '#e6007a';
        x.stroke(trace(t.lines));
        x.setTransform(1, 0, 0, 1, 0, 0);
      }
      (t.pts || []).forEach(function (p) {
        x.beginPath();
        x.arc(p[0] * s + 450, p[1] * s + 450, 13, 0, 7);
        x.fillStyle = '#e6007a';
        x.fill();
        x.lineWidth = 4;
        x.strokeStyle = '#fff';
        x.stroke();
      });
      (t.pins || []).forEach(function (p) {
        x.beginPath();
        x.moveTo(p.at[0] * s + 450, p.at[1] * s + 450);
        x.lineTo(p.to[0] * s + 450, p.to[1] * s + 450);
        x.lineWidth = 3;
        x.strokeStyle = p.color;
        x.stroke();
      });
      (t.pins || [])
        .slice()
        .reverse()
        .forEach(function (p) {
          paintPin(x, p.at[0] * s + 450, p.at[1] * s + 450, u, p.color, p.name.charAt(0).toUpperCase());
        });
      x.font = '15px sans-serif';
      x.textAlign = 'right';
      x.fillStyle = '#555';
      x.fillText('\u00a9 OpenStreetMap contributors', 890, 890);
    });
  } else {
    i = el('div', 'photo');
    i.style.height = box + 'px';
    i.style.backgroundImage = 'url("' + v.photo + '")';
    put(m, i);
  }
  put(
    m,
    put(
      side,
      el('div', 'title' + (v.title.length > 26 ? ' long' : ''), v.title),
      v.note ? el('div', 'note', v.note) : null
    )
  );
  if (v.rows) put(side, rowList(v.rows));
}
function table(p, m) {
  var t = el('div', 'table'),
    b,
    s = el('div', 'seats'),
    i;
  m.className = p.seats.length > 8 ? 'many' : '';
  if (p.board) {
    b = el('div', 'board');
    for (i = 0; i < 5; i++) put(b, p.board[i] ? playing(p.board[i]) : playing('', 'ghosted'));
    put(t, b);
  }
  put(t, el('div', 'pot', 'Pot ' + p.pot), el('div', 'msg', p.msg));
  p.seats.forEach(function (q) {
    var e = el('div', 'seat' + (q.turn ? ' turn' : '') + (q.win ? ' win' : '') + (q.out ? ' gone' : '')),
      top = el('div', 'top'),
      said = el('div', 'said', q.said),
      h = el('div', 'hand' + (q.cards && q.cards.length > 4 ? '' : ''));
    e.style.background = q.color;
    top.appendChild(put(el('span', '', q.name), q.dealer ? el('span', 'btnd', 'D') : null));
    put(top, el('b', '', q.stack));
    if (q.bet) said.insertBefore(el('span', 'bet', q.bet), said.firstChild);
    if (q.cards)
      q.cards.forEach(function (c) {
        put(h, playing(c));
      });
    else for (i = 0; i < q.back; i++) put(h, playing(''));
    put(e, top, said, h);
    put(s, e);
  });
  put(m, put(t, s));
}
var spin = null;
function menu(v, m) {
  var grid = el('div', 'tiles'),
    side = el('div', 'joinbox'),
    els = {},
    ids = [],
    q,
    i = 0,
    w = v.result && v.result.id;
  m.className = 'side';
  v.menu.forEach(function (g) {
    var c = el('div', 'card' + (g.off ? ' off' : '')),
      t = el('div', 'txt'),
      vs = el('div', 'votes');
    c.style.background = g.color;
    els[g.id] = c;
    if (!g.off && g.id !== 'random') ids.push(g.id);
    g.votes.forEach(function (p) {
      put(vs, pill('v', p));
    });
    put(
      c,
      icon(g.id),
      put(t, el('div', 'name', g.name), el('div', 'sub', g.off ? 'Needs ' + g.min + ' players' : g.sub), vs)
    );
    put(grid, c);
  });
  put(side, el('div', 'jt', 'Join in'));
  if (v.qr) {
    q = el('img');
    q.src = v.qr;
    put(side, q);
  }
  put(
    side,
    el('div', 'ju', v.url),
    el('div', 'jc', v.code),
    el('div', 'jt', v.result ? '' : v.voting ? 'Last votes!' : 'Vote on your phone')
  );
  put(m, grid, side);
  function light(id) {
    ids.concat(['random', w]).forEach(function (k) {
      if (els[k]) els[k].className = 'card ' + (k === id ? 'lit' : 'dim');
    });
    v.menu.forEach(function (g) {
      if (g.off) els[g.id].className = 'card dim';
    });
  }
  if (!w) return;
  if (!v.result.random) {
    light(w);
    return;
  }
  spin = setInterval(function () {
    i++;
    if (i > 14) {
      clearInterval(spin);
      light(w);
      tone(784, 0.4);
      return;
    }
    light(ids[i % ids.length]);
    tone(300 + i * 25, 0.06);
  }, 140);
}
function rowList(rows) {
  var a = el('div', rows.length > 7 ? 'tight' : ''),
    b;
  rows.forEach(function (r) {
    b = put(
      el('div', 'row'),
      el('span', '', r.name),
      r.wins ? el('i', '', r.wins + (r.wins > 1 ? ' wins' : ' win')) : r.tag ? el('i', '', r.tag) : null,
      el('b', '', r.score)
    );
    b.style.background = r.color;
    put(a, b);
  });
  return a;
}
function draw(v) {
  var m = clear($('main')),
    n = v.options ? v.options.length : 0,
    t,
    a,
    b,
    cv,
    k = 0,
    i;
  clearInterval(replay);
  clearInterval(spin);
  arena = null;
  $('kicker').textContent = v.kicker || '';
  $('foot').textContent = v.foot || '';
  m.className =
    (v.reveal ? 'reveal ' : '') + (v.drawing || v.lobby ? 'side ' : '') + (n > 6 ? 'many' : n === 2 ? 'duo' : '');
  if (v.menu) {
    menu(v, m);
    return;
  }
  if (v.poker) {
    table(v.poker, m);
    return;
  }
  if (v.map || v.photo) {
    place(v, m);
    return;
  }
  if (v.arena) {
    openArena(v, m);
    return;
  }
  if (v.lobby) {
    a = put(
      el('div', 'half'),
      el('div', 'logo', 'Couchbox'),
      el('div', 'join', 'Scan, or go to'),
      el('div', 'url', v.url),
      el('div', 'join', 'and enter'),
      el('div', 'code', v.code),
      el('div', 'note', v.note)
    );
    b = el('div', 'half');
    if (v.qr) {
      i = el('img', 'qr');
      i.src = v.qr;
      put(b, i);
    }
    put(m, a, b);
    return;
  }
  t = v.title ? el('div', 'title' + (v.title.length > 45 || n > 4 ? ' long' : ''), v.title) : null;
  if (v.drawing) {
    cv = el('canvas');
    cv.width = cv.height = 800;
    put(
      m,
      put(el('div', 'half'), cv),
      put(el('div', 'half'), t, v.note ? el('div', 'note', v.note) : null, n ? options(v) : null)
    );
    if (n) strokes(cv, v.drawing);
    else {
      strokes(cv, v.drawing, 0);
      k =
        v.drawing.reduce(function (s, d) {
          return s + d.p.length / 2;
        }, 0) / 80;
      i = 0;
      replay = setInterval(function () {
        i += k;
        if (!strokes(cv, v.drawing, i)) clearInterval(replay);
      }, 50);
    }
    return;
  }
  put(m, t);
  (v.lines || []).forEach(function (l) {
    put(m, el('div', 'line', l));
  });
  if (n) put(m, options(v));
  if (v.note) put(m, el('div', 'note', v.note));
  if (v.rows) put(m, rowList(v.rows));
  if (v.party)
    for (i = 0; i < 40; i++) {
      b = el('div', 'bit');
      b.style.left = Math.random() * 100 + 'vw';
      b.style.background = INK[1 + (i % 5)];
      b.style.animationDelay = Math.random() * 5 + 's';
      put(m, b);
    }
}
var honks = {},
  squash = null;
function honk(h) {
  tone(1, 0.01); // makes or wakes the audio context
  if (ac && ac.state === 'running')
    try {
      if (!squash) {
        squash = ac.createDynamicsCompressor();
        squash.connect(ac.destination);
      }
      if (honks[h.id]) honks[h.id].gain.setTargetAtTime(0, ac.currentTime, 0.02); // a new honk cuts off your last one
      honks[h.id] = playHorn(ac, squash, h.snd);
    } catch (e) {}
  var fx = $('fx'),
    x = 8 + Math.random() * 74,
    p = pill('honk', h),
    i;
  p.style.left = x + '%';
  put(fx, p);
  setTimeout(function () {
    fx.removeChild(p);
  }, 1300);
  if (h.n >= 2)
    for (i = 0; i < 22 && fx.children.length < 130; i++) fleck(fx, x + 5, i % 3 ? h.color : INK[1 + (i % 5)]);
  if (h.n >= 5) {
    $('main').classList.remove('shake');
    void $('main').offsetWidth;
    $('main').classList.add('shake');
  }
}
function fleck(fx, x, color) {
  var e = el('div', 'fleck'),
    a = -Math.PI * (0.1 + 0.8 * Math.random()),
    d = 10 + Math.random() * 28;
  e.style.background = color;
  e.style.left = x + '%';
  e.style.bottom = '11vw';
  put(fx, e);
  void e.offsetWidth;
  e.style.transform =
    'translate(' + Math.cos(a) * d + 'vw,' + Math.sin(a) * d + 'vw) rotate(' + Math.round(Math.random() * 900) + 'deg)';
  e.style.opacity = 0;
  setTimeout(function () {
    fx.removeChild(e);
  }, 1150);
}
var net = connect(
  function (send) {
    send({ t: 'tv' });
  },
  function (msg) {
    if (msg.t === 'say') {
      var b = el('div', 'say', msg.m);
      b.style.background = msg.color;
      put($('fx'), b);
      setTimeout(function () {
        $('fx').removeChild(b);
      }, 3200);
      tone(330, 0.12);
      tone(247, 0.25, 0.12);
      return;
    }
    if (msg.t === 'horn') {
      honk(msg);
      return;
    }
    if (msg.t === 'f') {
      frame(msg.f);
      return;
    }
    if (msg.t !== 'view') return;
    var v = msg.v,
      c = v.chips,
      key,
      again = false;
    delete v.chips;
    key = JSON.stringify(v);
    // Chips change constantly; redraw the rest only when it really changed so animations don't restart.
    if (key !== prev) {
      prev = key;
      prevDone = 99;
      chips(c);
      draw(v);
      again = true;
      if (v.reveal || v.party) {
        tone(523, 0.3, 1.9);
        tone(659, 0.3, 2.05);
        tone(784, 0.5, 2.2);
      } else tone(440, 0.12);
    }
    chips(c);
    if (again) fit();
  }
);
setInterval(function () {
  var s = net.left(),
    t = $('timer');
  t.textContent = s === null ? '' : s === 'II' ? 'PAUSED' : s;
  t.className = s !== null && s <= 10 ? 'low' : '';
  if (s !== lastSec && s > 0 && s <= 5) tone(880, 0.08);
  lastSec = s;
}, 200);
