// For games that move on the TV: between two frames from the server, flying bits, numbers that float up, and rules shown without words.
// None of it knows about any game.

// How far we are from the frame before to the newest, 0 to 1. They come every 33 ms or so.
function between(A) {
  return Math.min(1, (Date.now() - A.at) / 40);
}
function glide(from, to, t) {
  return from + (to - from) * t;
}
// Where something was in the frame before: the entry with the same first value, or itself if it's new.
function before(list, now) {
  var i;
  for (i = 0; list && i < list.length; i++) if (list[i][0] === now[0]) return list[i];
  return now;
}

// ---- bits: straw, drops, feathers, puffs of smoke. x, y, vx, vy in pixels (a second), life in seconds, g: how hard they fall.
// shape: 'line', 'dot', 'square' or 'puff' (a dot that grows and fades).
var MOST_BITS = 170;
function newBits() {
  return { list: [], notes: [], at: Date.now() };
}
function addBit(B, b) {
  b.age = 0;
  b.a = b.a == null ? Math.random() * 7 : b.a;
  b.spin = b.spin == null ? (Math.random() - 0.5) * 12 : b.spin;
  if (B.list.length >= MOST_BITS) B.list.shift();
  B.list.push(b);
}
// n of them, away from X, Y. o: {colors, speed, up, g, life, size, shape}
function burst(B, X, Y, n, o) {
  var i, a, v;
  for (i = 0; i < n; i++) {
    a = Math.random() * 6.283;
    v = o.speed * (0.3 + Math.random() * 0.7);
    addBit(B, {
      x: X,
      y: Y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - (o.up || 0),
      g: o.g || 0,
      life: (o.life || 0.7) * (0.6 + Math.random() * 0.4),
      size: o.size * (0.6 + Math.random() * 0.6),
      color: o.colors[Math.floor(Math.random() * o.colors.length)],
      shape: o.shape,
    });
  }
}
// For when something is won: squares in all colors that come down from the top.
function confetti(B) {
  var i;
  for (i = 0; i < 70; i++)
    addBit(B, {
      x: Math.random() * 960,
      y: -20 - Math.random() * 160,
      vx: (Math.random() - 0.5) * 60,
      vy: 130 + Math.random() * 120,
      g: 30,
      life: 3.5,
      size: 11,
      color: INK[1 + (i % 5)],
      shape: 'square',
    });
}
// A text that pops up and floats away, such as +50.
function floatNote(B, X, Y, text, color, size) {
  B.notes.push({ x: X, y: Math.max(85, Y), text: text, color: color, size: size || 26, age: 0 });
  if (B.notes.length > 24) B.notes.shift();
}
function paintBits(x, B) {
  var now = Date.now(),
    dt = Math.min(0.1, (now - B.at) / 1000),
    k;
  B.at = now;
  B.list = B.list.filter(function (b) {
    b.age += dt;
    if (b.age >= b.life) return false;
    b.vy += b.g * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.a += b.spin * dt;
    k = 1 - b.age / b.life;
    x.globalAlpha = b.shape === 'puff' ? k * 0.5 : Math.min(1, k * 2.5);
    if (b.shape === 'line') {
      x.strokeStyle = b.color;
      x.lineWidth = 2.5;
      x.beginPath();
      x.moveTo(b.x - Math.cos(b.a) * b.size, b.y - Math.sin(b.a) * b.size);
      x.lineTo(b.x + Math.cos(b.a) * b.size, b.y + Math.sin(b.a) * b.size);
      x.stroke();
    } else {
      x.fillStyle = b.color;
      if (b.shape === 'square')
        x.fillRect(b.x - b.size / 2, b.y - b.size / 2, b.size, b.size * (0.4 + 0.6 * Math.abs(Math.cos(b.a))));
      else {
        x.beginPath();
        x.arc(b.x, b.y, b.shape === 'puff' ? b.size * (1.6 - k) : b.size, 0, 7);
        x.fill();
      }
    }
    return true;
  });
  x.textAlign = 'center';
  B.notes = B.notes.filter(function (n) {
    n.age += dt;
    if (n.age > 1.3) return false;
    x.globalAlpha = Math.min(1, (1.3 - n.age) * 3);
    outlined(x, n.text, n.x, n.y - 45 * Math.sqrt(n.age), n.size * springy(n.age / 0.35), n.color);
    return true;
  });
  x.globalAlpha = 1;
}
function outlined(x, text, X, Y, size, color, most) {
  x.font = 'bold ' + Math.max(1, Math.round(size)) + 'px sans-serif';
  x.textAlign = 'center';
  x.lineJoin = 'round';
  x.lineWidth = Math.max(4, size / 6);
  x.strokeStyle = 'var(--night)';
  x.strokeText(text, X, Y, most || 900);
  x.fillStyle = color;
  x.fillText(text, X, Y, most || 900);
}
// The 3-2-1 before a round: at the top, so that nobody is under it, or large in the middle.
function paintCount(A, middle) {
  if (!A.count || !(net.left() > 0)) return;
  if (middle) outlined(A.x, net.left(), 480, 322, 150, 'var(--accent)');
  else outlined(A.x, net.left(), 480, 92, 104, 'var(--accent)');
}
// 0 to 1, a bit past it and back: for things that pop up.
function springy(t) {
  if (t <= 0) return 0;
  return t >= 1 ? 1 : 1 + Math.pow(2, -8 * t) * Math.sin((t * 8 - 0.75) * 2.09);
}

// ---- whole screens of a game that aren't an arena, such as cards on a table: SCREENS.deal = {...} is for a view with a field called deal.
//   show(v, m)   fills m, the space between the round and the players. Called again whenever the view changes
//   gone()       something else comes on the screen
//   frame(f)     what frame() of the game sent
//   wide         it needs the room that the players have at the bottom
var SCREENS = {};
var screenUp = null; // the one that's on
// Nothing of a pack's is used before all its scripts are here, as they may need each other.
function screenOf(v) {
  if (!scriptsReady()) return null;
  for (var name in SCREENS) if (v[name]) return SCREENS[name];
  return null;
}

// ---- rules for people who can't read: a moving picture on the rules screen. A game says demo: 'name', and its file has
// DEMOS.name = {secs, start() -> state, paint(x, state, t)}, on 960 x 300. It starts over after so many seconds.
var DEMOS = {};
// It may come with a pack's script (bring() in common.js), a moment later than the rules.
function showDemo(name) {
  var cv = el('canvas', 'demo'),
    x = cv.getContext('2d'),
    d = null,
    began,
    state,
    last;
  cv.width = 960;
  cv.height = 300;
  function next() {
    var t = (Date.now() - began) / 1000;
    if (cv.parentNode && !document.body.contains(cv)) return; // another screen
    requestAnimationFrame(next);
    if (!d || t > d.secs) {
      d = owns(DEMOS, name) ? DEMOS[name] : null;
      if (!d) return;
      began = Date.now();
      t = last = 0;
      state = d.start();
    }
    d.paint(x, state, t, t - last);
    last = t;
  }
  next();
  return cv;
}
// For demos: a big button with a hand that presses it. down: 0 to 1.
function paintPress(x, X, Y, who, picture, down) {
  disc(x, mix(who.color, '#000000', 0.45), X, Y + 12, 92, 88);
  disc(x, mix(who.color, '#ffffff', down * 0.35), X, Y + down * 10, 92, 88);
  paintPicture(x, picture, X, Y + down * 10 - 2, 160, { who: who });
  paintPicture(x, 'hand', X + 58, Y + 84 + (1 - down) * 42, 105, null, Math.PI - 0.35);
}
