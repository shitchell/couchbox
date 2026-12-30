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
  if (l.players && v.arena) cls.push('look-players-' + l.players);
  if (v.arena) cls.push('look-arena');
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
    cv,
    x,
    g;
  if (owns(lookPages, key)) return lookPages[key];
  cv = el('canvas');
  cv.width = 1280;
  cv.height = 720;
  x = cv.getContext('2d');
  g = x.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, page[0]);
  g.addColorStop(1, page[page.length - 1]);
  x.fillStyle = g;
  x.fillRect(0, 0, 1280, 720);
  if (owns(PATTERNS, pattern)) PATTERNS[pattern](x, page[0], page[page.length - 1]);
  return (lookPages[key] = cv.toDataURL('image/jpeg', 0.9));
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
};
