// The phone: draws whatever the server says this player should see (see games/screens.js) and sends back taps.
var shown = '';
var pad = null;
var toastT;

function toast(m, kind) {
  $('toast').className = kind || '';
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

function sabotageModal(itemId) {
  return function (v) {
    var item = (v.shop || []).filter(function (x) {
      return x.id === itemId;
    })[0];
    if (!item) return null;
    return {
      title: item.label,
      note: item.ask,
      buttons: item.who.map(function (w) {
        var b = btn('', w.name, function () {
          closeModal();
          net.send({ t: 'buy', item: itemId, who: w.id });
        });
        b.style.background = w.color;
        b.style.color = '#fff';
        return b;
      }),
    };
  };
}

// What a button from the server or in the menu does: open something here, or send its message.
function follow(b) {
  if (b.open === 'profile') openProfile();
  else if (b.open === 'from') openFrom();
  else if (b.open === 'packs' || b.open === 'tonight') openSection(b.open);
  else net.send(b.send);
}
// "Are you sure?", as the latest view asks it. It closes when that button is gone or no longer asks.
function confirmFirst(b) {
  var same = JSON.stringify(b.send);
  confirmModal(
    function (v) {
      var now = (v.ctl || []).concat(v.you ? v.you.sit : []).filter(function (x) {
        return x.confirm && JSON.stringify(x.send) === same;
      })[0];
      return now && now.confirm;
    },
    function () {
      follow(b);
    }
  );
}

var lastTitle = '';

// Hearts are updated in place, apart from the rest of the page, so the little pop isn't cut short by a redraw.
var favs = [];
function heartButton(g) {
  var b = el('button', 'fav');
  b.type = 'button';
  b.setAttribute('data-game', g.id);
  b.setAttribute('aria-label', T('Favorite {game}', { game: g.name }));
  put(b, heart(false));
  b.onclick = function () {
    var on = favs.indexOf(g.id) < 0;
    net.send({ t: 'fav', game: g.id, on: on });
    showHearts(
      favs
        .filter(function (id) {
          return id !== g.id;
        })
        .concat(on ? g.id : [])
    );
    b.className = on ? 'fav full pop' : 'fav';
  };
  return paintHeart(b);
}
function paintHeart(b) {
  var on = favs.indexOf(b.getAttribute('data-game')) >= 0;
  b.firstChild.className = 'heart' + (on ? ' full' : '');
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  return b;
}
function showHearts(list) {
  favs = list;
  [].forEach.call(document.querySelectorAll('.fav'), paintHeart);
}
var me = {};
var colors = []; // [{color, taken}]
// What draw() shows outside the main area, or keeps up to date in place. Anything else redraws the main area when it changes, so
// a new control can't be forgotten. If one is there that changes all the time and is drawn elsewhere, add it: a redraw takes the
// joystick from under a thumb and closes the keyboard (test/redraw.js).
var APART = [
  'scripts',
  'sheet',
  'press',
  'me',
  'you',
  'score',
  'colors',
  'ctl',
  'settings',
  'shop',
  'favs',
  'horn',
  'bet',
  'near',
  'buzz',
];
function mainPart(v) {
  return JSON.stringify(
    Object.keys(v)
      .filter(function (k) {
        return v[k] != null && APART.indexOf(k) < 0;
      })
      .sort() // the server doesn't always send them in the same order
      .map(function (k) {
        return [k, v[k]];
      })
  );
}
// Skip ahead: a double tap skips once. What the second tap would skip has only just come, so nobody has seen that yet. (Each button says
// what it skips, so one that's still on its way when that ends does nothing.)
var UNSEEN = 350, // ms
  DOUBLE = 700, // ms after the first tap
  skips = { of: null, since: 0, tapped: 0 };
function isDouble(b) {
  if (!b.send || (b.send.t !== 'skip' && b.send.t !== 'go')) return false; // go: the menu's
  var now = Date.now(),
    yes = b.send.of && now - skips.since < UNSEEN && now - skips.tapped < DOUBLE;
  skips.tapped = now;
  return !!yes;
}
// The controls on a page (CONTROLS in play-forms.js), from top to bottom. One that isn't in here comes after these, or before if it says first.
var ORDER = 'picks more cards stick sling swipe tap silly paper input draw options buttons'.split(' ');
function controlsIn(v) {
  // Those are from packs. They wait until all of the pack's scripts are here, as they may need each other.
  function others(first) {
    if (!scriptsReady()) return [];
    return Object.keys(CONTROLS).filter(function (k) {
      return ORDER.indexOf(k) < 0 && !!CONTROLS[k].first === first;
    });
  }
  return others(true)
    .concat(ORDER, others(false))
    .filter(function (k) {
      return v[k] && CONTROLS[k];
    });
}
CONTROLS.more = {
  form: function (m, list) {
    list.forEach(function (o) {
      put(
        m,
        btn(
          'ghost other more',
          o.label,
          function () {
            follow(o);
          },
          o.sub
        )
      );
    });
  },
  asks: never,
};
// The menu's games
CONTROLS.cards = {
  form: function (m, list) {
    var c = el('div', 'cards');
    list.forEach(function (g) {
      var b = btn('gcard' + (g.on ? ' on' : ''), '', function () {
        net.send({ t: 'vote', game: g.id });
      });
      b.style.background = g.color;
      b.disabled = g.off;
      b = put(
        el('div', 'gcell'),
        put(b, icon(g.id, g.icon), put(el('b', '', g.name), freshTag(g)), el('small', '', g.sub))
      );
      if (g.section) {
        put(m, c, el('h2', 'gsection', g.section));
        c = el('div', 'cards');
      }
      put(c, g.id === 'random' ? b : put(b, heartButton(g)));
    });
    put(m, c);
  },
  asks: never,
};
// A picture for a button or above them: {picture: its name in pictures*.js}, or {svg: what goes in a 100 x 100 svg}. null if it has neither.
function pictureOf(o) {
  var e;
  if (o.svg) {
    e = el('span', 'pic');
    e.innerHTML = '<svg viewBox="0 0 100 100" width="100%" height="100%">' + o.svg + '</svg>';
    return e;
  }
  if (!o.picture || !PICTURES[o.picture]) return null;
  e = el('canvas', 'pic');
  e.width = e.height = 300;
  paintPicture(e.getContext('2d'), o.picture, 150, 150, 245); // some stick out a little
  return e;
}
// What came of pressing an option, on the button itself, in place of its label: o.flash: {n: another number for each press, text, good}.
// The page is drawn again for all kinds of reasons, so each only moves, pops and hums once.
var flashed = '';
function flashOn(b, f) {
  var id = gameUid + '|' + f.n;
  b.className += f.good ? ' yes' : ' no';
  if (id === flashed) return;
  flashed = id;
  b.className += ' now';
  if (f.good) pop();
  hum(f.good ? [30, 40, 60] : 25);
}
// With a picture on any of them they're large, two beside each other, and fill what's left of the screen: also for who can't read.
CONTROLS.options = {
  form: function (m, list) {
    var pics = null;
    if (
      list.some(function (o) {
        return o.picture || o.svg;
      })
    )
      put(m, (pics = el('div', 'pics')));
    list.forEach(function (o) {
      var b = btn('opt', o.flash ? o.flash.text : o.label, function () {
          act({ pick: o.pick, q: o.q });
        }),
        pic = pictureOf(o);
      if (pic) b.insertBefore(pic, b.firstChild);
      if (o.who) b.insertBefore(face(o.who), b.firstChild); // the answer is somebody here
      b.disabled = !!o.mine;
      if (o.dim) b.className += ' dim';
      if (o.flash) flashOn(b, o.flash);
      put(pics || m, b);
    });
    if (pics)
      fitted(function () {
        var n = list.length,
          cols,
          rows;
        fitHeight(pics);
        cols = pics.offsetWidth > pics.offsetHeight * 1.3 ? n : Math.min(n, 2);
        rows = Math.ceil(n / cols);
        pics.classList.toggle('slim', pics.offsetWidth / cols < 130);
        [].forEach.call(pics.children, function (b, i) {
          var alone = i === n - 1 && n % cols === 1;
          b.style.width = 'calc(' + (alone ? 100 : 100 / cols) + '% - ' + GAP + 'px)';
          b.style.height = 'calc(' + 100 / rows + '% - ' + GAP + 'px)';
        });
      });
  },
};
CONTROLS.buttons = {
  form: function (m, list) {
    list.forEach(function (o) {
      put(
        m,
        btn(
          (o.quiet ? 'ghost' : '') + (o.send && o.send.t === 'act' ? '' : ' other'), // not the game's: gone with the child lock
          o.label,
          function () {
            follow(o);
          },
          o.sub
        )
      );
    });
  },
  asks: never,
};
// A game's scripts have come (common.js). What was drawn without them is drawn again; a new version can wait for the next page.
var latest = null, // the message with the newest view
  lacks = false,
  buzzed = 0; // the number in the last view's buzz: another one is a light buzz
function showLatest() {
  gameUid = latest.uid; // with the page it belongs to, as drafts go by it
  draw(latest.v);
}
function scriptsHere() {
  if (!lacks) return;
  taps.wait(function () {
    shown = '';
    showLatest();
  });
}
function draw(v) {
  var m,
    c,
    ready = bring(v.scripts);
  me = v.me || {};
  colors = v.colors || [];
  // The game's own page: games/look.js. The bar has to cover what scrolls below it, so it can't be see-through.
  [document.documentElement, document.body, $('bar')].forEach(function (e) {
    e.style.backgroundColor = v.page || '';
  });
  clear($('me'));
  if (v.me) {
    put($('me'), face(v.me), el('b', '', v.me.name));
    $('me').setAttribute('aria-label', T('{name}: your menu', { name: v.me.name }));
  }
  if (v.buzz && v.buzz !== buzzed && navigator.vibrate) navigator.vibrate(18);
  buzzed = v.buzz;
  lock.show();
  $('bar').style.background = v.me ? v.me.color : '';
  $('bar').style.display = v.me ? '' : 'none'; // not on the join page
  drawPoints(v);
  $('horn').style.display = v.me && v.horn ? 'block' : 'none';
  c = clear($('ctl'));
  (v.ctl || []).forEach(function (b) {
    if (b.send && b.send.t === 'skip' && b.send.of !== skips.of) {
      skips.of = b.send.of;
      skips.since = Date.now();
    }
    var e = btn('', b.label, function () {
      if (isDouble(b)) return;
      if (b.confirm) confirmFirst(b);
      else follow(b);
    });
    e.disabled = !!b.off;
    put(c, b.own ? put(el('div', 'own'), e) : e); // the game's: on a line of its own
  });
  updateMenu(v);
  updateModal(v);
  if (v.join && !joining) showTv(null); // after a lost connection we're on our way back to the same room
  if (v.favs) showHearts(v.favs);
  c = clear($('shop'));
  (v.shop || []).forEach(function (i) {
    put(
      c,
      btn(
        i.bad ? 'bad' : 'good',
        i.label,
        function () {
          if (i.bad) {
            openModal(sabotageModal(i.id));
          } else net.send({ t: 'buy', item: i.id });
        },
        i.cost
      )
    );
  });
  // Rebuild the main area only when its content changed, so typing and drawing survive.
  if (v.join && nearCode) fillNear(v.near);
  if (!v.join) nearCode = null;
  var key = mainPart(v);
  if (key === shown) {
    showPress(v.press);
    return showSheet(v.sheet);
  }
  shown = key;
  lacks = !ready;
  pad = null;
  stick = null;
  beside = null;
  fitted(null);
  document.documentElement.classList.toggle('onpaper', !!v.paper); // rows closer together: see play.css
  if (v.join) {
    if (joining) shown = '';
    else {
      joinForm();
      fillNear(v.near);
    }
    return;
  }
  m = clear($('main'));
  if (v.title !== lastTitle) window.scrollTo(0, 0);
  lastTitle = v.title; // voting shouldn't jump the page
  if (v.title) put(m, el('h1', '', v.title));
  if (v.note && !v.picks) put(m, el('p', '', v.note));
  if (v.show && (c = pictureOf(v.show))) put(m, put(el('div', 'shown'), c));
  if (v.news) put(m, el('p', 'news', v.news));
  if (v.drawing) {
    c = el('canvas', 'thumb');
    c.width = c.height = 600;
    put(m, c);
    strokes(c, v.drawing);
  }
  controlsIn(v).forEach(function (k) {
    CONTROLS[k].form(m, v[k], v);
  });
  if (lacks) put(m, el('p', 'later', T('One moment…')));
  if (v.kick && v.kick.length) {
    c = el('div', 'kick', T('Remove someone:') + ' ');
    v.kick.forEach(function (k) {
      put(
        c,
        btn('', k.label, function () {
          confirmModal(
            function () {
              return { title: T('Remove {name}?', { name: k.label }), yes: T('Remove') };
            },
            function () {
              net.send({ t: 'kick', id: k.id });
            }
          );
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

// Coming back, or scanning a code, joins by itself when this phone already has a player.
var joining = false; // waiting to hear whether that worked
function rejoin(send) {
  var scanned = /[?&]c=([A-Za-z]{4})/.exec(location.search),
    room = scanned ? scanned[1].toUpperCase() : keep.room(),
    me = room && keep.bring(room),
    oldToken = store('token');
  joining = !!((room && me) || oldToken);
  if (room && me)
    send({
      t: 'join',
      auto: true,
      code: room,
      region: region(),
      me: me,
      little: lock.kept(),
      seen: keep.seen(),
      since: keep.since(room),
    });
  else if (oldToken) send({ t: 'join', auto: true, region: region(), token: oldToken });
}
function leaveRoom() {
  store('lock', null);
  keep.room(null);
  store('token', null);
  location.href = '/'; // drops the socket and any code in the address
}
// Everything else is drawn again with the next view, from what draft() and the open sheet remember.
function relabel() {
  shown = '';
  $('toast').style.display = 'none'; // it's in the old language, and nearly over
  $('over').textContent = T('Reconnecting\u2026');
  $('horn').setAttribute('aria-label', T('Honk'));
  $('padlock').setAttribute('aria-label', T('Hold the lock for 3 seconds, then let go'));
}
setLang(startLang());
relabel();
watchScreen();
var net = connect(rejoin, function (msg) {
  if (moved || moveNews(msg)) return; // the old player's news mustn't end up in the new one
  if (msg.t === 'err') toast(msg.m, 'bad');
  if (msg.t === 'say') toast(msg.m);
  if (msg.t === 'late') betWasLate();
  if (msg.t === 'values') gotValues(msg);
  if (msg.t === 'played') keep.addGames(msg.games, msg.room);
  if (msg.t === 'seen') keep.addSeen(msg.items);
  if (msg.t === 'me') {
    if (keep.me() && keep.me().id !== msg.me.id) return location.reload(); // another tab has just become somebody else
    joining = false;
    keep.me(msg.me);
    keep.told(msg.room, msg.me);
    keep.room(msg.room);
    showTv(msg.room);
    if (location.search) history.replaceState(null, '', '/');
  }
  if (msg.t === 'gone') {
    joining = false;
    keep.room(null);
    store('token', null);
    store('lock', null);
    if (msg.m) toast(msg.m, 'bad');
    latest = { v: { join: true, near: nearRooms }, uid: gameUid };
    taps.wait(function () {
      shown = '';
      showLatest();
    });
  }
  if (msg.t === 'view') {
    if (msg.v.join) nearRooms = msg.v.near;
    else joining = false;
    latest = msg;
    taps.wait(showLatest);
  }
});
net.send = lock.guard(net.send);
var nearRooms = [];

function showTime() {
  var s = net.left();
  showClock(s, T('Paused'));
  if (s === 0 && pad && !pad.sent) {
    pad.sent = true;
    pad.send();
  }
}
setInterval(showTime, 200);
offerMove();
