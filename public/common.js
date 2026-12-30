// ES5 only, no flex gap / CSS grid / vars: the TV browser may be years old.
var INK = ['#1b1b2f', '#e6194b', '#2f7fff', '#14a44d', '#f7b500', '#8b5a2b'];
// Everything written in these pages goes through T, in plain English: T('{n} players', { n: 3 }). It comes out in this
// screen's language, or in English when there's no translation (lang-tl.js). See games/say.js for the rules, such as '##'.
// What the server sends is in the right language already.
var LANGUAGES = { en: 'English', tl: 'Taglish', zh: '简体中文' }; // as in games/say.js
var WORDS = {}; // language -> {English: translation}, filled by the lang- files
var lang = 'en';
// The same from a pack: lang-xx.js in its public/
function addWords(to, words) {
  for (var text in words) WORDS[to][text] = words[text];
}
function T(text, values) {
  var theirs = WORDS[lang] && WORDS[lang][text];
  return (theirs || text.replace(/##.*$/, '')).replace(/\{(\w+)\}/g, function (all, k) {
    return values && values[k] != null ? values[k] : all;
  });
}
// Is k really in o? 'constructor' is in every object, and a word like that can come from another phone.
function owns(o, k) {
  return Object.prototype.hasOwnProperty.call(o, k);
}
// Returns true if that's a change.
function setLang(to) {
  var before = lang;
  lang = typeof to === 'string' && owns(LANGUAGES, to) ? to : 'en';
  document.documentElement.lang = lang;
  return lang !== before;
}
// ---- scripts and styles that the pack of a game brings (pack-pages.js). They come with the game's first view, while the rules are up, and stay. Each
// address is loaded once; a new version has a new one, and is loaded over the old. One that doesn't come is tried again for as long as it's
// wanted. Nothing waits here: each page has scriptsHere(), which is called when they are.
var AGAIN = 1000, // ms until the next try
  GIVE_UP = 20000; // for one that neither comes nor fails, as when the wifi is gone
var wanted = {}, // address without the version -> address
  running = {}, // the same for those that are here
  coming = {}, // and for those on their way
  sheets = {}; // address without the version -> the styles that are in use
