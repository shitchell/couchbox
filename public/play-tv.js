// The TV on top of the phone's page: a switch in the settings, for this phone only. It's the real TV page, laid out as on a TV and
// made smaller. It's called a peek there and on the server: no sound, not remembered, and not counted as a TV.
var tvRoom = null; // the room we're in, or null on the join page

function tvOnTop(on) {
  if (on !== undefined) {
    store('tvtop', on ? '1' : null);
    showTv(tvRoom);
  }
  return store('tvtop') === '1';
}
function showTv(code) {
  var box = $('tvtop'),
    on = !!code && tvOnTop(),
    f = box.firstChild;
  tvRoom = code;
  if (on === !!f && (!on || f.room === code)) return;
  clear(box); // a new one for each room: another address in the same one would become a step for the back button
  if (on) {
    f = el('iframe');
    f.room = code;
    f.src = '/tv?c=' + code + '&peek';
    f.title = T('TV on top');
    f.tabIndex = -1; // to look at only: touches and keys are for the phone's page
    f.setAttribute('inert', '');
    f.setAttribute('scrolling', 'no');
    put(box, f);
  }
  document.documentElement.classList.toggle('tvtop', on);
  measure();
}
function fitTv() {
  var f = $('tvtop').firstChild,
    scale;
  if (!f) return;
  scale = f.parentNode.clientWidth / 1280; // its size in play.css
  f.style.transform = 'scale(' + scale + ')';
}
