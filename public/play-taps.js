// A tap is finger down, finger up, then a click, and the page can be drawn again in between. A mouse then clicks nothing, and a finger
// clicks whatever is there by now: nothing, or a button that means something else. So new pages wait while a button is being pressed.
// taps.wait(draw): calls draw, now or right after the tap. Only the newest one, as each is a whole page. test/lost-tap.js
var taps = (function () {
  var HOLD = 600, // ms. Longer than a tap: from then on it's somebody resting a finger, and the page goes on
    CLICK = 350, // how long after letting go a slow phone may take to click
    MOVED = 12, // px: this is scrolling, not a tap
    pressed = null, // {button, text, x, y, up: when it was let go}: until its click
    held = false,
    next = null,
    touched = 0, // when there last was a finger
    timer;
  function go() {
    var draw = next;
    clearTimeout(timer);
    held = false;
    next = null;
    if (draw) draw();
  }
  function goIn(ms) {
    clearTimeout(timer);
    timer = setTimeout(go, ms);
  }
  function down(e) {
    if (e.touches) touched = Date.now();
    else if (Date.now() - touched < 1000) return; // a finger's tap also gets a mouse's events, just before the click
    if (held) return; // another finger doesn't make it wait longer
    var at = e.touches ? e.touches[0] : e,
      button = e.target.closest && e.target.closest('button');
    pressed = null;
    // What acts on touching (a big button, a joystick, the horn) has blocked the rest, and never gets a click.
    if (!button || e.defaultPrevented) return;
    pressed = { button: button, text: button.textContent, x: at.clientX, y: at.clientY };
    held = true;
    goIn(HOLD);
  }
  function move(e) {
    var at = e.touches ? e.touches[0] : e;
    if (pressed && Math.max(Math.abs(at.clientX - pressed.x), Math.abs(at.clientY - pressed.y)) > MOVED) cancel();
  }
  function cancel() {
    pressed = null;
    go();
  }
  function up(e) {
    if (e.touches) touched = Date.now();
    if (pressed && !pressed.up) pressed.up = Date.now();
    if (held) goIn(CLICK);
  }
  // Somebody held on for longer than HOLD, and another button is there now: that's not the one they pressed.
  function click(e) {
    var was = pressed,
      button = e.target.closest && e.target.closest('button');
    pressed = null;
    if (held) goIn(0); // in case the button keeps the click to itself: see clicked
    if (!was || !was.up || Date.now() - was.up > CLICK) return; // another click, such as a keyboard's
    if (!button || document.contains(was.button) || button.textContent === was.text) return;
    e.stopPropagation();
    e.preventDefault();
  }
  // The button has done its work.
  function clicked() {
    if (held) go();
  }
  // false, and not {passive: true}: an old browser takes that for 'capture', which would come before what blocks the rest.
  document.addEventListener('touchstart', down, false);
  document.addEventListener('mousedown', down, false);
  document.addEventListener('touchmove', move, false);
  document.addEventListener('touchend', up, true);
  document.addEventListener('mouseup', up, true);
  document.addEventListener('touchcancel', cancel, true);
  document.addEventListener('click', click, true);
  window.addEventListener('click', clicked, false);
  return {
    wait: function (draw) {
      next = draw;
      if (!held) go();
    },
  };
})();