// Are all of them here, in whatever version?
function bring(list) {
  wanted = {};
  (list || []).forEach(function (url) {
    wanted[url.replace(/^(\/p\/\w+\/)\w+\//, '$1')] = url;
  });
  Object.keys(wanted).forEach(loadScript);
  return scriptsReady();
}
function scriptsReady() {
  return Object.keys(wanted).every(function (name) {
    return running[name];
  });
}
function loadScript(name) {
  var url = wanted[name],
    isSheet,
    s,
    slow;
  if (!url || running[name] === url || coming[name] === url) return;
  coming[name] = url;
  isSheet = /\.css$/.test(url);
  s = el(isSheet ? 'link' : 'script');
  function next() {
    if (coming[name] === url) coming[name] = null;
    loadScript(name); // the same again, or a newer one, unless there's nothing to do
  }
  function done(here) {
    clearTimeout(slow);
    if (!s.parentNode) return;
    if (!here || !isSheet) s.parentNode.removeChild(s);
    if (!here) return setTimeout(next, AGAIN);
    if (isSheet) {
      if (sheets[name]) document.head.removeChild(sheets[name]);
      sheets[name] = s;
    }
    running[name] = url;
    next();
    if (url === wanted[name] && scriptsReady()) scriptsHere();
  }
  s.onload = function () {
    done(true);
  };
  s.onerror = function () {
    done(false);
  };
  slow = setTimeout(s.onerror, GIVE_UP);
  if (isSheet) s.rel = 'stylesheet';
  s[isSheet ? 'href' : 'src'] = url;
  put(isSheet ? document.head : document.body, s);
}
var peek = /[?&]peek\b/.test(location.search); // the TV on top of a phone's page: see openTv in tv.js
function $(id) {
  return document.getElementById(id);
}
function el(tag, cls, text) {
  var e = document.createElement(tag),
    b;
  if (cls) e.className = cls;
  if (text == null) return e;
  String(text)
    .split(/_{3,}/)
    .forEach(function (part, i) {
      // ____ in a question becomes one solid underline
      if (i) {
        b = document.createElement('span');
        b.className = 'blank';
        b.textContent = '\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0';
        b.setAttribute('aria-label', T('blank'));
        e.appendChild(b);
      }
      if (part) e.appendChild(document.createTextNode(part));
    });
  return e;
}
function put(parent) {
  for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
  return parent;
}
function clear(e) {
  while (e.firstChild) e.removeChild(e.firstChild);
  return e;
}
function store(k, v) {
  try {
    if (v === undefined) return localStorage.getItem(k);
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch (e) {
    return null;
  }
}
// The lines of a drawing. k: pixels per unit. color: for all of them, instead of each its own. Returns true if upto cut it short.
function penLines(x, k, list, width, color, upto) {
  var n = 0,
    i,
    j,
    p;
  x.lineWidth = width * k;
  x.lineCap = x.lineJoin = 'round';
  for (i = 0; i < list.length; i++) {
    p = list[i].p;
    x.strokeStyle = color || INK[list[i].c] || INK[0];
    x.beginPath();
    x.moveTo(p[0] * k, p[1] * k);
    x.lineTo(p[0] * k + 0.1, p[1] * k);
    for (j = 2; j < p.length; j += 2) {
      if (upto != null && n++ > upto) {
        x.stroke();
        return true;
      }
      x.lineTo(p[j] * k, p[j + 1] * k);
    }
    x.stroke();
  }
  return false;
}
// What somebody else began, in the middle of a drawing: a thick line that no pen here can make, with a glow behind it.
function startGlow(x, k, start) {
  penLines(x, k, start, 46, '#eadcfa'); // --start, much lighter
}
function startLines(x, k, start) {
  penLines(x, k, start, 20, 'var(--start)');
}
// upto: how many points to draw, for the TV replay. start: what it was made from, turned the same way. It's always on top, so
// it can't be drawn away.
function strokes(cv, list, upto, start) {
  var x = cv.getContext('2d'),
    k = cv.width / 1000,
    more;
  x.fillStyle = '#fff';
  x.fillRect(0, 0, cv.width, cv.height);
  if (start) startGlow(x, k, start);
  more = penLines(x, k, list, 12, null, upto);
  if (start) startLines(x, k, start);
  return more;
}
// The same drawing after n quarter turns of the page, clockwise.
function turned(list, n) {
  for (n = n || 0; n > 0; n--)
    list = list.map(function (s) {
      var p = [],
        i;
      for (i = 0; i < s.p.length; i += 2) p.push(1000 - s.p[i + 1], s.p[i]);
      return { c: s.c, p: p };
    });
  return list;
}
// A whole picture as the server sends it: {drawing, turn, start: {drawing: before turning}}, each of them optional.
function paintArt(cv, a) {
  strokes(cv, a.drawing || [], null, a.start && turned(a.start.drawing, a.turn));
  return cv;
}
// relabel(), which each page has, puts what's already on it in the new language.
// Keeps one live connection; silence for 11s means it's dead. A new client version reloads the page.
function connect(hello, onmsg) {
  var ws,
    last = 0,
    ver = null,
    api = {},
    offset = 0,
    view = null,
    clock = serverClock(function (o) {
      if (ws && ws.readyState === 1) ws.send(JSON.stringify(o));
    });
  function open() {
    last = Date.now();
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    var mine = ws;
    ws.onopen = function () {
      hello(api.send);
      clock.start();
    };
    ws.onmessage = function (e) {
      if (mine !== ws) return;
      last = Date.now();
      $('over').style.display = 'none';
      var m = JSON.parse(e.data);
      if (m.t === 'hb') {
        clock.ask(); // this phone's wifi has just woken up, so the answer comes quickly
        return;
      }
      if (m.t === 'clock') {
        clock.heard(m);
        return;
      }
      if (m.t === 'view') {
        if (ver !== null && m.ver !== ver) {
          location.reload();
          return;
        }
        ver = m.ver;
        offset = m.now - Date.now();
        view = m;
        if (m.lang && setLang(m.lang)) relabel();
      }
      onmsg(m);
    };
    ws.onclose = function () {
      if (mine === ws) {
        lost();
        ws = null;
        setTimeout(function () {
          if (!ws) open();
        }, 800);
      }
    };
  }
  function lost() {
    $('over').textContent = T('Reconnecting…');
    $('over').style.display = 'block';
  }
  api.send = function (o) {
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(o));
      return true;
    }
    lost();
    return false;
  };
  api.clock = clock.now; // the server's time in ms, or null: see clock.js
  // Seconds, 'II' when paused, or null for nothing to show: no clock, or one we hide because there's nothing to do (a breather).
  api.left = function () {
    if (!view || !view.deadline) return null;
    if (view.paused) return 'II';
    if (view.breather) return null;
    return Math.max(0, Math.ceil((view.deadline - Date.now() - offset) / 1000));
  };
  // What time it is on the server. While paused it stands still.
  api.now = function () {
    return view && view.paused ? view.now : Date.now() + offset;
  };
  api.paused = function () {
    return !!view && view.paused;
  };
  function check() {
    if (Date.now() - last > 11000) {
      lost();
      var o = ws;
      ws = null;
      try {
        if (o) o.close();
      } catch (e) {}
      open();
    }
  }
  setInterval(check, 2000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      clock.forget(); // it may have stood still
      clock.start();
    }
    if (!document.hidden && (!ws || ws.readyState > 1)) {
      last = 0;
      check();
    }
  });
  open();
  return api;
}
// What's left on the clock (net.left()), next to its icon. paused: the word for that. It fades in, and fades out with the last time
// still on it; after that it takes no space ("gone", which each page can use).
var clockGoes = null;
function showClock(s, paused) {
  var t = $('timer'),
    text = s === null ? '' : s === 'II' ? paused : String(s);
  if (!t.firstChild) put(t, icon('clock'), document.createTextNode(''));
  if (text) {
    if (t.lastChild.nodeValue !== text) t.lastChild.nodeValue = text;
    clearTimeout(clockGoes);
    clockGoes = null;
    if (t.classList.contains('gone')) {
      t.classList.remove('gone');
      t.offsetWidth; // or it would appear at once
    }
    t.classList.add('on');
  } else if (!clockGoes) {
    t.classList.remove('on');
    clockGoes = setTimeout(function () {
      t.classList.add('gone');
    }, 300);
  }
}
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
      maps[id] = prep(JSON.parse(x.responseText));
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
function prep(m) {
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

// For joysticks, canvases and hold-buttons: no scrolling, zooming, text selection or long-press menus.
function noGestures(e) {
  function block(ev) {
    ev.preventDefault();
  }
  e.addEventListener('touchstart', block, { passive: false });
  e.addEventListener('contextmenu', block);
}
// Keep receiving a finger's moves after it slides off the element.
function holdPointer(e, ev) {
  try {
    e.setPointerCapture(ev.pointerId);
  } catch (err) {}
}

// A player's icon in their color. who: {name, color, icon}
function face(who, cls) {
  var e = el('span', 'face ' + (cls || ''));
  e.style.backgroundColor = who.color;
  e.innerHTML = faceSvg(who);
  return e;
}
function faceSvg(who) {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="100%" height="100%" fill="#fff">' +
    (owns(AVATARS, who.icon) ? AVATARS[who.icon] : AVATARS.ghost).replace(
      /class="k"/g,
      'fill="' + who.color.replace(/[^#\w]/g, '') + '"'
    ) +
    '</svg>'
  );
}
// The same icon for canvases: draws it centered, or skips it until it has loaded.
var faceImages = {};
// wait: for pictures drawn only once, draw it when it does load.
function paintFace(x, who, X, Y, size, wait) {
  var key = who.icon + who.color,
    img = faceImages[key];
  if (!img) {
    img = faceImages[key] = new Image();
    img.src =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(faceSvg(who).replace('width="100%" height="100%"', 'width="96" height="96"'));
  }
  function draw() {
    x.drawImage(img, X - size / 2, Y - size / 2, size, size);
  }
  if (img.complete && img.width) draw();
  else if (wait) img.addEventListener('load', draw);
}
// Has every icon loaded that was asked for?
function facesLoaded() {
  return Object.keys(faceImages).every(function (k) {
    return faceImages[k].complete;
  });
}
// Calls fn once that player's icon can be drawn, if it can't yet. For pictures that aren't drawn all the time.
function whenFace(who, fn) {
  var img = faceImages[who.icon + who.color];
  if (img && !(img.complete && img.width)) img.addEventListener('load', fn);
}
