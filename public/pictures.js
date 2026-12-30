// Pictures for games, drawn on a canvas: no image files, and no emoji, as old TVs have few. For the TV and the phone.
// PICTURES.name(x, o) draws one around 0,0, about 100 across. paintPicture puts it somewhere, and stamp() is the quick way for things
// that are drawn in every frame: it draws one once, and then copies it.
//   o.who    {color, icon}, for what belongs to a player
var PICTURES = {};

function paintPicture(x, name, X, Y, size, o, turn) {
  x.save();
  x.translate(X, Y);
  if (turn) x.rotate(turn);
  x.scale(size / 100, size / 100);
  x.lineCap = x.lineJoin = 'round';
  PICTURES[name](x, o || {});
  x.restore();
}
// key: what makes this one different from others of that name and size, such as its color. turn: in radians. flip: facing the other way.
// Every direction is kept too, in steps nobody sees, and it goes on whole pixels: turning, stretching and half pixels are what
// takes an old TV's time.
var stamps = {};
var stampCount = 0;
var STEPS = 48; // in a full circle
function stamp(x, name, X, Y, size, key, o, turn, flip) {
  var s = Math.round(size),
    way = turn ? ((Math.round((turn * STEPS) / 6.2832) % STEPS) + STEPS) % STEPS : 0,
    id = name + ' ' + s + ' ' + key + ' ' + way + (flip ? ' flip' : ''),
    room = 2 * Math.ceil(s * 0.75), // some stick out a little
    cv = stamps[id],
    c;
  if (!cv) {
    if (++stampCount > 1500) {
      stamps = {}; // or they'd fill up the memory in the end
      stampCount = 1;
    }
    cv = stamps[id] = el('canvas');
    cv.width = cv.height = room;
    c = cv.getContext('2d');
    if (flip) {
      c.translate(room, 0);
      c.scale(-1, 1);
    }
    paintPicture(c, name, room / 2, room / 2, s, o, (way * 6.2832) / STEPS);
  }
  x.drawImage(cv, Math.round(X) - room / 2, Math.round(Y) - room / 2);
}
// Makes the next few directions of one ahead of time, such as during a countdown. n counts up from 0 with every call.
function stampAhead(name, size, key, o, n) {
  stamp({ drawImage: function () {} }, name, 0, 0, size, key, o, ((n % STEPS) * 6.2832) / STEPS);
}
// A player's icon, for in every frame: paintFace would work out the whole drawing again each time.
function stampFace(x, who, X, Y, size) {
  var s = Math.round(size),
    id = 'face ' + s + who.icon + who.color,
    img = faceImages[who.icon + who.color],
    cv = stamps[id];
  if (!cv && img && img.complete && img.width) {
    cv = stamps[id] = el('canvas');
    cv.width = cv.height = s;
    cv.getContext('2d').drawImage(img, 0, 0, s, s);
  }
  if (cv) x.drawImage(cv, Math.round(X - s / 2), Math.round(Y - s / 2));
  else paintFace(x, who, X, Y, size); // loads it
}

// '#rrggbb' mixed with another: 0 is the first, 1 the second.
function mix(a, b, k) {
  var out = '#',
    i,
    from,
    to;
  for (i = 1; i < 7; i += 2) {
    from = parseInt(a.substr(i, 2), 16);
    to = parseInt(b.substr(i, 2), 16);
    out += ('0' + Math.round(from + (to - from) * k).toString(16)).slice(-2);
  }
  return out;
}
function disc(x, color, X, Y, rx, ry) {
  x.fillStyle = color;
  x.beginPath();
  x.ellipse(X, Y, rx, ry == null ? rx : ry, 0, 0, 7);
  x.fill();
}
function boxy(x, color, X, Y, w, h, r) {
  x.fillStyle = color;
  x.beginPath();
  x.moveTo(X + r, Y);
  x.arcTo(X + w, Y, X + w, Y + h, r);
  x.arcTo(X + w, Y + h, X, Y + h, r);
  x.arcTo(X, Y + h, X, Y, r);
  x.arcTo(X, Y, X + w, Y, r);
  x.closePath();
  x.fill();
}
function stroke(x, color, width, points) {
  var i;
  x.strokeStyle = color;
  x.lineWidth = width;
  x.beginPath();
  x.moveTo(points[0], points[1]);
  for (i = 2; i < points.length; i += 2) x.lineTo(points[i], points[i + 1]);
  x.stroke();
}
function bow(x, color, width, X, Y, r, from, to) {
  x.strokeStyle = color;
  x.lineWidth = width;
  x.beginPath();
  x.arc(X, Y, r, from, to);
  x.stroke();
}

