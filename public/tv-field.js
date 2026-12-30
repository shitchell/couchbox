// Any game on a field (games/arena.js): what's under it, people as balls with their faces, things as pictures or simple shapes, flying
// bits, numbers and sounds. So a new game needs nothing here. Everything that's drawn often is kept as a copy (stamp), for old TVs.
// Besides these, 'page': the picture of the game's look goes on behind the field (pageUnder in tv-look.js).
var BACKS = {
  // name: [color, a second one, how that's spread out]
  grass: ['#2c6b3c', '#347a46', 'tufts'],
  water: ['#1b6fa8', '#2a86c2', 'waves'],
  night: ['#141031', '#c9c2ff', 'dots'],
  sand: ['#d9b36a', '#c79f55', 'dots'],
  snow: ['#dfeaf3', '#c3d6e6', 'dots'],
  ice: ['#a8dcf0', '#c9ecfa', 'streaks'],
  floor: ['#b98350', '#a87443', 'planks'],
  road: ['#4a4a57', '#e8e4f5', 'lanes'],
  sky: ['#4aa8e0', '#8fd0f5', 'puffs'],
  lava: ['#5c1a12', '#ff6a1f', 'tufts'],
};
function paintBack(x, back) {
  var b = owns(BACKS, back)
      ? BACKS[back]
      : [back, mix(/^#[\da-f]{6}$/i.test(back) ? back : '#333333', '#ffffff', 0.12), ''],
    seed = 7,
    i,
    j,
    X,
    Y;
  // The same every time, or it would jump when somebody joins.
  function any(n) {
    seed = (seed * 16807) % 2147483647;
    return seed % n;
  }
  x.fillStyle = b[0];
  x.fillRect(0, 0, 960, 540);
  x.fillStyle = x.strokeStyle = b[1];
  x.lineCap = 'round';
  if (b[2] === 'planks')
    for (i = 0; i < 9; i++) {
      stroke(x, b[1], 3, [0, i * 60, 960, i * 60]);
      for (j = 0; j < 4; j++)
        stroke(x, b[1], 3, [j * 260 + (i % 2) * 130, i * 60, j * 260 + (i % 2) * 130, i * 60 + 60]);
    }
  else if (b[2] === 'lanes')
    for (i = 1; i < 5; i++) for (j = 0; j < 12; j++) x.fillRect(j * 84 + 12, i * 108 - 3, 44, 6);
  else if (b[2])
    for (i = 0; i < 90; i++) {
      X = any(960);
      Y = any(540);
      if (b[2] === 'dots') disc(x, b[1], X, Y, 1 + any(3));
      else if (b[2] === 'puffs' && i < 14) {
        disc(x, b[1], X, Y, 40, 14);
        disc(x, b[1], X + 14, Y - 12, 24, 15);
      } else if (b[2] === 'waves') bow(x, b[1], 3, X, Y, 11, 3.6, 5.8);
      else if (b[2] === 'streaks') stroke(x, b[1], 3, [X, Y, X + 20 + any(40), Y - 14]);
      else if (b[2] === 'tufts') stroke(x, b[1], 3, [X - 5, Y - 8, X, Y, X + 5, Y - 8]);
    }
  x.strokeStyle = 'rgba(255,255,255,.35)';
  x.lineWidth = 6;
  x.strokeRect(3, 3, 954, 534);
}

// How a kind of thing looks: {name, key, o} for stamp(). A drawing of the game's own takes a moment to load, and until then it's a ball.
function lookOf(name, kind) {
  var own = kind.svg && 'own ' + kind.svg,
    img;
  if (own && !owns(PICTURES, own)) {
    img = new Image();
    img.onload = function () {
      PICTURES[own] = function (x) {
        x.drawImage(img, -50, -50, 100, 100);
      };
    };
    img.src =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200">' + kind.svg + '</svg>'
      );
  }
  return { own: own, kind: kind, key: name + (kind.color || '') + (kind.word || '') + (kind.shape || '') };
}
// Shapes, words and players' icons, for kinds without a picture
PICTURES.simple = function (x, k) {
  var color = k.color || '#ffd23f',
    dark = 'rgba(0,0,0,.45)',
    word = k.word == null ? '' : String(k.word);
  if (k.shape === 'star') shape(x, color, starPoints(5, 42, 20), dark, 5);
  else if (k.shape === 'box') {
    boxy(x, dark, -42, -42, 84, 84, 14);
    boxy(x, color, -38, -38, 76, 76, 11);
  } else if (k.shape === 'ring') bow(x, color, 12, 0, 0, 38, 0, 7);
  else if (k.shape === 'cloud') PICTURES.cloud(x);
  else {
    disc(x, dark, 0, 0, 43);
    disc(x, color, 0, 0, 39);
  }
  if (!word) return;
  x.font = 'bold ' + (word.length > 1 ? 88 / word.length + 5 : 62) + 'px sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = /^#[89a-f]/i.test(color) ? 'var(--page)' : '#fff';
  x.fillText(word, 0, 3);
};

// Where people can't go further than its edge, and the edge isn't the screen's, there's a chalk line.
function pageField(x) {
  var i;
  pageUnder(x);
  if (look.field === 'full' || look.field === 'cover') return;
  x.strokeStyle = 'rgba(255,255,255,.8)';
  x.lineWidth = 5;
  x.strokeRect(5, 5, 950, 530);
  x.strokeStyle = 'rgba(255,255,255,.38)';
  x.beginPath();
  x.moveTo(480, 7);
  x.lineTo(480, 533);
  x.moveTo(560, 270);
  x.arc(480, 270, 80, 0, 7);
  for (i = 0; i < 4; i++) {
    x.moveTo(i % 2 ? 955 : 5, i < 2 ? 45 : 495);
    x.lineTo(i % 2 ? 955 : 5, i < 2 ? 45 : 495);
    x.arc(
      i % 2 ? 955 : 5,
      i < 2 ? 5 : 535,
      40,
      [1.571, 1.571, 4.712, 4.712][i],
      [0, 3.142, 6.283, 3.142][i],
      i === 0 || i === 3
    );
  }
  x.stroke();
}
function backOf(F, name) {
  var cv = F.backs[name],
    x;
  if (!cv) {
    cv = F.backs[name] = el('canvas');
    cv.width = 960;
    cv.height = 540;
    x = cv.getContext('2d', { alpha: false }); // nothing to see through, so it's copied faster
    if (name === 'page') pageField(x);
    else paintBack(x, name);
  }
  return cv;
}
function prepField(z) {
  var names = Object.keys(z.kinds);
  return {
    z: z,
    k: 960 / z.w,
    backs: {},
    bits: newBits(),
    looks: names.map(function (name) {
      return lookOf(name, z.kinds[name]);
    }),
  };
}
// size: across, in pixels
function paintThing(x, look, X, Y, size, flip) {
  var kind = look.kind,
    name = look.own || kind.picture;
  if (name && owns(PICTURES, name)) stamp(x, name, X, Y, size, look.key, kind, 0, flip);
  else {
    stamp(x, 'simple', X, Y, size, look.key, kind);
    if (kind.picture && owns(AVATARS, kind.picture))
      stampFace(x, { icon: kind.picture, color: kind.color || '#ffd23f' }, X, Y, size * 0.72);
  }
}
// The size for a name, and what of it fits in so many pixels: {text, size}. Without room it's as it is.
var fitted = {};
function nameIn(x, text, room) {
  var size = 17,
    id = room + text,
    short = text;
  if (!room) return { text: text, size: size };
  if (owns(fitted, id)) return fitted[id];
  function wide() {
    x.font = 'bold ' + size + 'px sans-serif';
    return x.measureText(short).width;
  }
  while (wide() > room && size > 13) size--; // smaller can't be read from a couch
  while (wide() > room && text.length > 1) {
    text = text.slice(0, -1);
    short = text.trim() + '…';
  }
  return (fitted[id] = { text: short, size: size });
}
// A name, or a number under it: written once, and then copied.
var labels = {};
function paintLabel(x, text, X, Y, size, color) {
  var id = size + color + text,
    cv = labels[id],
    c;
  if (!cv) {
    if (Object.keys(labels).length > 300) labels = {};
    cv = labels[id] = el('canvas');
    c = cv.getContext('2d');
    c.font = 'bold ' + size + 'px sans-serif';
    cv.width = Math.ceil(c.measureText(text).width) + 10;
    cv.height = size + 10;
    outlined(c, text, cv.width / 2, size + 2, size, color);
  }
  // Names stay on the screen.
  x.drawImage(
    cv,
    Math.round(Math.max(2, Math.min(958 - cv.width, X - cv.width / 2))),
    Math.round(Math.max(2, Math.min(538 - cv.height, Y - cv.height / 2)))
  );
}
function paintField(A) {
  var F = A.field,
    x = A.x,
    k = F.k,
    t = between(A);
  // fn(it, x, y) where it is now. Something that jumped, such as over the edge to the other side, doesn't glide.
  function each(now, was, fn) {
    var old = {};
    was.forEach(function (q) {
      old[q[0]] = q;
    });
    now.forEach(function (q) {
      var p = old[q[0]] || q;
      if (Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 300) p = q;
      fn(q, glide(p[1], q[1], t) * k, glide(p[2], q[2], t) * k);
    });
  }
  x.drawImage(backOf(F, A.b.back || F.z.back), 0, 0);
  each(A.b.o, A.a.o, function (q, X, Y) {
    var look = F.looks[q[3]];
    if (!look) return;
    x.globalAlpha = q[6] ? 0.4 : 1;
    paintThing(x, look, X, Y, (2.3 * (look.kind.r || 30) * k * q[5]) / 100, q[4]);
    if (q[7]) paintLabel(x, q[7], X, Y, Math.round((look.kind.r || 30) * k * 0.9), '#fff');
  });
  each(A.b.b, A.a.b, function (q, X, Y) {
    var w = A.who[q[0]],
      r = (F.z.r * k * q[5]) / 100,
      ring = q[3],
      name,
      top,
      low;
    if (!w) return;
    x.globalAlpha = q[4] ? 0.4 + 0.2 * Math.sin(Date.now() / 80) : 1;
    if (ring) bow(x, ring === true ? 'var(--accent)' : ring, 8, X, Y, r + 5 + Math.sin(Date.now() / 150) * 1.5, 0, 7);
    if (F.z.body && owns(PICTURES, F.z.body)) {
      stamp(x, F.z.body, X, Y, r * 2.4, w.color, { who: w });
      stampFace(x, w, X, Y + r * 0.25, r);
    } else {
      stamp(x, 'player', X, Y, r * 2, w.color, w);
      stampFace(x, w, X, Y, r * 1.5);
    }
    if (F.looks[q[6]]) paintThing(x, F.looks[q[6]], X, Y - r * 1.15, 2.3 * (F.looks[q[6]].kind.r || 30) * k);
    x.globalAlpha = 1;
    top = Y - r - (F.looks[q[6]] ? r * 1.3 : 0) - 13;
    low = top < 14; // no room above them
    name = nameIn(x, w.name, F.z.names && F.z.names * k);
    paintLabel(x, name.text, X, low ? Y + r + 14 : top, name.size, '#fff');
    if (q[7] === '') return;
    if (Y + r + 24 > 540) top -= 22;
    else top = Y + r + (low ? 36 : 14);
    paintLabel(x, String(q[7]), X, top, 20, 'var(--accent)');
  });
  x.globalAlpha = 1;
  if (A.b.left) paintBig(x, A.b.left);
  paintBits(x, F.bits);
  paintCount(A, true);
}
// A number at the top: how many seconds are left
function paintBig(x, text) {
  outlined(x, text, 480, 110, 110, '#fff');
}
PICTURES.player = function (x, w) {
  disc(x, '#fff', 0, 0, 50);
  disc(x, w.color, 0, 0, 44);
};
// What happened: ['s', sound], ['b', x, y, color, n] flying bits, ['f', x, y, text, color] a number that floats up
function fieldMoved(F, before, now) {
  (now.e || []).forEach(function (e) {
    if (e[0] === 's') {
      if (owns(SOUNDS, e[1])) sound(e[1]);
      else silly();
    } else if (e[0] === 'b')
      burst(F.bits, e[1] * F.k, e[2] * F.k, e[4], {
        colors: [e[3], '#fff'],
        speed: 230,
        g: 300,
        size: 6,
        shape: 'dot',
      });
    else floatNote(F.bits, e[1] * F.k, e[2] * F.k - 20, e[3], e[4], 28);
  });
}
PAINTERS.field = { prep: prepField, paint: paintField, moved: fieldMoved };

// What's good and what isn't, for those who can't read the rules: [{picture, svg or shape, color, word: under it}]
function legend(list) {
  var row = el('div', 'legend');
  list.forEach(function (k) {
    var cv = el('canvas');
    cv.width = cv.height = 240;
    paintLater(cv, { picture: k.picture, svg: k.svg, shape: k.shape, color: k.color });
    put(row, put(el('div'), cv, k.word == null ? null : document.createTextNode(k.word)));
  });
  return row;
}
// A picture on a canvas of its own, as soon as it's there.
function paintLater(cv, b) {
  var look = lookOf('big', b),
    x = cv.getContext('2d'),
    c = cv.width / 2,
    middle = b.wide ? cv.width * 0.26 : c, // the picture's, from the top
    name = look.own || b.picture;
  if (look.own && !owns(PICTURES, look.own)) {
    setTimeout(function () {
      if (document.body.contains(cv)) paintLater(cv, b);
    }, 60);
    return;
  }
  if (name && owns(PICTURES, name)) {
    if (b.color) disc(x, b.color, c, c, c);
    paintPicture(x, name, c, middle, cv.width * (b.color ? 0.74 : 0.93), b);
  } else if (!name) paintPicture(x, 'simple', c, c, cv.width * 0.93, b);
  else {
    if (b.color) disc(x, b.color, c, c, c * 0.93);
    paintFace(x, { icon: name, color: b.color || 'var(--page)' }, c, c, cv.width * (b.color ? 0.66 : 0.9), true);
  }
}

// One thing for the whole TV, that says it without small words. v.big: {color: of the screen, picture or svg, word, sound,
// wide: nearly twice as large, but only the middle of it, from 24 to 88 of the 100 from top to bottom}
function showBig(m, b) {
  var cv;
  if (b.word != null) put(m, el('div', 'bigword' + (widthOf(b.word) > 8 ? ' long' : ''), b.word));
  if (!b.picture && !b.svg) return;
  cv = el('canvas', 'bigpicture');
  cv.width = cv.height = 600;
  if (b.wide) {
    cv.className += ' wide';
    cv.width = 1000;
    cv.height = 640;
  }
  put(m, cv);
  paintLater(cv, { picture: b.picture, svg: b.svg, wide: b.wide }); // the color is the screen's
}
