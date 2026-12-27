// "Move my player": bring your name, points and history to another phone or browser, with a code that works once (moves.js on the
// server). Under Settings, and on the join page. On an iPhone, an app on the home screen starts empty, so it offers this by itself, once.
var move = { typed: '' }; // {code, until, used}: the one shown here. {typed, wait, no: why it didn't work}: the one typed here
var moved = false; // this page is still the old player's, and about to reload

function moveError(why) {
  if (why === 'tries') return T('Too many tries. Wait a few minutes and try again.');
  if (why === 'busy') return T('Lots of people are doing this right now. Try again in a few minutes.');
  if (why === 'wrong')
    return T(
      'That code doesn\u2019t work. Check the letters. It may also be used already, or too old. Then make a new one on the other phone: nothing is lost.'
    );
  if (why === 'letters') return T('A code has 9 letters.');
  return T('That didn\u2019t work. Try again.');
}
// BCD FHJ KMN
function spaced(code) {
  return code.replace(/(...)(?=.)/g, '$1 ');
}
// Nothing came for a while: the connection went, or the server started again.
function waitForMove() {
  clearTimeout(move.wait);
  move.wait = setTimeout(function () {
    moveFailed(move.parts && move.parts.length ? 'wrong' : 'lost'); // with a part of it here, the code is used
  }, 20000);
}
function moveFailed(why) {
  clearTimeout(move.wait);
  move.wait = null;
  move.parts = null;
  move.no = why;
  if (moving()) drawModal();
}
function moving() {
  return modal === moveModal || modal === iphoneModal;
}

// ---- this phone has the player
function showCode() {
  var text = keep.pack(),
    size = 100000, // letters in one message
    n = Math.ceil((text || '').length / size),
    i;
  if (!n) return;
  move.no = null;
  for (i = 0; i < n; i++)
    if (!net.send({ t: 'give', i: i, n: n, text: text.slice(i * size, (i + 1) * size) })) return moveFailed('lost');
  waitForMove();
  drawModal();
}
function gotCode(m) {
  clearTimeout(move.wait);
  move.wait = null;
  move.code = m.code;
  move.used = false;
  clearTimeout(move.old);
  move.old = setTimeout(function () {
    move.code = null; // it doesn't work any more
    if (moving()) drawModal();
  }, m.secs * 1000);
  if (moving()) drawModal();
}
function codeUsed() {
  move.code = null;
  clearTimeout(move.old);
  move.used = true;
  if (moving()) drawModal();
  else toast(T('Your player is on the other phone now too'));
}
function codeParts() {
  var code = el('div', 'movecode', spaced(move.code)),
    copy =
      navigator.clipboard &&
      btn('ghost', T('Copy'), function () {
        navigator.clipboard.writeText(spaced(move.code)).then(
          function () {
            toast(T('Copied'));
          },
          function () {}
        );
      });
  return [
    code,
    el('p', '', T('On the other phone, open {site}, tap Move my player, and type this.', { site: location.host })),
    copy,
    btn('ghost', T('Make a new code'), showCode), // the server may have started again since, and then it has forgotten this one
    el(
      'p',
      'small',
      T('It works once, for 10 minutes. Don\u2019t show it to anybody else: whoever types it becomes you.')
    ),
  ];
}

