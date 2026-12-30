// The card table on the TV, for every kind of Points Poker: the shared cards or the dealer's, and everybody's seat.
function table(p, m) {
  var t = el('div', 'table'),
    b,
    s = el('div', 'seats'),
    i;
  m.className = p.seats.length > 8 ? 'many' : '';
  if (p.dealer) {
    m.className += ' blackjack';
    b = el('div', 'board');
    p.dealer.cards.forEach(function (c) {
      put(b, playingCard(c));
    });
    for (i = p.dealer.cards.length; i < 2; i++) put(b, playingCard('', 'ghosted'));
    put(t, b);
    put(b, el('span', 'sum', p.dealer.sum));
  } else if (p.board) {
    b = el('div', 'board');
    for (i = 0; i < 5; i++) put(b, p.board[i] ? playingCard(p.board[i]) : playingCard('', 'ghosted'));
    put(t, b);
  }
  if (p.pot) put(t, el('div', 'pot', T('Pot {n}', { n: p.pot })));
  put(t, el('div', 'msg', p.msg));
  p.seats.forEach(function (q) {
    var e = el('div', 'seat' + (q.turn ? ' turn' : '') + (q.win ? ' win' : '') + (q.out ? ' gone' : '')),
      top = el('div', 'top'),
      said = el('div', 'said', q.said),
      h = el(
        'div',
        'hand' + (q.cards && q.cards.length > 4 ? ' long' : '') + (q.cards && q.cards.length > 6 ? ' longer' : '')
      );
    e.style.background = q.color;
    top.appendChild(
      put(
        put(el('span'), face(q), document.createTextNode(q.name)),
        q.dealer ? el('span', 'btnd', T('D##the dealer')) : null
      )
    );
    put(top, el('b', '', q.stack));
    if (q.bet) said.insertBefore(el('span', 'bet', q.bet), said.firstChild);
    if (q.cards)
      q.cards.forEach(function (c) {
        put(h, playingCard(c));
      });
    else for (i = 0; i < q.back; i++) put(h, playingCard(''));
    if (q.sum) h.insertBefore(el('span', 'sum', q.sum), h.firstChild);
    put(e, top, said, h);
    put(s, e);
  });
  put(m, put(t, s));
}
SCREENS.poker = {
  show: function (v, m) {
    table(v.poker, m);
  },
};
