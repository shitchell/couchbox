// How this game wants the TV to look: v.look, which games/look.js has checked. Every part is a class on the body (tv-look.css) or a color.
var look = {};
var lookPages = {}; // key -> the page behind everything, drawn once

function showLook(v) {
  var l = (look = v.look || {}),
    b = document.body,
    cls = [],
    page = [].concat(l.page || []);
  ['pattern', 'text', 'font', 'round', 'roundAt', 'clock', 'answers'].forEach(function (k) {
    if (l[k]) cls.push('look-' + k + '-' + l[k]);
  });
  // The whole screen is for a picture. Other screens, such as the scores, keep their places.
  if ((l.field === 'full' || l.field === 'wide') && v.arena) cls.push('look-' + l.field);
  if (l.field === 'cover' && v.arena) cls.push('look-full look-cover');
  if (l.players && v.arena) cls.push('look-players-' + l.players);
  if (v.arena) cls.push('look-arena');
  if (SCENES.indexOf(l.pattern) >= 0) cls.push('look-scene');
  b.className = cls.join(' ');
  b.style.background = '';
  if (v.big && v.big.color) b.style.background = v.big.color;
  else if (page.length) {
    b.style.backgroundColor = page[page.length - 1];
    b.style.backgroundImage = 'url(' + lookPage(page, l.pattern) + ')';
    b.style.backgroundSize = '100% 100%';
  }
  $('kicker').style.color = l.accent && l.round !== 'label' ? l.accent : '';
}
function lookPage(page, pattern) {
  var key = page.join() + pattern,
    cv;
  if (owns(lookPages, key)) return lookPages[key];
  cv = el('canvas');
  cv.width = 1280;
  cv.height = 720;
  drawPage(cv.getContext('2d'), page, pattern);
  return (lookPages[key] = cv.toDataURL('image/jpeg', 0.9));
}
function drawPage(x, page, pattern) {
  var g = x.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, page[0]);
  g.addColorStop(1, page[page.length - 1]);
  x.fillStyle = g;
  x.fillRect(0, 0, 1280, 720);
  if (owns(PATTERNS, pattern)) PATTERNS[pattern](x, page[0], page[page.length - 1]);
}
// The same on a picture's canvas (960 x 540), just where it lies on the page: so the page goes on behind the game, and no edge shows.
function pageUnder(x) {
  var r = $('main').querySelector('.arena').getBoundingClientRect(),
    page = [].concat(look.page || '#1b6fa8'),
    high = look.field === 'cover' ? (r.width * 9) / 16 : r.height; // with what's cut off
  x.save();
  x.scale(960 / (r.width || 960), 540 / (high || 540));
  x.translate(-r.left, -r.top - (r.height - high) / 2);
  x.scale(window.innerWidth / 1280, window.innerHeight / 720);
  drawPage(x, page, look.pattern);
  x.restore();
}
// Drawn over the page's colors, on 1280 x 720. light and dark: see-through, so they go with any color.
var LIGHTER = 'rgba(255,255,255,.07)',
  DARKER = 'rgba(0,0,0,.1)';