// Under something. o.flat: how high it is for its width, when it's not nearly round.
PICTURES.shadow = function (x, o) {
  disc(x, 'rgba(0,0,0,.2)', 0, 0, 43, 43 * (o.flat || 0.86));
};

// ---- tractors. From above, driving to the right. The player's icon goes on the roof afterwards (paintFace), so that it stays upright.
PICTURES.tractorTop = function (x, o) {
  var color = o.who.color,
    dark = mix(color, '#000000', 0.35),
    light = mix(color, '#ffffff', 0.35),
    i;
  [-1, 1].forEach(function (side) {
    boxy(x, '#26232e', -46, side * 33 - 12, 46, 24, 7);
    for (i = 0; i < 4; i++) stroke(x, '#4a4656', 3, [-39 + i * 11, side * 33 - 9, -39 + i * 11, side * 33 + 9]);
    boxy(x, '#26232e', 18, side * 27 - 8, 25, 16, 5);
    stroke(x, '#4a4656', 3, [27, side * 27 - 5, 27, side * 27 + 5]);
    stroke(x, '#4a4656', 3, [35, side * 27 - 5, 35, side * 27 + 5]);
  });
  stroke(x, '#3b3745', 7, [30, -24, 30, 24]);
  boxy(x, dark, -6, -19, 56, 38, 8);
  boxy(x, color, -6, -17, 53, 34, 8);
  boxy(x, light, 4, -11, 34, 6, 3);
  disc(x, '#fff2a8', 47, -11, 4.5);
  disc(x, '#fff2a8', 47, 11, 4.5);
  disc(x, '#26232e', 22, 8, 5);
  disc(x, '#777', 22, 8, 2.5);
  boxy(x, dark, -42, -27, 48, 54, 12);
  boxy(x, color, -39, -24, 42, 48, 10);
};
// The bar in front that cuts the crops, as wide as o.wide (of 100). o.spin: 0 to 1, how far it has turned.
PICTURES.reaper = function (x, o) {
  var half = o.wide / 2,
    i,
    s = (o.spin || 0) * 10;
  x.fillStyle = '#8e1f2d';
  x.fillRect(-9, -half, 18, half * 2);
  x.fillStyle = '#e8454f';
  x.fillRect(-6, -half + 2, 9, half * 2 - 4);
  x.strokeStyle = '#ffe27a';
  x.lineWidth = 4;
  x.beginPath();
  for (i = -half + 3 + s; i < half - 2; i += 10) {
    x.moveTo(3, i);
    x.lineTo(13, i);
  }
  x.stroke();
};
function wheel(x, X, Y, r, turn) {
  var i, a;
  disc(x, '#26232e', X, Y, r);
  disc(x, '#ffd23f', X, Y, r * 0.55);
  for (i = 0; i < 5; i++) {
    a = (turn || 0) + (i * 6.283) / 5;
    stroke(x, '#b3862a', r * 0.13, [X, Y, X + Math.cos(a) * r * 0.5, Y + Math.sin(a) * r * 0.5]);
    disc(x, '#4a4656', X + Math.cos(a) * r * 0.8, Y + Math.sin(a) * r * 0.8, r * 0.09);
  }
  disc(x, '#26232e', X, Y, r * 0.16);
}
// From the side, driving to the right, with a face. o.turn: of the wheels. o.eyes: 'shut' for a squeeze.
PICTURES.tractorSide = function (x, o) {
  var color = o.who.color,
    dark = mix(color, '#000000', 0.35),
    light = mix(color, '#ffffff', 0.35);
  boxy(x, '#3b3745', 14, -40, 6, 26, 3); // the pipe
  boxy(x, '#3b3745', 11, -43, 12, 6, 3);
  boxy(x, dark, -44, -46, 50, 9, 4); // the roof
  boxy(x, '#2c3a5c', -36, -39, 34, 28, 3); // dark glass, so that a white icon shows
  boxy(x, dark, -39, -40, 6, 34, 2);
  boxy(x, dark, -4, -40, 5, 30, 2);
  boxy(x, dark, -42, -14, 90, 34, 9);
  boxy(x, color, -42, -16, 88, 32, 9);
  boxy(x, light, 4, -12, 30, 5, 2.5);
  if (o.eyes === 'shut') {
    stroke(x, '#26232e', 3.5, [26, -6, 32, -2, 26, 1]);
    stroke(x, '#26232e', 3.5, [44, -6, 38, -2, 44, 1]);
  } else {
    disc(x, '#fff', 29, -3, 6.5, 7.5);
    disc(x, '#fff', 42, -3, 5.5, 7);
    disc(x, '#26232e', 31, -2, 3);
    disc(x, '#26232e', 43.5, -2, 2.8);
  }
  bow(x, '#26232e', 3, 36, 4, 6, 0.3, 2.8);
  wheel(x, -22, 20, 25, o.turn);
  wheel(x, 31, 29, 16, o.turn && o.turn * 1.5);
};

