// Moving pictures, each in a file of its own. Positions arrive ~30 times a second and are smoothed between frames.
// What can be drawn: {name: {...}}. A drawing adds itself at the end of its own file, and the TV uses the one whose name is in the view.
//   prep(z, cv)   z: the view's field of that name. Returns what the drawing keeps: A[name], or A[as] if there's an as
//   paint(A)      draws one picture. A.x is the canvas (960 x 540), A.a and A.b the last two frames (see between() in tv-moving.js), A.who the players by id
//   moved(state, before, now, who)   a frame came in, if it wants to know
//   live(A, f)    instead of all that, for frames that aren't positions
//   early         also paint before the first frame
var PAINTERS = {};
var arena = null;
var kept = null; // the arena from before it's drawn anew (relabel, scriptsHere in tv.js): while paused, no new positions come

// A drawing, an arena, or anything with the class 'fits' is as tall as the space there is, also when full screen changes that. If that's a
// canvas it's square. How wide anything else is, its style says.
function fitPicture(m) {
  var e = m.querySelector('.fits, .arena, .half canvas'),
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
    // Up to all edges, unless too much of it would be cut off
    if (document.body.classList.contains('look-cover')) w = Math.min(room, w * 1.09);
  } else if (!e.classList.contains('fits')) w = h = Math.min(e.clientWidth, h);
  else if (e.tagName !== 'CANVAS') w = 0;
  if (w) e.style.width = w + 'px';
  e.style.height = h + 'px';
}
// Before tv.js does the same for fit(), which makes the text next to it smaller.
window.addEventListener('resize', function () {
  fitPicture($('main'));
});

// Which of them this view is for: Bumper Brawl, which needs nothing but the players, says it in arena. null: a pack's, and its scripts
// aren't all here, or not yet.
function painterOf(v) {
  if (!scriptsReady()) return null;
  return (
    Object.keys(PAINTERS)
      .filter(function (name) {
        return v[name];
      })
      .pop() || (owns(PAINTERS, v.arena) ? v.arena : null)
  );
}
function openArena(v, m) {
  var cv = el('canvas', 'arena'),
    name = painterOf(v),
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
    name: name,
    a: kept && kept.b,
    b: kept && kept.b,
    at: 0,
  };
  if (v[name]) arena[PAINTERS[name].as || name] = PAINTERS[name].prep(v[name], cv);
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
