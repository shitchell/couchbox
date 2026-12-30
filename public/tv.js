// The TV: draws whatever the server says is on screen (see games/screens.js).
var prev = '';
var prevDone = 0;
var prevChips = '';
var chipsHeight = 0; // when everything was last made to fit
var replay = null;
var shownView = null; // the view that #main shows
var lacks = false; // ...without its picture, as the script for that isn't here yet
var lastSec = null;

// Capitals and digits sit in the middle of their line in some fonts and sizes but not in others, and the TV has its own font.
// So measure how far off they are, and move everything with the class "mid" by that much.
var capHeights = {}; // font: of its size
var offCenter = {}; // font and size: how far to move, in px
function measureText(size) {
  var box = el('div', '', 'H'),
    foot = el('span'), // sits on the baseline
    cv,
    x,
    d,
    top = 0,
    font = look.font || '',
    baseline;
  box.style.cssText = 'position:absolute;top:0;visibility:hidden;line-height:1;font-size:' + size + 'px';
  foot.style.display = 'inline-block';
  put(document.body, put(box, foot));
  baseline = foot.getBoundingClientRect().bottom;
  if (!capHeights[font]) {
    cv = el('canvas');
    cv.width = cv.height = 200;
    x = cv.getContext('2d');
    x.font = 'bold 100px ' + getComputedStyle(box).fontFamily;
    x.fillText('H', 0, 100);
    d = x.getImageData(0, 0, 200, 100).data;
    while (top < 20000 && d[4 * top + 3] < 128) top++;
    capHeights[font] = 1 - Math.floor(top / 200) / 100;
  }
  document.body.removeChild(box);
  return size / 2 - (baseline - (capHeights[font] * size) / 2);
}
function centerText(parent) {
  [].forEach.call(parent.querySelectorAll('.mid'), function (e) {
    var size = parseFloat(getComputedStyle(e).fontSize),
      key = (look.font || '') + size;
    if (offCenter[key] === undefined) offCenter[key] = measureText(size);
    e.style.top = offCenter[key] + 'px';
  });
}

// A player's icon without the empty space around it. wide: as wide as every other icon, so names below each other line up.
var iconBoxes = {};
function bareIcon(p, wide) {
  var e = face(p, 'bare'),
    svg = e.firstChild,
    b = iconBoxes[p.icon],
    r,
    x,
    y;
  if (!b) {
    b = svg.cloneNode(true);
    [].forEach.call(b.querySelectorAll('[fill]'), function (hole) {
      hole.parentNode.removeChild(hole); // painted in the player's color, so not seen
    });
    put(document.body, b);
    r = b.getBBox();
    document.body.removeChild(b);
    // Turned shapes report too big a box, but nothing is drawn outside 0-24.
    x = Math.max(0, r.x);
    y = Math.max(0, r.y);
    b = iconBoxes[p.icon] = {
      x: x,
      y: y,
      width: Math.min(24, r.x + r.width) - x,
      height: Math.min(24, r.y + r.height) - y,
    };
  }
  svg.setAttribute('viewBox', [b.x, b.y, b.width, b.height].join(' '));
  svg.setAttribute('width', (b.width / 24) * 100 + '%');
  svg.setAttribute('height', (b.height / 24) * 100 + '%');
  if (!wide) {
    svg.setAttribute('width', '100%');
    e.style.width = (b.width / 24) * ICON + 'em';
  }
  return e;
}
var ICON = 1.2; // em, as in .bare

function nameText(p) {
  return put(el('span', 'mid'), document.createTextNode(p.name)); // el() would make a blank of ___
}

// Points, with their dice
function points(n) {
  return put(el('span', 'tag'), icon('dice'), el('b', 'mid', n));
}
function pill(cls, p) {
  var e = put(
    el('span', 'pill ' + cls),
    bareIcon(p),
    p.name ? nameText(p) : null,
    p.points != null ? points(p.points) : null
  );
  e.style.background = p.color;
  return e;
}

// How many bets there are now. The dice jump for each new one.
function showBets(n) {
  var b = $('bets'),
    before = +b.getAttribute('data-n') || 0;
  if (n === before && b.firstChild) return;
  b.setAttribute('data-n', n);
  b.style.display = n ? '' : 'none';
  put(clear(b), icon('dice'), el('b', '', n));
  if (n > before) {
    b.firstChild.className = 'icon jump';
    tone(660, 0.15);
  }
}

