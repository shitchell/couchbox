// The page that sw.js shows in place of ours when the server can't be reached. It goes away by itself when that's over.
(function () {
  var button = el('button', '', ''),
    asking = false,
    mine;
  try {
    mine = JSON.parse(store('me')).prefs.lang;
  } catch (e) {
    mine =
      store('lang') ||
      (/^(fil|tl)\b/i.test(navigator.language) ? 'tl' : /^zh\b/i.test(navigator.language) ? 'zh' : 'en'); // as startLang() in play-forms.js
  }
  setLang(mine);
  function look() {
    var stop, timer;
    if (asking) return;
    stop = new AbortController(); // or a server that never answers would keep us waiting for good
    timer = setTimeout(function () {
      stop.abort();
    }, 10000);
    asking = true;
    // Not the page itself: sw.js would answer that.
    fetch('/app.webmanifest', { cache: 'no-store', signal: stop.signal }).then(
      function (answer) {
        asking = false;
        clearTimeout(timer);
        if (answer.ok) location.reload();
      },
      function () {
        asking = false;
        clearTimeout(timer);
      }
    );
  }
  button.type = 'button';
  button.textContent = T('Try again');
  button.onclick = function () {
    location.reload();
  };
  put(
    $('main'),
    el('h1', 'logo', 'Couchbox'),
    el('h1', '', T('Can\u2019t reach Couchbox right now')),
    el('p', '', T('Check your wifi or mobile data. If that\u2019s fine, Couchbox may be taking a short break.')),
    el('p', '', T('Your points and history are safe. This page tries again by itself.')),
    button
  );
  setInterval(look, 4000);
  window.addEventListener('online', look);
})();
