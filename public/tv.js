// The TV: draws whatever the server says is on screen (see games/screens.js).
var prev = '';
var prevDone = 0;
var replay = null;
var lastSec = null;

function pill(cls, p) {
  var e = put(el('span', cls), face(p), document.createTextNode(p.name));
  e.style.background = p.color;
  return e;
}

function chips(list) {
  var c = clear($('chips')),
    n = 0;
  (list || []).forEach(function (p) {
    if (p.done) n++;
    put(c, pill('chip' + (p.done ? ' done' : '') + (p.off ? ' off' : ''), p));
  });
  if (n > prevDone) tone(660, 0.15);
  prevDone = n;
}

function options(v) {
  var box = el('div', 'opts');
  v.options.forEach(function (o) {
    var e = el('div', 'opt' + (o.truth ? ' truth' : ''), o.text);
    if (o.by) put(e, el('span', 'by', o.by));
    if (o.voters && o.voters.length) {
      var vs = el('div');
      o.voters.forEach(function (p) {
        put(vs, pill('v', p));
      });
      put(e, vs);
    }
    put(box, e);
  });
  return box;
}

function fit() {
  var m = $('main'),
    size = 1,
    i,
    box,
    r,
    ok;
  do {
    document.documentElement.style.fontSize = size + 'vw';
    box = m.getBoundingClientRect();
    ok = true;
    for (i = 0; i < m.children.length; i++) {
      if (m.children[i].className === 'bit') continue;
      r = m.children[i].getBoundingClientRect();
      if (r.top < box.top - 1 || r.bottom > box.bottom + 1) ok = false;
    }
    size -= 0.04;
  } while (!ok && size > 0.3);
}

window.addEventListener('resize', fit);

function place(v, m) {
  // map or photo on the left, words on the right
  var box = m.clientHeight,
    side = el('div', 'words'),
    cv,
    i;
  m.className = 'side place' + (v.rows && v.rows.length > 6 ? ' tight' : '');
  if (v.map) {
    cv = el('canvas', 'map');
    cv.width = cv.height = 900;
    cv.style.width = cv.style.height = box + 'px';
    put(m, cv);
    getMap(v.map.id, cv, function (map) {
      var x = cv.getContext('2d'),
        s = 0.045,
        u = 1.6,
        t = v.map;
      paintMap(x, map, 900, 900, s, 450, 450, u, t.bare);
      if (t.lines) {
        x.setTransform(s, 0, 0, s, 450, 450);
        x.lineWidth = 9 / s;
        x.strokeStyle = '#e6007a';
        x.stroke(trace(t.lines));
        x.setTransform(1, 0, 0, 1, 0, 0);
      }
      (t.pts || []).forEach(function (p) {
        x.beginPath();
        x.arc(p[0] * s + 450, p[1] * s + 450, 13, 0, 7);
        x.fillStyle = '#e6007a';
        x.fill();
        x.lineWidth = 4;
        x.strokeStyle = '#fff';
        x.stroke();
      });
      (t.pins || []).forEach(function (p) {
        x.beginPath();
        x.moveTo(p.at[0] * s + 450, p.at[1] * s + 450);
        x.lineTo(p.to[0] * s + 450, p.to[1] * s + 450);
        x.lineWidth = 3;
        x.strokeStyle = p.color;
        x.stroke();
      });
      (t.pins || [])
        .slice()
        .reverse()
        .forEach(function (p) {
          paintPin(x, p.at[0] * s + 450, p.at[1] * s + 450, u, p);
        });
      x.font = '15px sans-serif';
      x.textAlign = 'right';
      x.fillStyle = '#555';
      x.fillText(T('\u00a9 OpenStreetMap contributors'), 890, 890);
    });
  } else {
    i = el('div', 'photo');
    i.style.height = box + 'px';
    i.style.backgroundImage = 'url("' + v.photo + '")';
    put(m, i);
  }
  put(
    m,
    put(
      side,
      el('div', 'title' + (v.title.length > 26 ? ' long' : ''), v.title),
      v.note ? el('div', 'note', v.note) : null
    )
  );
  if (v.rows) put(side, rowList(v.rows));
}

function table(p, m) {
  var t = el('div', 'table'),
    b,
    s = el('div', 'seats'),
    i;
  m.className = p.seats.length > 8 ? 'many' : '';
  if (p.board) {
    b = el('div', 'board');
    for (i = 0; i < 5; i++) put(b, p.board[i] ? playing(p.board[i]) : playing('', 'ghosted'));
    put(t, b);
  }
  put(t, el('div', 'pot', T('Pot {n}', { n: p.pot })), el('div', 'msg', p.msg));
  p.seats.forEach(function (q) {
    var e = el('div', 'seat' + (q.turn ? ' turn' : '') + (q.win ? ' win' : '') + (q.out ? ' gone' : '')),
      top = el('div', 'top'),
      said = el('div', 'said', q.said),
      h = el('div', 'hand');
    e.style.background = q.color;
    top.appendChild(
      put(
        put(el('span'), face(q), document.createTextNode(q.name)),
        q.dealer ? el('span', 'btnd', T('D##the dealer')) : null
      )
    );
    put(top, el('b', '', q.stack));
    if (q.bet) said.insertBefore(el('span', 'bet', q.bet), said.firstChild);
    if (q.cards)
      q.cards.forEach(function (c) {
        put(h, playing(c));
      });
    else for (i = 0; i < q.back; i++) put(h, playing(''));
    put(e, top, said, h);
    put(s, e);
  });
  put(m, put(t, s));
}

