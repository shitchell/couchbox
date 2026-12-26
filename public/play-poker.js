// Your cards and betting controls.
var hidden = false;

function pokerForm(m, p) {
  var mine = el('div', 'mycards' + (p.hole.length > 3 ? ' five' : '') + (p.folded ? ' folded' : '')),
    picked = [],
    go,
    t = p.turn,
    shared,
    peek;
  function num(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
  }
  function deal() {
    clear(mine);
    p.hole.forEach(function (c, i) {
      if (!p.draw) {
        put(mine, playing(hidden ? '' : c));
        return;
      }
      var b = btn('', '', function () {
        var k = picked.indexOf(i);
        if (k >= 0) picked.splice(k, 1);
        else if (picked.length < 3) picked.push(i);
        else toast('Up to 3 cards');
        b.firstChild.className = 'pc' + (picked.indexOf(i) >= 0 ? ' pick' : '');
        go.textContent = picked.length
          ? 'Swap ' + picked.length + (picked.length > 1 ? ' cards' : ' card')
          : 'Keep them all';
      });
      put(mine, put(b, playing(c)));
    });
  }
  deal();
  put(m, mine);
  if (p.board && p.board.length) {
    shared = el('div', 'shared');
    p.board.forEach(function (c) {
      put(shared, playing(c));
    });
    put(m, shared);
  }
  put(m, el('div', 'best', hidden ? '' : p.hint || ''));
  if (p.draw) {
    go = btn('', 'Keep them all', function () {
      act({ swap: picked });
    });
    put(m, go);
    return;
  }
  if (t) {
    put(
      m,
      put(
        el('div', 'pair'),
        btn('fold', 'Fold', function () {
          function fold() {
            act({ k: t.k, do: 'fold' });
          }
          if (t.owes) fold();
          else confirmModal({ title: 'Fold anyway?', note: 'You can check for free.', yes: 'Fold' }, fold);
        }),
        btn('call', t.owes ? 'Call ' + num(t.owes) : 'Check', function () {
          act({ k: t.k, do: 'call' });
        })
      )
    );
    if (t.raise) {
      var r = el('input'),
        to = t.min,
        b = btn('', '', function () {
          act({ k: t.k, do: 'raise', to: to });
        }),
        pre = el('div', 'pair presets');
      var set = function (v) {
        to = Math.max(t.min, Math.min(t.max, v));
        if (to < t.max && to > t.min) to = Math.max(t.min, (Math.round((to / t.bb) * 2) * t.bb) / 2);
        if (to >= t.max) to = t.max;
        r.value = to;
        b.textContent = to === t.max ? 'All in! ' + num(to) : (t.high ? 'Raise to ' : 'Bet ') + num(to);
      };
      r.type = 'range';
      r.min = t.min;
      r.max = t.max;
      r.step = 1;
      r.setAttribute('aria-label', 'Bet size');
      r.oninput = function () {
        set(+r.value);
      };
      [
        ['Min', t.min],
        ['Half pot', t.high + (t.pot + t.owes) / 2],
        ['Pot', t.high + t.pot + t.owes],
        ['All in', t.max],
      ].forEach(function (q) {
        put(
          pre,
          btn('ghost', q[0], function () {
            set(q[1]);
          })
        );
      });
      set(t.min);
      if (t.max > t.min) put(m, pre, r);
      put(m, b);
    }
    put(m, el('p', 'small', 'Pot ' + num(t.pot)));
  }
  peek = btn('ghost', hidden ? 'Show my cards' : 'Hide my cards', function () {
    hidden = !hidden;
    peek.textContent = hidden ? 'Show my cards' : 'Hide my cards';
    deal();
    m.querySelector('.best').textContent = hidden ? '' : p.hint || '';
  });
  put(m, peek);
}
