// Phone screens you fill in: joining, writing, drawing, and setting the location.

var gameUid = null; // which game this is, so an old answer never turns up in a new one
// Unsent work survives redraws, reloads and locked phones. draft(kind, key) reads it, draft(kind, key, value) saves it.
function draft(kind, key, value) {
  var id = gameUid + '|' + key,
    old;
  if (value !== undefined) return store('draft:' + kind, JSON.stringify([id, value]));
  try {
    old = JSON.parse(store('draft:' + kind));
  } catch (e) {}
  return old && old[0] === id ? old[1] : null;
}
var nearCode = null; // {input, note, touched} while the join form is up

function fillNear(rooms) {
  // never overwrite something typed or scanned
  if (!nearCode) return;
  var only = rooms.length === 1 ? rooms[0].code : '';
  clear(nearCode.choices);
  if (rooms.length > 1)
    rooms.forEach(function (r) {
      put(
        nearCode.choices,
        btn(
          'ghost',
          r.code,
          function () {
            nearCode.input.value = r.code;
            nearCode.touched = true;
          },
          r.players + (r.players === 1 ? ' player' : ' players')
        )
      );
    });
  if (nearCode.touched) return;
  nearCode.input.value = only;
  nearCode.note.textContent = only ? 'Found a game on your network!' : rooms.length > 1 ? 'Games on your network:' : '';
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
  name.value = (keep.me() || {}).name || store('name') || '';
  name.autocomplete = 'off';
  name.setAttribute('aria-label', 'Your name');
  tv.href = '/tv';
  nearCode = { input: code, note: el('p', 'near'), choices: el('div', 'pair nearby'), touched: !!q };
  code.oninput = function () {
    nearCode.touched = true;
    nearCode.note.textContent = '';
  };
  put(
    m,
    el('h1', 'logo', 'Couchbox'),
    nearCode.note,
    nearCode.choices,
    code,
    name,
    btn('', 'Join', function () {
      store('name', name.value);
      net.send({
        t: 'join',
        code: code.value,
        name: name.value,
        me: keep.me() || undefined,
        seen: keep.seen(),
        since: keep.since(code.value.toUpperCase()),
      });
    }),
    tv
  );
}

function textForm(m, i) {
  var t = el('textarea');
  t.maxLength = i.max;
  t.placeholder = i.placeholder;
  t.setAttribute('aria-label', i.placeholder);
  t.value = draft('text', i.key) || '';
  t.oninput = function () {
    draft('text', i.key, t.value);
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
    list = draft('art', d.key) || [],
    ink = 0,
    cur = null;
  cv.width = cv.height = 800;
  function redraw() {
    strokes(cv, list);
    draft('art', d.key, list);
  }
  function at(e) {
    var r = cv.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * 1000), Math.round(((e.clientY - r.top) / r.height) * 1000)];
  }
  cv.onpointerdown = function (e) {
    if (cur) return;
    e.preventDefault();
    holdPointer(cv, e);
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
      toast('No luck: ' + e.message, 'bad');
    },
    { timeout: 15000, maximumAge: 600000 }
  );
}

function locateForm(m, l) {
  var r = 4,
    row = el('div', 'pair'),
    inp = el('input'),
    all = [];
  l.radii.forEach(function (o) {
    var b = btn('ghost' + (o.miles === r ? ' on' : ''), o.label, function () {
      r = o.miles;
      all.forEach(function (x) {
        x.className = 'ghost' + (x === b ? ' on' : '');
      });
    });
    all.push(b);
    put(row, b);
  });
  inp.placeholder = 'Town, postal code or address';
  inp.maxLength = 80;
  inp.setAttribute('aria-label', inp.placeholder);
  inp.value = draft('place', '') || '';
  inp.oninput = function () {
    draft('place', '', inp.value);
  };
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

// Change your name, icon or color, any time.
function openProfile() {
  var chosen = me.icon,
    color = me.color,
    swatches = el('div', 'swatches'),
    name = el('input'),
    grid = el('div', 'faces');
  name.value = me.name;
  name.maxLength = 12;
  name.autocomplete = 'off';
  name.setAttribute('aria-label', 'Your name');
  Object.keys(AVATARS).forEach(function (id) {
    var b = btn(id === chosen ? 'on' : '', '', function () {
      chosen = id;
      [].forEach.call(grid.children, function (x) {
        x.className = x === b ? 'on' : '';
      });
    });
    b.setAttribute('aria-label', id);
    put(grid, put(b, face({ icon: id, color: color })));
  });
  // Each icon shows in the chosen color.
  function recolor() {
    [].forEach.call(grid.children, function (b, i) {
      b.replaceChild(face({ icon: Object.keys(AVATARS)[i], color: color }), b.firstChild);
    });
  }
  colors.forEach(function (c, i) {
    var b = btn(c.color === color ? 'on' : '', '', function () {
      color = c.color;
      [].forEach.call(swatches.children, function (x) {
        x.className = x === b ? 'on' : '';
      });
      recolor();
    });
    b.style.background = c.color;
    b.disabled = c.taken;
    b.setAttribute('aria-label', 'Color ' + (i + 1) + (c.taken ? ', taken' : ''));
    put(swatches, b);
  });
  var save = btn('', 'Save', function () {
    net.send({ t: 'profile', name: name.value, icon: chosen, color: color });
    closeModal();
  });
  openModal(function () {
    var out = btn('ghost', 'Leave this room', function () {
      confirmModal(
        { title: 'Leave this room?', note: 'Your points and history stay with you.', yes: 'Leave' },
        leaveRoom
      );
    });
    return { title: 'You', buttons: [name, swatches, grid, save, out], cancel: 'Cancel', keep: true };
  });
}
