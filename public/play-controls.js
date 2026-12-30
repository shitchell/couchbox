// Live controllers: the joystick, the slingshot for Blast Radius, the swipe pad for Snake Pit, and one big button.
var stick = null;

// One joystick for every game; each game sets how it feels in its phone view:
// travel: pixels from the center to full speed
// follow: the center trails behind the thumb, so turning around takes a flick instead of a trip back across the pad. Without it, it stays
// where the thumb came down until it's lifted. No game uses it now: people like a center that stays
// full: any real push is full speed (otherwise a small push is slow)
// tall, hint: a taller pad, and the words on it
// button: {label}. A button beside it, for the other thumb: see besideForm. Without it the joystick has the whole width
// Wherever the thumb lands is the center.
var DEAD = 5, // pixels that don't count as a push
  LEAST = 260; // how tall the two boxes stay, before other buttons get room
// The finger (or mouse) that came down on the joystick. It steers until it's lifted, wherever it goes, also when the page is drawn again
// below it. id: which one. o: the center, on the page, or null: wherever it is when it moves next. sure: it has moved since the page was
// drawn or put aside. If not, we may have missed it being lifted, so it doesn't steer until it moves, and another may take over.
var thumb = null;
function stickForm(m, s, v) {
  var padEl = el('div', 'stick pad'),
    base = el('div', 'base'),
    knob = el('div', 'knob'),
    row = s.button && el('div', 'thumbs'),
    swap = row && swapButton(),
    R = s.travel,
    SHOWN = 60, // how far the knob moves on screen at full push
    wide = window.innerWidth;
  stick = { x: 0, y: 0, sent: '', move: move, rest: rest };
  if (thumb) thumb.sure = false;
  knob.style.background = s.color;
  put(base, knob);
  put(padEl, base, el('div', 'hint', s.hint));
  if (s.tall && !row) padEl.classList.add('tall');
  put(m, row ? put(row, padEl, besideForm(s.button, v.press)) : padEl, swap);
  fitted(function () {
    // Turned on its side: where the center was means nothing now.
    if (thumb && window.innerWidth !== wide) {
      thumb.o = null;
      rest();
    }
    wide = window.innerWidth;
    if (!row) return fitHeight(padEl);
    // Where there's little room the boxes need it more: the settings have the same switch. The child lock hides it (play.css).
    swap.style.display = '';
    fitHeight(row, swap.offsetHeight ? swap : null);
    keepButtons(row);
    if (!swap.offsetHeight || row.offsetHeight >= LEAST) return;
    swap.style.display = 'none';
    fitHeight(row);
    keepButtons(row);
  });
  noGestures(row || padEl);
  // The two boxes take all there is, but a host's buttons stay in view if that leaves enough.
  function keepButtons(e) {
    var less = e.offsetHeight - $('ctl').offsetHeight - 3 * GAP;
    if ($('ctl').offsetHeight && less > LEAST) e.style.height = less + 'px';
  }
  function showBase() {
    var r = padEl.getBoundingClientRect();
    base.style.left = thumb.o[0] - r.left + 'px';
    base.style.top = thumb.o[1] - r.top + 'px';
  }
  function move(e) {
    if (!thumb.sure) holdPointer(padEl, e);
    thumb.sure = true;
    if (!thumb.o) thumb.o = [e.clientX, e.clientY];
    var x = e.clientX - thumb.o[0],
      y = e.clientY - thumb.o[1],
      far = Math.sqrt(x * x + y * y),
      push = far < DEAD ? 0 : s.full ? 1 : Math.min(1, far / R);
    if (s.follow && far > R) thumb.o = [e.clientX - (x / far) * R, e.clientY - (y / far) * R];
    showBase();
    x = far ? (x / far) * push : 0;
    y = far ? (y / far) * push : 0;
    knob.style.transform = 'translate(' + x * SHOWN + 'px,' + y * SHOWN + 'px)';
    stick.x = Math.round(x * 100) / 100;
    stick.y = Math.round(y * 100) / 100;
    sendStick();
  }
  function rest() {
    knob.style.transform = '';
    stick.x = stick.y = 0;
    sendStick(true);
  }
  padEl.onpointerdown = function (e) {
    if (e.button > 0) return;
    if (thumb && thumb.sure && !e.isPrimary) return; // the first of all fingers: then the one we knew is gone
    thumb = { id: e.pointerId, o: null, sure: false };
    move(e);
  };
}
// On the window, and not on the joystick: that may be another one by the time the thumb moves or is lifted.
(function () {
  function rest() {
    if (stick && stick.rest) stick.rest();
  }
  function lifted(e) {
    if (!thumb || (e && e.pointerId !== thumb.id)) return;
    thumb = null;
    rest();
  }
  // Something else came up, such as a call. If the thumb is still there, it goes on when it moves.
  function aside() {
    if (!thumb) return;
    thumb.sure = false;
    rest();
  }
  function noneLeft(e) {
    if (!e.touches.length) lifted();
  }
  window.addEventListener('pointermove', function (e) {
    if (!thumb || e.pointerId !== thumb.id) return;
    if (e.pointerType === 'mouse' && !e.buttons) return lifted(e); // let go outside the window
    if (stick && stick.move) stick.move(e);
  });
  window.addEventListener('pointerup', lifted);
  window.addEventListener('pointercancel', lifted);
  document.addEventListener('touchend', noneLeft, true);
  document.addEventListener('touchcancel', noneLeft, true);
  window.addEventListener('blur', aside);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) aside();
  });
})();

