var shown = '',
  pad = null,
  token = store('token'),
  toastT;
function toast(m) {
  $('toast').textContent = m;
  $('toast').style.display = 'block';
  clearTimeout(toastT);
  toastT = setTimeout(function () {
    $('toast').style.display = 'none';
  }, 3000);
}
function btn(cls, label, fn, sub) {
  var b = el('button', cls, label);
  b.type = 'button';
  if (sub) put(b, el('small', '', sub));
  b.onclick = function () {
    if (document.activeElement && document.activeElement !== b) document.activeElement.blur();
    fn(b);
  };
  return b;
}
function act(a) {
  return net.send({ t: 'act', a: a });
}
var nearCode = null; // {input, note, touched} while the join form is up
function fillNear(code) {
  // never overwrite something typed or scanned
  if (!nearCode || nearCode.touched || nearCode.input.value === (code || '')) return;
  nearCode.input.value = code || '';
  nearCode.note.textContent = code ? 'Found a game on your network!' : '';
}
function joinForm() {
  var m = clear($('main')),
    q = /[?&]c=([A-Za-z]+)/.exec(location.search),
    code = el('input', 'codein'),
    name = el('input'),
    tv = el('a', '', 'This screen is the TV');
  code.placeholder = 'CODE';
  code.maxLength = 4;
  code.value = q ? q[1].toUpperCase() : '';
  code.setAttribute('autocapitalize', 'characters');
  code.autocomplete = 'off';
  code.setAttribute('autocorrect', 'off');
  code.setAttribute('aria-label', 'Room code');
  name.placeholder = 'Your name';
  name.maxLength = 12;
  name.value = store('name') || '';
  name.autocomplete = 'off';
  name.setAttribute('aria-label', 'Your name');
  tv.href = '/tv';
  nearCode = { input: code, note: el('p', 'near'), touched: !!q };
  code.oninput = function () {
    nearCode.touched = true;
    nearCode.note.textContent = '';
  };
  put(
    m,
    el('h1', 'logo', 'Couchbox'),
    nearCode.note,
    code,
    name,
    btn('', 'Join', function () {
      store('name', name.value);
      net.send({ t: 'join', code: code.value, name: name.value });
    }),
    tv
  );
}
function textForm(m, i) {
  var t = el('textarea');
  t.maxLength = i.max;
  t.placeholder = i.placeholder;
  t.setAttribute('aria-label', i.placeholder);
  if (store('draftKey') === i.key) t.value = store('draft') || '';
  t.oninput = function () {
    store('draftKey', i.key);
    store('draft', t.value);
  };
  put(
    m,
    t,
    btn('', 'Send', function () {
      act({ text: t.value, key: i.key });
    })
  );
  pad = {
    sent: false,
    send: function () {
      if (t.value) act({ text: t.value, key: i.key });
    },
  };
}
function drawForm(m, d) {
  var cv = el('canvas', 'pad'),
    inks = el('div', 'inks'),
    list = [],
    ink = 0,
    cur = null;
  cv.width = cv.height = 800;
  if (store('artKey') === d.key)
    try {
      list = JSON.parse(store('art')) || [];
    } catch (e) {}
  function redraw() {
    strokes(cv, list);
    store('artKey', d.key);
    store('art', JSON.stringify(list));
  }
  function at(e) {
    var r = cv.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * 1000), Math.round(((e.clientY - r.top) / r.height) * 1000)];
  }
  cv.onpointerdown = function (e) {
    if (cur) return;
    e.preventDefault();
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (x) {}
    cur = { id: e.pointerId, s: { c: ink, p: at(e) } };
    list.push(cur.s);
    strokes(cv, list);
  };
  cv.onpointermove = function (e) {
    if (!cur || e.pointerId !== cur.id) return;
    var p = at(e),
      s = cur.s.p,
      n = s.length,
      x = cv.getContext('2d');
    if (Math.abs(p[0] - s[n - 2]) + Math.abs(p[1] - s[n - 1]) < 4) return;
    s.push(p[0], p[1]);
    x.beginPath();
    x.moveTo(s[n - 2] * 0.8, s[n - 1] * 0.8);
    x.lineTo(p[0] * 0.8, p[1] * 0.8);
    x.stroke();
  };
  cv.onpointerup = cv.onpointercancel = function (e) {
    if (cur && e.pointerId === cur.id) {
      cur = null;
      redraw();
    }
  };
  if (d.mono != null) {
    ink = d.mono;
    put(inks, el('p', '', 'Sabotaged! One color only.'));
    inks.style.color = INK[ink];
  } else
    INK.forEach(function (c, i) {
      var b = btn(i ? '' : 'on', '', function () {
        ink = i;
        for (var j = 0; j < inks.children.length; j++) inks.children[j].className = j === i ? 'on' : '';
      });
      b.style.background = c;
      b.setAttribute('aria-label', 'Color ' + (i + 1));
      put(inks, b);
    });
  put(
    m,
    cv,
    inks,
    put(
      el('div', 'pair'),
      btn('ghost', 'Undo', function () {
        list.pop();
        redraw();
      }),
      btn('', 'Done!', function () {
        act({ drawing: list, key: d.key });
      })
    )
  );
  redraw();
  pad = {
    sent: false,
    send: function () {
      if (list.length) act({ drawing: list, key: d.key });
    },
  };
}
function gps(r) {
  // browsers only offer this on https, i.e. when config.json has an https url
  navigator.geolocation.getCurrentPosition(
    function (p) {
      net.send({ t: 'geo', lat: p.coords.latitude, lon: p.coords.longitude, r: r });
    },
    function (e) {
      toast('No luck: ' + e.message);
    },
    { timeout: 15000, maximumAge: 600000 }
  );
}
function locateForm(m, l) {
  var r = 4,
    row = el('div', 'pair'),
    inp = el('input'),
    all = [];
  [
    [2, '2 miles'],
    [4, '4 miles'],
    [8, '8 miles'],
  ].forEach(function (o) {
    var b = btn('ghost' + (o[0] === r ? ' on' : ''), o[1], function () {
      r = o[0];
      all.forEach(function (x) {
        x.className = 'ghost' + (x === b ? ' on' : '');
      });
    });
    all.push(b);
    put(row, b);
  });
  inp.placeholder = 'Town, ZIP or address';
  inp.maxLength = 80;
  inp.setAttribute('aria-label', inp.placeholder);
  put(
    m,
    el('p', '', 'How far out should we go?'),
    row,
    l.guess
      ? btn(
          '',
          'Use ' + l.guess,
          function () {
            net.send({ t: 'geo', guess: 1, r: r });
          },
          'A guess from your internet connection'
        )
      : null,
    window.isSecureContext && navigator.geolocation
      ? btn('ghost', 'Use my phone\u2019s GPS', function () {
          gps(r);
        })
      : null,
    el('p', '', 'Or, for a better aim:'),
    inp,
    btn('ghost', 'Use this place', function () {
      net.send({ t: 'geo', q: inp.value, r: r });
    }),
    el(
      'p',
      'small',
      'Only an approximate location (about half a mile) is used to fetch the map and photos. A typed place is looked up on OpenStreetMap.'
    )
  );
}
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
    pin = null,
    pts = {},
    n = 0,
    moved,
    last,
    queued = false,
    d = Math.min(2, window.devicePixelRatio || 1),
    color = $('bar').style.background;
  put(
    wrap,
    cv,
    put(
      el('div', 'zoom'),
      btn('', '+', function () {
        zoom(1.7, W / 2, W / 2);
      }),
      btn('', '\u2212', function () {
        zoom(1 / 1.7, W / 2, W / 2);
      })
    )
  );
  go = btn('', 'Tap the map to drop your pin', send);
  go.disabled = true;
  put(m, wrap, go, el('p', 'small', '\u00a9 OpenStreetMap contributors'));
  W = cv.clientWidth * d;
  cv.width = cv.height = W;
  s = s0 = W / 20000;
  ox = oy = W / 2;
  function send() {
    if (pin) act({ pin: pin, n: o.n });
  }
  function paint() {
    queued = false;
    if (!map) return;
    var x = cv.getContext('2d');
    paintMap(x, map, W, W, s, ox, oy, d * Math.min(2.2, Math.sqrt(s / s0)), o.bare);
    if (pin) paintPin(x, pin[0] * s + ox, pin[1] * s + oy, d * 1.3, color);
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
  cv.addEventListener(
    'touchstart',
    function (e) {
      e.preventDefault();
    },
    { passive: false }
  );
  cv.onpointerdown = function (e) {
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (x) {}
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
      store('pin', JSON.stringify([o.id, o.n, pin]));
      go.disabled = false;
      go.textContent = 'Lock it in!';
      redraw();
    }
    if (n) last = mid();
  };
  try {
    var old = JSON.parse(store('pin'));
    if (old && old[0] === o.id && old[1] === o.n) {
      pin = old[2];
      go.disabled = false;
      go.textContent = 'Lock it in!';
    }
  } catch (e) {}
  getMap(o.id, function (x) {
    map = x;
    redraw();
  });
  pad = { sent: false, send: send };
}
var panel = null,
  latest = {},
  lastTitle = '';
