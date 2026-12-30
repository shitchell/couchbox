// Your cards and betting controls, for every kind of Points Poker.
var hidden = false;

// How much: a slider, a few steps to tap, and the button that does it.
// o: {key, min, max, step, start, steps: [[label, amount]], say(text of the amount), send(amount)}
function amountForm(m, o) {
  var r = el('input'),
    to = o.min,
    b = btn('', '', function () {
      o.send(to);
    }),
    pre = el('div', 'pair presets');
  function set(v) {
    to = Math.max(o.min, Math.min(o.max, v));
    if (to < o.max && to > o.min) to = Math.max(o.min, Math.min(o.max, Math.round(to / o.step) * o.step));
    r.value = to;
    b.textContent = to === o.max ? T('All in! {n}', { n: commas(to) }) : o.say(commas(to));
  }
  function choose(v) {
    set(v);
    draft('raise', o.key, to);
  }
  r.type = 'range';
  r.min = o.min;
  r.max = o.max;
  r.step = 1;
  r.setAttribute('aria-label', T('Bet size'));
  r.oninput = function () {
    choose(+r.value);
  };
  o.steps.forEach(function (q) {
    put(
      pre,
      btn('ghost', q[0], function () {
        choose(q[1]);
      })
    );
  });
  set(draft('raise', o.key) || o.start);
  if (o.max > o.min) put(m, pre, r);
  put(m, b);
}
// Blackjack, before the cards: any part of what you have at the table.
function stakeForm(m, s) {
  amountForm(m, {
    key: 'blackjack ' + s.k,
    min: s.min,
    max: s.max,
    step: s.step,
    start: s.start,
    steps: [
      [T('Min'), s.min],
      [T('A quarter'), s.max / 4],
      [T('Half'), s.max / 2],
      [T('All in'), s.max],
    ],
    say: function (n) {
      return T('Bet {n}', { n: n });
    },
    send: function (n) {
      act({ k: s.k, bet: n });
    },
  });
}

// p.stake: only choose a bet. p.open: everybody can see these cards, so there's nothing to hide.
function pokerForm(m, p) {
  if (p.stake) {
    stakeForm(m, p.stake);
    return;
  }
  var mine = el('div', 'mycards' + (p.hole.length > 3 ? ' five' : '') + (p.folded ? ' folded' : '')),
    hand = p.hole.join(''),
    picked = (p.draw && draft('swap', hand)) || [], // places in your hand
    go,
    t = p.turn,
    shared,
    peek;
  function swapLabel() {
    if (!picked.length) return T('Keep them all');
    return picked.length > 1 ? T('Swap {n} cards', { n: picked.length }) : T('Swap 1 card');
  }
  function deal() {
    clear(mine);
    p.hole.forEach(function (c, i) {
      if (!p.draw) {
        put(mine, playingCard(hidden && !p.open ? '' : c));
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
      put(mine, put(b, playingCard(c, picked.indexOf(i) >= 0 ? 'pick' : '')));
    });
  }
  deal();
  put(m, mine);
  if (p.board && p.board.length) {
    if (p.label) put(m, el('div', 'small', p.label));
    shared = el('div', 'shared');
    p.board.forEach(function (c) {
      put(shared, playingCard(c));
    });
    put(m, shared);
  }
  put(m, el('div', 'best', hidden && !p.open ? '' : p.hint || ''));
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
        btn('call', t.owes ? T('Call {n}', { n: commas(t.owes) }) : T('Check##poker'), function () {
          act({ k: t.k, do: 'call' });
        })
      )
    );
    if (t.raise) {
      amountForm(m, {
        key: t.k,
        min: t.min,
        max: t.max,
        step: t.bb / 2,
        start: t.min,
        steps: [
          [T('Min'), t.min],
          [T('Half pot'), t.high + (t.pot + t.owes) / 2],
          [T('Pot'), t.high + t.pot + t.owes],
          [T('All in'), t.max],
        ],
        say: function (n) {
          return t.high ? T('Raise to {n}', { n: n }) : T('Bet {n}', { n: n });
        },
        send: function (to) {
          act({ k: t.k, do: 'raise', to: to });
        },
      });
    }
    put(m, el('p', 'small', T('Pot {n}', { n: commas(t.pot) })));
  }
  if (p.open) return;
  peek = btn('ghost', hidden ? T('Show my cards') : T('Hide my cards'), function () {
    hidden = !hidden;
    peek.textContent = hidden ? T('Show my cards') : T('Hide my cards');
    deal();
    m.querySelector('.best').textContent = hidden ? '' : p.hint || '';
  });
  put(m, peek);
}

CONTROLS.poker = {
  form: pokerForm,
  first: true,
  asks: function (v) {
    return v.poker.turn || v.poker.draw;
  },
};