// ---- the farm
function straw(x, X, Y, way) {
  stroke(x, '#f2c94c', 3.5, [X, Y, X + way * 10, Y - 6]);
  stroke(x, '#f2c94c', 3.5, [X, Y, X + way * 12, Y]);
  stroke(x, '#f2c94c', 3.5, [X, Y, X + way * 9, Y + 6]);
}
PICTURES.hat = function (x) {
  disc(x, '#7a4a1e', 0, 8, 34, 9);
  disc(x, '#a5682d', 0, 5, 33, 8);
  boxy(x, '#a5682d', -18, -20, 36, 27, 9);
  boxy(x, '#e8454f', -18, -3, 36, 7, 2);
};
// It stands on 0,50. o.shirt: its color. o.bald: the hat is elsewhere. o.laugh: eyes shut, mouth open. o.gold: a crown.
PICTURES.scarecrow = function (x, o) {
  var shirt = o.gold ? '#ffd23f' : o.shirt || '#2f7fff';
  stroke(x, '#7a4a1e', 7, [0, 0, 0, 50]);
  stroke(x, '#7a4a1e', 6, [-38, -8, 38, -8]);
  straw(x, -36, -8, -1);
  straw(x, 36, -8, 1);
  boxy(x, shirt, -36, -15, 72, 14, 5);
  boxy(x, shirt, -17, -15, 34, 42, 6);
  boxy(x, '#ffffff', -10, 6, 10, 10, 2);
  stroke(x, '#e8454f', 2, [-8, 11, -2, 11]);
  straw(x, -10, 29, -1);
  straw(x, 10, 29, 1);
  disc(x, '#f6dfa8', 0, -32, 19, 18);
  if (o.laugh) {
    bow(x, '#3a2a17', 3.5, -7, -33, 4.5, 3.4, 6.0);
    bow(x, '#3a2a17', 3.5, 7, -33, 4.5, 3.4, 6.0);
    x.fillStyle = '#8e1f2d';
    x.beginPath();
    x.arc(0, -28, 9, 0, Math.PI);
    x.fill();
    disc(x, '#ff8f8f', 0, -22, 4.5, 2.5);
  } else {
    disc(x, '#3a2a17', -7, -35, 3.2, 4);
    disc(x, '#3a2a17', 7, -35, 3.2, 4);
    bow(x, '#3a2a17', 3.5, 0, -31, 9, 0.35, 2.8);
  }
  disc(x, '#ff9f7a', -13, -29, 3.6);
  disc(x, '#ff9f7a', 13, -29, 3.6);
  if (o.bald) {
    stroke(x, '#f2c94c', 3, [-6, -49, -10, -57]);
    stroke(x, '#f2c94c', 3, [0, -50, 0, -60]);
    stroke(x, '#f2c94c', 3, [6, -49, 10, -57]);
    return;
  }
  x.save();
  x.translate(0, -52);
  x.scale(0.72, 0.72);
  PICTURES[o.gold ? 'crown' : 'hat'](x, o);
  x.restore();
};
PICTURES.crown = function (x) {
  x.fillStyle = '#ffb300';
  x.beginPath();
  x.moveTo(-26, 12);
  x.lineTo(-30, -18);
  x.lineTo(-13, -3);
  x.lineTo(0, -26);
  x.lineTo(13, -3);
  x.lineTo(30, -18);
  x.lineTo(26, 12);
  x.closePath();
  x.fill();
  disc(x, '#e8454f', 0, 3, 5);
  disc(x, '#2f7fff', -15, 4, 4);
  disc(x, '#2f7fff', 15, 4, 4);
};
// A round bale, seen from the side.
// o.gold: a golden one.
PICTURES.bale = function (x, o) {
  disc(x, o.gold ? '#d98a00' : '#a87722', 0, 3, 46, 45);
  disc(x, o.gold ? '#ffd21f' : '#e9bd4b', 0, 0, 45, 44);
  bow(x, '#c99a30', 5, 0, 0, 34, 0, 7);
  bow(x, '#c99a30', 5, 2, 1, 22, 0.5, 6);
  bow(x, '#c99a30', 5, 0, 0, 10, 0, 5);
  stroke(x, '#fbe08a', 4, [-30, -22, -20, -32]);
  stroke(x, '#fbe08a', 4, [-36, -8, -34, -14]);
};
// Rays, for behind something special.
PICTURES.shine = function (x) {
  var i, a;
  x.fillStyle = 'rgba(255,255,255,.75)';
  for (i = 0; i < 8; i++) {
    a = i * 0.785;
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(Math.cos(a - 0.16) * 52, Math.sin(a - 0.16) * 52);
    x.lineTo(Math.cos(a + 0.16) * 52, Math.sin(a + 0.16) * 52);
    x.fill();
  }
};
// Facing right. o.run: legs and wings out.
PICTURES.chicken = function (x, o) {
  var wing = o.run ? -14 : 4;
  stroke(x, '#f0932b', 5, o.run ? [-4, 26, -20, 42] : [-6, 26, -6, 44, 2, 44]);
  stroke(x, '#f0932b', 5, o.run ? [8, 26, 24, 40] : [8, 26, 8, 44, 16, 44]);
  x.fillStyle = '#e6e0d4';
  x.beginPath();
  x.moveTo(-26, 8);
  x.lineTo(-48, -18);
  x.lineTo(-18, -8);
  x.fill();
  disc(x, '#ffffff', -2, 8, 30, 23);
  disc(x, '#ffffff', 20, -16, 15, 16);
  disc(x, '#e6e0d4', -8, wing, 16, 10);
  disc(x, '#e8454f', 14, -34, 6);
  disc(x, '#e8454f', 23, -34, 6);
  disc(x, '#e8454f', 30, -4, 4, 6);
  x.fillStyle = '#f0932b';
  x.beginPath();
  x.moveTo(33, -21);
  x.lineTo(48, -15);
  x.lineTo(33, -10);
  x.fill();
  disc(x, '#26232e', 24, -19, 3.4);
};

