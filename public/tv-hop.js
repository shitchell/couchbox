// Hay Hop on the TV: a lane for everybody, in two columns when there are many. The sky and the hills are drawn once.
// Lengths from the server are in units, 100 for a tractor; H.k is how many pixels one is.
var hop = null; // kept when the screen is drawn again in the middle of a round
var HAY = ['#ffe08a', '#f2c14e', '#fff3c4', '#d9a637'];

function prepHop(z) {
  var n = Math.max(1, z.lanes.length),
    columns = n > 6 ? 2 : 1,
    rows = Math.ceil(n / columns),
    H = hop || { bits: newBits(), toots: {} },
    who = {};
  H.z = z;
  H.wide = 960 / columns;
  H.high = 540 / rows;
  H.k = Math.min(1.7, H.high / 215);
  H.lanes = {};
  z.lanes.forEach(function (i, k) {
    H.lanes[i] = { x: Math.floor(k / rows) * H.wide, y: (k % rows) * H.high, floor: ((k % rows) + 0.8) * H.high };
  });
  H.cv = null; // drawn with the first picture: it needs everybody's color
  H.who = who;
  H.cheered = z.cheer ? Date.now() : 0;
  if (z.cheer) {
    sound('hooray');
    confetti(H.bits);
  }
  hop = H;
  return H;
}
function landscape(H, who) {
  var cv = el('canvas'),
    x = cv.getContext('2d'),
    i,
    L,
    p,
    k;
  cv.width = 960;
  cv.height = 540;
  for (i in H.lanes) {
    L = H.lanes[i];
    p = who[H.z.order[i]];
    x.save();
    x.beginPath();
    x.rect(L.x, L.y, H.wide, H.high);
    x.clip();
    x.fillStyle = mix('#c4ebff', p ? p.color : '#ffffff', 0.14);
    x.fillRect(L.x, L.y, H.wide, H.high);
    for (k = 0; k < 4; k++)
      disc(
        x,
        mix('#8ccb6a', '#c4ebff', 0.35),
        L.x + H.wide * (0.1 + k * 0.3),
        L.floor + H.high * 0.12,
        H.wide * 0.2,
        H.high * 0.34
      );
    for (k = 0; k < 3; k++) {
      disc(x, '#ffffff', L.x + H.wide * (0.3 + k * 0.27), L.y + H.high * (0.16 + (k % 2) * 0.08), 26 * H.k, 11 * H.k);
      disc(
        x,
        '#ffffff',
        L.x + H.wide * (0.3 + k * 0.27) + 14 * H.k,
        L.y + H.high * (0.13 + (k % 2) * 0.08),
        16 * H.k,
        11 * H.k
      );
    }
    x.fillStyle = '#69ad3c';
    x.fillRect(L.x, L.floor, H.wide, H.high);
    x.fillStyle = '#7fc44d';
    x.fillRect(L.x, L.floor, H.wide, Math.max(2, 5 * H.k));
    x.fillStyle = 'var(--night)';
    x.fillRect(L.x, L.y + H.high - 2, H.wide, 2);
    if (L.x) x.fillRect(L.x - 1, L.y, 2, H.high);
    x.restore();
  }
  return cv;
}
function hopMoved(H, f, who) {
  H.from = H.now || f;
  H.now = f;
  (f.e || []).forEach(function (e) {
    var L = H.lanes[e[1]],
      X,
      Y,
      what = e[0];
    if (!L || !who[H.z.order[e[1]]]) return;
    X = L.x + 110 * H.k;
    Y = L.floor - 40 * H.k;
    if (what === 'hop') sound('hop', 0.8 + (e[1] % 12) * 0.06);
    if (what === 'toot') {
      H.toots[e[1]] = Date.now();
      sound('toot', 0.7 + (e[1] % 12) * 0.07);
    }
    if (what === 'tumble') {
      silly();
      burst(H.bits, X + 40 * H.k, Y, 26, {
        colors: HAY,
        speed: 330 * H.k,
        up: 170 * H.k,
        g: 520 * H.k,
        life: 1.2,
        size: 11 * H.k,
        shape: 'line',
      });
    }
    if (what === 'clear' || what === 'gold') {
      floatNote(
        H.bits,
        X + 95 * H.k,
        Y - 60 * H.k,
        '+' + e[2],
        what === 'gold' ? 'var(--accent)' : '#fff',
        Math.max(18, 30 * H.k)
      );
      if (what === 'gold') {
        sound('slideUp');
        burst(H.bits, X, Y, 22, {
          colors: ['#ffd23f', '#fff', '#ff6bd6', '#7fd8ff'],
          speed: 300 * H.k,
          up: 160 * H.k,
          g: 400 * H.k,
          life: 1.1,
          size: 10 * H.k,
          shape: 'square',
        });
      }
    }
  });
}
// One tractor from the side. tumbled: how much of it, 0 to 1. high: in units.
function hopper(x, p, X, floor, k, at, high, tumbled, tilt) {
  var turn = tumbled ? tumbled * 6.283 : tilt,
    Y = floor - 45 * k - high * k - (tumbled ? Math.abs(Math.sin(tumbled * 9.42)) * 45 * k * (1.2 - tumbled) : 0),
    wheels = tumbled ? 0 : Math.floor(at / 9) % 4,
    c = Math.cos(turn),
    s = Math.sin(turn);
  stamp(x, 'shadow', X, floor + 1, 105 * k * (1 - high / 250), 'low', { flat: 0.12 });
  stamp(
    x,
    'tractorSide',
    X,
    Y,
    100 * k,
    p.color + wheels + (tumbled ? 'shut' : ''),
    { who: p, turn: (wheels * 6.283) / 20, eyes: tumbled ? 'shut' : '' },
    turn
  );
  stampFace(x, p, X + (-19 * c + 25 * s) * k, Y + (-19 * s - 25 * c) * k, 25 * k);
}
function hayBale(x, X, floor, k, n, gold, near) {
  if (gold) stamp(x, 'shine', X, floor - 34 * k, 105 * k, '', {}, Date.now() / 900);
  stamp(x, 'bale', X, floor - 33 * k, 72 * k, gold ? 'gold' : '', { gold: gold });
  // A chicken sits on some, and flutters up in time.
  if (n % 4 === 1)
    stamp(
      x,
      'chicken',
      X,
      floor - (82 + near * 45) * k - (near ? Math.abs(Math.sin(Date.now() / 60)) * 6 * k : 0),
      38 * k,
      near ? 'run' : '',
      { run: near > 0 },
      0,
      true
    );
}
function paintHop(A) {
  var H = A.hop,
    x = A.x,
    t = between(A),
    k = H.k,
    now = Date.now();
  if (!H.now) return;
  if (!H.cv) H.cv = landscape(H, A.who);
  x.drawImage(H.cv, 0, 0);
  H.now.t.forEach(function (b) {
    var L = H.lanes[b[0]],
      p = A.who[H.z.order[b[0]]],
      a = before(H.from.t, b),
      at,
      high,
      here,
      toot,
      i;
    if (!L || !p) return;
    at = glide(a[1], b[1], t);
    high = glide(a[2], b[2], t) * 0.76;
    here = L.x + 110 * k;
    toot = Math.max(0, 1 - (now - (H.toots[b[0]] || 0)) / 350);
    high += Math.sin(toot * Math.PI) * 25;
    // The ground goes by.
    x.fillStyle = '#4f8f2b';
    for (i = 170 - (at % 170); i * k < H.wide - 26 * k; i += 170)
      x.fillRect(
        Math.round(L.x + i * k),
        Math.round(L.floor + 14 * k),
        Math.round(26 * k),
        Math.max(2, Math.round(5 * k))
      );
    b[4].forEach(function (s) {
      var X = here + (s[1] - at) * k,
        far = Math.abs(s[1] - at);
      if (X > L.x + 30 * k && X < L.x + H.wide - 34 * k)
        hayBale(x, X, L.floor, k, s[0], s[2], high > 5 && far < 170 ? 1 - far / 170 : 0);
    });
    hopper(x, p, here, L.floor, k, at, high, b[3] / 100, high > 4 ? (b[2] >= a[2] ? -0.2 : 0.16) : 0);
    if (A.count) outlined(x, p.name, here + 130 * k, L.floor - 40 * k, Math.max(16, 26 * k), '#fff', 300);
  });
  paintBits(x, H.bits);
  if (H.cheered) {
    if (Math.random() < 0.02) confetti(H.bits);
    outlined(x, H.z.cheer, 480, 290, 84 * springy((now - H.cheered) / 700), 'var(--accent)', 880);
  }
  if (A.count && net.left() > 0) outlined(x, net.left(), 660, 325, 150, 'var(--accent)');
}