var spin = null;

// A heart, how many, and the faces of whoever hearted it, overlapping.
var MAX_FANS = 5;
function fans(list) {
  var faces = el('span', 'fanfaces');
  list.slice(0, MAX_FANS).forEach(function (p) {
    put(faces, face(p));
  });
  return put(el('div', 'fans'), faces, heart(true), el('b', '', list.length));
}
function menu(v, m) {
  var grid = el('div', 'tiles'),
    side = el('div', 'joinbox'),
    els = {},
    ids = [],
    q,
    i = 0,
    w = v.result && v.result.id;
  m.className = 'side';
  v.menu.forEach(function (g) {
    var c = el('div', 'card' + (g.off ? ' off' : '')),
      t = el('div', 'txt'),
      vs = g.votes.length ? el('div', 'votes') : null;
    c.style.background = g.color;
    els[g.id] = c;
    if (!g.off && g.id !== 'random') ids.push(g.id);
    g.votes.forEach(function (p) {
      put(vs, pill('v', p));
    });
    put(
      c,
      icon(g.id),
      put(t, el('div', 'name', g.name), el('div', 'sub', g.off ? T('Needs {n} players', { n: g.min }) : g.sub), vs)
    );
    if (g.fans && g.fans.length) put(c, fans(g.fans));
    put(grid, c);
  });
  put(side, el('div', 'jt', T('Join in')));
  if (v.qr) {
    q = el('img');
    q.src = v.qr;
    put(side, q);
  }
  put(
    side,
    el('div', 'ju', v.url),
    el('div', 'jc', v.code),
    el('div', 'jt', v.result ? '' : v.voting ? T('Last votes!') : T('Vote on your phone'))
  );
  put(m, grid, side);
  function light(id) {
    ids.concat(['random', w]).forEach(function (k) {
      if (els[k]) els[k].className = 'card ' + (k === id ? 'lit' : 'dim');
    });
    v.menu.forEach(function (g) {
      if (g.off) els[g.id].className = 'card dim';
    });
  }
  if (!w) return;
  if (!v.result.random) {
    light(w);
    return;
  }
  spin = setInterval(function () {
    i++;
    if (i > 14) {
      clearInterval(spin);
      light(w);
      tone(784, 0.4);
      return;
    }
    light(ids[i % ids.length]);
    tone(300 + i * 25, 0.06);
  }, 140);
}

function rowList(rows) {
  var a = el('div', rows.length > 7 ? 'tight' : ''),
    b;
  rows.forEach(function (r) {
    b = put(
      el('div', 'row'),
      put(el('span'), face(r), document.createTextNode(r.name)),
      r.wins ? el('i', '', r.wins > 1 ? T('{n} wins', { n: r.wins }) : T('1 win')) : r.tag ? el('i', '', r.tag) : null,
      el('b', '', r.score)
    );
    b.style.background = r.color;
    put(a, b);
  });
  return a;
}

