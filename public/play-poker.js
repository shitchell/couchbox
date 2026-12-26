// Your cards and betting controls.
var hidden = false;

function pokerForm(m, p) {
  var mine = el('div', 'mycards' + (p.hole.length > 3 ? ' five' : '') + (p.folded ? ' folded' : '')),
    hand = p.hole.join(''),
    picked = (p.draw && draft('swap', hand)) || [], // places in your hand
    go,
    t = p.turn,
    shared,
    peek;
  function num(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
  }
  function swapLabel() {
    if (!picked.length) return T('Keep them all');
    return picked.length > 1 ? T('Swap {n} cards', { n: picked.length }) : T('Swap 1 card');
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
        else toast(T('Up to 3 cards'));
        draft('swap', hand, picked);
        b.firstChild.className = 'pc' + (picked.indexOf(i) >= 0 ? ' pick' : '');
        go.textContent = swapLabel();
      });
      put(mine, put(b, playing(c, picked.indexOf(i) >= 0 ? 'pick' : '')));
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
    go = btn('', swapLabel(), function () {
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
        btn('fold', T('Fold'), function () {
          function fold() {
            act({ k: t.k, do: 'fold' });
          }
          if (t.owes) fold();
          else
            confirmModal(function () {
              return { title: T('Fold anyway?'), note: T('You can check for free.'), yes: T('Fold') };
            }, fold);
        }),
        btn('call', t.owes ? T('Call {n}', { n: num(t.owes) }) : T('Check##poker'), function () {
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
        b.textContent =
          to === t.max
            ? T('All in! {n}', { n: num(to) })
            : t.high
              ? T('Raise to {n}', { n: num(to) })
              : T('Bet {n}', { n: num(to) });
      };
      function choose(v) {
        set(v);
        draft('raise', t.k, to);
      }
      r.type = 'range';
      r.min = t.min;
      r.max = t.max;
      r.step = 1;
      r.setAttribute('aria-label', T('Bet size'));
      r.oninput = function () {
        choose(+r.value);
      };
      [
        [T('Min'), t.min],
        [T('Half pot'), t.high + (t.pot + t.owes) / 2],
        [T('Pot'), t.high + t.pot + t.owes],
        [T('All in'), t.max],
      ].forEach(function (q) {
        put(
          pre,
          btn('ghost', q[0], function () {
            choose(q[1]);
          })
        );
      });
      set(draft('raise', t.k) || t.min);
      if (t.max > t.min) put(m, pre, r);
      put(m, b);
    }
    put(m, el('p', 'small', T('Pot {n}', { n: num(t.pot) })));
  }
  peek = btn('ghost', hidden ? T('Show my cards') : T('Hide my cards'), function () {
    hidden = !hidden;
    peek.textContent = hidden ? T('Show my cards') : T('Hide my cards');
    deal();
    m.querySelector('.best').textContent = hidden ? '' : p.hint || '';
  });
  put(m, peek);
}