// The rules, without words: a bale comes, the hand presses, the tractor jumps; and one that's too late tumbles and laughs.
DEMOS.hop = {
  secs: 6.4,
  start: function () {
    return { bits: newBits(), who: { name: '', color: '#2f7fff', icon: 'bear' }, fell: 0 };
  },
  paint: function (x, D, t) {
    var v = 190,
      floor = 235,
      at = t * v,
      bales = [470, 960],
      press = (bales[0] - 100) / v,
      hit = (bales[1] - 80) / v,
      k = 1.15,
      high = 0,
      tumbled = 0,
      i;
    if (t > press && t < press + 1.05) high = 330 * ((t - press) / 1.05) * (1 - (t - press) / 1.05);
    if (t > hit) {
      tumbled = Math.min(0.999, (t - hit) / 1.1);
      at = hit * v + Math.min(60, (t - hit) * 90);
      if (!D.fell) {
        D.fell = 1;
        burst(D.bits, 200, 190, 26, { colors: HAY, speed: 330, up: 170, g: 520, life: 1.2, size: 11, shape: 'line' });
      }
      if (tumbled > 0.99) tumbled = 0;
    }
    x.fillStyle = 'var(--page)';
    x.fillRect(0, 0, 960, 300);
    x.save();
    x.beginPath();
    x.rect(0, 0, 600, 300);
    x.clip();
    x.fillStyle = '#c4ebff';
    x.fillRect(0, 0, 600, 300);
    for (i = 0; i < 3; i++) disc(x, '#a5d98d', 90 + i * 220, floor + 20, 150, 90);
    x.fillStyle = '#69ad3c';
    x.fillRect(0, floor, 600, 65);
    x.fillStyle = '#4f8f2b';
    for (i = 170 - (at % 170); i < 600; i += 170) x.fillRect(i, floor + 18, 30, 6);
    bales.forEach(function (b, n) {
      if (n && D.fell) return;
      hayBale(x, 130 + (b - at) * k, floor, k, 0, false, 0);
    });
    hopper(x, D.who, 130, floor, k, at, high, tumbled, high ? (t < press + 0.5 ? -0.2 : 0.16) : 0);
    paintBits(x, D.bits);
    x.restore();
    paintPress(x, 780, 165, D.who, 'jump', t > press - 0.12 && t < press + 0.45 ? 1 : 0);
  },
};
PAINTERS.hop = {
  prep: prepHop,
  paint: paintHop,
  moved: function (H, before, now, who) {
    hopMoved(H, now, who);
  },
  early: true,
};
