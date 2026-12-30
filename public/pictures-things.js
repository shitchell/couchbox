// More pictures (see pictures.js), of things that games are often about: to eat, to catch, to run from. For the kinds in games/arena.js, the
// big button and the big picture on the TV. Each is around 0,0 and about 100 across.
function eyes(x, X, Y, apart, r) {
  [-1, 1].forEach(function (side) {
    disc(x, '#fff', X + side * apart, Y, r, r * 1.15);
    disc(x, INK[0], X + side * apart + r * 0.2, Y + r * 0.15, r * 0.5);
  });
}
function smile(x, X, Y, r) {
  bow(x, INK[0], 4, X, Y, r, 0.4, 2.74);
}
// A closed shape through [x, y, x, y...], rounded at the corners by the pen. line: around it
function shape(x, color, points, line, width) {
  var i;
  x.beginPath();
  x.moveTo(points[0], points[1]);
  for (i = 2; i < points.length; i += 2) x.lineTo(points[i], points[i + 1]);
  x.closePath();
  x.fillStyle = color;
  x.fill();
  x.strokeStyle = line || color;
  x.lineWidth = width || 5;
  x.stroke();
}
function starPoints(n, big, small) {
  var out = [],
    i,
    a,
    r;
  for (i = 0; i < n * 2; i++) {
    a = -Math.PI / 2 + (i * Math.PI) / n;
    r = i % 2 ? small : big;
    out.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  return out;
}
function heartShape(x, color, k) {
  x.fillStyle = color;
  x.beginPath();
  x.moveTo(0, 40 * k);
  x.bezierCurveTo(-62 * k, -4 * k, -40 * k, -46 * k, 0, -18 * k);
  x.bezierCurveTo(40 * k, -46 * k, 62 * k, -4 * k, 0, 40 * k);
  x.fill();
}

// ---- to catch and collect
PICTURES.apple = function (x) {
  disc(x, '#c81d3a', -13, 6, 27, 34);
  disc(x, '#c81d3a', 13, 6, 27, 34);
  disc(x, '#e8454f', -10, 2, 24, 29);
  disc(x, '#e8454f', 12, 4, 22, 28);
  disc(x, '#ff9aa2', -20, -7, 6, 10);
  stroke(x, '#6b4423', 6, [0, -24, 5, -42]);
  disc(x, '#3fae49', 19, -36, 14, 7);
};
PICTURES.banana = function (x) {
  bow(x, '#c99a1a', 28, 6, -34, 52, 0.5, 2.5);
  bow(x, '#ffd93b', 21, 6, -34, 52, 0.5, 2.5);
  stroke(x, '#6b4423', 9, [51, -11, 55, -18]);
  stroke(x, '#6b4423', 7, [-36, -4, -39, -8]);
};
PICTURES.cake = function (x) {
  boxy(x, '#b5733a', -38, -4, 76, 42, 8);
  boxy(x, '#fff3e0', -38, 12, 76, 8, 2);
  boxy(x, '#ff8fb8', -41, -14, 82, 18, 9);
  [-28, -6, 17, 33].forEach(function (X, i) {
    disc(x, '#ff8fb8', X, 5, 7, i % 2 ? 11 : 7);
  });
  boxy(x, '#7fd8ff', -4, -36, 8, 22, 2);
  disc(x, '#ffb000', 0, -42, 5, 8);
};
PICTURES.sandwich = function (x) {
  boxy(x, '#c98a45', -42, 14, 84, 20, 9);
  shape(x, '#5cb85c', [-42, 12, -28, 18, -14, 11, 0, 18, 14, 11, 28, 18, 42, 12, 36, 4, -36, 4], null, 6);
  boxy(x, '#e8454f', -36, -1, 72, 9, 3);
  shape(x, '#ffd23f', [-38, -5, 38, -5, 22, 6, 8, -4], null, 3);
  boxy(x, '#e0a55c', -42, -32, 84, 28, 14);
  disc(x, '#f7dcae', -18, -23, 4, 2.5);
  disc(x, '#f7dcae', 4, -26, 4, 2.5);
  disc(x, '#f7dcae', 24, -21, 4, 2.5);
};
PICTURES.pizzaSlice = function (x) {
  shape(x, '#ffd23f', [-32, -22, 32, -22, 0, 42], '#e8a33d', 6);
  boxy(x, '#c98a45', -41, -38, 82, 18, 9);
  disc(x, '#d8343f', -12, -8, 8);
  disc(x, '#d8343f', 13, -6, 8);
  disc(x, '#d8343f', 0, 16, 7);
};
PICTURES.iceCream = function (x) {
  shape(x, '#d9964a', [-20, 0, 20, 0, 0, 46], '#b5733a', 4);
  stroke(x, '#b5733a', 3, [-10, 4, 6, 30]);
  stroke(x, '#b5733a', 3, [10, 4, -6, 30]);
  disc(x, '#ff9ec4', -11, -8, 17);
  disc(x, '#fff3e0', 12, -8, 17);
  disc(x, '#8a5a3b', 0, -26, 17);
  disc(x, '#e8454f', 3, -43, 6);
};
PICTURES.cookie = function (x) {
  disc(x, '#a8692e', 0, 2, 40);
  disc(x, '#d9964a', 0, -1, 38);
  [
    [-16, -14],
    [12, -20],
    [20, 6],
    [-4, 4],
    [-20, 14],
    [6, 22],
  ].forEach(function (p) {
    disc(x, '#5b3416', p[0], p[1], 6);
  });
};
PICTURES.cheese = function (x) {
  shape(x, '#ffcf33', [-42, 2, 34, -30, 42, 2, 42, 30, -42, 30], '#e0a416', 5);
  stroke(x, '#e0a416', 4, [-42, 2, 42, 2]);
  disc(x, '#e0a416', -16, 17, 8);
  disc(x, '#e0a416', 14, 14, 6);
  disc(x, '#e0a416', 30, 24, 5);
};
PICTURES.egg = function (x) {
  disc(x, '#d9c7a5', 0, 5, 30, 39);
  disc(x, '#fff8e7', -1, 3, 28, 37);
  disc(x, '#fff', -10, -8, 8, 13);
};
PICTURES.coin = function (x) {
  disc(x, '#b97f10', 0, 3, 39);
  disc(x, '#ffd23f', 0, 0, 38);
  bow(x, '#e0a416', 5, 0, 0, 28, 0, 7);
  shape(x, '#fff3b0', starPoints(5, 17, 8), null, 3);
};
PICTURES.star = function (x) {
  shape(x, '#ffd23f', starPoints(5, 40, 19), '#e0a416', 8);
  eyes(x, 0, -1, 9, 5);
};
PICTURES.heart = function (x) {
  heartShape(x, '#a8173a', 1.08);
  heartShape(x, '#ff4d6d', 0.96);
  disc(x, '#ffb3c1', -21, -14, 7, 10);
};
PICTURES.gem = function (x) {
  shape(x, '#3cc9e8', [-24, -30, 24, -30, 42, -8, 0, 40, -42, -8], '#1a86a8', 5);
  shape(x, '#a5f0ff', [-12, -8, 12, -8, 0, 36], null, 2);
  stroke(x, '#1a86a8', 3, [-40, -8, 40, -8]);
};
PICTURES.gift = function (x) {
  boxy(x, '#7a3fd1', -34, -12, 68, 50, 5);
  boxy(x, '#9b5cf0', -40, -20, 80, 18, 5);
  boxy(x, '#ffd23f', -7, -20, 14, 58, 1);
  bow(x, '#ffd23f', 7, -13, -29, 10, 0, 7);
  bow(x, '#ffd23f', 7, 13, -29, 10, 0, 7);
};
PICTURES.balloon = function (x, o) {
  stroke(x, '#ddd', 3, [0, 26, -5, 36, 4, 48]);
  disc(x, o.color || '#ff4d6d', 0, -10, 31, 37);
  shape(x, o.color || '#ff4d6d', [-6, 30, 6, 30, 0, 24], null, 3);
  disc(x, 'rgba(255,255,255,.6)', -12, -24, 6, 11);
};
PICTURES.key = function (x) {
  bow(x, '#ffd23f', 11, -22, 0, 16, 0, 7);
  stroke(x, '#ffd23f', 11, [-6, 0, 42, 0]);
  stroke(x, '#ffd23f', 9, [40, 0, 40, 17]);
  stroke(x, '#ffd23f', 9, [25, 0, 25, 13]);
};
PICTURES.ball = function (x) {
  disc(x, '#fff', 0, 0, 40);
  shape(x, INK[0], starPoints(5, 15, 12), null, 3);
  bow(x, INK[0], 4, 0, 0, 38, 0, 7);
  [0, 1, 2, 3, 4].forEach(function (i) {
    var a = -Math.PI / 2 + (i * 6.283) / 5;
    stroke(x, INK[0], 4, [Math.cos(a) * 15, Math.sin(a) * 15, Math.cos(a) * 30, Math.sin(a) * 30]);
    disc(x, INK[0], Math.cos(a) * 34, Math.sin(a) * 34, 6);
  });
};
PICTURES.snowball = function (x) {
  disc(x, '#b8d8ee', 2, 3, 38);
  disc(x, '#fff', 0, 0, 37);
  disc(x, '#dcecf7', 13, 14, 9, 6);
  disc(x, '#dcecf7', -14, 9, 6, 4);
};
// A basket to catch things in. With o.who it has a ribbon in their color.
PICTURES.basket = function (x, o) {
  bow(x, '#8a5426', 7, 0, -6, 38, Math.PI, 6.283);
  shape(x, '#c98a45', [-42, -10, 42, -10, 31, 36, -31, 36], '#8a5426', 6);
  [-20, 0, 20].forEach(function (X) {
    stroke(x, '#a86d30', 4, [X, -4, X * 0.8, 32]);
  });
  boxy(x, o.who ? o.who.color : '#a86d30', -47, -18, 94, 15, 7);
};

// ---- animals
PICTURES.duck = function (x) {
  disc(x, '#e0a416', -4, 16, 37, 24);
  disc(x, '#ffd93b', -4, 13, 36, 23);
  shape(x, '#ffd93b', [-36, 6, -46, -8, -24, 2], null, 6);
  disc(x, '#ffd93b', 18, -16, 21);
  shape(x, '#ff8c2b', [37, -20, 50, -13, 37, -7], null, 5);
  disc(x, INK[0], 24, -21, 4.5);
  disc(x, '#f0b92a', -10, 13, 18, 10);
};
PICTURES.fish = function (x) {
  shape(x, '#ff8c2b', [-24, 0, -46, -22, -40, 0, -46, 22], null, 6);
  disc(x, '#ff8c2b', 6, 0, 37, 25);
  disc(x, '#ffb066', 8, 7, 29, 14);
  bow(x, '#d96a10', 4, 6, 0, 17, -1.1, 1.1);
  disc(x, '#fff', 28, -7, 8);
  disc(x, INK[0], 30, -6, 4);
};
PICTURES.shark = function (x) {
  shape(x, '#5f7d95', [-26, 2, -47, -20, -42, 4, -47, 22], null, 6);
  shape(x, '#5f7d95', [-8, -18, 4, -44, 16, -18], null, 6);
  disc(x, '#5f7d95', 5, 0, 41, 23);
  disc(x, '#dfe9f0', 9, 10, 33, 12);
  shape(x, '#fff', [18, 5, 24, 13, 29, 4, 34, 11, 38, 2], INK[0], 3);
  disc(x, INK[0], 28, -8, 4.5);
};
PICTURES.mouse = function (x) {
  bow(x, '#d98fa0', 5, -44, 6, 16, -0.4, 1.7);
  disc(x, '#9aa0ad', -4, 10, 34, 23);
  disc(x, '#9aa0ad', 24, 4, 20, 17);
  disc(x, '#9aa0ad', 10, -16, 15);
  disc(x, '#f2b8c6', 10, -16, 9);
  disc(x, INK[0], 28, 0, 4);
  disc(x, '#ff7d9c', 44, 6, 5);
};
PICTURES.bee = function (x) {
  disc(x, 'rgba(215,240,255,.9)', -8, -24, 13, 20);
  disc(x, 'rgba(215,240,255,.9)', 12, -24, 13, 20);
  disc(x, INK[0], -40, 6, 7, 4);
  disc(x, '#ffd23f', 0, 6, 37, 25);
  boxy(x, INK[0], -19, -15, 11, 42, 3);
  boxy(x, INK[0], 2, -18, 11, 47, 3);
  disc(x, INK[0], 26, 0, 4.5);
};
PICTURES.spider = function (x) {
  [-1, 1].forEach(function (side) {
    [-22, -6, 10, 24].forEach(function (Y, i) {
      stroke(x, '#1a1426', 5, [0, 4, side * 32, Y - 8, side * 44, Y + 8 + i * 2]);
    });
  });
  disc(x, '#1a1426', 0, 4, 26);
  disc(x, '#40324f', 0, 0, 22);
  eyes(x, 0, -4, 9, 8);
  bow(x, '#fff', 3, 0, 6, 8, 0.4, 2.74);
};
PICTURES.frog = function (x) {
  disc(x, '#2f8f3a', -30, 26, 15, 9);
  disc(x, '#2f8f3a', 30, 26, 15, 9);
  disc(x, '#49b356', 0, 10, 36, 27);
  disc(x, '#49b356', -19, -19, 14);
  disc(x, '#49b356', 19, -19, 14);
  eyes(x, 0, -20, 19, 9);
  bow(x, INK[0], 4, 0, 2, 21, 0.4, 2.74);
};
PICTURES.cat = function (x) {
  shape(x, '#f0953a', [-32, -12, -31, -42, -9, -27], null, 7);
  shape(x, '#f0953a', [32, -12, 31, -42, 9, -27], null, 7);
  disc(x, '#f0953a', 0, 4, 37, 34);
  stroke(x, '#c26d18', 5, [0, -28, 0, -16]);
  stroke(x, '#c26d18', 5, [-11, -26, -9, -16]);
  stroke(x, '#c26d18', 5, [11, -26, 9, -16]);
  eyes(x, 0, -2, 15, 8);
  shape(x, '#ff7d9c', [-4, 11, 4, 11, 0, 15], null, 3);
  stroke(x, '#fff', 3, [-16, 15, -42, 11]);
  stroke(x, '#fff', 3, [16, 15, 42, 11]);
  smile(x, 0, 15, 10);
};
PICTURES.dog = function (x) {
  disc(x, '#c98a45', 0, 2, 33, 35);
  disc(x, '#7d4a1e', -33, 2, 12, 27);
  disc(x, '#7d4a1e', 33, 2, 12, 27);
  disc(x, '#f7e3c5', 0, 16, 20, 17);
  eyes(x, 0, -8, 13, 8);
  disc(x, INK[0], 0, 9, 8, 6);
  disc(x, '#ff7d9c', 4, 30, 7, 9);
  smile(x, 0, 14, 11);
};

// ---- to run from
PICTURES.bomb = function (x) {
  stroke(x, '#c9b48a', 5, [16, -24, 26, -38, 36, -38]);
  shape(
    x,
    '#ffb000',
    starPoints(6, 11, 5).map(function (v, i) {
      return v + (i % 2 ? -39 : 39);
    }),
    '#ff6b2b',
    3
  );
  disc(x, '#0f0c18', -3, 8, 35);
  boxy(x, '#0f0c18', 5, -31, 18, 14, 3);
  disc(x, '#3d3850', -5, 6, 31);
  disc(x, '#8f8aa5', -17, -7, 7, 9);
};
PICTURES.ghost = function (x) {
  x.fillStyle = '#eef1ff';
  x.beginPath();
  x.arc(0, -8, 33, Math.PI, 0);
  x.lineTo(33, 38);
  x.lineTo(20, 27);
  x.lineTo(7, 38);
  x.lineTo(-7, 27);
  x.lineTo(-20, 38);
  x.lineTo(-33, 27);
  x.closePath();
  x.fill();
  disc(x, INK[0], -12, -9, 6, 9);
  disc(x, INK[0], 12, -9, 6, 9);
  disc(x, INK[0], 0, 10, 7, 9);
};
PICTURES.monster = function (x) {
  shape(x, '#e8e2ff', [-28, -24, -34, -46, -14, -32], null, 5);
  shape(x, '#e8e2ff', [28, -24, 34, -46, 14, -32], null, 5);
  disc(x, '#5a2a9c', 0, 6, 40, 38);
  disc(x, '#8a4be0', 0, 3, 38, 35);
  disc(x, '#fff', 0, -9, 16);
  disc(x, '#1f9d55', 2, -7, 9);
  disc(x, INK[0], 3, -6, 5);
  boxy(x, INK[0], -23, 14, 46, 15, 7);
  shape(x, '#fff', [-16, 15, -6, 15, -11, 23], null, 2);
  shape(x, '#fff', [6, 15, 16, 15, 11, 23], null, 2);
};
PICTURES.fire = function (x) {
  shape(x, '#ff5a1f', [-30, 14, -26, -14, -14, -2, -2, -42, 14, -8, 24, -20, 31, 14, 16, 38, -16, 38], null, 9);
  shape(x, '#ffc21f', [-14, 20, -8, 0, 2, -12, 12, 6, 16, 20, 7, 36, -7, 36], null, 8);
};
PICTURES.rock = function (x) {
  shape(x, '#77747f', [-36, 18, -30, -14, -8, -34, 20, -28, 38, 0, 32, 28, -20, 32], '#4c4a55', 6);
  shape(x, '#9d9aa6', [-24, -10, -6, -26, 14, -21, 0, -6], null, 4);
};
PICTURES.mud = function (x) {
  disc(x, '#4d2f17', 0, 4, 46, 27);
  disc(x, '#4d2f17', -24, -12, 17, 12);
  disc(x, '#4d2f17', 25, 20, 16, 12);
  disc(x, '#6b4423', -4, 0, 33, 16);
  disc(x, '#8a5e35', -14, -5, 9, 4);
};
PICTURES.cactus = function (x) {
  stroke(x, '#1f7a35', 17, [-28, -10, -28, 8, 0, 14]);
  stroke(x, '#1f7a35', 17, [28, -22, 28, -2, 0, 6]);
  stroke(x, '#2f9a48', 25, [0, -30, 0, 34]);
  [-20, -2, 16].forEach(function (Y) {
    stroke(x, '#d6f5c0', 3, [-5, Y, -5, Y + 7]);
    stroke(x, '#d6f5c0', 3, [6, Y + 7, 6, Y + 14]);
  });
};
PICTURES.stop = function (x) {
  var points = [],
    i;
  for (i = 0; i < 8; i++) points.push(Math.cos(0.393 + i * 0.785) * 40, Math.sin(0.393 + i * 0.785) * 40);
  shape(x, '#d8232f', points, '#fff', 7);
  boxy(x, '#fff', -23, -7, 46, 14, 3);
};

// ---- around it, and to ride
PICTURES.tree = function (x) {
  boxy(x, '#7d4a1e', -8, 10, 16, 36, 4);
  disc(x, '#24702f', -17, -2, 22);
  disc(x, '#24702f', 17, -2, 22);
  disc(x, '#2f8f3a', 0, -20, 25);
  disc(x, '#5cb85c', -7, -27, 10, 7);
};
PICTURES.flower = function (x) {
  [0, 1, 2, 3, 4, 5].forEach(function (i) {
    disc(x, '#ff8fd0', Math.cos(i * 1.047) * 25, Math.sin(i * 1.047) * 25, 15);
  });
  disc(x, '#ffd23f', 0, 0, 16);
  eyes(x, 0, -3, 6, 4);
};
PICTURES.cloud = function (x) {
  disc(x, '#fff', -22, 8, 23, 18);
  disc(x, '#fff', 22, 8, 24, 18);
  disc(x, '#fff', 0, -7, 27, 24);
  boxy(x, '#fff', -30, 6, 60, 20, 10);
};
PICTURES.car = function (x, o) {
  boxy(x, '#cdeffd', -24, -26, 46, 26, 12);
  boxy(x, o.who ? o.who.color : '#e8454f', -46, -8, 92, 27, 11);
  stroke(x, '#fff', 4, [0, -23, 0, -7]);
  disc(x, '#fff2a8', 42, 2, 5);
  wheel(x, -25, 20, 14, o.turn);
  wheel(x, 25, 20, 14, o.turn);
};
PICTURES.rocket = function (x) {
  shape(x, '#ff8c2b', [-34, -8, -49, 0, -34, 8], null, 6);
  shape(x, '#d8343f', [-28, -12, -36, -30, -6, -14], null, 6);
  shape(x, '#d8343f', [-28, 12, -36, 30, -6, 14], null, 6);
  disc(x, '#eef1ff', 4, 0, 39, 18);
  shape(x, '#d8343f', [27, -13, 46, 0, 27, 13], null, 5);
  disc(x, '#1a86a8', 8, 0, 10);
  disc(x, '#a5f0ff', 7, -1, 7);
};
