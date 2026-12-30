// The child lock, for a phone that a small child holds: nothing but the game's own controls works, until somebody holds the lock for
// 3 seconds and lets go. It's kept on this phone. The server only hears about it, so nobody has to wait for this phone.
var lock = (function () {
  var HOLD = 3000,
    TOO_LONG = 6000, // a thumb that just rests there
    LASTS = 12 * 3600000, // then it's off by itself: nobody should find an old phone locked
    // All that can be sent. So a button that's new, or that we forgot to hide, can't do any harm.
    FINE = ['join', 'act', 'j', 'horn', 'vote', 'silly', 'little'],
    button = $('padlock'),
    shown = false,
    timers = [],
    ready = false, // held for long enough: letting go opens it
    awake = null, // keeps the screen on
    api = {};

  function kept() {
    var at = +store('lock');
    return !!at && Date.now() - at >= 0 && Date.now() - at < LASTS;
  }
  // Only in a room, or on the way back to it. The join page always works, or somebody could be stuck there.
  api.on = function () {
    return kept() && (!!me.name || joining);
  };
  api.kept = kept;
  api.set = function (on) {
    store('lock', on ? String(Date.now()) : null);
    if (on) {
      closeMenu();
      closeModal();
    }
    if (document.activeElement) document.activeElement.blur();
    ignoreTaps(); // the points are where the lock was
    net.send({ t: 'little', on: on });
    api.show();
  };
  // Lets only what's fine through while it's locked.
  api.guard = function (send) {
    return function (m) {
      return api.on() && FINE.indexOf(m.t) < 0 ? false : send(m);
    };
  };
  // With every view, and now and then: it may have run out.
  api.show = function () {
    var on = api.on();
    if (on === shown) return;
    shown = on;
    document.documentElement.classList.toggle('locked', on);
    if (refit) refit(); // some buttons come or go
    cancel();
    if (on) {
      net.send({ t: 'little', on: true }); // the server may not know, after joining with a name
      trap();
    } else if (history.state && history.state.lock) history.back(); // our own step: see trap()
    stayAwake();
  };

  // ---- opening it
  function look(what) {
    button.className = what;
    clear(button);
    put(button, el('i'), icon(what === 'open' ? 'unlock' : 'lock'));
  }
  function cancel() {
    timers.forEach(clearTimeout);
    timers = [];
    ready = false;
    look('');
  }
  function press() {
    if (!api.on()) return;
    cancel();
    void button.offsetWidth; // so it fills from the bottom again
    look('held');
    void button.offsetWidth;
    button.className = 'held filling';
    timers = [
      setTimeout(function () {
        ready = true;
        look('open');
        toast(T('Now let go'));
      }, HOLD),
      setTimeout(giveUp, TOO_LONG),
    ];
  }
  function giveUp() {
    if (!timers.length) return;
    cancel();
    toast(T('Hold the lock for 3 seconds, then let go'));
  }
  function release() {
    if (!ready) return giveUp();
    cancel();
    api.set(false);
    toast(T('Unlocked'));
  }
  noGestures(button);
  button.onpointerdown = function (e) {
    holdPointer(button, e);
    press();
  };
  button.onpointerup = release;
  button.onpointercancel = giveUp;
  button.onpointermove = function (e) {
    var r = button.getBoundingClientRect(),
      far = 20;
    if (e.clientX < r.left - far || e.clientX > r.right + far || e.clientY < r.top - far || e.clientY > r.bottom + far)
      giveUp();
  };
  button.onkeydown = function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!e.repeat) press();
  };
  button.onkeyup = release;
  button.onblur = giveUp;
  // A second finger, before or after: that's somebody playing.
  document.addEventListener(
    'touchstart',
    function (e) {
      if (e.touches.length > 1) giveUp();
    },
    true
  );

  // ---- what a browser does by itself. The home button, notifications and switching apps are out of a page's reach.
  ['contextmenu', 'selectstart', 'dragstart', 'dblclick', 'gesturestart'].forEach(function (type) {
    document.addEventListener(
      type,
      function (e) {
        if (api.on()) e.preventDefault();
      },
      { capture: true, passive: false }
    );
  });
  // Going back, with the button or a swipe from the side, takes this extra step and gets it again.
  function trap() {
    if (!(history.state && history.state.lock)) history.pushState({ lock: true }, '');
  }
  window.addEventListener('popstate', function () {
    if (api.on()) trap();
  });
  // Over https only, so not at home. A phone lets go of it whenever the page is out of sight.
  function stayAwake() {
    if (!shown && awake) awake.release();
    if (!shown) awake = null;
    if (!shown || document.hidden || !navigator.wakeLock) return;
    navigator.wakeLock.request('screen').then(
      function (w) {
        if (shown) awake = w;
        else w.release();
      },
      function () {} // a low battery, for one
    );
  }
  document.addEventListener('visibilitychange', stayAwake);
  setInterval(function () {
    api.show();
  }, 30000);
  return api;
})();

// Before it locks: how to open it again. v.settings.room: this is the host's phone.
function lockModal(v) {
  function choice(label, alsoFull) {
    return btn(alsoFull ? '' : 'ghost', label, function () {
      if (alsoFull) full.toggle();
      lock.set(true);
    });
  }
  return {
    title: T('Child lock'),
    note: T('Only the game and the horn will work. To unlock: hold the lock for 3 seconds, then let go.'),
    buttons: [
      v.settings && v.settings.room
        ? el('p', 'news', T('You\u2019re the host: Pause and End game are hidden until you unlock.'))
        : null,
      full.offer() ? choice(T('Lock in full screen'), true) : null,
      choice(T('Lock'), false),
    ],
  };
}
