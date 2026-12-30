// Settings, on a phone: everyone gets their own, and the host also the room's. They're in sections that open and close, with a line in each
// that says what's set in there. The server says who may change what, and which section an option of the room is in (SECTIONS in
// games/settings.js).

function mySetting(v, id) {
  return ((v.settings || {}).mine || []).filter(function (o) {
    return o.id === id;
  })[0];
}
// Where I'm from. The lobby and the menu show what's chosen already, so this opens at once.
function openFrom() {
  var o = mySetting(modalView, 'from');
  if (o)
    openList(o, {}, function (value) {
      net.send({ t: 'prefer', id: o.id, value: value });
    });
}
// For the host: one player, and where they're from.
function personRow(p) {
  var b = btn('', '', function () {
    openList(
      p.from,
      {
        title: function () {
          return T('Where is {name} from?', { name: p.name });
        },
        back: settingsModal,
        extra: function (v) {
          var now = ((v.settings || {}).people || []).filter(function (x) {
            return x.id === p.id;
          })[0];
          return (
            now &&
            now.fixed && {
              label: T('Back to automatic'),
              fn: function () {
                net.send({ t: 'place', id: p.id });
              },
            }
          );
        },
      },
      function (from) {
        net.send({ t: 'place', id: p.id, from: from });
      }
    );
  });
  b.setAttribute('aria-haspopup', 'dialog');
  return put(
    el('div', 'rival'),
    put(b, face(p), put(el('span', 'who'), el('b', '', p.name), el('small', '', p.from.text)))
  );
}
// For the host: the bots in the room.
function botRow(p) {
  var remove = btn('', T('Remove'), function () {
    net.send({ t: 'kick', id: p.id });
  });
  remove.setAttribute('aria-label', T('Remove {name}?', { name: p.name }));
  return put(
    el('div', 'botrow'),
    face(p),
    put(el('span', 'who'), el('b', '', p.name), el('small', '', p.note)),
    remove
  );
}

// ---- which sections are open, on this phone. Until somebody opens or closes one: none, or your own if that's nearly all there is.
var unkept = null; // the open ones, if this phone can't keep them: its storage is full or blocked
function isOpen(id, first) {
  var open = unkept === null ? store('sections') : unkept;
  return open === null ? first : (' ' + open + ' ').indexOf(' ' + id + ' ') >= 0;
}
function setOpen(id, on, all) {
  var open = all
    .filter(function (s) {
      return s.id === id ? on : isOpen(s.id, s.first);
    })
    .map(function (s) {
      return s.id;
    })
    .join(' ');
  store('sections', open);
  unkept = store('sections') === open ? null : open;
}
// Settings, with this section open and at the top.
function openSection(id) {
  var open = store('sections') || '',
    head;
  if ((' ' + open + ' ').indexOf(' ' + id + ' ') < 0) store('sections', (open + ' ' + id).trim());
  openModal(settingsModal);
  head = $('modal').querySelector('[data-section="' + id + '"]');
  if (!head) return;
  head.scrollIntoView();
  head.focus();
}
// What's set in a section, as pieces: {text, changed}. What isn't as usual comes first, as the line may be cut short.
function summary(list) {
  function piece(o) {
    var name = o.short != null ? o.short : o.label;
    return {
      text: name ? T('{setting}: {value}', { setting: name, value: o.text }) : o.text,
      changed: o.usual != null,
    };
  }
  return list
    .filter(function (o) {
      return o.usual != null;
    })
    .concat(
      list.filter(function (o) {
        return o.usual == null;
      })
    )
    .map(piece);
}
// s: {id, label, sums: options for the line, or a text, parts: what's in it, first: open at first, reset: a button for that}
function section(s, all) {
  var open = isOpen(s.id, s.first),
    line = el('small'),
    head = btn('head', s.label, function () {
      setOpen(s.id, !open, all);
      drawModal();
    }),
    body = el('div', 'body');
  [].concat(typeof s.sums === 'string' ? { text: s.sums } : summary(s.sums)).forEach(function (x, i) {
    if (i) put(line, el('span', '', ' \u00b7 '));
    put(line, el('span', x.changed ? 'changed' : '', x.text));
  });
  head.setAttribute('aria-expanded', open ? 'true' : 'false');
  head.setAttribute('data-section', s.id);
  put(head, line);
  if (open)
    s.parts.concat(s.reset).forEach(function (part) {
      put(body, part);
    });
  return put(el('div', 'section' + (open ? ' open' : '')), put(el('h3'), head), open ? body : null);
}

