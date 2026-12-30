// Moving pictures: Bumper Brawl and Lights Out here, the others in files of their own. Positions arrive ~30 times a second and are smoothed between frames.
// What can be drawn: {name: {...}}. A drawing adds itself at the end of its own file, and the TV uses the one whose name is in the view.
//   prep(z, cv)   z: the view's field of that name. Returns what the drawing keeps: A[name], or A[as] if there's an as
//   paint(A)      draws one picture. A.x is the canvas (960 x 540), A.a and A.b the last two frames (see between() in tv-moving.js), A.who the players by id
//   moved(state, before, now, who)   a frame came in, if it wants to know
//   live(A, f)    instead of all that, for frames that aren't positions
//   early         also paint before the first frame
var PAINTERS = {};
var arena = null;
var kept = null; // the arena from before a change of language: while paused, no new positions come

// A map, photo, drawing or arena is as tall as the space there is, also when full screen changes that.
function fitPicture(m) {
  var e = m.querySelector('.map, .photo, .arena, .half canvas'),
    h = m.clientHeight,
    w = h,
    room;
  if (!e) return;
  document.documentElement.style.fontSize = '1vw'; // fit() starts there too
  e.style.width = '';
  if (e.className === 'arena') {
    room = m.clientWidth - 2 * parseFloat(getComputedStyle(m).paddingLeft); // players may be on the sides
    w = Math.min(room, (h * 16) / 9);
    h = Math.min(h, (w * 9) / 16);
  } else if (e.className === 'photo') w = 0;
  else if (e.className !== 'map') w = h = Math.min(e.clientWidth, h);
  if (w) e.style.width = w + 'px';
  e.style.height = h + 'px';
}
// Before tv.js does the same for fit(), which makes the text next to it smaller.
window.addEventListener('resize', function () {
  fitPicture($('main'));
});

function openArena(v, m) {
  var cv = el('canvas', 'arena'),
    names = {};
  cv.width = 960;
  cv.height = 540;
  v.who.forEach(function (p) {
    names[p.id] = p;
  });
  fitPicture(put(m, cv));
  arena = {
    x: cv.getContext('2d'),
    who: names,
    count: v.count,
    name: 'brawl', // which needs nothing but the players
    a: kept && kept.b,
    b: kept && kept.b,
    at: 0,
  };
  Object.keys(PAINTERS).forEach(function (name) {
    if (!v[name]) return;
    arena.name = name;
    arena[PAINTERS[name].as || name] = PAINTERS[name].prep(v[name], cv);
  });
  paint(arena);
}

function frame(f) {
  if (!arena) return;
  var painter = PAINTERS[arena.name];
  if (painter.live) return painter.live(arena, f);
  if (f.h === 4) {
    tone(110, 0.35);
    tone(55, 0.5, 0.03);
  }
  if (painter.moved) painter.moved(arena[arena.name], arena.b, f, arena.who);
  arena.a = arena.b || f;
  arena.b = f;
  arena.at = Date.now();
  if (f.h === 1) tone(180, 0.12);
  if (f.h === 5) tone(720, 0.07);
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

function paint(A) {
  if (A !== arena) return; // replaced: that one has its own loop
  requestAnimationFrame(function () {
    paint(A);
  });
  if (A.b || PAINTERS[A.name].early) PAINTERS[A.name].paint(A);
}

function paintBrawl(A) {
  var x = A.x,
    k = 540 / 2160,
    t = between(A),
    i,
    p,
    q,
    r,
    w,
    X,
    Y;
  x.fillStyle = 'var(--page)';
  x.fillRect(0, 0, 960, 540);
  r = (A.a.R + (A.b.R - A.a.R) * t) * k;
  x.fillStyle = 'var(--night)';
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
    x.strokeStyle = q[4] ? 'var(--accent)' : '#fff';
    x.stroke();
    paintFace(x, w, X, Y, r * 1.5);
    if (q[3] === 100) {
      x.font = 'bold 15px sans-serif';
      x.fillStyle = 'var(--page)';
      x.fillText(w.name, X, Y - r - 6);
    }
  }
  paintCount(A, true);
}
PAINTERS.brawl = { paint: paintBrawl };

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
