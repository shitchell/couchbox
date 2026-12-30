// Tractor Time on the TV. The ground (crops, stripes, puddles, the fence) is drawn once, on its own canvas, and only cells that
// change are drawn again. Everything that moves goes on top. Places come in the same 960 x 540 as the canvas, and are
// drawn a bit smaller (FARM) so that the fence fits around them.
var FARM = { k: 14 / 15, x: 32, y: 18 }; // a cell is 14 whole pixels
var CELL = 15;
// From the server's places to the canvas. We don't let the canvas do that: stretching every picture is slow on an old TV.
function fx(F, X) {
  return F.at.x + X * F.at.k;
}
function fy(F, Y) {
  return F.at.y + Y * F.at.k;
}
var SOIL = '#a97845';
// What each kind of crop throws up when it's cut.
var CUTS = [
  ['#ffe08a', '#f2c14e', '#fff3c4'],
  ['#7bc043', '#ffe14d', '#4c9a2a'],
  ['#ffd23f', '#ffb300', '#5aa832'],
  ['#ff4d5e', '#4c9a2a', '#ff8f9a'],
];
var SHIRTS = ['#2f7fff', '#e8454f', '#2f9e6b', '#9b30d9', '#f58231'];
var farm = null; // kept when the screen is drawn again in the middle of a round: somebody joined, or changed their color

function prepFarm(z) {
  var F = farm,
    fresh = !F || F.key !== z.key;
  if (fresh) {
    F = farm = {
      at: FARM,
      key: z.key,
      cv: el('canvas'),
      cells: [],
      kind: -1,
      grown: -1,
      ready: 0,
      growing: null,
      bits: newBits(),
      bales: [],
      crows: {},
      pads: {},
      from: null,
      now: null,
    };
    F.cv.width = 960;
    F.cv.height = 540;
    F.x = F.cv.getContext('2d');
    fence(F.x);
    F.x.setTransform(FARM.k, 0, 0, FARM.k, FARM.x, FARM.y);
  }
  F.z = z;
  F.cheered = z.cheer ? Date.now() : 0;
  if (z.cheer) {
    sound('hooray');
    setTimeout(function () {
      sound('laugh');
    }, 900);
  }
  return F;
}
function fence(x) {
  var i;
  x.fillStyle = '#6fae3f';
  x.fillRect(0, 0, 960, 540);
  for (i = 0; i < 260; i++) stroke(x, i % 2 ? '#5f9a34' : '#83c24f', 2, blade(i));
  x.lineCap = 'round';
  [8, 532].forEach(function (y) {
    stroke(x, '#8a5a2b', 5, [6, y, 954, y]);
    stroke(x, '#c98f52', 2, [6, y - 1, 954, y - 1]);
    for (i = 14; i < 960; i += 58) boxy(x, '#a5682d', i, y - 7, 8, 14, 3);
  });
  [13, 947].forEach(function (X) {
    stroke(x, '#8a5a2b', 5, [X, 8, X, 532]);
    for (i = 14; i < 540; i += 56) boxy(x, '#a5682d', X - 5, i, 10, 9, 3);
  });
}
function blade(i) {
  var X = (i * 137) % 960,
    Y = i % 2 ? (i * 31) % 16 : 526 + ((i * 31) % 14);
  return [X, Y + 5, X + ((i % 3) - 1) * 2, Y];
}

