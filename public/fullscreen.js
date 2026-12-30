// Full screen, on the TV page and on phones. Browsers only allow it on a click or a key, and forget it when the page reloads.
// So the TV has a button (a real TV goes full screen on the first press of OK), phones have a switch in their settings, and
// if a reload ended it, the next tap brings it back. Whoever left it themselves is left alone.
var full = (function () {
  var root = document.documentElement, // all of it, or pop-ups and sheets wouldn't show
    enter = root.requestFullscreen || root.webkitRequestFullscreen, // the second is for a TV from 2017, and older Safari
    leave = document.exitFullscreen || document.webkitExitFullscreen,
    allowed = document.fullscreenEnabled || document.webkitFullscreenEnabled, // never on an iPhone
    isTv = !!$('full'), // the page, on whatever device
    remote = isTv && /SMART-TV|SmartTV|Tizen.*TV|Web0S/i.test(navigator.userAgent), // a real TV, as in server.js
    // An iPad ends full screen when you swipe down, which is how half of our games are played.
    swipes =
      !isTv && (/iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)),
    refused = peek, // on top of a phone's page (play-tv.js), which has its own switch
    busy = false, // asked, and no answer yet
    reloading = false,
    api = { told: function () {} }; // told(refused): something changed

  // For this tab only, reloads included: 'yes' while it's full, 'no' after somebody left.
  function wish(value) {
    try {
      if (value) sessionStorage.setItem('full', value);
      return sessionStorage.getItem('full');
    } catch (e) {
      return null;
    }
  }
  function wanted() {
    var w = wish();
    return w ? w === 'yes' : remote;
  }
  api.can = function () {
    return !!(enter && leave && allowed) && !swipes && !refused;
  };
  api.on = function () {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  };
  api.toggle = function () {
    if (busy || !api.can()) return;
    var p;
    busy = true;
    setTimeout(function () {
      busy = false; // some old browsers never answer
    }, 1000);
    if (api.on()) leave.call(document);
    else {
      p = enter.call(root);
      if (p && p.then) p.then(null, failed);
    }
  };
  function failed() {
    if (!busy) return; // told by an event and by a promise
    busy = false;
    refused = true;
    api.told(true);
  }
  function changed() {
    busy = false;
    if (api.on()) wish('yes');
    else if (!reloading && !document.hidden && !(window.lock && lock.on())) wish('no'); // a child who left it by accident gets it back
    api.told();
  }
  function tapped() {
    if (!api.on() && !busy && wanted() && !byBrowser()) api.toggle();
  }
  // F11: nothing left for us to do, and nothing we could undo.
  function byBrowser() {
    return !api.on() && window.matchMedia('(display-mode: fullscreen)').matches;
  }
  api.offer = function () {
    return api.can() && !api.on() && !byBrowser();
  };
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (e) {
    document.addEventListener(e, changed);
  });
  ['fullscreenerror', 'webkitfullscreenerror'].forEach(function (e) {
    document.addEventListener(e, failed);
  });
  window.addEventListener('beforeunload', function () {
    reloading = true;
  });
  document.addEventListener('click', function (e) {
    if (!/INPUT|TEXTAREA/.test(e.target.tagName)) tapped(); // not while the keyboard comes up
  });
  document.addEventListener('keydown', function (e) {
    // OK on a remote. On a button it's a click as well.
    if (e.keyCode === 13 && !/INPUT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)) tapped();
  });
  return api;
})();

function showFull(refused) {
  if (refused === true) $('full').textContent = T('Full screen doesn’t work here');
  else
    $('full').innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/></svg>';
  $('full').setAttribute('aria-label', refused === true ? T('Full screen doesn’t work here') : T('Full screen'));
  $('full').title = refused === true ? '' : T('Full screen');
  $('full').style.display = refused === true || full.offer() ? 'block' : 'none';
  if (refused === true) setTimeout(showFull, 4000);
}
if ($('full')) {
  $('full').onclick = full.toggle;
  full.told = function (refused) {
    showFull(refused);
    fit();
  };
  window.addEventListener('resize', showFull);
  showFull();
} else
  full.told = function (refused) {
    if (refused) toast(T('Full screen doesn’t work here'), 'bad');
    if (modal && !modalKeeps) drawModal(); // the switch may be on screen
  };
