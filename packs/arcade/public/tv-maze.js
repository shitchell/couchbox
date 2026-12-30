// Lights Out on the TV: a dark maze, and what's lit of it.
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
    t = between(A),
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
  x.fillText(T('EXIT'), ex, ey + s * 0.11, s * 0.95);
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
    paintFace(x, w, X, Y, r * 1.6);
    x.fillStyle = '#fff';
    if (A.count) {
      x.font = 'bold 17px sans-serif';
      x.lineWidth = 4;
      x.strokeStyle = '#0d0920';
      x.strokeText(w.name, X, Y - r - 7);
      x.fillText(w.name, X, Y - r - 7);
    }
  }
  paintCount(A, true);
}
PAINTERS.maze = { prep: prepMaze, paint: paintMaze };
