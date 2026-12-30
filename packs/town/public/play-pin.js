// Pin Drop on phones: the map to pinch and tap, and before that where in the world we are.
function mapForm(m, o) {
  var cv = el('canvas', 'pad map'),
    wrap = el('div', 'mapwrap'),
    go,
    W,
    s0,
    s,
    ox,
    oy,
    map = null,
    pin = draft('pin', o.n),
    pts = {},
    n = 0,
    moved,
    last,
    queued = false,
    d = Math.min(2, window.devicePixelRatio || 1),
    view = draft('view', o.n); // [how far zoomed in, and where the center is]
  put(
    wrap,
    cv,
    put(
      el('div', 'zoom'),
      btn('', '+', function () {
        zoom(1.7, W / 2, W / 2);
        keepView();
      }),
      btn('', '\u2212', function () {
        zoom(1 / 1.7, W / 2, W / 2);
        keepView();
      })
    )
  );
  go = btn('', T('Tap the map to drop your pin'), send);
  go.disabled = true;
  put(m, wrap, go, el('p', 'small', T('\u00a9 OpenStreetMap contributors')));
  view = view || [1, 0.5, 0.5];
  fitted(function () {
    if (W) view = [s / s0, ox / W, oy / W]; // the same part of the map, in another size
    fitWidth(wrap, go);
    W = cv.clientWidth * d;
    cv.width = cv.height = W;
    s0 = W / 20000;
    s = s0 * view[0];
    ox = W * view[1];
    oy = W * view[2];
    redraw();
  });
  function keepView() {
    draft('view', o.n, [s / s0, ox / W, oy / W]);
  }
  function ready() {
    go.disabled = false;
    go.textContent = T('Lock it in!');
  }
  function send() {
    if (pin) act({ pin: pin, n: o.n });
  }
  function paint() {
    queued = false;
    if (!map) return;
    var x = cv.getContext('2d');
    townMap.paint(x, map, W, W, s, ox, oy, d * Math.min(2.2, Math.sqrt(s / s0)), o.bare);
    if (pin) townMap.pin(x, pin[0] * s + ox, pin[1] * s + oy, d * 1.3, me);
  }
  function redraw() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(paint);
    }
  }
  function clamp() {
    var lim = 10000 * s;
    ox = Math.max(W - lim, Math.min(lim, ox));
    oy = Math.max(W - lim, Math.min(lim, oy));
  }
  function zoom(k, X, Y) {
    k = Math.max(s0, Math.min(s0 * 14, s * k)) / s;
    ox = X - (X - ox) * k;
    oy = Y - (Y - oy) * k;
    s *= k;
    clamp();
    redraw();
  }
  function mid() {
    var a = [],
      k;
    for (k in pts) a.push(pts[k]);
    return a.length > 1
      ? [
          (a[0][0] + a[1][0]) / 2,
          (a[0][1] + a[1][1]) / 2,
          Math.sqrt(Math.pow(a[0][0] - a[1][0], 2) + Math.pow(a[0][1] - a[1][1], 2)),
        ]
      : [a[0][0], a[0][1], 0];
  }
  function at(e) {
    var r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) * d, (e.clientY - r.top) * d];
  }
  noGestures(cv);
  cv.onpointerdown = function (e) {
    holdPointer(cv, e);
    if (!n) moved = 0;
    if (!pts[e.pointerId]) n++;
    pts[e.pointerId] = at(e);
    if (n > 1) moved = 99;
    last = mid();
  };
  cv.onpointermove = function (e) {
    if (!pts[e.pointerId]) return;
    pts[e.pointerId] = at(e);
    var c = mid();
    moved += Math.abs(c[0] - last[0]) + Math.abs(c[1] - last[1]);
    if (moved > 8 * d) {
      ox += c[0] - last[0];
      oy += c[1] - last[1];
      if (c[2] && last[2]) zoom(c[2] / last[2], c[0], c[1]);
      clamp();
      redraw();
    }
    last = c;
  };
  cv.onpointerup = cv.onpointercancel = function (e) {
    if (!pts[e.pointerId]) return;
    delete pts[e.pointerId];
    n--;
    if (!n && moved <= 8 * d && e.type === 'pointerup') {
      var p = at(e);
      pin = [Math.round((p[0] - ox) / s), Math.round((p[1] - oy) / s)];
      draft('pin', o.n, pin);
      ready();
      redraw();
    }
    if (n) last = mid();
    else keepView();
  };
  if (pin) ready();
  townMap.get(o.id, cv, function (x) {
    map = x;
    redraw();
  });
  pad = { sent: false, send: send };
}

// ---- where we are
function gps(r) {
  // browsers only offer this on https, i.e. when config.json has an https url
  navigator.geolocation.getCurrentPosition(
    function (p) {
      net.send({ t: 'geo', lat: p.coords.latitude, lon: p.coords.longitude, r: r });
    },
    function (e) {
      toast(
        e.code === 1
          ? T('Your phone won\u2019t share its location. Type a place instead.')
          : T('Your phone can\u2019t find where it is. Type a place instead.'),
        'bad'
      );
    },
    { timeout: 15000, maximumAge: 600000 }
  );
}

function locateForm(m, l) {
  var r = draft('radius', '') || 4,
    row = el('div', 'pair'),
    inp = el('input'),
    all = [];
  l.radii.forEach(function (o) {
    var b = btn('ghost' + (o.miles === r ? ' on' : ''), o.label, function () {
      r = o.miles;
      draft('radius', '', r);
      all.forEach(function (x) {
        x.className = 'ghost' + (x === b ? ' on' : '');
      });
    });
    all.push(b);
    put(row, b);
  });
  inp.placeholder = T('Town, postal code or address');
  inp.maxLength = 80;
  inp.setAttribute('aria-label', inp.placeholder);
  inp.value = draft('place', '') || '';
  inp.oninput = function () {
    draft('place', '', inp.value);
  };
  put(
    m,
    el('p', '', T('How far out should we go?')),
    row,
    l.guess
      ? btn(
          '',
          T('Use {place}', { place: l.guess }),
          function () {
            net.send({ t: 'geo', guess: 1, r: r });
          },
          T('A guess from your internet connection')
        )
      : null,
    window.isSecureContext && navigator.geolocation
      ? btn('ghost', T('Use my phone\u2019s GPS'), function () {
          gps(r);
        })
      : null,
    el('p', '', T('Or, for a better aim:')),
    inp,
    btn('ghost', T('Use this place'), function () {
      net.send({ t: 'geo', q: inp.value, r: r });
    }),
    l.note ? el('p', 'small', l.note) : null // what we do with it
  );
}

CONTROLS.map = { form: mapForm, first: true };
CONTROLS.locate = { form: locateForm, first: true };