function settingsModal(v) {
  if (!v.settings) return null;
  var room = v.settings.room,
    people = v.settings.people || [],
    all = [],
    parts;
  function item(o, type) {
    var form = optionForm(o, function (value) {
        net.send({ t: type, id: o.id, value: value });
      }),
      changed = o.usual != null;
    if (!changed && !o.under) return form;
    return put(
      el('div', 'item' + (changed ? ' changed' : '') + (o.under ? ' under' : '')),
      form,
      changed ? el('p', 'usual', T('Usually: {value}', { value: o.usual })) : null
    );
  }
  function here(label, sub, on, set) {
    return { type: 'switch', label: label, sub: sub, on: on, text: on ? T('On') : T('Off'), set: set };
  }
  // Kept here, and not brought along to another phone.
  var mine = [
    full.can() &&
      here(T('Full screen'), null, full.on(), function () {
        full.toggle();
      }),
    here(T('TV on top'), T('See the TV above your controls'), tvOnTop(), function (value) {
      tvOnTop(value);
      drawModal();
    }),
    here(T('Joystick on the right'), T('And the button beside it on the left'), leftHanded(), function (value) {
      leftHanded(value);
      drawModal();
    }),
  ].filter(Boolean);
  all.push({
    id: 'me',
    label: T('Me'),
    first: !room,
    sums: v.settings.mine,
    parts: v.settings.mine.map(function (o) {
      return item(o, 'prefer');
    }),
  });
  all.push({
    id: 'phone',
    label: T('This phone'),
    sums: mine,
    parts: mine
      .map(function (o) {
        return optionForm(o, o.set);
      })
      .concat(
        btn(
          'ghost',
          T('Move my player'),
          function () {
            openMove(settingsModal);
          },
          T('To another phone or browser, or from there')
        ),
        webapp.can() ? webapp.button() : null
      ),
  });
  (v.settings.sections || []).forEach(function (s) {
    var list = room.filter(function (o) {
        return o.section === s.id;
      }),
      forms = list.map(function (o) {
        return item(o, 'set');
      }),
      bots = v.settings.bots.list,
      sums = list;
    if (s.id === 'people' && people.length)
      forms = forms.concat(
        put(el('div', 'choice'), el('b', '', T('Where everyone\u2019s from'))),
        people.map(personRow)
      );
    if (s.id === 'bots') {
      forms = [
        put(
          el('div', 'choice'),
          el('small', '', T('For practice: games with a bot give no points or wins, and aren\u2019t in your history.')),
          v.settings.bots.news ? el('small', 'news', v.settings.bots.news) : null
        ),
      ].concat(
        bots.map(botRow),
        forms,
        btn('', T('Add a bot'), function () {
          net.send({ t: 'addBot' });
        })
      );
      sums =
        v.settings.bots.news ||
        bots
          .map(function (p) {
            return p.name;
          })
          .join(', ') ||
        T('Nobody yet');
    }
    all.push({
      id: s.id,
      label: s.label,
      sums: sums,
      parts: forms,
      reset:
        list.some(function (o) {
          return o.usual != null;
        }) &&
        btn('ghost reset', T('All of these back to usual'), function () {
          net.send({ t: 'unset', section: s.id });
        }),
    });
  });
  parts = all.map(function (s) {
    return section(s, all);
  });
  if (room) {
    parts.splice(2, 0, el('h2', '', T('For everyone (host only)')));
    parts.unshift(el('h2', '', T('Just for me')));
  }
  return { title: T('Settings'), buttons: parts };
}