// ---- one cell of the ground. Every cell of a kind looks a little different, but the same each time.
function crop(x, kind, i, j) {
  var X = i * CELL,
    Y = j * CELL,
    r = (i * 7 + j * 13 + i * j * 3) % 10,
    k;
  if (kind === 0) {
    x.fillStyle = r % 2 ? '#dda73a' : '#e5b344';
    x.fillRect(X, Y, CELL, CELL);
    for (k = 0; k < 3; k++) {
      stroke(x, '#b98524', 1.6, [X + 3 + k * 5, Y + 14, X + 2 + k * 5 + (r % 3), Y + 4]);
      disc(x, k % 2 ? '#ffe08a' : '#fbd466', X + 2 + k * 5 + (r % 3), Y + 4 + ((r + k) % 3), 1.8, 3.6);
    }
  } else if (kind === 1) {
    x.fillStyle = r % 2 ? '#3f8a2e' : '#479433';
    x.fillRect(X, Y, CELL, CELL);
    stroke(x, '#77bd45', 2.6, [X + 1, Y + 3 + (r % 3), X + 7, Y + 9, X + 14, Y + 2 + (r % 4)]);
    if (r % 3 !== 1) {
      disc(x, '#ffd83d', X + 7.5, Y + 8, 3, 5);
      disc(x, '#fff0a0', X + 6.8, Y + 6.5, 1, 2);
    }
  } else if (kind === 2) {
    x.fillStyle = r % 2 ? '#4d9a35' : '#57a63c';
    x.fillRect(X, Y, CELL, CELL);
    if ((i + j) % 2) {
      for (k = 0; k < 6; k++)
        disc(x, '#ffcf24', X + 7.5 + Math.cos(k * 1.047 + r) * 4.6, Y + 7.5 + Math.sin(k * 1.047 + r) * 4.6, 3);
      disc(x, '#6b3d14', X + 7.5, Y + 7.5, 3.6);
    } else stroke(x, '#7cc653', 2.4, [X + 3, Y + 11, X + 8, Y + 5, X + 12, Y + 10]);
  } else {
    x.fillStyle = r % 2 ? '#3e8f3a' : '#469a40';
    x.fillRect(X, Y, CELL, CELL);
    disc(x, '#62b84f', X + 5, Y + 5, 4.5, 3.5);
    disc(x, '#57ab46', X + 11, Y + 10, 4, 3.5);
    if (r % 2) {
      disc(x, '#f0384b', X + 8, Y + 9, 3.4, 4);
      disc(x, '#ffb3ba', X + 7, Y + 7.8, 1);
    }
  }
}
// Harvested: earth with lines the way they drove, tinted with their color. Rounder than a cell, or it would look like stairs. Every
// cell with the same code looks the same, so each is made once.
var stubbles = {};
var BLOB = 24; // how wide, for a cell of 14 or 15
function stubble(code, color, cell) {
  var key = code + color + cell,
    cv = stubbles[key],
    along = parseInt(code, 36) % 2, // 1: from left to right
    base,
    c,
    i;
  if (cv) return cv;
  base = color ? mix(SOIL, color, 0.5) : SOIL;
  cv = stubbles[key] = el('canvas');
  cv.width = cv.height = BLOB;
  c = cv.getContext('2d');
  c.beginPath();
  c.arc(BLOB / 2, BLOB / 2, BLOB / 2, 0, 7);
  c.clip();
  c.fillStyle = base;
  c.fillRect(0, 0, BLOB, BLOB);
  c.fillStyle = mix(base, '#ffffff', 0.22);
  for (i = BLOB / 2 - cell; i < BLOB; i += cell / 2)
    if (along) c.fillRect(0, i, BLOB, 2.5);
    else c.fillRect(i, 0, 2.5, BLOB);
  return cv;
}
function setCell(F, who, at, code) {
  var x = F.x,
    i = at % F.z.w,
    j = Math.floor(at / F.z.w),
    n = parseInt(code, 36),
    p,
    k;
  if (F.cells[at] === code) return;
  F.cells[at] = code;
  if (nearWater(F, i, j)) F.wet = true;
  if (code === 'y') return; // water: the puddle is drawn over it
  if (code === '0') return crop(x, F.kind, i, j);
  p = code === 'z' ? null : who[F.z.order[(n - 1) >> 1]];
  k = F.at.k;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.drawImage(
    stubble(code, p && p.color, CELL * k),
    Math.round(fx(F, (i + 0.5) * CELL) - BLOB / 2),
    Math.round(fy(F, (j + 0.5) * CELL) - BLOB / 2)
  );
  x.setTransform(k, 0, 0, k, F.at.x, F.at.y);
}
function puddles(F) {
  F.z.puddles.forEach(function (p) {
    disc(F.x, '#8a5f35', p.x, p.y, p.rx + 9, p.ry + 8);
    disc(F.x, '#5bb8ec', p.x, p.y, p.rx, p.ry);
    disc(F.x, '#8fd4f7', p.x - p.rx * 0.2, p.y - p.ry * 0.25, p.rx * 0.6, p.ry * 0.45);
    bow(F.x, '#d8f2ff', 3, p.x - p.rx * 0.3, p.y - p.ry * 0.1, p.rx * 0.25, 3.6, 5.4);
  });
}
function nearWater(F, i, j) {
  return F.z.puddles.some(function (p) {
    var X = ((i + 0.5) * CELL - p.x) / (p.rx + 22),
      Y = ((j + 0.5) * CELL - p.y) / (p.ry + 22);
    return X * X + Y * Y < 1;
  });
}
// New crops come up from left to right, a few columns per picture.
function growSome(F, columns) {
  var i, j;
  for (; columns > 0 && F.growing < F.z.w; columns--, F.growing++) {
    i = F.growing;
    for (j = 0; j < F.z.h; j++)
      if (F.cells[j * F.z.w + i] === undefined) {
        F.cells[j * F.z.w + i] = '0';
        crop(F.x, F.kind, i, j);
      }
  }
  if (F.growing < F.z.w) return;
  F.growing = null;
  puddles(F);
}

