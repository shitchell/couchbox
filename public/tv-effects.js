// Sounds, honks and confetti.
var ac = null;

// Browsers keep a page silent until somebody clicks it or presses a key, again after every reload. Say so on screen.
function wakeSound() {
  if (peek) return showSound();
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      ac.onstatechange = showSound;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch (e) {}
  showSound();
}
function showSound() {
  $('quiet').style.display = ac && ac.state === 'suspended' ? 'block' : 'none';
}
['keydown', 'click'].forEach(function (event) {
  document.addEventListener(event, function () {
    var was = ac && ac.state;
    wakeSound();
    if (was === 'suspended')
      setTimeout(function () {
        tone(520, 0.15);
      }, 150);
  });
});
wakeSound();

function tone(f, d, w) {
  try {
    if (!ac || ac.state !== 'running') return;
    var o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime + (w || 0);
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + d);
  } catch (e) {}
}

var honks = {};
// Everything that can come all at once goes through here, so it doesn't get too loud together.
var squash = null;
function loudness() {
  if (!squash) {
    squash = ac.createDynamicsCompressor();
    squash.connect(ac.destination);
  }
  return squash;
}

function honk(h) {
  if (ac && ac.state === 'running')
    try {
      if (honks[h.id]) honks[h.id].gain.setTargetAtTime(0, ac.currentTime, 0.02); // a new honk cuts off your last one
      honks[h.id] = playHorn(ac, loudness(), h.snd);
    } catch (e) {}
  var fx = $('fx'),
    x = 8 + Math.random() * 74,
    p = pill('honk', h),
    i;
  p.style.left = x + '%';
  put(fx, p);
  centerText(fx);
  setTimeout(function () {
    fx.removeChild(p);
  }, 1300);
  if (h.n >= 2)
    for (i = 0; i < 22 && fx.children.length < 130; i++) fleck(fx, x + 5, i % 3 ? h.color : INK[1 + (i % 5)]);
  if (h.n >= 5) {
    $('main').classList.remove('shake');
    void $('main').offsetWidth;
    $('main').classList.add('shake');
  }
}

function fleck(fx, x, color) {
  var e = el('div', 'fleck'),
    a = -Math.PI * (0.1 + 0.8 * Math.random()),
    d = 10 + Math.random() * 28;
  e.style.background = color;
  e.style.left = x + '%';
  e.style.bottom = '11vw';
  put(fx, e);
  void e.offsetWidth;
  e.style.transform =
    'translate(' + Math.cos(a) * d + 'vw,' + Math.sin(a) * d + 'vw) rotate(' + Math.round(Math.random() * 900) + 'deg)';
  e.style.opacity = 0;
  setTimeout(function () {
    fx.removeChild(e);
  }, 1150);
}
