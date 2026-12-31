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
    if (o.who) e.insertBefore(face(o.who), e.firstChild); // the answer is somebody here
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
    if (m.children[i].className === 'bit' || !m.children[i].offsetHeight) continue;
    r = m.children[i].getBoundingClientRect();
    if (r.top < box.top - 1 || r.bottom > box.bottom + 1) return false;
  }
  return true;
}
// Makes everything in #main smaller until it fits. Whether it does, at no less than this size. from: the largest to try
function shrink(least, from) {
  var size = from || 1,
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

// The games on the TV's menu: {grid, pager, cards: [{id, e, must, fans}], random: the card of "Surprise me", at the end}, best first.
// must: it has votes, or has won, so it has to be visible.
var board = null;
var COLUMNS = 4; // as in .card
var SMALLEST = 0.8; // rem in vw. Below this, blurbs can't be read from a couch, so there are pages instead.
var PAGE_TIME = 9000; // ms
var VOTE_TIME = 20000; // after a vote it's about what's there, for as long as the countdown (WAIT in games/menu.js)
// What the menu shows of too many games. It turns its page by itself: only cards that change are swapped, and the others keep their place.
//   slots  the games that are there, by id         had   those that this round has shown before
//   page   this one's number, from 0               due   when to turn
//   rows, size, key   what fitted, and for what: letters don't get larger and smaller with each page
var pages = null;

function indexOfId(list, id) {
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
  return -1;
}
// The ones that stay on every page: {id: true}. Those with votes, and as many with hearts as leave half of the places for others.
function keepers(b) {
  var keep = {},
    left = Math.floor(pages.slots.length / 2);
  b.cards.forEach(function (c) {
    if (c.must) {
      keep[c.id] = true;
      left--;
    }
  });
  b.cards
    .map(function (c, i) {
      return { id: c.id, fans: c.must ? 0 : c.fans, i: i };
    })
    .filter(function (c) {
      return c.fans;
    })
    .sort(function (a, z) {
      return z.fans - a.fans || a.i - z.i;
    })
    .slice(0, Math.max(0, left))
    .forEach(function (c) {
      keep[c.id] = true;
    });
  return keep;
}
// What this round of pages hasn't shown yet
function unseen(b, keep) {
  return b.cards
    .filter(function (c) {
      return !keep[c.id] && !pages.had[c.id] && pages.slots.indexOf(c.id) < 0;
    })
    .map(function (c) {
      return c.id;
    });
}
function showDots(b) {
  var keep = keepers(b),
    free = pages.slots.filter(function (id) {
      return !keep[id];
    }).length,
    n = pages.page + 1 + (free ? Math.ceil(unseen(b, keep).length / free) : 0),
    dots = b.dots && clear(b.dots),
    i;
  if (dots && n > 1) for (i = 0; i < n; i++) put(dots, el('i', i === pages.page ? 'now' : ''));
}
// Puts this many full rows of games on the TV. False: there are more with votes than that.
function deal(b, rows) {
  var n = Math.min(rows * COLUMNS - 1, b.cards.length),
    slots,
    ok = true,
    i;
  // What was there stays there, unless they all fit: then it's the usual order.
  slots = n === b.cards.length ? [] : pages.slots;
  slots = slots
    .filter(function (id) {
      return indexOfId(b.cards, id) >= 0;
    })
    .slice(0, n);
  b.cards.forEach(function (c) {
    if (slots.length < n && slots.indexOf(c.id) < 0) slots.push(c.id);
  });
  b.cards.forEach(function (c) {
    if (!c.must || slots.indexOf(c.id) >= 0) return;
    for (i = n - 1; i >= 0 && b.cards[indexOfId(b.cards, slots[i])].must; i--);
    if (i < 0) ok = false;
    else slots[i] = c.id;
  });
  pages.slots = slots;
  clear(b.grid);
  slots.forEach(function (id) {
    put(b.grid, b.cards[indexOfId(b.cards, id)].e);
  });
  put(b.grid, b.random);
  b.pager.style.display = n < b.cards.length || b.hidden ? '' : 'none';
  return ok;
}
function fitMenu(b) {
  var key = [innerWidth, innerHeight, b.cards.length].join(),
    all = Math.ceil((b.cards.length + 1) / COLUMNS),
    p = pages,
    held,
    rows,
    ok;
  if (p.key !== key) {
    p.key = key;
    p.rows = all;
    p.size = 1;
    p.slots = [];
    p.had = {};
    p.page = 0;
  }
  held = deal(b, p.rows);
  ok = shrink(SMALLEST, p.size);
  if (!ok && p.rows > 1) {
    while (!ok && p.rows > 1) {
      held = deal(b, --p.rows);
      ok = fits();
    }
    if (ok) shrink(SMALLEST);
  }
  if (ok) p.size = parseFloat(document.documentElement.style.fontSize);
  // Votes for more games than that: a small card is better than a vote nobody sees.
  for (rows = p.rows; !held;) held = deal(b, ++rows);
  if (!ok || rows > p.rows) shrink(0.3);
  showDots(b);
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
// The next page. Every game has its turn, and then it starts again with the best.
function turnPage() {
  var b = board,
    p = pages,
    keep = keepers(b),
    first,
    next,
    free;
  p.slots.forEach(function (id) {
    p.had[id] = 1;
  });
  next = unseen(b, keep);
  if (next.length) p.page++;
  else {
    p.page = 0;
    p.had = {};
    next = b.cards
      .map(function (c) {
        return c.id;
      })
      .filter(function (id) {
        return !keep[id];
      });
  }
  first = Object.keys(keep).filter(function (id) {
    return p.slots.indexOf(id) < 0; // it got its heart while it wasn't there
  });
  free = p.slots.filter(function (id) {
    return !keep[id];
  }).length;
  next = first.concat(next).slice(0, free);
  // One that comes and is there already doesn't move. With fewer than there's room for, the rest just stay.
  free = [];
  p.slots.forEach(function (id, i) {
    if (!keep[id] && next.indexOf(id) < 0) free.push(i);
  });
  next.forEach(function (id) {
    if (p.slots.indexOf(id) >= 0) return;
    var i = free.shift(),
      e = b.cards[indexOfId(b.cards, id)].e;
    e.className += ' turned';
    b.grid.replaceChild(e, b.cards[indexOfId(b.cards, p.slots[i])].e);
    p.slots[i] = id;
  });
  if (!fits()) fitMenu(b);
  else showDots(b);
  centerText(b.grid);
  p.due = Date.now() + PAGE_TIME;
  waitToTurn();
}
function waitToTurn() {
  clearTimeout(pages.timer);
  pages.timer = setTimeout(
    function () {
      if (board && pages.slots.length < board.cards.length) turnPage();
      else {
        pages.due = Date.now() + PAGE_TIME;
        waitToTurn();
      }
    },
    Math.max(0, pages.due - Date.now())
  );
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
    votes = '',
    w = v.result && v.result.id;
  m.className = 'menu';
  players.id = 'players';
  board = { grid: grid, cards: [], hidden: v.hidden, pager: el('div', 'pager'), dots: el('span', 'dots') };
  put(board.pager, board.dots, v.hidden ? el('span', 'hidden', v.hidden) : null);
  v.menu.forEach(function (g) {
    var c = el('div', 'card' + (g.off ? ' off' : '')),
      about = put(el('div', 'about'), el('div', 'sub', g.sub)),
      vs = g.votes.length && !g.off ? el('div', 'votes') : null;
    c.style.background = g.color;
    els[g.id] = c;
    if (g.id === 'random') board.random = c;
    else board.cards.push({ id: g.id, e: c, must: g.votes.length > 0 || g.id === w, fans: g.fans ? g.fans.length : 0 });
    votes += g.votes.length + ' ';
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
  put(m, grid, board.pager, put(el('div', 'bottom'), players, q));
  if (!pages) pages = { slots: [], had: {}, page: 0, due: Date.now() + PAGE_TIME };
  if (pages.votes !== votes && /[1-9]/.test(votes)) pages.due = Date.now() + VOTE_TIME;
  pages.votes = votes;
  if (w) clearTimeout(pages.timer);
  else waitToTurn();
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
  if (pages && !v.menu) {
    clearTimeout(pages.timer);
    pages = null;
  }
  arena = board = null;
  shownView = v;
  lacks = !!v.arena && !painterOf(v);
  if (screenUp && screenUp !== screenOf(v) && screenUp.gone) screenUp.gone(); // also when a new version of it has come
  screenUp = screenOf(v);
  $('chips').style.display = v.menu || v.field || (screenUp && screenUp.wide) ? 'none' : ''; // the menu has its own place for them, and pictures need the room
  $('kicker').textContent = v.kicker || '';
  clear($('foot'));
  if (v.foot) put($('foot'), el('span', '', v.foot.url), el('b', '', v.foot.code));
  // Between games, for who comes later: a small code in the corner. The start and the menu have their large one.
  i = !!(v.foot && v.qr && !v.menu);
  document.documentElement.classList[i ? 'add' : 'remove']('corner');
  if (i) {
    a = el('img', 'scan-small');
    a.src = v.qr;
    put($('foot'), a);
  }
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
  // Nothing at all: a pack's screen, and its scripts aren't here yet, or the server doesn't know of any (updated.js)
  if (!m.firstChild) {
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
