// Playing cards, for the TV and phones.
var SUITS = {
  s: 'M12 2C8 7 3 10 3 15a4.5 4.5 0 0 0 8 2.8L9.5 22h5L13 17.8A4.5 4.5 0 0 0 21 15c0-5-5-8-9-13z',
  h: 'M12 21C5 15 2 12 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 4-3 7-10 13z',
  d: 'M12 2l8 10-8 10-8-10z',
  c: 'M12 2a4.6 4.6 0 0 0-4 7 4.6 4.6 0 1 0 3 7.6L9.5 22h5L13 16.6A4.6 4.6 0 1 0 16 9a4.6 4.6 0 0 0-4-7z',
};
function cardName(rank, suit) {
  if (suit === 's') return T('{rank} of spades', { rank: rank });
  if (suit === 'h') return T('{rank} of hearts', { rank: rank });
  if (suit === 'd') return T('{rank} of diamonds', { rank: rank });
  return T('{rank} of clubs', { rank: rank });
}
function playing(c, cls) {
  // a playing card; no c = face down
  var e = el('span', 'pc ' + (cls || '') + (c ? '' : ' down')),
    s = c && c.charAt(1),
    r = c && (c.charAt(0) === 'T' ? '10' : c.charAt(0)),
    g;
  if (!c) return e;
  e.style.color = s === 'h' || s === 'd' ? '#d4183d' : '#1b1b2f';
  e.setAttribute('aria-label', cardName(r, s));
  g = el('span', 'suit');
  g.innerHTML =
    '<svg viewBox="0 0 24 24" width="100%" height="100%"><path fill="currentColor" d="' + SUITS[s] + '"/></svg>';
  return put(e, el('b', '', r), g);
}
window.playingCard = playing;
