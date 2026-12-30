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

// A row of choices, each {v, label, on}. pick(choice, its button) is called with a tapped one.
function choices(o, list, pick) {
  var row = el('div', 'picks' + (o.many ? ' many' : ''));
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', o.label);
  list.forEach(function (x) {
    var b = btn(
      'ghost' + (x.on ? ' on' : ''),
      x.label,
      function () {
        pick(x, b);
      },
      x.sub
    );
    b.setAttribute('aria-pressed', x.on ? 'true' : 'false');
    put(row, b);
  });
  return row;
}
// Any number of them can be on. send(all that are on now)
function toggles(label, list, send) {
  return choices({ label: label, many: true }, list, function (x, b) {
    x.on = !x.on; // now, so that a quick second tap counts from here
    b.className = 'ghost' + (x.on ? ' on' : '');
    b.setAttribute('aria-pressed', x.on ? 'true' : 'false');
    send(
      list
        .filter(function (y) {
          return y.on;
        })
        .map(function (y) {
          return y.v;
        })
    );
  });
}
function mySetting(v, id) {
  return ((v.settings || {}).mine || []).filter(function (o) {
    return o.id === id;
  })[0];
}
function myToggles(o) {
  return toggles(o.label, o.many, function (value) {
    net.send({ t: 'prefer', id: o.id, value: value });
  });
}
function fromModal(v) {
  var o = mySetting(v, 'from');
  return o ? { title: o.label, note: o.sub, buttons: [myToggles(o)] } : null;
}

// For the host: where one player is from.
function placeModal(id) {
  return function (v) {
    var p = ((v.settings || {}).people || []).filter(function (x) {
      return x.id === id;
    })[0];
    if (!p) return null;
    return {
      title: T('Where is {name} from?', { name: p.name }),
      note: p.where,
      buttons: [
        toggles(p.name, p.options, function (from) {
          net.send({ t: 'place', id: id, from: from });
        }),
        p.fixed &&
          btn('ghost', T('Back to automatic'), function () {
            net.send({ t: 'place', id: id });
          }),
      ],
    };
  };
}
function personRow(p) {
  return put(
    el('div', 'rival'),
    put(
      btn('', '', function () {
        openModal(placeModal(p.id), settingsModal);
      }),
      face(p),
      put(el('span', 'who'), el('b', '', p.name), el('small', '', p.where))
    )
  );
}

// For the host: the bots in the room, and adding more. skill: the setting for the next one, drawn.
function botSettings(bots, skill) {
  var parts = [
    put(
      el('div', 'choice'),
      el('b', '', T('Bots')),
      el('small', '', T('For practice: games with a bot give no points or wins, and aren\u2019t in your history.')),
      bots.news ? el('small', 'news', bots.news) : null
    ),
  ];
  bots.list.forEach(function (p) {
    var remove = btn('', T('Remove'), function () {
      net.send({ t: 'kick', id: p.id });
    });
    remove.setAttribute('aria-label', T('Remove {name}?', { name: p.name }));
    parts.push(
      put(el('div', 'botrow'), face(p), put(el('span', 'who'), el('b', '', p.name), el('small', '', p.note)), remove)
    );
  });
  return parts.concat(
    skill,
    btn('', T('Add a bot'), function () {
      net.send({ t: 'addBot' });
    })
  );
}

