// Live controllers: the joystick, and the slingshot for Blast Radius.
var stick = null;

function stickForm(m, s) {
  // wherever the thumb lands becomes the center
  var padEl = el('div', 'stick pad'),
    base = el('div', 'base'),
    knob = el('div', 'knob'),
    dash = el('button', 'dash', 'DASH!'),
    id = null,
    o,
    R = 60;
  stick = { x: 0, y: 0, sent: '' };
  knob.style.background = s.color;
  put(base, knob);
  put(padEl, base, el('div', 'hint', s.plain ? 'Drag anywhere here to move' : 'Drag anywhere here to roll'));
  put(m, padEl, s.plain ? null : dash);
  if (s.plain) padEl.style.height = '56vh';
  noGestures(padEl);
  noGestures(dash);
  function move(e) {
    var x = e.clientX - o[0],
      y = e.clientY - o[1],
      l = Math.sqrt(x * x + y * y),
      k = l > R ? R / l : 1;
    x *= k;
    y *= k;
    knob.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    stick.x = Math.round((x / R) * 100) / 100;
    stick.y = Math.round((y / R) * 100) / 100;
  }
  padEl.onpointerdown = function (e) {
    if (id !== null) return;
    id = e.pointerId;
    holdPointer(padEl, e);
    var r = padEl.getBoundingClientRect();
    o = [e.clientX, e.clientY];
    base.style.left = e.clientX - r.left + 'px';
    base.style.top = e.clientY - r.top + 'px';
    move(e);
  };
  padEl.onpointermove = function (e) {
    if (e.pointerId === id) move(e);
  };
  padEl.onpointerup =
    padEl.onpointercancel =
    padEl.onlostpointercapture =
      function (e) {
        if (e.pointerId !== id) return;
        id = null;
        knob.style.transform = '';
        stick.x = stick.y = 0;
      };
  dash.onpointerdown = function (e) {
    e.preventDefault();
    sendStick();
    net.send({ t: 'j', d: 1 });
  };
}

var armed = 'rocket';

function slingForm(m, s) {
  // pull back anywhere on the pad; the shot goes the opposite way
  var row = el('div', 'arms'),
    cv = el('canvas', 'pad sling'),
    x,
    o = null,
    id = null,
    fire,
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
      w.left === null ? 'unlimited' : w.left + ' left'
    );
    b.disabled = w.left === 0;
    bs.push(b);
    put(row, b);
  });
  fire = btn('fire', 'Pull back to aim', function () {
    act({ fire: 1, weapon: armed, x: stick.x, y: stick.y, k: s.k });
  });
  fire.disabled = true;
  function walk(label, dir) {
    var b = el('button', 'ghost walk', label);
    b.type = 'button';
    b.setAttribute('aria-label', dir < 0 ? 'Walk left' : 'Walk right');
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
    put(el('div', 'pair guns'), walk('\u25c0', -1), fire, walk('\u25b6', 1)),
    el('p', 'small', 'Health: ' + s.hp)
  );
  W = cv.clientWidth * d;
  H = cv.clientHeight * d;
  cv.width = W;
  cv.height = H;
  x = cv.getContext('2d');
  stick = { x: 0, y: 0, w: 0, sent: '0,0,0' };
  function paint() {
    var cx = W / 2,
      cy = H / 2,
      l = Math.sqrt(stick.x * stick.x + stick.y * stick.y),
      r = Math.min(H * 0.42, 100 * d),
      a = Math.atan2(stick.y, stick.x);
    x.fillStyle = '#33276b';
    x.fillRect(0, 0, W, H);
    x.strokeStyle = '#4a3d85';
    x.lineWidth = 2 * d;
    x.beginPath();
    x.arc(cx, cy, r, 0, 7);
    x.stroke();
    x.textAlign = 'center';
    x.font = 'bold ' + 15 * d + 'px sans-serif';
    if (l > 0.05) {
      x.lineCap = 'round';
      x.strokeStyle = '#a79be0';
      x.lineWidth = 5 * d;
      x.beginPath();
      x.moveTo(cx, cy);
      x.lineTo(cx - stick.x * r, cy - stick.y * r);
      x.stroke();
      x.fillStyle = '#fff';
      x.beginPath();
      x.arc(cx - stick.x * r, cy - stick.y * r, 15 * d, 0, 7);
      x.fill();
      x.strokeStyle = '#ffd23f';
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
      x.fillText('Power ' + Math.round(l * 100) + '%', 12 * d, 24 * d);
    } else {
      x.fillStyle = '#a79be0';
      x.fillText('Drag back like a slingshot', cx, H - 14 * d);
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
    fire.disabled = false;
    fire.textContent = 'FIRE!';
    paint();
  };
  cv.onpointerup = cv.onpointercancel = function (e) {
    if (e.pointerId === id) id = null;
  }; // the aim stays put when you let go
  paint();
  act({ weapon: armed, k: s.k });
}

function sendStick() {
  if (!stick) return;
  var k = stick.x + ',' + stick.y + (stick.w == null ? '' : ',' + stick.w);
  if (k !== stick.sent && net.send({ t: 'j', x: stick.x, y: stick.y, w: stick.w })) stick.sent = k;
}

setInterval(sendStick, 45);
