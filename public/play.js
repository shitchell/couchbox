// The phone: draws whatever the server says this player should see (see games/screens.js) and sends back taps.
var shown = '';
var pad = null;
var token = store('token'),
  toastT;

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

function settingsModal(v) {
  if (!v.settings) return null;
  return {
    title: 'Settings',
    buttons: v.settings.map(function (o) {
      var flip = function () {
        net.send({ t: 'set', id: o.id, on: !o.on });
      };
      var b = btn('switch' + (o.on ? ' on' : ''), o.label, flip, o.sub);
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-checked', o.on ? 'true' : 'false');
      return put(b, el('i', '', o.on ? 'ON' : 'OFF'));
    }),
  };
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
function draw(v) {
  var m, c;
  me = v.me || {};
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
          net.send(b.send);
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
      b = put(el('div', 'gcell'), put(b, icon(g.id), el('b', '', g.name), el('small', '', g.sub)));
      put(c, g.id === 'random' ? b : put(b, heartButton(g)));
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

var net = connect(
  function (send) {
    if (token) send({ t: 'join', auto: true, token: token });
  },
  function (msg) {
    if (msg.t === 'err') toast(msg.m, 'bad');
    if (msg.t === 'say') toast(msg.m);
    if (msg.t === 'history') openHistory(msg.history);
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
      gameUid = msg.uid;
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