// Everyone gets their own settings; the host also gets the room's. The server decides who may change what.
function settingsModal(v) {
  if (!v.settings) return null;
  function item(o, type) {
    function set(value) {
      if (type === 'full') return full.toggle();
      if (type === 'tvtop') {
        tvOnTop(value);
        return drawModal();
      }
      net.send({ t: type, id: o.id, value: value });
    }
    if (o.options || o.many)
      return put(
        el('div', 'choice'),
        el('b', '', o.label),
        o.sub ? el('small', '', o.sub) : null,
        o.many
          ? myToggles(o)
          : choices(o, o.options, function (x) {
              set(x.v);
            })
      );
    var b = btn(
      'switch' + (o.on ? ' on' : ''),
      o.label,
      function () {
        set(!o.on);
      },
      o.sub
    );
    b.disabled = !!o.fixed;
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-checked', o.on ? 'true' : 'false');
    return put(b, el('i', '', o.on ? T('ON') : T('OFF')));
  }
  var parts = [],
    people = v.settings.people || [];
  v.settings.mine.forEach(function (o) {
    parts.push(item(o, 'prefer'));
  });
  // Kept here, and not brought along to another phone.
  parts.push(el('h2', '', T('This phone')));
  if (full.can()) parts.push(item({ label: T('Full screen'), on: full.on() }, 'full'));
  parts.push(item({ label: T('TV on top'), sub: T('See the TV above your controls'), on: tvOnTop() }, 'tvtop'));
  parts.push(
    btn(
      'ghost',
      T('Move my player'),
      function () {
        openMove(settingsModal);
      },
      T('To another phone or browser, or from there')
    )
  );
  if (webapp.can()) parts.push(webapp.button());
  if (v.settings.room) {
    parts.unshift(el('h2', '', T('Just for me')));
    parts.push(el('h2', '', T('For everyone (host only)')));
    v.settings.room.forEach(function (o) {
      if (o.id === 'botSkill') {
        parts = parts.concat(botSettings(v.settings.bots, item(o, 'set')));
        return;
      }
      parts.push(item(o, 'set'));
      if (o.id !== 'places' || !people.length) return;
      parts.push(put(el('div', 'choice'), el('b', '', T('Where everyone\u2019s from'))));
      people.forEach(function (p) {
        parts.push(personRow(p));
      });
    });
  }
  return { title: T('Settings'), buttons: parts };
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
  else if (b.open === 'from') openModal(fromModal);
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
var APART = ['sheet', 'me', 'you', 'score', 'colors', 'ctl', 'settings', 'shop', 'favs', 'horn', 'bet', 'near'];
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
function draw(v) {
  var m, c;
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
  lock.show();
  $('bar').style.background = v.me ? v.me.color : '';
  $('bar').style.display = v.me ? '' : 'none'; // not on the join page
  drawPoints(v);
  $('horn').style.display = v.me && v.horn ? 'block' : 'none';
  c = clear($('ctl'));
  (v.ctl || []).forEach(function (b) {
    var e = btn('', b.label, function () {
      if (b.confirm) confirmFirst(b);
      else follow(b);
    });
    e.disabled = !!b.off;
    put(c, e);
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
  if (key === shown) return showSheet(v.sheet);
  shown = key;
  pad = null;
  stick = null;
  fitted(null);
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
  if (v.news) put(m, el('p', 'news', v.news));
  if (v.drawing) {
    c = el('canvas', 'thumb');
    c.width = c.height = 600;
    put(m, c);
    strokes(c, v.drawing);
  }
  if (v.art) artForm(m, v.art);
  (v.picks || []).forEach(function (g) {
    put(
      m,
      choices({ label: v.title, many: g.many }, g.options, function (o) {
        act({ set: g.key, v: o.v });
      })
    );
  });
  if (v.picks && v.note) put(m, el('p', '', v.note));
  if (v.cards) {
    c = el('div', 'cards');
    v.cards.forEach(function (g) {
      var b = btn('gcard' + (g.on ? ' on' : ''), '', function () {
        net.send({ t: 'vote', game: g.id });
      });
      b.style.background = g.color;
      b.disabled = g.off;
      b = put(
        el('div', 'gcell'),
        put(b, icon(g.id, g.icon), put(el('b', '', g.name), freshTag(g)), el('small', '', g.sub))
      );
      put(c, g.id === 'random' ? b : put(b, heartButton(g)));
    });
    put(m, c);
  }
  if (v.map) mapForm(m, v.map);
  if (v.locate) locateForm(m, v.locate);
  if (v.stick) stickForm(m, v.stick);
  if (v.sling) slingForm(m, v.sling);
  if (v.swipe) swipeForm(m, v.swipe);
  if (v.tap) tapForm(m, v.tap);
  if (v.silly) sillyForm(m, v.me);
  if (v.paper) paperForm(m, v.paper, v.sheet); // then showSheet() keeps it up to date
  if (v.poker) pokerForm(m, v.poker);
  if (v.input) textForm(m, v.input);
  if (v.draw) drawForm(m, v.draw);
  if (v.pictures) picturesForm(m, v.pictures);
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
        (o.quiet ? 'ghost' : '') + (o.send && o.send.t === 'act' ? '' : ' other'), // not the game's: gone with the child lock
        o.label,
        function () {
          follow(o);
        },
        o.sub
      )
    );
  });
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
