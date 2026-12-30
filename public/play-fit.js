// What fits on the phone's screen: controls get the room that's left above the bar, and the bar gets out of the keyboard's way.

// ---- controls. A joystick, a pad or a map has to be in view as a whole, with the buttons that belong to it, as swiping on it doesn't
// scroll. So these make it smaller when needed: on a phone that's sideways, or with the TV on top. fitted(fn): fn sizes the control
// that's on the page now. It's called at once, and again when the screen changes.
var refit = null;
function fitted(fn) {
  refit = fn;
  if (fn) fn();
}
var GAP = 8, // between it and the bar
  SHOP = 64; // what the row of power-ups takes. It comes and goes during a round, so its place is kept
// How far down from the top of e there's room, if what's below it up to the end of last has to be in view too.
function roomFor(e, last) {
  var r = e.getBoundingClientRect(),
    more = last ? last.getBoundingClientRect().bottom - r.bottom : 0;
  // clientHeight, unlike innerHeight, stays the same when the browser's own bar slides away.
  return document.documentElement.clientHeight - barHeight() - GAP - more - (r.top + window.pageYOffset);
}
function barHeight() {
  return typing ? 0 : $('bar').offsetHeight; // while typing it's at the top, and part of the page
}
// all: take everything there is, as no power-ups are sold in this game.
function fitHeight(e, last, all) {
  var most, room;
  e.style.height = e.style.minHeight = '';
  most = e.offsetHeight; // what play.css would like
  room = roomFor(e, last);
  if (!all && room - SHOP > 180) room -= SHOP;
  e.style.minHeight = 0;
  e.style.height = Math.max(110, Math.min(most, room)) + 'px';
}
// For what's square.
function fitWidth(e, last) {
  e.style.width = '';
  e.style.width = Math.max(150, Math.min(e.offsetWidth, roomFor(e, last))) + 'px';
}
// The colors and buttons go below the drawing, or beside it when that leaves more room to draw.
function fitDrawing(box, cv, tools) {
  var below, beside;
  box.className = 'drawing';
  cv.style.width = '';
  below = Math.min(box.clientWidth, roomFor(cv, tools));
  box.className = 'drawing beside';
  cv.style.width = 0;
  beside = Math.min(box.clientWidth - tools.offsetWidth - GAP, roomFor(box));
  if (below >= beside) box.className = 'drawing';
  cv.style.width = Math.max(150, below, beside) + 'px';
}

// ---- the keyboard. Some browsers make the page shorter for it and others lay it over the page, so look at both. With it up, the bar
// goes back to the top of the page (play.css): the clock and the horn stay in view, and nothing is between the text and the keyboard.
var typing = false;
var tallest = {}; // screen width -> how much we've seen of the page at most, so how much there is without a keyboard
function isTyping() {
  var v = window.visualViewport,
    width = window.innerWidth,
    now = Math.min(window.innerHeight, v ? v.height * v.scale : Infinity),
    e = document.activeElement,
    text = e && (e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !/^(range|checkbox)$/.test(e.type)));
  if (!text) tallest[width] = Math.max(tallest[width] || 0, now);
  if (!text) return false;
  if (!tallest[width]) return typing; // turned with the keyboard up: it still is
  return tallest[width] - now > 120; // more than a browser's own bars take
}
function measure() {
  var was = typing;
  typing = isTyping();
  if (was !== typing) {
    document.documentElement.classList.toggle('typing', typing);
    if (typing) document.activeElement.scrollIntoView({ block: 'center' }); // with the question above it and the button below
  }
  fitSheet();
  fitTv();
  sizeMenu();
  if (refit) refit();
}
// Where the keyboard lies over the page, a sheet ends above it. And where that moved the page up, it starts at what can be seen.
function fitSheet() {
  var v = window.visualViewport,
    over = typing && v && v.scale < 1.01,
    under = over ? window.innerHeight - v.offsetTop - v.height : 0,
    box = $('modal');
  box.style.bottom = under > 1 ? under + 'px' : '';
  box.style.top = '';
  if (over && v.offsetTop > parseFloat(getComputedStyle(box).top)) box.style.top = v.offsetTop + 'px';
  // On its side, or with the TV on top: a long list needs the room more than its title does.
  box.classList.toggle('low', typing || box.clientHeight < 460);
  centerSheet(box);
}
// Every sheet is in the middle of what can be seen of the page: between the TV on top, or the top of the screen, and the bar or the
// keyboard. One that's too tall starts at the top and scrolls. When it grows or shrinks while it's open it stays where it is, if it
// can, as somebody may be tapping on it.
var sheetTop = null, // how far down it begins. null: it was just opened (openModal)
  sheetRoom = 0;
function centerSheet(box) {
  var sheet = box.firstChild,
    css = getComputedStyle(box),
    room = box.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom),
    spare;
  if (!sheet) return;
  spare = Math.max(0, room - sheet.offsetHeight);
  if (sheetTop === null || room !== sheetRoom) sheetTop = spare / 2;
  sheetRoom = room;
  sheet.style.marginTop = Math.min(sheetTop, spare) + 'px';
}
// Once everything has loaded: play.js calls it.
function watchScreen() {
  window.addEventListener('resize', measure);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', measure);
    window.visualViewport.addEventListener('scroll', fitSheet); // an iPhone moves the page up a bit
  }
  measure();
}