function draw(v) {
  var m = clear($('main')),
    n = v.options ? v.options.length : 0,
    t,
    a,
    b,
    cv,
    k = 0,
    i;
  clearInterval(replay);
  clearInterval(spin);
  arena = null;
  $('kicker').textContent = v.kicker || '';
  $('foot').textContent = v.foot || '';
  m.className =
    (v.reveal ? 'reveal ' : '') + (v.drawing || v.lobby ? 'side ' : '') + (n > 6 ? 'many' : n === 2 ? 'duo' : '');
  if (v.choose) {
    chooseRoom(v.choose, m);
    return;
  }
  if (v.menu) {
    menu(v, m);
    return;
  }
  if (v.poker) {
    table(v.poker, m);
    return;
  }
  if (v.map || v.photo) {
    place(v, m);
    return;
  }
  if (v.arena) {
    openArena(v, m);
    return;
  }
  if (v.lobby) {
    a = put(
      el('div', 'half'),
      el('div', 'logo', 'Couchbox'),
      el('div', 'join', T('Scan, or go to')),
      el('div', 'url', v.url),
      el('div', 'join', T('and enter')),
      el('div', 'code', v.code),
      el('div', 'note', v.note)
    );
    b = el('div', 'half');
    if (v.qr) {
      i = el('img', 'qr');
      i.src = v.qr;
      put(b, i);
    }
    put(m, a, b);
    return;
  }
  t = v.title ? el('div', 'title' + (v.title.length > 45 || n > 4 ? ' long' : ''), v.title) : null;
  if (v.drawing) {
    cv = el('canvas');
    cv.width = cv.height = 800;
    put(
      m,
      put(el('div', 'half'), cv),
      put(el('div', 'half'), t, v.note ? el('div', 'note', v.note) : null, n ? options(v) : null)
    );
    k = Math.min(cv.clientWidth, m.clientHeight); // never taller than the space there is
    cv.style.width = cv.style.height = k + 'px';
    if (n) strokes(cv, v.drawing);
    else {
      strokes(cv, v.drawing, 0);
      k =
        v.drawing.reduce(function (s, d) {
          return s + d.p.length / 2;
        }, 0) / 80;
      i = 0;
      replay = setInterval(function () {
        i += k;
        if (!strokes(cv, v.drawing, i)) clearInterval(replay);
      }, 50);
    }
    return;
  }
  put(m, t);
  (v.lines || []).forEach(function (l) {
    put(m, el('div', 'line', l));
  });
  if (n) put(m, options(v));
  if (v.note) put(m, el('div', 'note', v.note));
  if (v.rows) put(m, rowList(v.rows));
  if (v.party)
    for (i = 0; i < 40; i++) {
      b = el('div', 'bit');
      b.style.left = Math.random() * 100 + 'vw';
      b.style.background = INK[1 + (i % 5)];
      b.style.animationDelay = Math.random() * 5 + 's';
      put(m, b);
    }
}

// This TV's room, so a refresh returns to it. /tv?c=CODE shows an existing room; /tv?new starts another.
function openTv(send) {
  var code = /[?&]c=([A-Za-z]{4})/.exec(location.search),
    fresh = /[?&]new\b/.test(location.search);
  if (fresh) store('tv', null);
  send({ t: 'tv', code: code ? code[1] : store('tv') || undefined, fresh: fresh || undefined });
  if (code || fresh) history.replaceState(null, '', '/tv');
}
// More than one possibility: let whoever has the remote decide.
function chooseRoom(rooms, m) {
  function pick(label, sub, cls, message) {
    var b = el('button', 'pickroom ' + cls, label);
    put(b, el('small', '', sub));
    b.onclick = function () {
      net.send(message);
    };
    return b;
  }
  put(m, el('div', 'title', T('Which game is this?')));
  rooms.forEach(function (r) {
    put(
      m,
      pick(
        T('Show {code}', { code: r.code }),
        r.players
          ? r.players === 1
            ? T('1 player there now')
            : T('{n} players there now', { n: r.players })
          : T('nobody there now'),
        '',
        {
          t: 'tv',
          code: r.code,
        }
      )
    );
  });
  put(m, pick(T('Start a new game'), T('with its own code'), 'new', { t: 'tv', fresh: true }));
  m.querySelector('button').focus(); // so a remote's arrows and OK button work
}
function relabel() {
  prev = '';
  kept = arena;
  $('quiet').textContent = T('Sound is off: click, or press OK');
  $('over').textContent = T('Reconnecting…');
  showTime();
}
var net = connect(openTv, function (msg) {
  if (msg.t === 'room') {
    store('tv', msg.code);
    return;
  }
  if (msg.t === 'err') {
    $('kicker').textContent = msg.m;
    return;
  }
  if (msg.t === 'say') {
    var b = el('div', 'say', msg.m);
    b.style.background = msg.color;
    put($('fx'), b);
    setTimeout(function () {
      $('fx').removeChild(b);
    }, 3200);
    tone(330, 0.12);
    tone(247, 0.25, 0.12);
    return;
  }
  if (msg.t === 'horn') {
    honk(msg);
    return;
  }
  if (msg.t === 'f') {
    frame(msg.f);
    return;
  }
  if (msg.t !== 'view') return;
  var v = msg.v,
    c = v.chips,
    key,
    again = false;
  delete v.chips;
  key = JSON.stringify(v);
  // Chips change constantly; redraw the rest only when it really changed so animations don't restart.
  if (key !== prev) {
    prev = key;
    prevDone = 99;
    chips(c);
    draw(v);
    kept = null;
    again = true;
    if (v.reveal || v.party) {
      tone(523, 0.3, 1.9);
      tone(659, 0.3, 2.05);
      tone(784, 0.5, 2.2);
    } else tone(440, 0.12);
  }
  chips(c);
  if (again) fit();
});

function showTime() {
  var s = net.left(),
    t = $('timer');
  t.textContent = s === null ? '' : s === 'II' ? T('PAUSED') : s;
  t.className = s !== null && s <= 10 ? 'low' : '';
  if (s !== lastSec && s > 0 && s <= 5) tone(880, 0.08);
  lastSec = s;
}
setInterval(showTime, 200);