// ---- for buttons and explanations
PICTURES.hand = function (x) {
  // pointing down with one finger
  var skin = '#ffd9b0',
    edge = '#c98d58';
  x.save();
  x.translate(2, 2);
  boxy(x, edge, -23, -48, 52, 58, 18);
  boxy(x, edge, -23, -12, 19, 62, 9.5);
  x.restore();
  boxy(x, skin, -24, -50, 52, 58, 18);
  boxy(x, skin, -24, -14, 19, 62, 9.5);
  stroke(x, edge, 3, [-3, -4, -3, 6]);
  stroke(x, edge, 3, [11, -4, 11, 6]);
};
function face3(x, o, X, Y, size) {
  if (o.who.icon) paintFace(x, o.who, X, Y, size);
}
// Light behind these, as the button has the same color as the tractor.
function plate(x, o) {
  disc(x, mix(o.who.color, '#ffffff', 0.72), 0, 0, 50);
}
function arrowHead(x, X, Y, a, r) {
  x.save();
  x.translate(X, Y);
  x.rotate(a);
  x.beginPath();
  x.moveTo(r, 0);
  x.lineTo(-r * 0.7, -r);
  x.lineTo(-r * 0.7, r);
  x.closePath();
  x.fill();
  x.restore();
}
// Turn right: the tractor, on its way up, and where it goes.
PICTURES.turn = function (x, o) {
  plate(x, o);
  bow(x, INK[0], 9, 17, 0, 26, Math.PI, Math.PI * 1.5);
  x.fillStyle = INK[0];
  arrowHead(x, 26, -26, 0, 14);
  x.save();
  x.translate(-9, 18);
  x.rotate(-Math.PI / 2);
  x.scale(0.5, 0.5);
  PICTURES.tractorTop(x, o);
  x.restore();
  face3(x, o, -9, 27, 21);
};
// Making noise: the tractor from the side, with lines around it.
PICTURES.toot = function (x, o) {
  plate(x, o);
  x.save();
  x.translate(-6, 5);
  x.scale(0.62, 0.62);
  PICTURES.tractorSide(x, o);
  x.restore();
  face3(x, o, -18, -10.5, 15);
  [
    [29, -8, 37, -13],
    [31, 1, 41, 1],
    [29, 10, 37, 15],
  ].forEach(function (l) {
    stroke(x, INK[0], 4, l);
  });
};
// Jump: up and over a bale of hay.
PICTURES.jump = function (x, o) {
  plate(x, o);
  bow(x, INK[0], 5, 0, 24, 36, Math.PI * 1.02, Math.PI * 1.9);
  x.fillStyle = INK[0];
  arrowHead(x, 35, 17, 1.45, 9);
  x.save();
  x.translate(0, 26);
  x.scale(0.3, 0.3);
  PICTURES.bale(x, o);
  x.restore();
  x.save();
  x.translate(-1, -15);
  x.rotate(-0.14);
  x.scale(0.5, 0.5);
  PICTURES.tractorSide(x, o);
  x.restore();
  face3(x, o, -12.6, -26.5, 12);
};
