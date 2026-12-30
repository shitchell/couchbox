// Phone screens you fill in: joining, writing, drawing, and setting the location.

// Everything a page can have to do something with, by its name in the view (games/screens.js). Each file adds its own rows.
// form(m, value, v): puts it in m. value is v[name], and v the whole view
// first: above all others. Only for one that comes with a pack; ours are in ORDER in play.js
// asks(v): is it something to do now, that the bet sheet has to make way for (todoOf in play-bets.js)? Without it: always
// draw() in play.js goes through them, and leaves out what has no row here.
var CONTROLS = {};
function never() {
  return false;
}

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
var nearCode = null; // {input, name, note, choices, touched: it has a code you chose, typed: ...yourself} while the join form is up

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
          r.players === 1 ? T('1 player') : T('{n} players', { n: r.players })
        )
      );
    });
  if (!nearCode.touched) nearCode.input.value = only;
  if (nearCode.typed) return;
  nearCode.note.textContent = only
    ? T('Found a game on your network!')
    : rooms.length > 1
      ? T('Games on your network:')
      : '';
}
// Before you're in a room: your saved player's language, or what was tapped here before, or the browser's.
function startLang() {
  var mine = keep.me();
  if (mine) return (mine.prefs || {}).lang;
  return (
    store('lang') || (/^(fil|tl)\b/i.test(navigator.language) ? 'tl' : /^zh\b/i.test(navigator.language) ? 'zh' : 'en')
  );
}
// Such as PH, from fil-PH: a hint for where you're from.
function region() {
  var found = /^[a-z]{2,3}(-[a-z]{4})?-([a-z]{2})(-|$)/i.exec(navigator.language);
  return found ? found[2].toUpperCase() : undefined;
}
function langButtons() {
  var row = el('div', 'picks');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', T('Language'));
  Object.keys(LANGUAGES).forEach(function (id) {
    var b = btn('ghost' + (id === lang ? ' on' : ''), LANGUAGES[id], function () {
      store('lang', id);
      if (!setLang(id)) return;
      relabel();
      draw({ join: true, near: nearRooms });
      $('main').querySelector('.picks .on').focus();
    });
    b.setAttribute('aria-pressed', id === lang ? 'true' : 'false');
    put(row, b);
  });
  return row;
}
function joinForm() {
  var m = clear($('main')),
    old = nearCode, // only the language changed: keep what's filled in
    q = /[?&]c=([A-Za-z]+)/.exec(location.search),
    code = el('input', 'codein'),
    name = el('input'),
    tv = el('a', '', T('This screen is the TV'));
  code.placeholder = T('CODE');
  code.maxLength = 4;
  code.value = old ? old.input.value : q ? q[1].toUpperCase() : '';
  code.setAttribute('autocapitalize', 'characters');
  code.autocomplete = 'off';
  code.setAttribute('autocorrect', 'off');
  code.setAttribute('aria-label', T('Room code'));
  name.placeholder = T('Your name');
  name.maxLength = 12;
  name.value = old ? old.name.value : (keep.me() || {}).name || store('name') || '';
  name.autocomplete = 'off';
  name.setAttribute('aria-label', T('Your name'));
  tv.href = '/tv';
  nearCode = {
    input: code,
    name: name,
    note: el('p', 'near'),
    choices: el('div', 'pair nearby'),
    touched: old ? old.touched : !!q,
    typed: old ? old.typed : !!q,
  };
  code.oninput = function () {
    nearCode.touched = nearCode.typed = true;
    nearCode.note.textContent = '';
  };
  put(
    m,
    langButtons(),
    el('h1', 'logo', 'Couchbox'),
    nearCode.note,
    nearCode.choices,
    code,
    name,
    btn('', T('Join'), function () {
      store('name', name.value);
      net.send({
        t: 'join',
        code: code.value,
        name: name.value,
        lang: lang,
        region: region(),
        me: keep.bring(code.value.toUpperCase()) || undefined,
        seen: keep.seen(),
        since: keep.since(code.value.toUpperCase()),
      });
    }),
    webapp.on() ? null : tv, // the app has no way back from there
    btn('ghost quiet', T('Move my player'), function () {
      openMove();
    })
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
    btn('', T('Send'), function () {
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

// d: {key, mono: only this color, start: {drawing}: what somebody else began, which stays and can't be undone, turns: with a button that
// turns the page, plain: one pen, the one that starts are shown in, save: send what's there every so many seconds, as "part"}
function drawForm(m, d) {
  var cv = el('canvas', 'pad'),
    box = el('div', 'drawing'),
    tools = el('div', 'tools'),
    inks = el('div', 'inks'),
    list = draft('art', d.key) || [],
    ink = draft('ink', d.key) || 0,
    turns = (d.turns && draft('turn', d.key)) || 0, // quarter turns so far. list is turned already
    start = d.start && turned(d.start.drawing, turns),
    cur = null,
    moving = null, // the page is turning or arriving
    saving = null;
  cv.width = cv.height = 800;
  function paint() {
    if (d.plain) strokes(cv, [], null, list);
    else strokes(cv, list, null, start);
  }
  function redraw() {
    paint();
    draft('art', d.key, list);
  }
  function send(part) {
    clearTimeout(saving);
    saving = null;
    act({ drawing: list, key: d.key, turn: turns || undefined, part: part });
  }
  // Something changed: soon the server has it too, in case the phone goes off or the host skips ahead.
  function keep() {
    if (d.save && !saving)
      saving = setTimeout(function () {
        saving = null;
        if (document.body.contains(cv) && !(pad && pad.sent)) send(1);
      }, d.save * 1000);
  }
  // Paints the page in between, k going from 0 to 1. Drawing on it ends that at once.
  function glide(ms, between) {
    var began = Date.now(),
      mine = (moving = {});
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 0;
    (function step() {
      var k = (Date.now() - began) / ms;
      if (mine !== moving) return;
      if (cur || !(k < 1) || !document.body.contains(cv)) {
        moving = null;
        paint();
        return;
      }
      between(1 - (1 - k) * (1 - k));
      requestAnimationFrame(step);
    })();
  }
  function turnPage() {
    var before = el('canvas'),
      x = cv.getContext('2d');
    if (cur) return;
    paint(); // still turning from the last tap
    before.width = before.height = 800;
    before.getContext('2d').drawImage(cv, 0, 0);
    list = turned(list, 1);
    start = start && turned(start, 1);
    turns = (turns + 1) % 4;
    draft('art', d.key, list);
    draft('turn', d.key, turns);
    keep();
    glide(280, function (k) {
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 800, 800);
      x.translate(400, 400);
      x.rotate((k * Math.PI) / 2);
      x.drawImage(before, -400, -400);
      x.setTransform(1, 0, 0, 1, 0, 0);
    });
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
    paint();
  };
  cv.onpointermove = function (e) {
    if (!cur || e.pointerId !== cur.id) return;
    var p = at(e),
      s = cur.s.p,
      n = s.length,
      x = cv.getContext('2d');
    if (Math.abs(p[0] - s[n - 2]) + Math.abs(p[1] - s[n - 1]) < 4) return;
    s.push(p[0], p[1]);
    if (d.plain) return paint();
    penLines(x, 0.8, [{ c: cur.s.c, p: s.slice(n - 2) }], 12);
    if (start) startLines(x, 0.8, start); // it stays on top
  };
  cv.onpointerup = cv.onpointercancel = function (e) {
    if (cur && e.pointerId === cur.id) {
      cur = null;
      redraw();
      keep();
    }
  };
  if (d.mono != null) {
    ink = d.mono;
    put(inks, el('p', '', T('Sabotaged! One color only.')));
    inks.style.color = INK[ink];
  } else if (!d.plain)
    INK.forEach(function (c, i) {
      var b = btn(i === ink ? 'on' : '', '', function () {
        ink = i;
        draft('ink', d.key, i);
        for (var j = 0; j < inks.children.length; j++) inks.children[j].className = j === i ? 'on' : '';
      });
      b.style.background = c;
      b.setAttribute('aria-label', T('Color {n}', { n: i + 1 }));
      put(inks, b);
    });
  // With a picture on each, for whoever can't read yet.
  function tool(cls, id, label, fn) {
    var b = btn(cls, '', fn);
    return put(b, icon(id), el('span', '', label));
  }
  put(
    tools,
    d.plain ? null : inks,
    put(
      el('div', 'pair' + (d.turns ? ' two' : '')),
      tool('ghost', 'undo', T('Undo'), function () {
        if (cur) return;
        list.pop();
        moving = null;
        redraw();
        keep();
      }),
      d.turns ? tool('ghost', 'turn', T('Turn'), turnPage) : null,
      tool('finish', 'done', T('Done!'), function () {
        send();
      })
    )
  );
  put(m, put(box, cv, tools));
  fitted(function () {
    fitDrawing(box, cv, tools);
  });
  redraw();
  if (start && !list.length && !turns)
    // It has just left the TV at the bottom, so here it comes in at the top.
    glide(550, function (k) {
      var x = cv.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 800, 800);
      x.translate(400, 400 - 900 * (1 - k));
      x.rotate((1 - k) * -2);
      x.translate(-400, -400);
      startGlow(x, 0.8, start);
      startLines(x, 0.8, start);
      x.setTransform(1, 0, 0, 1, 0, 0);
    });
  pad = {
    sent: false,
    send: function () {
      if (list.length || turns) send();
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

CONTROLS.input = { form: textForm };
CONTROLS.draw = { form: drawForm };
CONTROLS.locate = { form: locateForm };

// Change your name, icon or color, any time.
function openProfile() {
  var chosen = me.icon,
    color = me.color,
    name = el('input');
  name.value = (keep.me() || me).name; // as typed: on the screen it may be hidden in part
  name.maxLength = 12;
  name.autocomplete = 'off';
  // What's chosen so far is kept above, because this is drawn again when the language changes.
  openModal(function () {
    var swatches = el('div', 'swatches'),
      grid = el('div', 'faces');
    name.setAttribute('aria-label', T('Your name'));
    Object.keys(AVATARS).forEach(function (id) {
      var b = btn(id === chosen ? 'on' : '', '', function () {
        chosen = id;
        only(grid, b);
      });
      b.setAttribute('aria-label', id);
      put(grid, put(b, face({ icon: id, color: color })));
    });
    function only(row, b) {
      [].forEach.call(row.children, function (x) {
        x.className = x === b ? 'on' : '';
      });
    }
    // Each icon shows in the chosen color.
    function recolor() {
      [].forEach.call(grid.children, function (b, i) {
        b.replaceChild(face({ icon: Object.keys(AVATARS)[i], color: color }), b.firstChild);
      });
    }
    colors.forEach(function (c, i) {
      var b = btn(c.color === color ? 'on' : '', '', function () {
        color = c.color;
        only(swatches, b);
        recolor();
      });
      b.style.background = c.color;
      b.disabled = c.taken;
      b.setAttribute('aria-label', c.taken ? T('Color {n}, taken', { n: i + 1 }) : T('Color {n}', { n: i + 1 }));
      put(swatches, b);
    });
    return {
      title: T('You'),
      buttons: [
        name,
        swatches,
        grid,
        btn('', T('Save'), function () {
          net.send({ t: 'profile', name: name.value, icon: chosen, color: color });
          closeModal();
        }),
      ],
      cancel: T('Cancel'),
      keep: true,
    };
  });
}
