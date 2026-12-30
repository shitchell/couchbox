// The map of the town, for the TV and phones: tv-pin.js and play-pin.js draw on it.
//   townMap.get(id, cv, fn)   fn(map) once it's here
//   townMap.paint(x, map, w, h, s, ox, oy, u, bare), townMap.pin(x, X, Y, u, who), townMap.trace(lines)
var maps = {};
// Draws on cv once the map is here. Until it is, cv says so, and we keep trying while cv is on the page.
function getMap(id, cv, cb) {
  if (maps[id]) {
    cb(maps[id]);
    return;
  }
  var x = new XMLHttpRequest();
  function failed() {
    if (!document.body.contains(cv)) return;
    var c = cv.getContext('2d'),
      w = cv.width;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#f4efe3';
    c.fillRect(0, 0, w, cv.height);
    c.fillStyle = '#3a2e70';
    c.textAlign = 'center';
    c.font = 'bold ' + Math.round(w / 22) + 'px sans-serif';
    c.fillText(T('The map won\u2019t load. Trying again\u2026'), w / 2, cv.height / 2, w * 0.94);
    setTimeout(function () {
      if (document.body.contains(cv)) getMap(id, cv, cb);
    }, 1500);
  }
  x.open('GET', '/geo/map-' + id + '.json');
  x.onload = function () {
    if (x.status === 200) {
      maps[id] = ready(JSON.parse(x.responseText));
      cb(maps[id]);
    } else failed();
  };
  x.onerror = failed;
  x.send();
}
function trace(lines) {
  var p = new Path2D(),
    i,
    j,
    l;
  for (i = 0; i < lines.length; i++) {
    l = lines[i];
    if (l.length < 4) continue;
    p.moveTo(l[0], l[1]);
    for (j = 2; j < l.length; j += 2) p.lineTo(l[j], l[j + 1]);
  }
  return p;
}
function ready(m) {
  return {
    roads: m.roads.map(trace),
    water: m.water.map(trace),
    parks: m.parks.map(trace),
    rivers: trace(m.rivers),
    labels: m.labels,
  };
}
// Map units run -10000..10000. s: pixels per unit; ox, oy: where the center lands; u: pixel size of a 'thin line'.
function paintMap(x, m, w, h, s, ox, oy, u, bare) {
  function each(list, color) {
    x.fillStyle = color;
    list.forEach(function (p) {
      x.fill(p, 'evenodd');
    });
  }
  function road(p, width, color) {
    x.lineWidth = (width * u) / s;
    x.strokeStyle = color;
    x.stroke(p);
  }
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = '#f4efe3';
  x.fillRect(0, 0, w, h);
  x.setTransform(s, 0, 0, s, ox, oy);
  x.lineCap = x.lineJoin = 'round';
  each(m.parks, '#cde6b4');
  each(m.water, '#93c4ee');
  road(m.rivers, 2.5, '#93c4ee');
  road(m.roads[3], 1, '#cfc7b4');
  road(m.roads[2], 1.8, '#a89f8b');
  road(m.roads[1], 2.8, '#7d7463');
  road(m.roads[0], 4, '#e08a2e');
  x.setTransform(1, 0, 0, 1, 0, 0);
  if (bare) return;
  x.textAlign = 'center';
  x.font = 'bold ' + Math.round(12 * u) + 'px sans-serif';
  x.lineWidth = 3 * u;
  x.strokeStyle = 'rgba(255,255,255,.85)';
  x.fillStyle = '#3a2e70';
  m.labels.forEach(function (l) {
    var X = l.p[0] * s + ox,
      Y = l.p[1] * s + oy;
    x.strokeText(l.t, X, Y);
    x.fillText(l.t, X, Y);
  });
}
function paintPin(x, X, Y, u, who) {
  x.beginPath();
  x.arc(X, Y - 22 * u, 11 * u, Math.PI * 0.85, Math.PI * 2.15);
  x.lineTo(X, Y);
  x.closePath();
  x.fillStyle = who.color;
  x.fill();
  x.lineWidth = 2 * u;
  x.strokeStyle = '#fff';
  x.stroke();
  paintFace(x, who, X, Y - 22 * u, 16 * u, true);
}
window.townMap = { get: getMap, paint: paintMap, pin: paintPin, trace: trace };
