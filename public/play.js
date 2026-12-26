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

// Everyone gets their own settings; the host also gets the room's. The server decides who may change what.
function settingsModal(v) {
  if (!v.settings) return null;
  function item(o, type) {
    function set(value) {
      return function () {
        net.send({ t: type, id: o.id, value: value });
      };
    }
    if (o.options) {
      var row = el('div', 'picks');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', o.label);
      o.options.forEach(function (x) {
        put(row, btn('ghost' + (x.on ? ' on' : ''), x.label, set(x.v)));
      });
      return put(el('div', 'choice'), el('b', '', o.label), row);
    }
    var b = btn('switch' + (o.on ? ' on' : ''), o.label, set(!o.on), o.sub);
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-checked', o.on ? 'true' : 'false');
    return put(b, el('i', '', o.on ? 'ON' : 'OFF'));
  }
  var parts = v.settings.mine.map(function (o) {
    return item(o, 'prefer');
  });
  parts.unshift(btn('ghost', 'Change my name, icon or color', openProfile));
  if (v.settings.room)
    parts = [el('h2', '', 'Just for me')].concat(
      parts,
      el('h2', '', 'For everyone (host only)'),
      v.settings.room.map(function (o) {
        return item(o, 'set');
      })
    );
  return { title: 'Settings', buttons: parts };
}

function sabotageModal(itemId) {
  return function (v) {
    var item = (v.shop || []).filter(function (x) {
      return x.id === itemId;
    })[0];
    if (!item) return null;
    return {
      title: item.label,
      note: 'Costs ' + item.cost + '. Who’s getting it?',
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

var lastTitle = '';

// Hearts are updated in place, apart from the rest of the page, so the little pop isn't cut short by a redraw.
var favs = [];
function heartButton(g) {
  var b = el('button', 'fav');
  b.type = 'button';
  b.setAttribute('data-game', g.id);
  b.setAttribute('aria-label', 'Favorite ' + g.name);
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
function draw(v) {
  var m, c;
  me = v.me || {};
  colors = v.colors || [];
  clear($('me'));
  if (v.me) put($('me'), face(v.me), el('b', '', v.me.name));
  $('bar').style.background = v.me ? v.me.color : '';
  $('score').textContent = v.me ? v.score : '';
  $('horn').style.display = v.me && v.horn ? 'block' : 'none';
  c = clear($('ctl'));
  (v.ctl || []).forEach(function (b) {
    put(
      c,
      btn('', b.label, function () {
        function go() {
          if (b.open === 'history') openHistory();
          else net.send(b.send);
        }
        if (b.confirm) confirmModal(b.confirm, go);
        else go();
      })
    );
  });
  if (v.settings)
    put(
      c,
      btn('', '\u2699\uFE0F Settings', function () {
        openModal(settingsModal);
      })
    );
  updateModal(v);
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
    v.swipe,
    v.poker,
  ]);
  if (key === shown) return;
  shown = key;
  pad = null;
  stick = null;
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
      b = put(el('div', 'gcell'), put(b, icon(g.id), el('b', '', g.name), el('small', '', g.sub)));
      put(c, g.id === 'random' ? b : put(b, heartButton(g)));
    });
    put(m, c);
  }
  if (v.map) mapForm(m, v.map);
  if (v.locate) locateForm(m, v.locate);
  if (v.stick) stickForm(m, v.stick);
  if (v.sling) slingForm(m, v.sling);
  if (v.swipe) swipeForm(m, v.swipe);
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
        o.quiet ? 'ghost' : '',
        o.label,
        function () {
          if (o.open === 'profile') openProfile();
          else net.send(o.send);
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
          confirmModal({ title: 'Remove ' + k.label + '?', yes: 'Remove' }, function () {
            net.send({ t: 'kick', id: k.id });
          });
        })
      );
    });
    put(m, c);
  }
}

$('me').onclick = function () {
  openProfile();
};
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
    me = keep.me(),
    oldToken = store('token');
  joining = !!((room && me) || oldToken);
  if (room && me) send({ t: 'join', auto: true, code: room, me: me, seen: keep.seen(), since: keep.since(room) });
  else if (oldToken) send({ t: 'join', auto: true, token: oldToken });
}
function leaveRoom() {
  keep.room(null);
  store('token', null);
  location.href = '/'; // drops the socket and any code in the address
}
var net = connect(rejoin, function (msg) {
  if (msg.t === 'err') toast(msg.m, 'bad');
  if (msg.t === 'say') toast(msg.m);
  if (msg.t === 'played') keep.addGames(msg.games, msg.room);
  if (msg.t === 'seen') keep.addSeen(msg.items);
  if (msg.t === 'me') {
    joining = false;
    keep.me(msg.me);
    keep.room(msg.room);
    if (location.search) history.replaceState(null, '', '/');
  }
  if (msg.t === 'gone') {
    joining = false;
    keep.room(null);
    store('token', null);
    shown = '';
    if (msg.m) toast(msg.m, 'bad');
    draw({ join: true, near: nearRooms });
  }
  if (msg.t === 'view') {
    gameUid = msg.uid;
    if (msg.v.join) nearRooms = msg.v.near;
    else joining = false;
    draw(msg.v);
  }
});
var nearRooms = [];

setInterval(function () {
  var s = net.left();
  $('timer').textContent = s === null ? '' : s === 'II' ? 'Paused' : s;
  if (s === 0 && pad && !pad.sent) {
    pad.sent = true;
    pad.send();
  }
}, 200);