// How many letters' room a text needs: a Chinese character takes nearly three in our font, which has narrow ones.
function widthOf(text) {
  return String(text).replace(/[\u2e80-\u9fff\uff00-\uff60]/g, '---').length;
}
// Who's here: along the bottom, or next to the join card on the menu.
function chips(list, onMenu) {
  var c = clear($('chips')),
    n = 0;
  if (onMenu && $('players')) c = clear($('players'));
  (list || []).forEach(function (p) {
    if (p.done) n++;
    put(c, pill('chip' + (p.done ? ' done' : '') + (p.off ? ' off' : '') + (p.won ? ' won' : ''), p));
  });
  if (c.id === 'players') fitPlayers(c);
  else if (document.body.classList.contains('look-players-sides')) atSides(c);
  else fitRow(c);
  centerText(c);
  if (n > prevDone) tone(660, 0.15);
  prevDone = n;
}

// Left and right of the picture, half of them on each side: only icons and points, or done or not.
function atSides(c) {
  var all = [].slice.call(c.children),
    sides = [el('div', 'side-l'), el('div', 'side-r')];
  all.forEach(function (e, i) {
    put(sides[i < all.length / 2 ? 0 : 1], e);
  });
  put(c, sides[0], sides[1]);
}
// Along the bottom: more than two lines of them would take the room of what it's about. So they get smaller, as long as you can
// still read them from the couch.
function fitRow(c) {
  var size,
    i,
    two = innerWidth * 0.09;
  for (size = 1.9; size > 1.3 && c.clientHeight > two; size -= 0.1)
    for (i = 0; i < c.children.length; i++) c.children[i].style.fontSize = size + 'vw';
}
// The row's height is fixed, so many players get smaller names.
function fitPlayers(c) {
  var size = 2;
  do {
    c.style.fontSize = size + 'vw';
    size -= 0.1;
  } while (size > 0.7 && (c.scrollHeight > c.clientHeight || c.scrollWidth > c.clientWidth));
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

function fits() {
  var m = $('main'),
    box = m.getBoundingClientRect(),
    i,
    r;
  for (i = 0; i < m.children.length; i++) {
    if (m.children[i].className === 'bit') continue;
    r = m.children[i].getBoundingClientRect();
    if (r.top < box.top - 1 || r.bottom > box.bottom + 1) return false;
  }
  return true;
}
// Makes everything in #main smaller until it fits. Whether it does, at no less than this size.
function shrink(least) {
  var size = 1,
    ok;
  do {
    document.documentElement.style.fontSize = size + 'vw';
    ok = fits();
    size -= 0.04;
  } while (!ok && size > least - 0.01);
  return ok;
}
function fit() {
  if (board) fitMenu(board);
  else shrink(0.3);
  centerText($('main'));
}

window.addEventListener('resize', fit);

function place(v, m) {
  // map or photo on the left, words on the right
  var side = el('div', 'words'),
    cv,
    i;
  m.className = 'side place' + (v.rows && v.rows.length > 6 ? ' tight' : '');
  if (v.map) {
    cv = el('canvas', 'map');
    cv.width = cv.height = 900;
    fitPicture(put(m, cv));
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
    i.style.backgroundImage = 'url("' + v.photo + '")';
    fitPicture(put(m, i));
  }
  put(
    m,
    put(
      side,
      el('div', 'title' + (widthOf(v.title) > 26 ? ' long' : ''), v.title),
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
  if (p.dealer) {
    m.className += ' blackjack';
    b = el('div', 'board');
    p.dealer.cards.forEach(function (c) {
      put(b, playing(c));
    });
    for (i = p.dealer.cards.length; i < 2; i++) put(b, playing('', 'ghosted'));
    put(t, b);
    put(b, el('span', 'sum', p.dealer.sum));
  } else if (p.board) {
    b = el('div', 'board');
    for (i = 0; i < 5; i++) put(b, p.board[i] ? playing(p.board[i]) : playing('', 'ghosted'));
    put(t, b);
  }
  if (p.pot) put(t, el('div', 'pot', T('Pot {n}', { n: p.pot })));
  put(t, el('div', 'msg', p.msg));
  p.seats.forEach(function (q) {
    var e = el('div', 'seat' + (q.turn ? ' turn' : '') + (q.win ? ' win' : '') + (q.out ? ' gone' : '')),
      top = el('div', 'top'),
      said = el('div', 'said', q.said),
      h = el(
        'div',
        'hand' + (q.cards && q.cards.length > 4 ? ' long' : '') + (q.cards && q.cards.length > 6 ? ' longer' : '')
      );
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
    if (q.sum) h.insertBefore(el('span', 'sum', q.sum), h.firstChild);
    put(e, top, said, h);
    put(s, e);
  });
  put(m, put(t, s));
}

var spin = null;

// A heart, how many, and the faces of the first few who hearted it, overlapping. They sit in a notch cut out of the card's top
// left corner, above the game's icon and no wider than it, so they can't cover a title.
// count: show the number too (heartCount in config.json).
function fans(list, count) {
  var faces = el('span', 'fanfaces');
  list.slice(0, !count ? 5 : list.length > 9 ? 3 : 4).forEach(function (p) {
    put(faces, face(p));
  });
  return put(el('div', 'fans'), heart(true), count ? el('b', 'mid', list.length) : null, faces);
}

// The games on the TV's menu: {grid, cards: [{e, keep}]}, best first and "Surprise me" at the end. keep: must be visible.
var board = null;
var COLUMNS = 4; // as in .card
var SMALLEST = 0.8; // rem in vw. Below this, blurbs can't be read from a couch, so show fewer games instead.

// Puts this many full rows of games on the TV (0: all of them), and the tops of the next few fading out below.
function deal(b, rows) {
  var room = rows * COLUMNS,
    rest = [],
    peek,
    more;
  clear(b.grid);
  b.cards.forEach(function (c) {
    if (c.keep) room--;
  });
  if (rows && room < 0) return false;
  b.cards.forEach(function (c) {
    if (!rows || c.keep || room-- > 0) put(b.grid, c.e);
    else rest.push(c.e);
  });
  if (rest.length) {
    peek = el('div', 'peek');
    rest.slice(0, COLUMNS).forEach(function (e) {
      put(peek, e);
    });
    more = T('+{n} more on your phone', { n: rest.length });
    put(b.grid, put(peek, put(el('div', 'more'), el('span', '', more))));
  }
  return true;
}
function fitMenu(b) {
  var rows = Math.ceil(b.cards.length / COLUMNS),
    ok;
  deal(b, 0);
  ok = shrink(SMALLEST);
  while (!ok && --rows > 0) ok = deal(b, rows) && fits();
  if (!ok) {
    // Votes for more games than that: a small card is better than a vote nobody sees.
    rows = 0;
    while (!deal(b, ++rows));
  }
  if (rows < b.cards.length / COLUMNS) shrink(ok ? SMALLEST : 0.3);
  // Voters by name if there's room, or only their icons, as large as fit.
  [].forEach.call(b.grid.querySelectorAll('.votes'), function (e) {
    var size = 2.9; // rem: as tall as a name in its pill
    e.className = 'votes';
    if (holds(e)) return;
    e.className = 'votes crowd';
    do {
      e.style.fontSize = size + 'rem';
      size -= 0.1;
    } while (size > 0.9 && !holds(e));
  });
}
// Is everything in it inside it? scrollHeight is in whole pixels: too coarse for a small window.
function holds(e) {
  var box = e.getBoundingClientRect();
  return [].every.call(e.children, function (c) {
    var r = c.getBoundingClientRect();
    return r.right < box.right + 0.1 && r.bottom < box.bottom + 0.1;
  });
}

function menu(v, m) {
  var grid = el('div', 'tiles'),
    players = el('div'),
    els = {},
    ids = [],
    q,
    i = 0,
    w = v.result && v.result.id;
  m.className = 'menu';
  players.id = 'players';
  board = { grid: grid, cards: [] };
  v.menu.forEach(function (g) {
    var c = el('div', 'card' + (g.off ? ' off' : '')),
      about = put(el('div', 'about'), el('div', 'sub', g.sub)),
      vs = g.votes.length && !g.off ? el('div', 'votes') : null;
    c.style.background = g.color;
    els[g.id] = c;
    board.cards.push({ e: c, keep: g.votes.length || g.id === 'random' || g.id === w });
    if (!g.off && g.id !== 'random') ids.push(g.id);
    if (vs) {
      // In place of the blurb, which keeps its space: voting doesn't move anything.
      about.className += ' voted';
      g.votes.forEach(function (p) {
        put(vs, pill('v', p));
      });
    }
    put(
      c,
      g.fans && g.fans.length ? fans(g.fans, v.heartCount) : null,
      icon(g.id, g.icon),
      put(el('div', 'txt'), put(el('div', 'name', g.name), freshTag(g)), put(about, vs))
    );
  });
  if (v.qr) {
    q = el('img', 'scan');
    q.src = v.qr;
  }
  put(m, grid, put(el('div', 'bottom'), players, q));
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
    var on = ids.filter(function (k) {
      return els[k].parentNode === grid; // on the TV, and not fading out
    });
    i++;
    if (i > 14) {
      clearInterval(spin);
      light(w);
      tone(784, 0.4);
      return;
    }
    light(on[i % on.length]);
    tone(300 + i * 25, 0.06);
  }, 140);
}

function rowList(rows) {
  var a = el('div', rows.length > 7 ? 'tight' : ''),
    b;
  rows.forEach(function (r) {
    b = put(
      el('div', 'row'),
      put(el('span', 'who'), bareIcon(r, true), nameText(r)),
      r.wins
        ? el('i', 'mid', r.wins > 1 ? T('{n} wins', { n: r.wins }) : T('1 win'))
        : r.tag
          ? el('i', 'mid', r.tag)
          : null,
      r.points ? points(r.score) : el('b', 'mid', r.score)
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
  arena = board = null;
  shownView = v;
  lacks = !!v.arena && !painterOf(v);
  if (screenUp && screenUp !== screenOf(v) && screenUp.gone) screenUp.gone(); // also when a new version of it has come
  screenUp = screenOf(v);
  $('chips').style.display = v.menu || v.field || (screenUp && screenUp.wide) ? 'none' : ''; // the menu has its own place for them, and pictures need the room
  $('kicker').textContent = v.kicker || '';
  clear($('foot'));
  if (v.foot) put($('foot'), el('span', '', v.foot.url), el('b', '', v.foot.code));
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
  if (v.splash) {
    splash(v, m);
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
  if (lacks) {
    oneMoment(m);
    return;
  }
  if (v.arena) {
    openArena(v, m);
    return;
  }
  if (screenUp) {
    screenUp.show(v, m);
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
  t = v.title ? el('div', 'title' + (widthOf(v.title) > 45 || n > 4 ? ' long' : ''), v.title) : null;
  if (v.drawing) {
    cv = el('canvas');
    cv.width = cv.height = 800;
    put(
      m,
      put(el('div', 'half'), cv),
      put(el('div', 'half'), t, v.note ? el('div', 'note', v.note) : null, n ? options(v) : null)
    );
    fitPicture(m);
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
  if (v.demo) put(m, showDemo(v.demo));
  if (v.legend) put(m, legend(v.legend));
  if (v.big) showBig(m, v.big);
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
  // Nothing at all: a pack's screen, and its script isn't here yet
  if (!m.firstChild && !scriptsReady()) {
    lacks = true;
    oneMoment(m);
  }
}

// peek: we're on top of a phone's page (play-tv.js), so quiet and only looking. It has the phone's localStorage, where the room is the
// one that a real TV in this browser had, so that's left alone, and the address keeps the code for a reload.
// This TV's room, so a refresh returns to it. /tv?c=CODE shows an existing room; /tv?new starts another.
function openTv(send) {
  var code = /[?&]c=([A-Za-z]{4})/.exec(location.search),
    fresh = /[?&]new\b/.test(location.search);
  if (peek) return send({ t: 'tv', code: code && code[1], peek: true });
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
// Tells the server when something was really on the screen, for games where being quick counts (games/quick.js): a TV can take long to
// draw. Faces are only drawn once they've loaded. Then the next frame is being made, so when the one after that begins,
// it's there. mark: which something, once.
var marked = null;
function sayShown(mark) {
  if (peek || !mark || mark === marked) return (marked = mark);
  marked = mark;
  var tries = 0;
  requestAnimationFrame(function wait() {
    if (tries++ < 60 && !facesLoaded()) return requestAnimationFrame(wait);
    requestAnimationFrame(function () {
      var at = net.clock();
      if (!net.send({ t: 'shown', k: mark, at: at === null ? undefined : Math.round(at) })) marked = null; // again with the next view
    });
  });
}
// Instead of a game's picture. It's tried again and again; if it takes long, something is wrong with the server.
function oneMoment(m) {
  put(m, el('div', 'note later', T('One moment…')));
  put(m, el('div', 'note later much', T('Still nothing? Restart the Couchbox server')));
}
// A game's scripts have come, or a new version of them (common.js): for what needs them now. The rules don't, so they stay as they are.
function scriptsHere() {
  if (!lacks && !arena && screenOf(shownView) === screenUp) return;
  kept = arena;
  draw(shownView);
  kept = null;
  fit();
}
function relabel() {
  prev = '';
  kept = arena;
  $('quiet').textContent = T('Sound is off: click, or press OK');
  $('over').textContent = T('Reconnecting…');
  showFull();
  showTime();
}
var net = connect(openTv, function (msg) {
  if (msg.t === 'room') {
    if (!peek) store('tv', msg.code);
    openShots(msg.code);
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
  if (msg.t === 'silly') {
    prank(msg);
    return;
  }
  if (msg.t === 'f') {
    if (!screenUp) frame(msg.f);
    else if (screenUp.frame) screenUp.frame(msg.f);
    return;
  }
  if (msg.t !== 'view') return;
  var v = msg.v,
    c = v.chips,
    chipsKey = JSON.stringify(c),
    sheet = v.sheet, // changes with every stroke, and is drawn onto what's there (tv-battle.js)
    key,
    mark,
    again = false;
  delete v.chips;
  showBets(v.bets || 0);
  delete v.bets;
  delete v.sheet;
  watchShots(v.snap, v.tame);
  delete v.snap;
  delete v.tame;
  bring(v.scripts);
  delete v.scripts;
  mark = v.mark;
  delete v.mark;
  key = JSON.stringify(v);
  // Chips change constantly; redraw the rest only when it really changed so animations don't restart.
  if (key !== prev) {
    prev = key;
    prevDone = 99;
    $('chips').className = v.reveal ? 'reveal' : ''; // who bet what waits for the answer
    showLook(v);
    chips(c, v.menu);
    draw(v);
    kept = null;
    again = true;
    if (v.reveal || v.party) {
      tone(523, 0.3, 1.9);
      tone(659, 0.3, 2.05);
      tone(784, 0.5, 2.2);
    } else if (v.big && v.big.sound) sound(v.big.sound);
    else tone(440, 0.12);
  }
  if (sheet && arena && arena.battle) battleTv(arena, sheet);
  if (again || chipsKey !== prevChips) chips(c, v.menu);
  prevChips = chipsKey;
  // Somebody new can start another row: then there's less room for the rest.
  if (!again && $('chips').offsetHeight !== chipsHeight) {
    fitPicture($('main'));
    again = true;
  }
  if (again) fit();
  chipsHeight = $('chips').offsetHeight;
  sayShown(mark);
});

function showTime() {
  var s = net.left(),
    t = $('timer');
  showClock(s, T('PAUSED'));
  if (s !== null) {
    // Not while it fades out: it would change its looks on the way.
    t.classList.toggle('paused', s === 'II');
    t.classList.toggle('low', s <= 10);
  }
  if (s !== lastSec && s > 0 && s <= 5) tone(880, 0.08);
  lastSec = s;
}
setInterval(showTime, 200);
// Handwriting (tv-look.css) is there from the start, or its first screen would be measured in other letters.
if (document.fonts)
  document.fonts.load('bold 20px "Couchbox Hand"').then(function () {
    offCenter = {};
    capHeights = {};
    fit();
  });