// ---- news from the server
function farmMoved(F, f, who) {
  var first = F.grown < 0,
    i,
    C = F.z.w,
    cut = 0,
    colors,
    crow;
  F.from = F.now || f;
  F.now = f;
  if (F.grown !== f.n) {
    F.grown = f.n;
    F.kind = f.k;
    F.cells = [];
    F.growing = 0;
    if (first)
      growSome(F, C); // no show for the first crops: they were always there
    else F.bales = [];
  }
  colors = CUTS[F.kind];
  if (f.d)
    for (i = 0; i < f.d.length; i += 2) {
      setCell(F, who, f.d[i], f.d[i + 1]);
      if (cut++ < 10)
        burst(F.bits, fx(F, ((f.d[i] % C) + 0.5) * CELL), fy(F, (Math.floor(f.d[i] / C) + 0.5) * CELL), 1, {
          colors: colors,
          speed: 130,
          up: 40,
          g: 260,
          life: 0.7,
          size: 5,
          shape: 'line',
        });
    }
  if (F.growing === null)
    [0, 1].forEach(function (k) {
      for (i = 0; i < C; i++) setCell(F, who, (f.r[0] + k) * C + i, f.r[1 + k].charAt(i));
    });
  if (F.wet) puddles(F); // stripes run a bit into them
  F.wet = false;
  (f.e || []).forEach(function (e) {
    farmNews(F, who[F.z.order[e[3]]], e[0], fx(F, e[1]), fy(F, e[2]), e[3], e[4]);
  });
  f.s.forEach(function (s) {
    crow = F.crows[s[0]];
    if (!crow) crow = F.crows[s[0]] = { is: -1 };
    if (crow.is === s[3]) return;
    crow.is = s[3];
    crow.at = Date.now();
    crow.way = s[0] % 2 ? 1 : -1;
    if (s[3] === 1) sound('giggle', 0.8 + (s[0] % 5) * 0.12);
    if (s[3] === 3) sound('laugh', 0.8 + (s[0] % 5) * 0.12);
  });
}
function farmNews(F, p, what, X, Y, i, n) {
  if (what === 'bale') {
    F.bales.push({ x: X, y: Y, at: Date.now() });
    sound('thud');
    burst(F.bits, X, Y, 5, { colors: CUTS[0], speed: 90, up: 40, g: 300, size: 5, shape: 'line' });
  }
  if (what === 'crow' || what === 'gold') {
    silly();
    floatNote(F.bits, X, Y - 30, '+' + n, what === 'gold' ? 'var(--accent)' : '#fff', Math.min(46, 26 + n / 5));
    burst(F.bits, X, Y, 16, {
      colors: ['#f2c94c', '#ffe08a', '#e8454f'],
      speed: 240,
      up: 90,
      g: 500,
      life: 1,
      size: 7,
      shape: 'line',
    });
    if (what === 'gold')
      burst(F.bits, X, Y, 24, {
        colors: ['#ffd23f', '#fff', '#ff6bd6', '#7fd8ff'],
        speed: 300,
        up: 120,
        g: 400,
        life: 1.2,
        size: 7,
        shape: 'square',
      });
  }
  if (what === 'hen') {
    sound('cluck');
    burst(F.bits, X, Y, 9, {
      colors: ['#fff', '#e6e0d4'],
      speed: 130,
      up: 50,
      g: 90,
      life: 1.3,
      size: 5,
      shape: 'line',
    });
  }
  if (what === 'splash') {
    sound('splash');
    burst(F.bits, X, Y, 22, {
      colors: ['#5bb8ec', '#8fd4f7', '#d8f2ff'],
      speed: 210,
      up: 150,
      g: 620,
      life: 0.9,
      size: 5,
      shape: 'dot',
    });
  }
  if (what === 'bump') {
    sound('bump', 0.8 + Math.random() * 0.6);
    burst(F.bits, X, Y, 6, { colors: ['#fff', '#ffd23f'], speed: 150, size: 5, life: 0.4, shape: 'square' });
  }
  if (what === 'toot' && p) {
    sound('toot', 0.7 + (i % 12) * 0.07);
    F.pads[i] = Date.now();
    burst(F.bits, X, Y - 20, 4, { colors: ['#fff'], speed: 60, up: 60, size: 9, life: 0.8, shape: 'puff' });
  }
  if (what === 'full') {
    sound('hooray');
    floatNote(F.bits, X, Y, '+' + n, 'var(--accent)', 90);
    confetti(F.bits);
  }
}
function confetti(B) {
  var i;
  for (i = 0; i < 70; i++)
    addBit(B, {
      x: Math.random() * 960,
      y: -20 - Math.random() * 160,
      vx: (Math.random() - 0.5) * 60,
      vy: 130 + Math.random() * 120,
      g: 30,
      life: 3.5,
      size: 11,
      color: INK[1 + (i % 5)],
      shape: 'square',
    });
}

