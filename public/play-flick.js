// A flick: a short, quick stroke of the thumb that ends in the air, like flicking a pen. For anything that's aimed and let go of.
//
//   flicks(element, {
//     down(x, y)        a finger landed; return false to leave this one alone
//     move(x, y, aim)   aim: {a, v} of a flick if it ended now, or null while it's too short to have a direction
//     up(flick, why, x, y)   flick: {a: its angle, v: speed in px per ms}, or null and why not: 'short', 'slow' or 'crooked'
//     cancel()
//   })
// Only what the finger does at the end counts, so somebody can take aim first, by moving slowly, and then flick. What isn't a flick
// (a tap, a wiggle, a finger that stops before it's lifted) is for the game to forgive: it's told why.
var FLICK_LAST = 120, // the ms at the end that count
  FLICK_FAR = 22, // px in that time, at least
  FLICK_REST = 140, // a finger that lies still this long before it's lifted didn't flick. Less, and a slow phone misses real ones
  FLICK_SLOW = 0.3; // px per ms

// track: [[x, y, ms]...], up: when it was lifted
function readFlick(track, up) {
  var n = track.length,
    end = track[n - 1],
    from = n - 1,
    long = 0,
    speed = 0,
    dx,
    dy,
    far,
    i,
    j,
    ms;
  if (n < 2) return { why: 'short' };
  while (from > 0 && end[2] - track[from - 1][2] <= FLICK_LAST) from--;
  if (from === n - 1) from--; // a phone that reports rarely
  for (i = from + 1; i < n; i++) long += flickFar(track[i - 1], track[i]);
  dx = end[0] - track[from][0];
  dy = end[1] - track[from][1];
  far = Math.sqrt(dx * dx + dy * dy);
  if (up - end[2] > FLICK_REST) return { why: 'slow' };
  if (far < FLICK_FAR) return { why: long > FLICK_FAR * 2 ? 'crooked' : 'short' };
  if (long > far * 1.3) return { why: 'crooked' };
  // Its fastest part: thumbs slow down just before they leave the glass, and the first moment is slow too.
  for (i = from; i < n; i++)
    for (j = i + 1; j < n; j++) {
      ms = track[j][2] - track[i][2];
      if (ms >= 28 && ms <= 80) speed = Math.max(speed, flickFar(track[i], track[j]) / ms);
    }
  if (!speed) speed = far / Math.max(16, end[2] - track[from][2]);
  if (speed < FLICK_SLOW) return { why: 'slow' };
  return { a: Math.atan2(dy, dx), v: speed };
}
function flickFar(p, q) {
  return Math.sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]));
}
function flicks(e, on) {
  var id = null,
    track;
  function at(ev) {
    var r = e.getBoundingClientRect();
    return [ev.clientX - r.left, ev.clientY - r.top, ev.timeStamp];
  }
  noGestures(e);
  e.onpointerdown = function (ev) {
    if (id !== null) return;
    track = [at(ev)];
    if (on.down(track[0][0], track[0][1]) === false) return;
    id = ev.pointerId;
    holdPointer(e, ev);
  };
  e.onpointermove = function (ev) {
    if (ev.pointerId !== id) return;
    // All the places since the last frame, on phones that have them: a flick is over in a few frames.
    var all = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [],
      p = at(ev),
      f;
    (all.length ? all : [ev]).forEach(function (q) {
      track.push(at(q));
    });
    f = readFlick(track, p[2]);
    on.move(p[0], p[1], f.a == null ? null : f);
  };
  e.onpointerup = function (ev) {
    if (ev.pointerId !== id) return;
    id = null;
    var f = readFlick(track, ev.timeStamp),
      p = at(ev);
    on.up(f.why ? null : f, f.why, p[0], p[1]);
  };
  e.onpointercancel = function (ev) {
    if (ev.pointerId !== id) return;
    id = null;
    if (on.cancel) on.cancel();
  };
}
