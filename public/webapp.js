// Couchbox as an app on the home screen. Only where browsers allow it: over https, or on localhost. At home on plain http nothing
// happens here. The TV's page has none of this.
var webapp = (function () {
  var secure = window.isSecureContext === true,
    ask = null; // the browser's own question, for when somebody wants it
  // Without https an installed page would only be a bookmark that looks like an app.
  if (!secure)
    [].forEach.call(document.querySelectorAll('.webapp'), function (e) {
      e.parentNode.removeChild(e);
    });
  if (secure && navigator.serviceWorker)
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(null, function () {}); // private windows, for one
    });
  function changed() {
    if (modal === settingsModal) drawModal();
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); // it's in the settings: nobody gets asked in the middle of a game
    ask = e;
    changed();
  });
  window.addEventListener('appinstalled', function () {
    ask = null;
    changed();
  });
  function howOnIphone() {
    var steps = el('ol', 'steps');
    [T('Tap your browser\u2019s Share button'), T('Tap Add to Home Screen'), T('Open Couchbox from there')].forEach(
      function (text) {
        put(steps, el('li', '', text));
      }
    );
    return {
      title: T('Install Couchbox'),
      note: T('Then it opens like any other app.'),
      buttons: [steps, el('p', 'small', T('The app starts empty, and asks if you want to bring your player.'))],
    };
  }
  return {
    // Is this the app?
    on: function () {
      return navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    },
    // navigator.standalone: false in a browser on an iPhone or iPad, true in the app, and not there on anything else.
    can: function () {
      return !!ask || (secure && navigator.standalone === false);
    },
    button: function () {
      return btn(
        'ghost',
        T('Install Couchbox'),
        function () {
          if (!ask) return openModal(howOnIphone, settingsModal);
          ask.prompt();
          ask = null; // it can be asked once
          changed();
        },
        T('Open it like an app, from your home screen')
      );
    },
  };
})();