// ---- every picture
function scarecrow(x, X, Y, crow, is, gold, n) {
  var t = (Date.now() - crow.at) / 1000,
    size = gold ? 82 : 70,
    wave = Date.now() / 1000 + n,
    o = { gold: gold, shirt: SHIRTS[n % SHIRTS.length] },
    key = gold ? 'gold' : n % SHIRTS.length,
    lift,
    turn;
  if (is === 0) {
    // Only the hat, and it can't sit still.
    x.globalAlpha = Math.min(1, t * 4);
    stamp(
      x,
      gold ? 'crown' : 'hat',
      X + Math.sin(wave * 17) * 2.5,
      Y - 6 - Math.abs(Math.sin(wave * 6)) * 6,
      size * 0.62,
      '',
      o,
      Math.sin(wave * 11) * 0.16
    );
    x.globalAlpha = 1;
    return;
  }
  stamp(x, 'shadow', X, Y + 6, size * 0.75, 'flat', { flat: 0.3 });
  lift = 0;
  if (is === 1) {
    turn = Math.sin(wave * 3.4) * 0.17;
    if (t < 0.6) {
      // Popping up is worth the trouble of stretching it.
      x.save();
      x.translate(X, Y + 6);
      x.scale(1, springy(t / 0.6));
      stamp(x, 'scarecrow', 0, -size / 2, size, key, o);
      x.restore();
      return;
    }
  } else if (is === 2) {
    turn = crow.way * 1.5 * springy(t / 0.7);
    o.bald = true;
    key += ' bald';
  } else {
    turn = crow.way * 1.5 * (1 - springy(t / 0.45)) + Math.sin(wave * 26) * 0.07;
    lift = Math.abs(Math.sin(wave * 9)) * 7;
    o.laugh = true;
    key += ' laugh';
  }
  // It turns around its foot.
  stamp(
    x,
    'scarecrow',
    X + (Math.sin(turn) * size) / 2,
    Y + 6 - lift - (Math.cos(turn) * size) / 2,
    size,
    key,
    o,
    turn
  );
  if (is === 2)
    // There goes the hat.
    stamp(
      x,
      gold ? 'crown' : 'hat',
      X - crow.way * t * 55,
      Y - 55 - t * 190 + t * t * 190,
      size * 0.55,
      '',
      o,
      t * 9 * -crow.way
    );
}
// The harvesting part in front of a tractor.
function bar(x, X, Y, size, wide, turn) {
  var part = Math.round((wide / size) * 6) * 16, // in steps, so that there aren't too many to keep
    spin = Math.floor(Date.now() / 70) % 2,
    o = { wide: part / 1.25, spin: spin / 2 };
  X += Math.cos(turn) * size * 0.55;
  Y += Math.sin(turn) * size * 0.55;
  if (Math.abs(Math.sin(turn * 2)) < 0.01) stamp(x, 'reaper', X, Y, size * 1.25, part + ' ' + spin, o, turn);
  else paintPicture(x, 'reaper', X, Y, size * 1.25, o, turn);
}
function tractor(A, F, a, b, t, size) {
  var x = A.x,
    p = A.who[F.z.order[b[0]]],
    X = fx(F, glide(a[1], b[1], t)),
    Y = fy(F, glide(a[2], b[2], t)),
    turn = (glide(a[3], b[3], t) * Math.PI) / 180, // only ever goes up, so there's no way around to choose
    wide = glide(a[4], b[4], t) * FARM.k,
    now = Date.now(),
    hop = Math.max(0, 1 - (now - (F.pads[b[0]] || 0)) / 350);
  if (!p) return;
  Y -= Math.sin(hop * Math.PI) * 16;
  stamp(x, 'shadow', X + 3, Y + 5 + Math.sin(hop * Math.PI) * 16, size, '');
  bar(x, X, Y, size, wide, turn);
  stamp(x, 'tractorTop', X, Y, size, p.color, { who: p }, turn);
  stampFace(x, p, X - Math.cos(turn) * size * 0.18, Y - Math.sin(turn) * size * 0.18, size * 0.38);
  if (Math.random() < 0.05)
    addBit(F.bits, {
      x: X + Math.cos(turn) * size * 0.25,
      y: Y + Math.sin(turn) * size * 0.25,
      vx: 0,
      vy: -25,
      g: 0,
      life: 0.9,
      size: size * 0.09,
      color: '#fff',
      shape: 'puff',
    });
  if (A.count) outlined(x, p.name, X, Y - size * 0.62, 18, '#fff');
}
function paintFarm(A) {
  var F = A.farm,
    f = F.now,
    x = A.x,
    now = Date.now(),
    t = between(A),
    size = F.z.size * FARM.k;
  if (!f) return;
  if (F.growing !== null) growSome(F, 2);
  if (A.count)
    f.t.forEach(function (b) {
      var p = A.who[F.z.order[b[0]]];
      if (p) stampAhead('tractorTop', size, p.color, { who: p }, Math.floor(F.ready++ / f.t.length));
    });
  x.drawImage(F.cv, 0, 0);
  // A new bale hops, and then becomes part of the ground.
  F.bales = F.bales.filter(function (b) {
    var a = (now - b.at) / 250;
    if (a < 1) stamp(x, 'bale', b.x, b.y - Math.sin(a * Math.PI) * 14, size * 0.42, '');
    else {
      F.x.setTransform(1, 0, 0, 1, 0, 0);
      stamp(F.x, 'bale', b.x, b.y, size * 0.42, '');
      F.x.setTransform(FARM.k, 0, 0, FARM.k, FARM.x, FARM.y);
    }
    return a < 1;
  });
  f.c.forEach(function (h, i) {
    var a = F.from.c[i] || h,
      X = fx(F, glide(a[0], h[0], t)),
      Y = fy(F, glide(a[1], h[1], t));
    Y -= Math.abs(Math.sin(now / (h[2] ? 55 : 240) + i)) * (h[2] ? 9 : 2);
    stamp(x, 'chicken', X, Y, 34, h[2] ? 'run' : '', { run: h[2] }, 0, h[3]);
  });
  // Those that lie down are under the wheels.
  [true, false].forEach(function (flat) {
    if (!flat)
      f.t.forEach(function (b) {
        tractor(A, F, before(F.from.t, b), b, t, size);
      });
    f.s.forEach(function (s) {
      if ((s[3] === 2) === flat) scarecrow(x, fx(F, s[1]), fy(F, s[2]), F.crows[s[0]], s[3], s[4], s[0]);
    });
  });
  paintBits(x, F.bits);
  if (F.cheered) {
    if (Math.random() < 0.02) confetti(F.bits);
    outlined(x, F.z.cheer, 480, 290, 74 * springy((now - F.cheered) / 700), 'var(--accent)', 880);
  }
  paintCount(A);
}

