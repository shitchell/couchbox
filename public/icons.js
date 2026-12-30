// 48x48 line icons, drawn here because old TV browsers have few emoji. A game can also bring its own (exports.icon), so that a new
// one needs no change here: that would reload every screen, and mute the TV.
var ICONS = {
  comeback: '<path d="M6 8h36v24H22l-9 9v-9H6z"/><path d="M14 17h20M14 24h12"/>',
  doodle: '<path d="M8 40l3-11L33 7l8 8-22 22z"/><path d="M28 12l8 8"/>',
  fib: '<path d="M5 14c12-4 26-4 38 0 0 14-7 20-13 20-4 0-4-5-6-5s-2 5-6 5C12 34 5 28 5 14z"/><path d="M13 21c3-2 5-2 7 0M28 21c2-2 4-2 7 0"/>',
  trivia: '<circle cx="24" cy="24" r="19"/><path d="M18 19c0-8 12-8 12 0 0 5-6 5-6 10M24 34v1"/>',
  brawl: '<circle cx="15" cy="20" r="9"/><circle cx="34" cy="20" r="9"/><path d="M4 40h40"/>',
  telephone: '<path d="M5 14h11v18H5zM32 14h11v18H32z"/><path d="M16 23c4 8 12-8 16 0"/>',
  oddone:
    '<circle cx="13" cy="14" r="7"/><circle cx="35" cy="14" r="7"/><circle cx="13" cy="35" r="7"/><path d="M28 28h14v14H28z"/>',
  pin: '<path d="M24 44C13 30 10 25 10 18a14 14 0 0 1 28 0c0 7-3 12-14 26z"/><circle cx="24" cy="18" r="5"/>',
  mindreader:
    '<path d="M17 42v-7c-6-3-9-8-9-14a16 16 0 0 1 32 0c0 6-3 11-9 14v7z"/><path d="M24 28c-6-4-8-6-8-9 0-4 6-5 8-1 2-4 8-3 8 1 0 3-2 5-8 9z"/>',
  maze: '<path d="M7 7h34v34H15"/><path d="M7 7v34M16 16h16v16H24M16 16v16"/>',
  blast: '<circle cx="20" cy="29" r="14"/><path d="M30 19l5-5M35 14c2-4 5-4 7-2M42 5v1M45 10v1M37 6v1"/>',
  poker: '<path d="M24 5C17 14 7 19 7 28a8.5 8.5 0 0 0 15 5.5L19 43h10l-3-9.5A8.5 8.5 0 0 0 41 28c0-9-10-14-17-23z"/>',
  snake: '<path d="M8 40h24a7 7 0 0 0 0-14H16a7 7 0 0 1 0-14h18"/><circle cx="37" cy="12" r="4"/>',
  farm: '<circle cx="15" cy="32" r="10"/><circle cx="37" cy="36" r="6"/><path d="M15 32v.1M8 22V8h15v14h18v8M33 22V12"/>',
  hop: '<circle cx="24" cy="36" r="8"/><path d="M5 40C6 4 42 4 43 40M36 34l7 7 4-8"/><path d="M4 45h40"/>',
  scribble:
    '<path d="M6 12h22v28H6z"/><path d="M12 32c0-10 9-14 9-7s-7 5-4-3"/><path d="M34 9a13 13 0 0 1 8 13M42 22l-5-4M42 22l3-6"/>',
  battle:
    '<circle cx="12" cy="36" r="7"/><path d="M19 29L31 17M36 12l2-2"/><path d="M34 26l8 8M42 26l-8 8M8 10h12M14 4v12" />',
  clock: '<circle cx="24" cy="24" r="19"/><path d="M24 12v12l8 5"/>',
  lock: '<path d="M10 22h28v20H10z" fill="#fff"/><path d="M15 21v-6a9 9 0 0 1 18 0v6"/>',
  unlock: '<path d="M10 22h28v20H10z" fill="#fff"/><path d="M15 21v-6a9 9 0 0 1 17-4"/>',
  // Points, and betting them. Tilted, so it isn't taken for "Surprise me".
  dice:
    '<g transform="rotate(-14 24 24)"><path d="M15 8h18a7 7 0 0 1 7 7v18a7 7 0 0 1-7 7H15a7 7 0 0 1-7-7V15a7 7 0 0 1 7-7z"/>' +
    '<path d="M16 16v.1M24 24v.1M32 32v.1" stroke-width="7.6"/></g>',
  // On the drawing pad
  undo: '<path d="M16 8L6 18l10 10"/><path d="M7 18h20a12 12 0 0 1 0 24H16"/>',
  turn: '<path d="M8 24h18v18H8z"/><path d="M16 12h12a12 12 0 0 1 12 12v8M32 25l8 8 7-8"/>',
  done: '<path d="M7 26l11 12L41 11" stroke-width="7"/>',
  random: '<path d="M8 8h32v32H8z"/><path d="M16 16v1M32 16v1M24 24v1M16 32v1M32 32v1" stroke-width="5"/>',
};
// own: what a game brought
function icon(id, own) {
  var s = el('span', 'icon');
  s.innerHTML =
    '<svg viewBox="0 0 48 48" width="100%" height="100%" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">' +
    (own || ICONS[id] || ICONS.random) +
    '</svg>';
  return s;
}
// On the menu, after the name of a game that was only just made
function freshTag(g) {
  return g.fresh ? el('span', 'fresh', g.fresh) : null;
}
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

function heart(full) {
  var e = el('span', 'heart' + (full ? ' full' : ''));
  e.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="' + SUITS.h + '"/></svg>';
  return e;
}