// ---- this phone wants it
function codeField() {
  var f = el('input', 'codein');
  f.placeholder = T('CODE');
  f.maxLength = 20; // with spaces, as it's shown and copied
  f.value = move.typed;
  f.setAttribute('autocapitalize', 'characters');
  f.setAttribute('autocorrect', 'off');
  f.setAttribute('spellcheck', 'false');
  f.autocomplete = 'off';
  f.setAttribute('aria-label', T('Code from the other phone'));
  f.oninput = function () {
    move.typed = f.value;
  };
  return f;
}
function takeParts() {
  var go = btn('', move.parts ? T('One moment\u2026') : T('Bring my player here'), function () {
    move.no = null;
    if (move.typed.replace(/[^a-z]/gi, '').length !== 9) return moveFailed('letters');
    if (!net.send({ t: 'take', code: move.typed })) return moveFailed('lost');
    move.parts = [];
    waitForMove();
    drawModal();
  });
  go.disabled = !!move.parts;
  return [codeField(), go];
}
function gotPart(m) {
  var all;
  if (!move.parts) return;
  move.parts[m.i] = m.text;
  if (m.i + 1 < m.n) {
    net.send({ t: 'take', i: m.i + 1 });
    return waitForMove();
  }
  all = JSON.parse(move.parts.join(''));
  clearTimeout(move.wait);
  move.wait = move.parts = null;
  move.typed = '';
  arrived(all);
}
// Whoever is here already goes only after a yes.
function arrived(all) {
  var had = keep.me(),
    names = { old: (had || {}).name, name: all.me.name };
  if (!had) return become(all);
  confirmModal(
    function () {
      if (had.id === all.me.id && had.token === all.me.token)
        return {
          title: T('You\u2019re {name} here already', names),
          note: T('Take over the points and history from the other phone?'),
          yes: T('Yes, take them'),
        };
      return {
        title: T('Put {name} here instead of {old}?', names),
        note: T('{old} disappears from this phone, with {n} points and their history.', {
          old: names.old,
          n: commas(had.bank),
        }),
        yes: T('Replace {old}', names),
      };
    },
    function () {
      become(all);
    }
  );
}
function become(all) {
  if (!keep.unpack(all))
    return toast(T('This browser doesn\u2019t remember anything, so your player can\u2019t stay here.'), 'bad');
  startedFresh();
  store('moved', String(Date.now())); // other tabs still have the old player
  moved = true;
  location.href = '/'; // comes back in as the new one
}
window.addEventListener('storage', function (e) {
  if (e.key !== 'moved') return;
  moved = true;
  location.reload();
});

// Only what the player does here changes this sheet, so it's drawn from move and not with each view.
function moveModal() {
  var parts = [];
  if (move.no) parts.push(el('p', 'news', moveError(move.no)));
  if (move.used)
    parts.push(
      el('p', 'news', T('Done! Your player is on the other phone now too.')),
      el(
        'p',
        '',
        T(
          'Both phones are the same player, with the same points. In one room you\u2019re still one player, whichever phone you use.'
        )
      )
    );
  else if (move.code) parts = parts.concat(codeParts());
  else if (keep.me())
    parts.push(
      btn(
        '',
        move.wait && !move.parts ? T('One moment\u2026') : T('Show a code'),
        showCode,
        T('To bring your player to another phone')
      )
    );
  if (!move.code && !move.used) {
    if (keep.me()) parts.push(el('h2', '', T('Or type a code from another phone')));
    parts = parts.concat(takeParts());
  }
  return {
    title: T('Move my player'),
    note:
      move.code || move.used
        ? null
        : keep.me()
          ? T('Your name, points and history can go to another phone or browser too.')
          : T('On the phone where you play already, tap your name, Settings, and Move my player. It shows a code.'),
    buttons: parts,
    keep: true,
  };
}
function openMove(back) {
  clearTimeout(move.wait);
  move.wait = move.parts = move.no = null;
  move.used = false;
  openModal(moveModal, back);
}

// ---- an app that was just installed on an iPhone or iPad: navigator.standalone only exists there. It has none of what Safari knows.
function startedFresh() {
  store('fresh', '1');
}
function iphoneModal() {
  var steps = el('ol', 'steps');
  [
    T('Open Couchbox in Safari'),
    T('Tap your name, then Settings'),
    T('Tap Move my player, then Show a code'),
    T('Come back here and type it'),
  ].forEach(function (text) {
    put(steps, el('li', '', text));
  });
  return {
    title: T('Played Couchbox before?'),
    note: T('This app starts empty. You can bring your name, points and history from Safari.'),
    buttons: [steps, move.no ? el('p', 'news', moveError(move.no)) : null].concat(takeParts()),
    cancel: T('Start fresh'),
    onCancel: startedFresh,
    keep: true,
  };
}
function offerMove() {
  if (navigator.standalone === true && !keep.me() && !store('token') && !store('fresh')) openModal(iphoneModal);
}

// What the server says about it. Returns whether it was that.
function moveNews(m) {
  if (m.t === 'code') gotCode(m);
  else if (m.t === 'given') codeUsed();
  else if (m.t === 'moved') gotPart(m);
  else if (m.t === 'move') moveFailed(m.no);
  else return false;
  return true;
}