function showPanel() {
  // a sheet over everything; redrawn whenever the server's view changes
  var p = $('panel'),
    sheet;
  clear(p);
  sheet = panel && panel(latest);
  if (!sheet) {
    panel = null;
    p.style.display = 'none';
    return;
  }
  put(
    p,
    put(
      sheet,
      btn('ghost', 'Close', function () {
        panel = null;
        showPanel();
      })
    )
  );
  p.style.display = 'block';
}
function settingsPanel(v) {
  if (!v.settings) return null;
  var s = put(el('div', 'sheet'), el('h1', '', 'Settings'));
  v.settings.forEach(function (o) {
    var b = btn(
      'switch' + (o.on ? ' on' : ''),
      o.label,
      function () {
        net.send({ t: 'set', id: o.id, on: !o.on });
      },
      o.sub
    );
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-checked', o.on ? 'true' : 'false');
    put(b, el('i', '', o.on ? 'ON' : 'OFF'));
    put(s, b);
  });
  return s;
}
function victimPanel(id) {
  return function (v) {
    var i = (v.shop || []).filter(function (x) {
        return x.id === id;
      })[0],
      s;
    if (!i) return null;
    s = put(el('div', 'sheet'), el('h1', '', i.label), el('p', '', 'Costs ' + i.cost + '. Who’s getting it?'));
    i.who.forEach(function (w) {
      var b = btn('', w.name, function () {
        net.send({ t: 'buy', item: id, who: w.id });
        panel = null;
        showPanel();
      });
      b.style.background = w.color;
      b.style.color = '#fff';
      put(s, b);
    });
    return s;
  };
}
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
  function block(e) {
    e.preventDefault();
  }
  [padEl, dash].forEach(function (e) {
    e.addEventListener('touchstart', block, { passive: false });
    e.addEventListener('contextmenu', block);
  });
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
    try {
      padEl.setPointerCapture(id);
    } catch (x) {}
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
var hidden = false;
function pokerForm(m, p) {
  var mine = el('div', 'mycards' + (p.hole.length > 3 ? ' five' : '') + (p.folded ? ' folded' : '')),
    picked = [],
    go,
    t = p.turn,
    shared,
    peek;
  function num(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
  }
  function deal() {
    clear(mine);
    p.hole.forEach(function (c, i) {
      if (!p.draw) {
        put(mine, playing(hidden ? '' : c));
        return;
      }
      var b = btn('', '', function () {
        var k = picked.indexOf(i);
        if (k >= 0) picked.splice(k, 1);
        else if (picked.length < 3) picked.push(i);
        else toast('Up to 3 cards');
        b.firstChild.className = 'pc' + (picked.indexOf(i) >= 0 ? ' pick' : '');
        go.textContent = picked.length
          ? 'Swap ' + picked.length + (picked.length > 1 ? ' cards' : ' card')
          : 'Keep them all';
      });
      put(mine, put(b, playing(c)));
    });
  }
  deal();
  put(m, mine);
  if (p.board && p.board.length) {
    shared = el('div', 'shared');
    p.board.forEach(function (c) {
      put(shared, playing(c));
    });
    put(m, shared);
  }
  put(m, el('div', 'best', hidden ? '' : p.hint || ''));
  if (p.draw) {
    go = btn('', 'Keep them all', function () {
      act({ swap: picked });
    });
    put(m, go);
    return;
  }
  if (t) {
    put(
      m,
      put(
        el('div', 'pair'),
        btn('fold', 'Fold', function () {
          if (t.owes || confirm('You can check for free. Fold anyway?')) act({ k: t.k, do: 'fold' });
        }),
        btn('call', t.owes ? 'Call ' + num(t.owes) : 'Check', function () {
          act({ k: t.k, do: 'call' });
        })
      )
    );
    if (t.raise) {
      var r = el('input'),
        to = t.min,
        b = btn('', '', function () {
          act({ k: t.k, do: 'raise', to: to });
        }),
        pre = el('div', 'pair presets');
      var set = function (v) {
        to = Math.max(t.min, Math.min(t.max, v));
        if (to < t.max && to > t.min) to = Math.max(t.min, (Math.round((to / t.bb) * 2) * t.bb) / 2);
        if (to >= t.max) to = t.max;
        r.value = to;
        b.textContent = to === t.max ? 'All in! ' + num(to) : (t.high ? 'Raise to ' : 'Bet ') + num(to);
      };
      r.type = 'range';
      r.min = t.min;
      r.max = t.max;
      r.step = 1;
      r.setAttribute('aria-label', 'Bet size');
      r.oninput = function () {
        set(+r.value);
      };
      [
        ['Min', t.min],
        ['Half pot', t.high + (t.pot + t.owes) / 2],
        ['Pot', t.high + t.pot + t.owes],
        ['All in', t.max],
      ].forEach(function (q) {
        put(
          pre,
          btn('ghost', q[0], function () {
            set(q[1]);
          })
        );
      });
      set(t.min);
      if (t.max > t.min) put(m, pre, r);
      put(m, b);
    }
    put(m, el('p', 'small', 'Pot ' + num(t.pot)));
  }
  peek = btn('ghost', hidden ? 'Show my cards' : 'Hide my cards', function () {
    hidden = !hidden;
    peek.textContent = hidden ? 'Show my cards' : 'Hide my cards';
    deal();
    m.querySelector('.best').textContent = hidden ? '' : p.hint || '';
  });
  put(m, peek);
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
        if (v)
          try {
            b.setPointerCapture(e.pointerId);
          } catch (q) {}
        stick.w = v;
        net.send({ t: 'j', w: v });
      };
    }
    b.onpointerdown = go(dir);
    b.onpointerup = b.onpointercancel = go(0);
    b.addEventListener(
      'touchstart',
      function (e) {
        e.preventDefault();
      },
      { passive: false }
    );
    b.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });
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
  cv.addEventListener(
    'touchstart',
    function (e) {
      e.preventDefault();
    },
    { passive: false }
  );
  cv.addEventListener('contextmenu', function (e) {
    e.preventDefault();
  });
  cv.onpointerdown = function (e) {
    if (id !== null) return;
    id = e.pointerId;
    try {
      cv.setPointerCapture(id);
    } catch (q) {}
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
function draw(v) {
  var m, c;
  $('me').textContent = v.me ? v.me.name : '';
  $('bar').style.background = v.me ? v.me.color : '';
  $('score').textContent = v.me ? v.score : '';
  $('horn').style.display = v.me && v.horn ? 'block' : 'none';
  c = clear($('ctl'));
  (v.ctl || []).forEach(function (b) {
    put(
      c,
      btn('', b.label, function () {
        if (!b.confirm || confirm(b.confirm)) net.send(b.send);
      })
    );
  });
  if (v.settings)
    put(
      c,
      btn('', '\u2699\uFE0F Settings', function () {
        panel = settingsPanel;
        showPanel();
      })
    );
  latest = v;
  showPanel();
  c = clear($('shop'));
  (v.shop || []).forEach(function (i) {
    put(
      c,
      btn(
        i.bad ? 'bad' : 'good',
        i.label,
        function () {
          if (i.bad) {
            panel = victimPanel(i.id);
            showPanel();
          } else net.send({ t: 'buy', item: i.id });
        },
        i.cost
      )
    );
  });
  // Rebuild the main area only when its content changed, so typing and drawing survive.
  if (v.join && nearCode) fillNear(v.near);
  if (!v.join) nearCode = null;
  var key = JSON.stringify([
    v.join,
    v.title,
    v.note,
    v.input,
    v.draw,
    v.options,
    v.buttons,
    v.kick,
    v.stick,
    v.map,
    v.locate,
    v.picks,
    v.cards,
    v.sling,
    v.poker,
  ]);
  if (key === shown) return;
  shown = key;
  pad = null;
  stick = null;
  if (v.join) {
    if (!token) {
      joinForm();
      fillNear(v.near);
    } else shown = '';
    return;
  }
  m = clear($('main'));
  if (v.title !== lastTitle) window.scrollTo(0, 0);
  lastTitle = v.title; // voting shouldn't jump the page
  if (v.title) put(m, el('h1', '', v.title));
  if (v.note && !v.picks) put(m, el('p', '', v.note));
  if (v.drawing) {
    c = el('canvas', 'thumb');
    c.width = c.height = 600;
    put(m, c);
    strokes(c, v.drawing);
  }
  (v.picks || []).forEach(function (g) {
    var row = el('div', 'picks');
    g.options.forEach(function (o) {
      put(
        row,
        btn('ghost' + (o.on ? ' on' : ''), o.label, function () {
          act({ set: g.key, v: o.v });
        })
      );
    });
    put(m, row);
  });
  if (v.picks) put(m, el('p', '', v.note));
  if (v.cards) {
    c = el('div', 'cards');
    v.cards.forEach(function (g) {
      var b = btn('gcard' + (g.on ? ' on' : ''), '', function () {
        net.send({ t: 'vote', game: g.id });
      });
      b.style.background = g.color;
      b.disabled = g.off;
      put(c, put(b, icon(g.id), el('b', '', g.name), el('small', '', g.sub)));
    });
    put(m, c);
  }
  if (v.map) mapForm(m, v.map);
  if (v.locate) locateForm(m, v.locate);
  if (v.stick) stickForm(m, v.stick);
  if (v.sling) slingForm(m, v.sling);
  if (v.poker) pokerForm(m, v.poker);
  if (v.input) textForm(m, v.input);
  if (v.draw) drawForm(m, v.draw);
  (v.options || []).forEach(function (o) {
    var b = btn('opt', o.label, function () {
      act({ pick: o.pick, q: o.q });
    });
    b.disabled = !!o.mine;
    put(m, b);
  });
  (v.buttons || []).forEach(function (o) {
    put(
      m,
      btn(
        '',
        o.label,
        function () {
          net.send(o.send);
        },
        o.sub
      )
    );
  });
  if (v.kick && v.kick.length) {
    c = el('div', 'kick', 'Remove someone: ');
    v.kick.forEach(function (k) {
      put(
        c,
        btn('', k.label, function () {
          if (confirm('Remove ' + k.label + '?')) net.send({ t: 'kick', id: k.id });
        })
      );
    });
    put(m, c);
  }
}
(function () {
  // blocking the default keeps the keyboard open if you honk while typing
  var h = $('horn');
  function block(e) {
    e.preventDefault();
  }
  h.addEventListener('touchstart', block, { passive: false });
  h.addEventListener('mousedown', block);
  h.addEventListener('contextmenu', block);
  h.onpointerdown = function () {
    net.send({ t: 'horn' });
  };
})();
var net = connect(
  function (send) {
    if (token) send({ t: 'join', auto: true, token: token });
  },
  function (msg) {
    if (msg.t === 'err' || msg.t === 'say') toast(msg.m);
    if (msg.t === 'token') {
      token = msg.token;
      store('token', token);
      shown = '';
    }
    if (msg.t === 'gone') {
      token = null;
      store('token', null);
      shown = '';
      draw({ join: true });
    }
    if (msg.t === 'view') {
      if (msg.v.join && token && shown) {
        token = null;
        store('token', null);
        shown = '';
      }
      draw(msg.v);
    }
  }
);
setInterval(function () {
  var s = net.left();
  $('timer').textContent = s === null ? '' : s === 'II' ? 'Paused' : s;
  if (s === 0 && pad && !pad.sent) {
    pad.sent = true;
    pad.send();
  }
}, 200);
