// The forms for options, on the screen before a game and in Settings: one for each type (games/types.js), so they look the same in both.
// The server says what there is, and what to call it. o: {type, label, sub, fixed: it's only there to see, and what that type needs}

// A row of choices, each {v, label, sub: what it does, on, confirm: ask this first}. pick(choice, its button) is called with a tapped one.
function choices(o, list, pick) {
  // Four short ones, such as Off, On, Lots and Only, fit next to each other.
  var four =
      list.length === 4 &&
      list.every(function (x) {
        return !x.sub && x.label.length < 9;
      }),
    row = el('div', 'picks' + (o.many ? ' many' : four ? ' four' : ''));
  row.setAttribute('role', 'group');
  if (o.label) row.setAttribute('aria-label', o.label); // not where the heading above says it already
  list.forEach(function (x) {
    var b = btn(
      'ghost' + (x.on ? ' on' : ''),
      x.label,
      function () {
        if (!x.confirm || x.on) return pick(x, b);
        confirmModal(
          function () {
            return x.confirm;
          },
          function () {
            pick(x, b);
          },
          modal
        );
      },
      x.sub
    );
    b.disabled = !!o.fixed;
    b.setAttribute('aria-pressed', x.on ? 'true' : 'false');
    put(row, b);
  });
  return row;
}
// Any number of them can be on, but at least o.least. It sends which one was tapped, not all that are on: then no tap is lost when they come
// quicker than the answers. And until its answer is here, what was tapped stays as the finger left it, also when the page is drawn again.
var tapped = {}; // option -> {value: {on, at}}
function toggles(o, list, send) {
  var mine = (tapped[o.id] = tapped[o.id] || {});
  list.forEach(function (x) {
    var t = owns(mine, x.v) && mine[x.v];
    if (t && t.on !== x.on && Date.now() - t.at < 3000) x.on = t.on;
    else delete mine[x.v];
  });
  function on() {
    return list
      .filter(function (x) {
        return x.on;
      })
      .map(function (x) {
        return x.v;
      });
  }
  return choices({ label: o.label, many: true, fixed: o.fixed }, list, function (x, b) {
    if (x.on && on().length <= (o.least || 0)) return toast(T('Keep at least one'), 'bad');
    x.on = !x.on;
    mine[x.v] = { on: x.on, at: Date.now() };
    b.className = 'ghost' + (x.on ? ' on' : '');
    b.setAttribute('aria-pressed', x.on ? 'true' : 'false');
    send({ toggle: x.v });
  });
}
// − 3 rounds +. It sends "one more", not a number: then no tap is lost when they come quicker than the answers.
function stepper(o, send) {
  var row = el('div', 'stepper'),
    value = el('b', '', o.value);
  function step(by, sign, name, can) {
    var b = btn('ghost', sign, function () {
      send({ by: by });
    });
    b.disabled = !!o.fixed || !can;
    b.setAttribute('aria-label', name);
    return b;
  }
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', o.label);
  value.setAttribute('aria-live', 'polite');
  return put(row, step(-1, '\u2212', T('Less'), o.less), value, step(1, '+', T('More'), o.more));
}
function switchForm(o, send) {
  var b = btn(
    'switch' + (o.on ? ' on' : ''),
    o.label,
    function () {
      send(!o.on);
    },
    o.sub
  );
  b.disabled = !!o.fixed;
  b.setAttribute('role', 'switch');
  b.setAttribute('aria-checked', o.on ? 'true' : 'false');
  return put(b, el('i', '', o.on ? T('ON') : T('OFF')));
}
// name: what to call it for who can't see it, if it has no label. send(value)
function optionForm(o, send, name) {
  if (o.type === 'switch') return switchForm(o, send);
  var called = { id: o.key || o.id || o.label || name, label: o.label || name, least: o.least, fixed: o.fixed },
    form =
      o.type === 'number'
        ? stepper({ label: called.label, value: o.value, less: o.less, more: o.more, fixed: o.fixed }, send)
        : o.of
          ? dropdown(o, send, name)
          : o.type === 'many'
            ? toggles(called, o.options, send)
            : choices(called, o.options, function (x) {
                send(x.v);
              });
  if (!o.label && !o.sub) return form;
  return put(el('div', 'choice'), o.label ? el('b', '', o.label) : null, o.sub ? el('small', '', o.sub) : null, form);
}

CONTROLS.picks = {
  form: function (m, list, v) {
    list.forEach(function (o) {
      put(
        m,
        optionForm(
          o,
          function (value) {
            act({ set: o.key, v: value });
          },
          v.title
        )
      );
    });
    if (v.note) put(m, el('p', '', v.note)); // below them, not under the title
  },
};
