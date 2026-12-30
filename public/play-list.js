// A long list to choose from, such as the countries: closed it's a button that says what's chosen, and it opens as a sheet with a search and
// checkboxes. Any option with a lot of values gets it by itself (LONG in games/types.js).
// o: {of: which list, text: what's chosen, in words, on: [values], least, fixed}. What's in the list comes when it's opened: {v, label,
// note, top: chosen or likely, also: other words to find it by}

var waiting = null; // the open list, to give its values to: {of, got(list)}
function gotValues(msg) {
  // In another language it's the answer from before that changed: the next one is on its way.
  if (waiting && waiting.of === msg.of && msg.lang === lang) waiting.got(msg.list);
}
// The long lists on this phone right now, wherever they are.
function longOne(v, of) {
  var s = v.settings || {},
    all = (s.mine || []).concat(s.room || [], v.picks || []);
  (s.people || []).forEach(function (p) {
    all.push(p.from);
  });
  return all.filter(function (o) {
    return o.of === of;
  })[0];
}

// For comparing: no capitals, no accents, no dots or dashes. "Cote d'Ivoire" finds Côte d’Ivoire.
var PLAIN = { ß: 'ss', ø: 'o', ł: 'l', đ: 'd', ı: 'i', æ: 'ae', œ: 'oe' };
function plain(text) {
  text = text.toLowerCase();
  if (text.normalize) text = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return text
    .replace(/[ßøłđıæœ]/g, function (x) {
      return PLAIN[x];
    })
    .replace(/['’‘.]/g, '')
    .replace(/[\s\-,&()（）]+/g, ' ')
    .trim();
}
// How well a word fits what's searched, from 0 (it's exactly that) to 3 (somewhere inside), or 9 for not at all.
function fit(word, q) {
  var at = word.indexOf(q);
  if (word === q) return 0;
  if (at < 0) return 9;
  if (at === 0) return 1;
  if ((' ' + word).indexOf(' ' + q) >= 0) return 2;
  return q.length > 1 || q > '\u2e80' ? 3 : 9; // one letter is in nearly everything, one Chinese character isn't
}
// Those that fit, the best first. as: the other name that it was found by.
function search(list, text) {
  var q = plain(text);
  return list
    .map(function (x, i) {
      var best = fit(plain(x.label), q),
        as = null;
      (x.also || []).forEach(function (other) {
        var n = fit(plain(other), q) + 0.5;
        if (n >= best) return;
        best = n;
        as = other;
      });
      return { x: x, i: i, best: best, as: as };
    })
    .filter(function (m) {
      return m.best < 9;
    })
    .sort(function (a, b) {
      return a.best - b.best || a.i - b.i;
    });
}

// Closed. name: what it's called, if it has no label
function dropdown(o, send, name) {
  var b = btn('dropdown', o.text, function () {
    openList(o, { title: name, back: modal }, send);
  });
  b.id = 'list-' + o.of; // so that the focus finds it again after the page was redrawn
  b.disabled = !!o.fixed;
  b.setAttribute('aria-haspopup', 'dialog');
  b.setAttribute('aria-label', (o.label || name) + ': ' + o.text);
  return b;
}

// about: {title: if it has no label, or a function, as the language may change; back: the sheet to go back to; extra(view): another button at
// the end: {label, fn}, or null}. send(all that are on)
function openList(o, about, send) {
  var of = o.of,
    list = null,
    listLang = '',
    asked = 0,
    on = o.on.slice(),
    sent = null, // what we sent last, until the server's answer has caught up with it
    sentAt = 0,
    box = el('input', 'find'), // these stay the same when the sheet is drawn again
    rows = el('div', 'rows'),
    chosen = el('p', 'chosen'),
    count = el('p', 'unseen'),
    ticks = {}, // value -> its checkbox
    now = o;

  function ask() {
    waiting = { of: of, got: got };
    asked = Date.now();
    net.send({ t: 'values', of: of });
  }
  function got(all) {
    if (list) return; // asked twice, on a slow connection
    list = all;
    listLang = lang;
    fill();
    tell();
  }
  function tell() {
    var names = (list || [])
      .filter(function (x) {
        return on.indexOf(x.v) >= 0;
      })
      .map(function (x) {
        return x.label;
      });
    chosen.textContent = names.length ? names.join(', ') : on.length ? now.text : sent ? '\u00a0' : now.text;
    chosen.classList.toggle('some', on.length > 0);
  }
  function check() {
    Object.keys(ticks).forEach(function (v) {
      ticks[v].checked = on.indexOf(v) >= 0;
    });
  }
  function toggle(v) {
    var at = on.indexOf(v);
    if (at >= 0 && on.length <= (now.least || 0)) {
      toast(T('Keep at least one'), 'bad');
      return check();
    }
    if (at >= 0) on.splice(at, 1);
    else on.push(v);
    sent = on.slice().sort().join();
    sentAt = Date.now();
    send(on.slice());
    tell();
  }
  function row(x, as) {
    var line = el('label', 'tick'),
      tick = el('input'),
      note = as || x.note;
    tick.type = 'checkbox';
    tick.checked = on.indexOf(x.v) >= 0;
    tick.onchange = function () {
      toggle(x.v);
    };
    ticks[x.v] = tick;
    return put(line, tick, el('span', '', x.label), note ? el('small', '', note) : null);
  }
  function group(name, some) {
    var g = el('div');
    if (!some.length) return;
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    put(g, el('h2', '', name));
    some.forEach(function (x) {
      put(g, row(x));
    });
    put(rows, g);
  }
  function fill() {
    var found, text;
    clear(rows);
    ticks = {};
    count.textContent = '';
    if (!list) return put(rows, el('p', 'nothing', '\u2026'));
    text = box.value.trim();
    if (plain(text)) {
      found = search(list, text);
      found.forEach(function (m) {
        put(rows, row(m.x, m.as));
      });
      if (!found.length) put(rows, el('p', 'nothing', T('Nothing like \u201c{text}\u201d', { text: text })));
      count.textContent = found.length
        ? T('{n} found', { n: found.length })
        : T('Nothing like \u201c{text}\u201d', { text: text });
    } else {
      // As it was when it was opened: a tap mustn't move things around under a thumb.
      group(T('Likely'), list.filter(function (x) {
        return x.top;
      })); // prettier-ignore
      group(T('A to Z'), list.filter(function (x) {
        return !x.top;
      })); // prettier-ignore
    }
    rows.scrollTop = 0;
  }
  function step(e) {
    var all = [].slice.call(rows.querySelectorAll('input')),
      at = all.indexOf(document.activeElement),
      to = { ArrowDown: at + 1, ArrowUp: at - 1 }[e.key];
    if (e.key === 'Enter' && e.target === box && !e.isComposing) to = 0; // the keyboard goes away, and there's what was found
    if (to === undefined || (at < 0 && e.target !== box)) return;
    e.preventDefault();
    if (to < 0) box.focus();
    else if (all[to]) all[to].focus();
  }
  box.type = 'text';
  box.maxLength = 40;
  box.autocomplete = 'off';
  box.setAttribute('autocorrect', 'off');
  box.setAttribute('autocapitalize', 'off');
  box.setAttribute('spellcheck', 'false');
  box.setAttribute('enterkeyhint', 'search');
  box.oninput = function () {
    fill();
  };
  box.onfocus = function () {
    box.select(); // the next word replaces the last one
  };
  chosen.setAttribute('aria-live', 'polite');
  count.setAttribute('aria-live', 'polite');

  openModal(function (v) {
    var top = el('div', 'finder'),
      extra = el('div', 'extra'),
      wipe = btn('wipe', '\u00d7', function () {
        box.value = '';
        fill();
        box.focus();
      }),
      done = btn('ghost enough', T('Done'), function () {
        if (typing) return box.blur(); // the keyboard goes, and there's room again
        if (modalBack) goBack();
        else closeModal();
      });
    now = longOne(v, of);
    if (!now || now.fixed) return null;
    box.placeholder = T('Search');
    box.setAttribute('aria-label', T('Search'));
    wipe.setAttribute('aria-label', T('Clear'));
    wipe.onpointerdown = function (e) {
      e.preventDefault(); // the keyboard stays
    };
    function more(v) {
      var b = about.extra && about.extra(v);
      clear(extra);
      if (b) put(extra, btn('ghost', b.label, function () {
        sent = null;
        b.fn();
      })); // prettier-ignore
    }
    more(v);
    if (listLang !== lang) {
      list = null;
      ask();
    }
    fill();
    tell();
    put(top, put(el('div', 'field'), box, wipe), done);
    rows.onkeydown = top.onkeydown = step;
    return {
      title: typeof about.title === 'function' ? about.title() : now.label || about.title,
      note: now.label ? now.sub : null,
      kind: 'long',
      buttons: [top, chosen, count, extra, rows],
      cancel: T('Done'),
      keep: true, // where it's scrolled to
      // With a mouse there's a real keyboard, so start typing. On a phone it would cover what's likely.
      focus: window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches ? box : null,
      live: function (v) {
        now = longOne(v, of);
        if (!now || now.fixed) return false; // draws it again, which closes it
        if (sent !== null && (now.on.slice().sort().join() === sent || Date.now() - sentAt > 3000)) sent = null;
        if (sent === null) {
          on = now.on.slice();
          check();
        }
        if (!list && Date.now() - asked > 2000) ask(); // that got lost with the connection
        more(v);
        tell();
        return true;
      },
    };
  }, about.back);
}