// The rules, without words: the hand presses, the tractor turns, and a scarecrow goes over.
DEMOS.farm = {
  secs: 6.4,
  start: function () {
    var who = { name: '', color: '#e6194b', icon: 'cat' },
      cv = el('canvas'),
      F = {
        at: { k: 1, x: 0, y: 0 },
        x: cv.getContext('2d'),
        cv: cv,
        z: { w: 40, h: 20, order: ['me'], puddles: [] },
        cells: [],
        kind: 0,
        bits: newBits(),
        who: { me: who },
        crow: { is: 1, at: Date.now() - 1000, way: -1 },
        growing: 0,
      };
    cv.width = 600;
    cv.height = 300;
    growSome(F, F.z.w);
    return F;
  },
  paint: function (x, F, t) {
    // Along the top, a turn, down, a turn by itself, and back.
    var v = 150,
      far = t * v,
      turn = 0,
      X = -40 + far,
      Y = 70,
      down = 0,
      at = 470,
      size = 84,
      press = (at - 30 + 40) / v,
      i,
      j,
      who = F.who.me;
    if (X > at) {
      turn = Math.min(Math.PI / 2, (X - at) / 34);
      Y = 70 + Math.max(0, X - at - 14);
      X = at + 20 * Math.sin(turn);
    }
    if (Y > 215) {
      turn = Math.PI / 2 + Math.min(Math.PI / 2, (Y - 215) / 34);
      X -= Math.max(0, Y - 230);
      Y = 225;
    }
    if (t > press - 0.25 && t < press + 0.35) down = 1;
    for (i = 0; i < 40; i++)
      for (j = 0; j < 20; j++)
        if (
          F.cells[j * 40 + i] === '0' &&
          Math.pow((i + 0.5) * CELL - X - Math.cos(turn) * 30, 2) +
            Math.pow((j + 0.5) * CELL - Y - Math.sin(turn) * 30, 2) <
            44 * 44
        ) {
          setCell(F, F.who, j * 40 + i, Math.abs(Math.cos(turn)) > 0.7 ? '1' : '2');
          if (Math.random() < 0.3)
            burst(F.bits, (i + 0.5) * CELL, (j + 0.5) * CELL, 1, {
              colors: CUTS[0],
              speed: 130,
              up: 40,
              g: 260,
              size: 5,
              shape: 'line',
            });
        }
    x.fillStyle = 'var(--page)';
    x.fillRect(0, 0, 960, 300);
    x.save();
    x.beginPath();
    x.rect(0, 0, 600, 300);
    x.clip();
    x.drawImage(F.cv, 0, 0);
    if (F.crow.is === 1 && Y > 200 && X < 340) {
      F.crow.is = 2;
      F.crow.at = Date.now();
      burst(F.bits, 280, 225, 16, {
        colors: ['#f2c94c', '#ffe08a', '#e8454f'],
        speed: 240,
        up: 90,
        g: 500,
        life: 1,
        size: 7,
        shape: 'line',
      });
      floatNote(F.bits, 280, 180, '+20', '#fff', 34);
    } else if (F.crow.is === 2 && Date.now() - F.crow.at > 900) {
      F.crow.is = 3;
      F.crow.at = Date.now();
    }
    if (F.crow.is === 2) scarecrow(x, 280, 230, F.crow, 2, 0, 0);
    bar(x, X, Y, size, size, turn);
    stamp(x, 'tractorTop', X, Y, size, who.color, { who: who }, turn);
    stampFace(x, who, X - Math.cos(turn) * size * 0.18, Y - Math.sin(turn) * size * 0.18, size * 0.38);
    if (F.crow.is !== 2) scarecrow(x, 280, 230, F.crow, F.crow.is, 0, 0);
    paintBits(x, F.bits);
    x.restore();
    paintPress(x, 780, 165, who, 'turn', down);
  },
};
PAINTERS.farm = {
  prep: prepFarm,
  paint: paintFarm,
  moved: function (F, before, now, who) {
    farmMoved(F, now, who);
  },
  early: true,
};