// The button beside the joystick. It sends {d: 1} the moment a finger comes down on it. b: {label}, which stays the same, or the page would
// be drawn again. What changes is in the view's own press: {n: how often it has worked, secs: how long until it works again, off: it does
// nothing now}, from lib.js. The phone starts the wait by itself: the press and the end of the wait take equally long to arrive, so that's
// exactly right. If n doesn't go up, it hadn't worked after all.
var beside = null, // the one on the page: {press, show}
  hits = { n: null, from: 0, until: 0, pressed: 0, timer: null }; // pressed: when, while the server hasn't said that it worked
function hum(ms) {
  if (navigator.vibrate) navigator.vibrate(ms);
}
function besideForm(b, state) {
  var e = el('button', 'second pad'),
    fill = el('div', 'fill'),
    up;
  e.type = 'button';
  put(e, fill, el('span', '', b.label), el('small', '', T('or the space bar')));
  function mark(name, on) {
    e.classList.toggle(name, on);
  }
  function again(name) {
    mark(name, false);
    void e.offsetWidth;
    mark(name, true);
  }
  function paint() {
    var now = Date.now(),
      left = hits.until - now;
    mark('waiting', left > 0);
    mark('off', !!state.off);
    fill.style.transition = 'none';
    fill.style.transform = 'scaleY(' + (left > 0 ? (now - hits.from) / (hits.until - hits.from) : 1) + ')';
    if (left <= 0) return;
    void fill.offsetWidth;
    fill.style.transition = 'transform ' + left + 'ms linear';
    fill.style.transform = 'none';
  }
  function ready(quiet) {
    clearTimeout(hits.timer);
    hits.until = 0;
    if (!beside) return;
    beside.paint();
    if (quiet || beside.off()) return;
    beside.again('ready');
    hum(12);
  }
  function wait(from) {
    var now = Date.now(),
      left = from + state.secs * 1000 - now;
    clearTimeout(hits.timer);
    hits.from = from;
    hits.until = now + left;
    if (left <= 0) return ready();
    paint();
    hits.timer = setTimeout(
      function () {
        // Nothing heard for a second: it didn't work, or the line is slow. Then the wait comes back when we do hear.
        if (!hits.pressed || Date.now() >= hits.until - 30) return ready();
        ready(true);
      },
      Math.min(left, hits.pressed ? 1000 : left)
    );
  }
  function show(now) {
    var was = hits.n;
    state = now || { n: 0, secs: 0 };
    hits.n = state.n;
    if (was !== null && state.n > was) {
      was = hits.pressed;
      hits.pressed = 0;
      wait(was && Date.now() - was < 3000 ? was : Date.now());
    } else if (state.n < was) {
      hits.pressed = 0; // a new round
      ready(true);
    } else paint();
  }
  function press() {
    sendStick(true); // it goes the way we're pushing now
    net.send({ t: 'j', d: 1 });
    mark('down', true);
    clearTimeout(up);
    up = setTimeout(function () {
      mark('down', false);
    }, 160); // long enough to see
    if (state.off || net.paused()) return;
    if (Date.now() < hits.until) return again('no');
    hum(25);
    hits.pressed = Date.now();
    wait(hits.pressed);
  }
  e.onpointerdown = function (ev) {
    ev.preventDefault();
    if (ev.button > 0) return;
    holdPointer(e, ev);
    press();
  };
  // Not from a finger or a mouse: Enter, or something that reads the page aloud
  e.onclick = function (ev) {
    if (!ev.detail) press();
  };
  beside = {
    press: press,
    show: show,
    paint: paint,
    again: again,
    off: function () {
      return state.off;
    },
  };
  show(state);
  return e;
}
function showPress(press) {
  if (beside) beside.show(press);
}
// For who steers with a mouse. It wins from a button that was clicked before, or the space bar would press Skip ahead again.
['keydown', 'keyup'].forEach(function (what) {
  document.addEventListener(what, function (e) {
    if (!beside || e.key !== ' ' || modal || menuOpen || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    e.preventDefault();
    if (what === 'keydown' && !e.repeat) beside.press();
  });
});
// For who would rather steer with their right thumb: a switch in the settings, for this phone only.
// And a button right below the two boxes. A thumb that's down at that moment keeps what it has until it's lifted.
var lefty = store('lefty') === '1'; // kept here too: a phone with full storage can still swap
function leftHanded(on) {
  if (on !== undefined) {
    lefty = on;
    store('lefty', on ? '1' : null);
  }
  document.documentElement.classList.toggle('lefty', lefty);
  return lefty;
}
leftHanded();
function swapButton() {
  var b = el('button', 'swap other pad'),
    icon = el('span');
  b.type = 'button';
  icon.innerHTML =
    '<svg viewBox="0 0 24 16" width="24" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5h19M17 1l4 4-4 4M22 11H3M7 7l-4 4 4 4"/></svg>'; // prettier-ignore
  put(b, icon, el('span', '', T('Swap sides')));
  function swap() {
    leftHanded(!lefty);
  }
  // No click: a browser gives none to a finger while another one is down. On lifting it, so that a thumb that slips can slide off.
  noGestures(b);
  b.onpointerdown = function (e) {
    holdPointer(b, e);
  };
  b.onpointerup = function (e) {
    var r = b.getBoundingClientRect();
    if (e.button > 0 || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    swap();
  };
  b.onclick = function (e) {
    if (!e.detail) swap(); // a key
  };
  return b;
}

var armed = 'rocket';

function slingForm(m, s) {
  // pull back anywhere on the pad; the shot goes the opposite way
  var row = el('div', 'arms'),
    cv = el('canvas', 'pad sling'),
    guns = el('div', 'pair guns'),
    x,
    o = null,
    id = null,
    fire,
    aim = draft('aim', s.k),
    bs = [],
    d = Math.min(2, window.devicePixelRatio || 1),
    W,
    H,
    PULL = 105;
  if (
    s.weapons.some(function (w) {
      return w.id === armed && w.left === 0;
    })
  )
    armed = 'rocket';
  s.weapons.forEach(function (w) {
    var b = btn(
      'ghost' + (w.id === armed ? ' on' : ''),
      w.icon + ' ' + w.name,
      function () {
        armed = w.id;
        bs.forEach(function (q) {
          q.className = 'ghost' + (q === b ? ' on' : '');
        });
        act({ weapon: armed, k: s.k });
      },
      w.left === null ? T('unlimited') : T('{n} left', { n: w.left })
    );
    b.disabled = w.left === 0;
    bs.push(b);
    put(row, b);
  });
  fire = btn('fire', T('Pull back to aim'), function () {
    act({ fire: 1, weapon: armed, x: stick.x, y: stick.y, k: s.k });
  });
  fire.disabled = true;
  function walk(label, dir) {
    var b = el('button', 'ghost walk', label);
    b.type = 'button';
    b.setAttribute('aria-label', dir < 0 ? T('Walk left') : T('Walk right'));
    function go(v) {
      return function (e) {
        e.preventDefault();
        if (v) holdPointer(b, e);
        stick.w = v;
        net.send({ t: 'j', w: v });
      };
    }
    b.onpointerdown = go(dir);
    b.onpointerup = b.onpointercancel = go(0);
    noGestures(b);
    return b;
  }
  put(
    m,
    row,
    cv,
    put(guns, walk('\u25c0', -1), fire, walk('\u25b6', 1)),
    el('p', 'small', T('Health: {n}', { n: s.hp }))
  );
  x = cv.getContext('2d');
  stick = { x: 0, y: 0, w: 0, sent: '0,0,0' };
  if (aim) {
    stick.x = aim[0];
    stick.y = aim[1];
    aimed();
  }
  function aimed() {
    fire.disabled = false;
    fire.textContent = T('FIRE!');
  }
  function paint() {
    var cx = W / 2,
      cy = H / 2,
      l = Math.sqrt(stick.x * stick.x + stick.y * stick.y),
      r = Math.min(H * 0.42, 100 * d),
      a = Math.atan2(stick.y, stick.x);
    x.fillStyle = 'var(--panel)';
    x.fillRect(0, 0, W, H);
    x.strokeStyle = 'var(--raised)';
    x.lineWidth = 2 * d;
    x.beginPath();
    x.arc(cx, cy, r, 0, 7);
    x.stroke();
    x.textAlign = 'center';
    x.font = 'bold ' + 15 * d + 'px sans-serif';
    if (l > 0.05) {
      x.lineCap = 'round';
      x.strokeStyle = 'var(--faint)';
      x.lineWidth = 5 * d;
      x.beginPath();
      x.moveTo(cx, cy);
      x.lineTo(cx - stick.x * r, cy - stick.y * r);
      x.stroke();
      x.fillStyle = '#fff';
      x.beginPath();
      x.arc(cx - stick.x * r, cy - stick.y * r, 15 * d, 0, 7);
      x.fill();
      x.strokeStyle = 'var(--accent)';
      x.lineWidth = 8 * d;
      x.beginPath();
      x.moveTo(cx, cy);
      x.lineTo(cx + stick.x * r, cy + stick.y * r);
      [2.5, -2.5].forEach(function (q) {
        x.moveTo(cx + stick.x * r, cy + stick.y * r);
        x.lineTo(cx + stick.x * r + Math.cos(a + q) * 16 * d, cy + stick.y * r + Math.sin(a + q) * 16 * d);
      });
      x.stroke();
      x.fillStyle = '#fff';
      x.textAlign = 'left';
      x.fillText(T('Power {n}%', { n: Math.round(l * 100) }), 12 * d, 24 * d, W - 24 * d);
    } else {
      x.fillStyle = 'var(--faint)';
      x.fillText(T('Drag back like a slingshot'), cx, H - 14 * d, W - 24 * d);
    }
    x.fillStyle = s.color;
    x.beginPath();
    x.arc(cx, cy, 11 * d, 0, 7);
    x.fill();
  }
  noGestures(cv);
  cv.onpointerdown = function (e) {
    if (id !== null) return;
    id = e.pointerId;
    holdPointer(cv, e);
    o = [e.clientX, e.clientY];
  };
  cv.onpointermove = function (e) {
    if (e.pointerId !== id) return;
    var X = (o[0] - e.clientX) / PULL,
      Y = (o[1] - e.clientY) / PULL,
      l = Math.sqrt(X * X + Y * Y);
    if (l < 0.08) return;
    if (l > 1) {
      X /= l;
      Y /= l;
    }
    stick.x = Math.round(X * 100) / 100;
    stick.y = Math.round(Y * 100) / 100;
    aimed();
    paint();
  };
  cv.onpointerup = cv.onpointercancel = function (e) {
    if (e.pointerId !== id) return;
    id = null;
    if (stick.x || stick.y) draft('aim', s.k, [stick.x, stick.y]);
  }; // the aim stays put when you let go
  fitted(function () {
    fitHeight(cv, guns);
    cv.width = W = cv.clientWidth * d;
    cv.height = H = cv.clientHeight * d;
    paint();
  });
  act({ weapon: armed, k: s.k });
}

// Phones report a moving thumb 60 to 240 times a second, and the game looks 30 times. So a change goes out at once if the last one was
// EVERY ms ago, and otherwise as soon as it is. now: don't wait.
var EVERY = 16,
  stickAt = 0,
  stickSoon = null;
function sendStick(now) {
  if (!stick) return;
  var k = stick.x + ',' + stick.y + (stick.w == null ? '' : ',' + stick.w),
    wait = stickAt + EVERY - Date.now();
  if (k === stick.sent) return;
  if (!now && wait > 0 && wait <= EVERY) {
    if (!stickSoon)
      stickSoon = setTimeout(function () {
        stickSoon = null;
        sendStick(true);
      }, wait);
    return;
  }
  stickAt = Date.now();
  if (net.send({ t: 'j', x: stick.x, y: stick.y, w: stick.w })) stick.sent = k;
}

setInterval(function () {
  sendStick();
}, 45); // catches anything a dropped connection missed

// Swipe to turn. Each stretch in a new direction counts, so a finger can stay down and draw the turns: right, up, left.
function swipeForm(m, s) {
  var STEP = 16, // pixels that make a swipe
    pad = el('div', 'stick pad swipe'),
    arrow = el('div', 'arrow', '\u25b2'),
    id = null,
    from,
    was = null; // the direction already sent for this stretch
  put(pad, arrow, el('div', 'hint', T('Swipe to turn')));
  put(m, pad);
  fitted(function () {
    fitHeight(pad);
  });
  arrow.style.color = s.color;
  noGestures(pad);
  pad.onpointerdown = function (e) {
    if (id !== null) return;
    id = e.pointerId;
    holdPointer(pad, e);
    from = [e.clientX, e.clientY];
    was = null;
  };
  pad.onpointermove = function (e) {
    if (e.pointerId !== id) return;
    var x = e.clientX - from[0],
      y = e.clientY - from[1],
      across = Math.abs(x) > Math.abs(y),
      dx = across ? (x < 0 ? -1 : 1) : 0,
      dy = across ? 0 : y < 0 ? -1 : 1,
      way = dx + ',' + dy;
    if (Math.max(Math.abs(x), Math.abs(y)) < STEP) return;
    from = [e.clientX, e.clientY]; // measure the next stretch from here
    if (way === was) return;
    was = way;
    net.send({ t: 'j', x: dx, y: dy });
    arrow.style.transform = 'rotate(' + (dx ? dx * 90 : dy > 0 ? 180 : 0) + 'deg)';
    arrow.className = 'arrow';
    void arrow.offsetWidth; // restart the pop
    arrow.className = 'arrow pop';
    if (navigator.vibrate) navigator.vibrate(12);
  };
  pad.onpointerup = pad.onpointercancel = function (e) {
    if (e.pointerId === id) id = null;
  };
}

var popping = null; // the phone's own sound
function pop() {
  try {
    popping = popping || new (window.AudioContext || window.webkitAudioContext)();
    if (popping.state === 'suspended') popping.resume();
    var o = popping.createOscillator(),
      g = popping.createGain(),
      t = popping.currentTime;
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(620, t + 0.09);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    o.connect(g);
    g.connect(popping.destination);
    o.start(t);
    o.stop(t + 0.12);
  } catch (e) {}
}
// One button that fills everything above the bar, with a picture: for small children too. It sends {tap: 1} the moment it's touched.
// s: {picture: a name from PICTURES (pictures.js), name, color, icon}, and for games where being quick counts: key, something different
// each time it changes. Then it sends that along (k), when it was pressed on the server's clock (at, if we know it), and how many ms after it
// showed that was (ms), so a slow connection costs nothing. See games/quick.js.
var ONE_HAND = 90; // ms: fingers that land closer together than this are one flat hand
function tapForm(m, s) {
  var b = el('div', 'tap pad'),
    cv = el('canvas'),
    down = {}, // the fingers on it now
    last = 0,
    shownAt = performance.now(),
    up,
    d = Math.min(2, window.devicePixelRatio || 1);
  b.setAttribute('role', 'button');
  b.setAttribute('aria-label', T('The big button'));
  b.style.backgroundColor = s.color;
  put(m, put(b, cv));
  noGestures(b);
  requestAnimationFrame(function () {
    shownAt = performance.now();
  });
  function paint() {
    var size = Math.min(b.clientWidth, b.clientHeight) * 0.86,
      x;
    cv.width = cv.height = size * d;
    cv.style.width = cv.style.height = size + 'px';
    x = cv.getContext('2d');
    paintPicture(x, s.picture, cv.width / 2, cv.height / 2, cv.width * 0.94, { who: s });
  }
  fitted(function () {
    fitHeight(b, null, true);
    paint();
  });
  whenFace(s, paint);
  function press() {
    var now = Date.now();
    if (now - last < ONE_HAND && now >= last) return;
    last = now;
    var m = { t: 'j', tap: 1 },
      at = net.clock();
    if (s.key != null) {
      m.k = s.key;
      m.ms = Math.round(performance.now() - shownAt);
      if (at !== null) m.at = Math.round(at);
    }
    net.send(m);
    b.className = 'tap pad';
    void b.offsetWidth; // start the flash again, also when it's still down
    b.className = 'tap pad down does-' + s.picture; // the picture does it at once, however far away the server is
    pop();
    if (navigator.vibrate) navigator.vibrate(25);
    clearTimeout(up);
    up = setTimeout(release, 160); // long enough to see
  }
  function release() {
    if (Object.keys(down).length) return;
    if (Date.now() - last >= 150) b.className = 'tap pad';
  }
  b.onpointerdown = function (e) {
    e.preventDefault();
    down[e.pointerId] = 1;
    holdPointer(b, e);
    press();
  };
  b.onpointerup =
    b.onpointercancel =
    b.onlostpointercapture =
      function (e) {
        delete down[e.pointerId];
        release();
      };
}

// For a small child with nothing to do (the child lock): their own face, as big as fits. Every tap wobbles it, and makes the TV do something
// silly unless it's still at it.
function sillyForm(m, who) {
  var b = el('button', 'silly pad'),
    n = 0;
  b.type = 'button';
  b.setAttribute('aria-label', T('Make the TV do something silly'));
  put(b, face(who));
  put(m, b);
  noGestures(b);
  fitted(function () {
    fitWidth(b);
    b.style.height = b.style.fontSize = b.style.width; // round, and the face with it
  });
  b.onpointerdown = function () {
    b.className = 'silly pad wobble' + (++n % 2); // two alike, so that it starts again each time
    if (navigator.vibrate) navigator.vibrate(15);
    net.send({ t: 'silly' });
  };
}

CONTROLS.stick = { form: stickForm };
CONTROLS.sling = { form: slingForm };
CONTROLS.swipe = { form: swipeForm };
CONTROLS.tap = { form: tapForm };
CONTROLS.silly = {
  form: function (m, on, v) {
    sillyForm(m, v.me);
  },
  asks: never,
};