// The same every time
function lookChance(seed) {
  var v = Math.sin(seed * 127.1 + 31.7) * 43758.5453;
  return v - Math.floor(v);
}
// Darker towards the corners, as under a lamp
function lampLight(x, dark) {
  var g = x.createRadialGradient(640, 300, 200, 640, 360, 820);
  g.addColorStop(0, 'rgba(255,240,200,.14)');
  g.addColorStop(0.5, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,' + dark + ')');
  x.fillStyle = g;
  x.fillRect(0, 0, 1280, 720);
}
var SCENES = ['hills', 'floes', 'meadow', 'lawn', 'dusk']; // with so much on them that letters need a shadow
// A piece of ice in the water, seen from above. The same one for the same seed.
function iceFloe(x, X, Y, r, seed) {
  var pts = [],
    i,
    a,
    far;
  for (i = 0; i < 9; i++) {
    a = i * 0.698 + 0.4 * lookChance(seed + i);
    far = r * (0.82 + 0.3 * lookChance(seed + i + 20));
    pts.push(X + Math.cos(a) * far, Y + Math.sin(a) * far * 0.8);
  }
  function at(down) {
    return pts.map(function (v, k) {
      return v + (k % 2 ? down : 0);
    });
  }
  x.lineJoin = 'round';
  shape(x, 'rgba(255,255,255,.16)', at(r * 0.08), null, r * 0.42);
  shape(x, '#3b86ad', at(r * 0.17), null, r * 0.16);
  shape(x, '#a9e2f8', pts, null, r * 0.16);
  shape(x, '#e9f8ff', at(-r * 0.03), null, r * 0.05);
}
function penguin(x, X, Y, k) {
  x.save();
  x.translate(X, Y);
  x.scale(k, 1.15 * Math.abs(k));
  disc(x, 'rgba(20,60,90,.25)', 4, 27, 24, 6);
  disc(x, '#ff9d2e', -8, 26, 8, 4);
  disc(x, '#ff9d2e', 8, 26, 8, 4);
  disc(x, '#232a45', -17, 6, 6, 15);
  disc(x, '#232a45', 17, 6, 6, 15);
  disc(x, '#232a45', 0, 0, 18, 27);
  disc(x, '#ffffff', 2, 7, 12, 18);
  disc(x, '#ffffff', -3, -11, 6, 7);
  disc(x, '#ffffff', 7, -11, 6, 7);
  disc(x, '#232a45', -1, -11, 2.4);
  disc(x, '#232a45', 8, -11, 2.4);
  shape(x, '#ff9d2e', [0, -5, 10, -5, 7, 1], null, 2);
  x.restore();
}
var PATTERNS = {
  dots: function (x) {
    var i, j;
    for (i = 0; i < 27; i++) for (j = 0; j < 16; j++) disc(x, LIGHTER, i * 50 + (j % 2) * 25, j * 48, 5 + j * 0.6);
  },
  lines: function (x) {
    var i;
    for (i = -15; i < 27; i += 2) {
      x.fillStyle = LIGHTER;
      x.beginPath();
      x.moveTo(i * 50, 720);
      x.lineTo(i * 50 + 50, 720);
      x.lineTo(i * 50 + 770, 0);
      x.lineTo(i * 50 + 720, 0);
      x.fill();
    }
  },
  // A table: boards from left to right, with their grain
  wood: function (x) {
    var i, j, y;
    for (i = 0; i < 6; i++) {
      x.fillStyle = i % 2 ? 'rgba(0,0,0,.06)' : 'rgba(255,225,180,.05)';
      x.fillRect(0, i * 120, 1280, 120);
      for (j = 0; j < 16; j++) {
        y = i * 120 + 120 * lookChance(i * 20 + j);
        bow(x, 'rgba(40,18,4,.13)', 1 + 2 * lookChance(j), 1280 * lookChance(j + i * 7), y + 3000, 3000, 4.5, 4.92);
      }
      x.fillStyle = 'rgba(30,12,2,.45)';
      x.fillRect(0, i * 120, 1280, 3);
      x.fillRect(200 + 900 * lookChance(i + 3), i * 120, 3, 120);
    }
    lampLight(x, 0.45);
  },
  felt: function (x) {
    var i;
    for (i = 0; i < 5000; i++) {
      x.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.06)';
      x.fillRect(1280 * lookChance(i), 720 * lookChance(i + 0.5), 3, 2);
    }
    lampLight(x, 0.6);
  },
  stars: function (x) {
    var i;
    for (i = 0; i < 150; i++)
      disc(x, 'rgba(255,255,255,' + (0.15 + 0.6 * lookChance(i + 9)) + ')', 1280 * lookChance(i), 720 * lookChance(i + 0.5), 1 + 1.6 * lookChance(i + 2)); // prettier-ignore
  },
  rays: function (x) {
    var i;
    x.fillStyle = LIGHTER;
    for (i = 0; i < 12; i++) {
      x.beginPath();
      x.moveTo(640, 380);
      x.arc(640, 380, 900, i * 0.5236, i * 0.5236 + 0.2618);
      x.fill();
    }
  },
  // Farmland under the sky, which is the page's first color
  hills: function (x, sky, land) {
    disc(x, '#fff3b0', 1130, 110, 62);
    [[190, 120], [560, 70], [860, 170]].forEach(function (c) {
      x.globalAlpha = 0.75;
      paintPicture(x, 'cloud', c[0], c[1], 150);
      x.globalAlpha = 1;
    }); // prettier-ignore
    disc(x, mix(land, '#ffffff', 0.22), 260, 760, 760, 380);
    disc(x, mix(land, '#ffffff', 0.1), 1060, 800, 800, 400);
    disc(x, land, 640, 1010, 1300, 460);
    for (var i = 0; i < 9; i++) stroke(x, DARKER, 7, [640 + (i - 4) * 70, 560, 640 + (i - 4) * 290, 720]);
  },
  doodles: function (x) {
    var i, X, Y, r;
    for (i = 0; i < 46; i++) {
      X = (i % 9) * 150 + 90 * lookChance(i);
      Y = Math.floor(i / 9) * 145 + 70 * lookChance(i + 0.5);
      r = 14 + 16 * lookChance(i + 3);
      if (i % 4 === 0) bow(x, LIGHTER, 6, X, Y, r, 0, 7);
      else if (i % 4 === 1) stroke(x, LIGHTER, 6, [X - r, Y + r, X, Y - r, X + r, Y + r, X - r, Y + r]);
      else if (i % 4 === 2) stroke(x, LIGHTER, 6, [X - 2 * r, Y, X - r, Y - r, X, Y, X + r, Y - r, X + 2 * r, Y]);
      else
        shape(
          x,
          LIGHTER,
          starPoints(5, r * 1.2, r * 0.5).map(function (v, k) {
            return v + (k % 2 ? Y : X);
          }),
          'transparent'
        );
    }
  },
  // A cold sea from above, with ice and penguins near the corners
  floes: function (x) {
    var i;
    x.lineCap = 'round';
    for (i = 0; i < 110; i++)
      bow(x, 'rgba(255,255,255,.13)', 4, 1280 * lookChance(i), 720 * lookChance(i + 0.5), 10 + 8 * lookChance(i + 4), 3.7, 5.7); // prettier-ignore
    [[165, 535, 92], [1130, 560, 100], [1085, 165, 58], [225, 165, 50], [55, 300, 40], [1225, 330, 46], [300, 655, 30], [965, 640, 26], [330, 60, 22], [950, 70, 24], [1240, 690, 40], [35, 690, 36]].forEach(function (f, k) {
      iceFloe(x, f[0], f[1], f[2], k * 31 + 3);
    }); // prettier-ignore
    penguin(x, 145, 505, 1.3);
    penguin(x, 200, 530, 0.95);
    penguin(x, 1130, 535, -1.4);
    penguin(x, 1090, 140, -0.9);
  },
  // A picnic under a rainbow. The page's second color is the grass
  meadow: function (x, sky, land) {
    var g = x.createLinearGradient(0, 0, 0, 600),
      i,
      j,
      X,
      Y;
    g.addColorStop(0, sky);
    g.addColorStop(1, mix(sky, '#ffffff', 0.7));
    x.fillStyle = g;
    x.fillRect(0, 0, 1280, 720);
    ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'].forEach(function (color, k) {
      x.globalAlpha = 0.32;
      bow(x, color, 19, 640, 660, 560 - k * 18, Math.PI, 6.284);
    });
    [[110, 210, 210], [390, 120, 150], [820, 90, 180], [1165, 235, 240], [610, 330, 130], [330, 420, 110], [980, 400, 120]].forEach(function (c) {
      x.globalAlpha = 0.7;
      stamp(x, 'cloud', c[0], c[1], c[2], ''); // in one piece, or its round parts would show
    }); // prettier-ignore
    x.globalAlpha = 1;
    disc(x, mix(land, '#d9f5ff', 0.5), 210, 720, 560, 200);
    disc(x, mix(land, '#d9f5ff', 0.42), 1090, 740, 620, 230);
    [[60, 520, 80], [130, 535, 56], [1235, 515, 86], [1160, 528, 58], [1085, 530, 44]].forEach(function (t) {
      paintPicture(x, 'tree', t[0], t[1], t[2]);
    }); // prettier-ignore
    disc(x, land, 640, 1010, 1500, 440);
    disc(x, mix(land, '#ffffff', 0.12), 640, 1030, 1500, 440);
    // The blanket, further away at the top
    for (i = 0; i < 5; i++)
      for (j = -9; j < 9; j++) {
        Y = 612 + i * 16 + i * i * 2;
        X = Y + 16 + (2 * i + 1) * 2;
        x.fillStyle = (i + j) % 2 ? '#fff6ea' : '#f08a8a';
        x.beginPath();
        x.moveTo(640 + j * (Y - 100) * 0.115, Y);
        x.lineTo(640 + (j + 1) * (Y - 100) * 0.115, Y);
        x.lineTo(640 + (j + 1) * (X - 100) * 0.115, X);
        x.lineTo(640 + j * (X - 100) * 0.115, X);
        x.fill();
      }
    for (i = 0; i < 16; i++) {
      X = (i % 2 ? 1280 - 70 * lookChance(i) : 60 * lookChance(i)) + (i % 2 ? 0 : 5);
      paintPicture(x, 'flower', X, 600 + i * 7, 20 + 10 * lookChance(i + 5));
    }
  },
  // A lawn from above, mown in stripes, with daisies
  lawn: function (x) {
    var i, j, X, Y, r;
    for (i = -8; i < 14; i++) {
      x.fillStyle = i % 2 ? 'rgba(255,255,190,.1)' : 'rgba(0,40,10,.07)';
      x.beginPath();
      x.moveTo(i * 110, 720);
      x.lineTo(i * 110 + 110, 720);
      x.lineTo(i * 110 + 440, 0);
      x.lineTo(i * 110 + 330, 0);
      x.fill();
    }
    x.lineCap = x.lineJoin = 'round';
    for (i = 0; i < 170; i++) {
      X = 1280 * lookChance(i);
      Y = 720 * lookChance(i + 0.5);
      stroke(x, i % 2 ? 'rgba(10,60,20,.28)' : 'rgba(200,240,140,.3)', 3, [
        X - 6,
        Y - 9,
        X - 1,
        Y,
        X,
        Y - 12,
        X + 1,
        Y,
        X + 7,
        Y - 8,
      ]);
    }
    for (i = 0; i < 46; i++) {
      X = 1280 * lookChance(i + 300);
      Y = 720 * lookChance(i + 300.5);
      r = 3 + 1.6 * lookChance(i + 7);
      for (j = 0; j < 6; j++)
        disc(x, i % 5 ? '#ffffff' : '#ffb3d9', X + Math.cos(j * 1.047) * r, Y + Math.sin(j * 1.047) * r, r * 0.62);
      disc(x, '#ffd23f', X, Y, r * 0.6);
    }
  },
  // Mountains in front of the setting sun: the page's second color is the sky just above them
  dusk: function (x, night, glow) {
    var g = x.createLinearGradient(0, 0, 0, 470),
      i,
      j,
      Y;
    g.addColorStop(0, night);
    g.addColorStop(0.35, mix(night, glow, 0.35));
    g.addColorStop(0.7, mix(night, glow, 0.8));
    g.addColorStop(1, mix(glow, '#fff0b0', 0.6));
    x.fillStyle = g;
    x.fillRect(0, 0, 1280, 720);
    for (i = 0; i < 40; i++)
      disc(x, 'rgba(255,255,255,' + (0.2 + 0.5 * lookChance(i + 9)) + ')', 1280 * lookChance(i), 170 * lookChance(i + 0.5), 1 + 1.4 * lookChance(i + 2)); // prettier-ignore
    disc(x, 'rgba(255,240,170,.22)', 900, 400, 150);
    disc(x, 'rgba(255,240,170,.3)', 900, 400, 112);
    disc(x, '#fff3b8', 900, 400, 78);
    // Long clouds
    for (i = 0; i < 7; i++)
      disc(x, i % 2 ? 'rgba(255,205,170,.3)' : 'rgba(120,70,140,.28)', 1280 * lookChance(i + 60), 150 + i * 36, 130 + 90 * lookChance(i + 70), 9); // prettier-ignore
    // Three rows of mountains, the nearest the darkest
    [[440, 105, 105], [510, 90, 80], [610, 70, 64]].forEach(function (row, k) {
      x.fillStyle = mix(mix(night, glow, 0.62 - k * 0.27), '#1d1238', 0.12 + k * 0.24);
      x.beginPath();
      x.moveTo(-10, 720);
      for (j = 0; j * row[2] < 1400; j++) {
        Y = row[0] + (j % 2 ? -1 : 1) * row[1] * (0.25 + 0.6 * lookChance(j + k * 17 + 2));
        x.lineTo(j * row[2] - 10, Y);
      }
      x.lineTo(1400, 720);
      x.fill();
    }); // prettier-ignore
  },
};
