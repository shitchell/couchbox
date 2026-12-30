// Scribble Swap on the TV: drawings made from somebody's start, as cards on a table, which can draw themselves. The table comes first, and
// what this game does with it after that.
// Cards with any picture on them, on top of the whole TV: laid out with whose they are, turned over, shuffled, and shot off the
// bottom edge as if to the players. They're all on one canvas, as an old TV moves pictures on one more smoothly than many elements.
//
// var t = cardTable(space, [{ pic: a square canvas or image, who: {name, color, icon} or null, live }], most)
//   live       if the picture moves: called with how many ms it has been there, to paint pic again. Returns whether there's more to come
//   most       how large a card may get, of a screen that's 1280 wide. 340 if you don't say
//   space      the element the cards are laid out in. t.space can be set to another one, such as after a redraw
//   t.names(on)     fade whose they are in or out
//   t.deal(spare)   flip, shuffle and deal them all. spare: {card number: true} for those nobody gets. They slip off to the side
//   t.give(i, who)  one card goes to this player
//   t.gone(i)       it went earlier: no show
//   t.at(i)         where it belongs, in vw: {x, y: its middle, size}
//   t.remove()      when something else comes on the screen
// How long deal() takes: 3.7 seconds, and 0.21 more for each card.
var CARD_BACK = '#7b4fd0'; // as the game it was made for
var paperNoise = null;
// A card moving: a rush of air that goes from one pitch to another. ms long, after wait ms.
function cardSound(from, to, ms, loud, wait) {
  if (!ac || ac.state !== 'running') return;
  try {
    var i,
      d,
      t = ac.currentTime + (wait || 0) / 1000,
      s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    if (!paperNoise) {
      paperNoise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      d = paperNoise.getChannelData(0);
      for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    s.buffer = paperNoise;
    f.type = 'bandpass';
    f.Q.value = 0.9;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
    g.gain.setValueAtTime(loud, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
    s.connect(f);
    f.connect(g);
    g.connect(ac.destination);
    s.start(t, Math.random() * 0.5);
    s.stop(t + ms / 1000);
  } catch (e) {}
}
function flick() {
  cardSound(3200, 1300, 70, 0.5);
}
function slide() {
  for (var i = 0; i < 6; i++) cardSound(2600 + 300 * (i % 3), 1500, 50, 0.3, i * 45); // cards running past each other
}
function shoot() {
  cardSound(700, 4200, 230, 0.7);
}

function roundBox(x, X, Y, w, h, r) {
  x.beginPath();
  x.moveTo(X + r, Y);
  x.arcTo(X + w, Y, X + w, Y + h, r);
  x.arcTo(X + w, Y + h, X, Y + h, r);
  x.arcTo(X, Y + h, X, Y, r);
  x.arcTo(X, Y, X + w, Y, r);
  x.closePath();
}
var EASE = {
  both: function (k) {
    return k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
  },
  out: function (k) {
    return 1 - (1 - k) * (1 - k);
  },
  in: function (k) {
    return k * (0.35 + 0.65 * k); // it's off right away, and then faster
  },
};
function shuffled(list) {
  var a = list.slice(),
    i,
    j,
    t;
  for (i = a.length - 1; i > 0; i--) {
    j = Math.floor(Math.random() * (i + 1));
    t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

function cardTable(space, list, most) {
  var SIDE = 1.08, // from one card to the next, compared with its size
    DOWN = 1.27, // ...with room for a name
    W = 1280, // of the canvas, whatever the screen: enough for drawings, and quick
    cv = el('canvas', 'cardtable'),
    x = cv.getContext('2d'),
    font = getComputedStyle(document.body).fontFamily,
    size = 0, // of a card
    was = '', // where the cards go, when we last looked
    awake = 0, // paint until then: icons can come in late
    painting = false,
    began = Date.now(),
    played = 0, // when we last let the moving pictures move
    label = { from: 1, to: 1, at: 0 }, // how visible the names are
    back = null,
    T = { space: space },
    // Each card: v is where it is now (middle x and y, r: turned, s: how large, f: 0 is its face and 1 its back), home where it
    // belongs, q the moves to come: {at, ms, to: {some of v}, ease, hop: how high it jumps, sound}
    cards = list.map(function (c, i) {
      return {
        i: i,
        pic: c.pic,
        who: c.who,
        live: c.live,
        v: null,
        home: null,
        q: [],
        face: null,
        up: 0,
        to: null,
      };
    });

  // ---- how they look
  function print(paint) {
    var c = el('canvas'),
      y = c.getContext('2d'),
      s = Math.round(size);
    c.width = c.height = s;
    roundBox(y, 0, 0, s, s, s * 0.09);
    y.fillStyle = 'var(--paper)';
    y.fill();
    y.save();
    roundBox(y, s * 0.035, s * 0.035, s * 0.93, s * 0.93, s * 0.06);
    y.clip();
    paint(y, s);
    y.restore();
    y.lineWidth = Math.max(1, s * 0.012);
    y.strokeStyle = 'rgba(0,0,0,.25)';
    roundBox(y, y.lineWidth / 2, y.lineWidth / 2, s - y.lineWidth, s - y.lineWidth, s * 0.09);
    y.stroke();
    return c;
  }
  function printFace(c) {
    c.face = print(function (y, s) {
      y.drawImage(c.pic, s * 0.035, s * 0.035, s * 0.93, s * 0.93);
    });
  }
  // 25 times a second is enough for a pen.
  function play(now) {
    if (now - played < 40) return;
    played = now;
    cards.forEach(function (c) {
      if (!c.live || c.live(now - began)) return;
      c.live = null;
      printFace(c);
    });
  }
  function printAll() {
    cards.forEach(printFace);
    back = print(function (y, s) {
      var i, j;
      y.fillStyle = CARD_BACK;
      y.fillRect(0, 0, s, s);
      y.strokeStyle = 'rgba(255,255,255,.35)';
      y.lineWidth = s * 0.018;
      y.lineCap = 'round';
      for (j = 0; j < 7; j++) {
        y.beginPath();
        for (i = 0; i <= 40; i++)
          y.lineTo((i / 40) * s, s * (0.07 + j * 0.143) + Math.sin(i * 0.8 + j * 2) * s * 0.028);
        y.stroke();
      }
      y.beginPath();
      y.arc(s / 2, s / 2, s * 0.24, 0, 7);
      y.fillStyle = 'var(--paper)';
      y.fill();
      // A scribble, of course
      y.strokeStyle = CARD_BACK;
      y.lineWidth = s * 0.03;
      y.beginPath();
      for (i = 0; i <= 60; i++)
        y.lineTo(s * (0.34 + i * 0.0053) - Math.sin(i * 0.31) * s * 0.045, s / 2 + Math.cos(i * 0.31) * s * 0.1);
      y.stroke();
    });
  }
  // The largest cards that fit, each with room for a name below it.
  function layOut() {
    var u = W / innerWidth,
      r = T.space.getBoundingClientRect(),
      now = [innerWidth, innerHeight, r.left, r.top, r.width, r.height].join(),
      n = cards.length,
      w = r.width * u,
      h = r.height * u,
      best = 0,
      columns = 1,
      rows,
      i,
      s;
    if (now === was || !n || !r.width) return;
    was = now;
    cv.width = W;
    cv.height = Math.round(innerHeight * u);
    for (i = 1; i <= n; i++) {
      s = Math.min(w / i / SIDE, h / Math.ceil(n / i) / DOWN);
      if (s > best) {
        best = s;
        columns = i;
      }
    }
    size = Math.min(best, most || 340); // a few huge ones look odd
    rows = Math.ceil(n / columns);
    printAll();
    cards.forEach(function (c, i) {
      var row = Math.floor(i / columns),
        inRow = row === rows - 1 ? n - row * columns : columns;
      c.home = {
        x: r.left * u + w / 2 + ((i % columns) - (inRow - 1) / 2) * size * SIDE,
        y: r.top * u + h / 2 + (row - (rows - 1) / 2) * size * DOWN - size * 0.12,
        r: 0,
        s: 1,
        f: 0,
      };
      if (!c.v || !c.q.length) c.v = copy(c.home);
    });
  }
  function copy(v) {
    return { x: v.x, y: v.y, r: v.r, s: v.s, f: v.f };
  }
  function tag(who, X, Y, high) {
    var wide;
    x.font = 'bold ' + Math.round(high * 0.62) + 'px ' + font;
    x.textAlign = 'left';
    x.textBaseline = 'middle';
    wide = Math.min(size * 1.04, high * 1.75 + x.measureText(who.name).width);
    X -= wide / 2;
    x.fillStyle = who.color;
    roundBox(x, X, Y - high / 2, wide, high, high / 2);
    x.fill();
    paintFace(x, who, X + high * 0.68, Y, high * 0.86);
    x.fillStyle = '#fff';
    x.fillText(who.name, X + high * 1.25, Y + high * 0.04, wide - high * 1.6);
  }

  // ---- moving them
  // Where card c is at this moment.
  function move(c, now) {
    var m, k, e, key;
    c.up = 0;
    while (c.q.length && now >= c.q[0].at) {
      m = c.q[0];
      if (!m.from) {
        m.from = copy(c.v);
        if (m.sound) m.sound();
      }
      k = Math.min(1, (now - m.at) / m.ms);
      e = EASE[m.ease || 'both'](k);
      for (key in m.to) c.v[key] = m.from[key] + (m.to[key] - m.from[key]) * e;
      c.up = (m.hop || 0) * Math.sin(Math.PI * k);
      if (k < 1) return;
      c.q.shift();
    }
  }
  function paintCard(c) {
    var v = c.v,
      turn = Math.cos(Math.PI * v.f),
      s = v.s * (1 + c.up * 0.35),
      y = v.y - c.up * size * 0.45,
      half = size / 2;
    if (y > cv.height + size * 1.5 || y < -size * 1.5 || v.x < -size * 1.5 || v.x > W + size * 1.5) return;
    if (c.up || v.r) {
      // Its shadow stays on the table
      x.setTransform(Math.max(0.04, Math.abs(turn)) * s, 0, 0, s, v.x + size * 0.03, v.y + size * (0.05 + c.up * 0.12));
      x.rotate(v.r);
      x.fillStyle = 'rgba(0,0,0,.28)';
      x.fillRect(-half * 0.97, -half * 0.97, size * 0.97, size * 0.97);
    }
    x.setTransform(1, 0, 0, 1, v.x, y);
    x.scale(Math.max(0.03, Math.abs(turn)) * s, s);
    x.rotate(v.r);
    x.drawImage(turn > 0 ? c.face : back, -half, -half, size, size);
    if (c.live && turn > 0) x.drawImage(c.pic, -half * 0.93, -half * 0.93, size * 0.93, size * 0.93);
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (c.to) tag(c.to, v.x, y + half * s, size * 0.2 * s);
  }
  function step() {
    var now = Date.now(),
      a,
      busy;
    painting = false;
    if (!T.space || !document.body.contains(cv)) return;
    layOut();
    if (size) {
      a = Math.min(1, (now - label.at) / 350);
      a = label.from + (label.to - label.from) * a;
      busy = now < awake || a !== label.to;
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, cv.width, cv.height);
      play(now);
      cards.forEach(function (c) {
        move(c, now);
        if (c.q.length || c.live) busy = true;
      });
      if (a > 0) {
        x.globalAlpha = a;
        cards.forEach(function (c) {
          if (c.who && !c.away) tag(c.who, c.home.x, c.home.y + size * 0.62, Math.min(size * 0.19, 50));
        });
        x.globalAlpha = 1;
      }
      cards
        .slice()
        .sort(function (p, q) {
          return (p.z || 0) + p.up - (q.z || 0) - q.up || p.i - q.i;
        })
        .forEach(function (c) {
          if (!c.away) paintCard(c);
        });
      cards.forEach(function (c) {
        if (c.leaving && !c.q.length) c.away = true;
      });
    } else busy = true;
    if (busy) wake();
  }
  function wake() {
    if (painting) return;
    painting = true;
    requestAnimationFrame(step);
  }

  T.names = function (on) {
    label = { from: label.to, to: on ? 1 : 0, at: Date.now() };
    wake();
  };
  T.deal = function (spare) {
    var t = Date.now(),
      n = cards.length,
      homes,
      round,
      end;
    layOut();
    if (!size) return;
    if (label.to) T.names(false);
    t += 350;
    cards.forEach(function (c, i) {
      c.q.push({ at: t + i * 70, ms: 330, to: { f: 1 }, hop: 0.5, sound: flick });
    });
    t += n * 70 + 400;
    // Around the table, all at once and past each other. Two cards just swap a few times.
    homes = cards.map(function (c) {
      return c.home;
    });
    function around(c, i, to) {
      c.q.push({
        at: t + (i % 3) * 25,
        ms: 330,
        to: { x: to.x, y: to.y, r: (Math.random() - 0.5) * 0.5 },
        hop: 0.15 + Math.random() * 0.5,
        sound: i ? null : slide,
      });
    }
    for (round = 0; round < 5 && n > 1; round++) {
      homes = n === 2 ? [homes[1], homes[0]] : shuffled(homes);
      cards.forEach(function (c, i) {
        around(c, i, homes[i]);
      });
      t += 385;
    }
    // Onto one pile
    cards.forEach(function (c, i) {
      c.q.push({
        at: t,
        ms: 330,
        to: { x: W / 2 + (i - n / 2) * 2, y: cv.height * 0.42 - i * 2, r: (Math.random() - 0.5) * 0.25, s: 0.95 },
        sound: i ? null : slide,
      });
    });
    t += 520;
    // And off they go, the top one first.
    end = shuffled(cards);
    end.forEach(function (c, i) {
      var at = t + i * 140,
        lost = spare && spare[c.i],
        far = n > 1 ? (((i * 5) % n) / (n - 1)) * 2 - 1 : 0; // here and there, rather than in a row
      c.z = n - i;
      c.leaving = true;
      c.q.push({
        at: at,
        ms: lost ? 420 : 460,
        ease: 'in',
        to: lost
          ? { x: i % 2 ? W + size * 2 : -size * 2, y: cv.height * 0.3, r: 2 }
          : {
              x: W / 2 + far * W * 0.6,
              y: cv.height + size * 1.6,
              r: (far < 0 ? -1 : 1) * (3 + Math.random() * 5),
              s: 1.15,
            },
        sound: shoot,
      });
    });
    wake();
  };
  T.give = function (i, who) {
    var c = cards[i],
      t = Date.now();
    layOut();
    if (!c || c.leaving || !size) return;
    c.to = who;
    c.z = 99;
    c.leaving = true;
    c.q.push(
      { at: t, ms: 300, to: { s: 1.2 }, ease: 'out', hop: 0.25, sound: flick },
      { at: t + 750, ms: 520, to: { y: cv.height + size * 1.8, r: i % 2 ? 1.5 : -1.5 }, ease: 'in', sound: shoot }
    );
    wake();
  };
  T.gone = function (i) {
    if (cards[i]) cards[i].leaving = cards[i].away = true;
  };
  T.at = function (i) {
    var c = cards[i],
      u = 100 / W;
    return c && c.home ? { x: c.home.x * u, y: c.home.y * u, size: size * u } : null;
  };
  T.remove = function () {
    T.space = null;
    window.removeEventListener('resize', wake);
    if (cv.parentNode) cv.parentNode.removeChild(cv);
  };
  window.addEventListener('resize', wake);
  document.body.insertBefore(cv, $('fx')); // below honks and what people say
  awake = Date.now() + 2500;
  wake();
  return T;
}

// ---- the game
var cardsUp = null; // {key, table, step, away: {card number: true}} while there are cards on the TV

// v.deal: {key, step, cards: [{drawing, turn, start, who, to, spare}], plays: they draw themselves}. With the same key it's the same cards, going on from
// where they are. step: 0 with whose they are, 1 without, going to people one by one, 2 shuffled and dealt.
function showCards(v, m) {
  var d = v.deal,
    now = cardsUp && cardsUp.key === d.key ? cardsUp : null,
    fresh = !now,
    spare = {};
  if (v.title) put(m, el('div', 'title long', v.title));
  m.className = 'carding';
  if (fresh) {
    noCards();
    now = cardsUp = { key: d.key, step: 0, away: {} };
  }
  put(m, el('div', 'cardspace'));
  if (fresh)
    now.table = cardTable(
      m.lastChild,
      d.cards.map(function (c) {
        var cv = el('canvas');
        cv.width = cv.height = d.cards.length > 4 ? 400 : 640;
        if (d.plays) return { pic: cv, who: c.who, live: playArt(cv, c, d.cards.length > 6 ? 17 : 12) };
        return { pic: paintArt(cv, c), who: c.who };
      }),
      d.plays ? 600 : 0
    );
  else now.table.space = m.lastChild;
  if (d.step && !now.step) now.table.names(false);
  d.cards.forEach(function (c, i) {
    if (c.spare) spare[i] = true;
    if (!c.to || now.away[i]) return;
    now.away[i] = true;
    if (fresh) now.table.gone(i);
    else now.table.give(i, c.to);
  });
  if (d.step === 2 && now.step !== 2) now.table.deal(spare);
  now.step = d.step;
}
function noCards() {
  if (cardsUp && cardsUp.table) cardsUp.table.remove();
  cardsUp = null;
}

// Draws a list of strokes bit by bit. The function it returns draws n more points, and only those, so many drawings can grow at the
// same time on an old TV. It returns false when there are no more.
function pen(x, k, list, width) {
  var i = 0,
    j = 0;
  return function (n) {
    var p;
    x.lineWidth = width * k;
    x.lineCap = x.lineJoin = 'round';
    while (n > 0 && i < list.length) {
      p = list[i].p;
      x.strokeStyle = INK[list[i].c] || INK[0];
      x.beginPath();
      x.moveTo(p[j] * k, p[j + 1] * k);
      x.lineTo(p[j] * k + 0.1, p[j + 1] * k);
      for (n--; n > 0 && j + 2 < p.length; n--) {
        j += 2;
        x.lineTo(p[j] * k, p[j + 1] * k);
      }
      x.stroke();
      if (j + 2 >= p.length) {
        i++;
        j = 0;
      }
    }
    return i < list.length;
  };
}
// a: {drawing, turn, start: {drawing}}. First the start, the way it was drawn; then the page turns like the artist turned it; then the
// rest is drawn. All of them take the same time: DRAWS in games/scribble.js. width: of the pen, more when it's small on the TV.
// Returns what cardTable wants: a function that paints the picture as it is after so many ms, and returns whether there's more to come.
function playArt(cv, a, width) {
  var LOOK = 1200, // ms for the start by itself
    TURN = 700,
    DRAW = 4400,
    x = cv.getContext('2d'),
    size = cv.width,
    k = size / 1000,
    turns = a.turn === 3 ? -1 : a.turn || 0, // the short way
    all = a.drawing.reduce(function (n, s) {
      return n + s.p.length / 2;
    }, 0),
    draw = pen(x, k, a.drawing, width),
    glow = layer(startGlow),
    lines = layer(startLines),
    done = 0, // points
    began = false;
  function layer(paint) {
    var c = el('canvas');
    c.width = c.height = size;
    paint(c.getContext('2d'), k, a.start.drawing);
    return c;
  }
  function start(quarters, both) {
    x.save();
    x.translate(size / 2, size / 2);
    x.rotate((quarters * Math.PI) / 2);
    if (both) x.drawImage(glow, -size / 2, -size / 2);
    x.drawImage(lines, -size / 2, -size / 2);
    x.restore();
  }
  function page(quarters) {
    x.fillStyle = '#fff';
    x.fillRect(0, 0, size, size);
    start(quarters, true);
  }
  return function (ms) {
    var part = (ms - LOOK - TURN) / DRAW,
      more;
    if (part < 0) {
      page(turns * EASE.both(Math.max(0, Math.min(1, (ms - LOOK) / TURN))));
      return true;
    }
    if (!began) page(turns);
    began = true;
    more = Math.ceil(all * Math.min(1, part)) - done;
    done += Math.max(0, more);
    if (part < 1) {
      if (more > 0) draw(more);
      start(turns); // it stays on top
      return true;
    }
    // Once more in one go: painted over and over, the start's edges got rough.
    page(turns);
    pen(x, k, a.drawing, width)(all + a.drawing.length);
    start(turns);
    return false;
  };
}

// Hearts from phones, as they come in: [[card number, color of who sent it, 1 or 2 for a super heart]]
function flyHearts(list) {
  if (!cardsUp) return;
  list.forEach(function (h) {
    var at = cardsUp.table.at(h[0]),
      wide,
      i;
    if (!at) return;
    wide = Math.max(13, at.size * 0.7);
    if (h[2] === 2) {
      flyHeart(at, h[1], 7, 0, -at.size * 0.3); // a huge one, and a burst around it
      for (i = 0; i < 18; i++)
        flyHeart(
          at,
          i % 4 ? h[1] : 'var(--accent)',
          1.6 + Math.random() * 1.8,
          Math.cos(i * 0.35) * wide * (0.6 + Math.random()),
          Math.sin(i * 0.35) * wide * (0.6 + Math.random()) - 5
        );
      sound('cheer');
    } else {
      flyHeart(at, h[1], 3.6, (Math.random() - 0.5) * at.size * 0.6, -12 - Math.random() * 6);
      sound('pop', 0.9 + Math.random() * 0.6);
    }
  });
}
// All of it in vw: from the middle of a card, this large, and where to.
function flyHeart(at, color, size, dx, dy) {
  var fx = $('fx'),
    e;
  if (fx.children.length > 90) return; // as many as an old TV can move
  e = put(el('div', 'flyheart'), heart(true));
  e.style.left = at.x + 'vw';
  e.style.top = at.y + 'vw';
  e.style.fontSize = size + 'vw';
  e.querySelector('path').style.fill = color;
  put(fx, e);
  void e.offsetWidth;
  e.style.transform = 'translate(' + dx + 'vw,' + dy + 'vw) scale(1)';
  e.style.opacity = 0;
  setTimeout(function () {
    fx.removeChild(e);
  }, 1500);
}
SCREENS.deal = {
  show: showCards,
  gone: noCards,
  frame: function (f) {
    if (f.hearts) flyHearts(f.hearts);
  },
  wide: true,
  // For tests: where a card is
  at: function (i) {
    return cardsUp.table.at(i);
  },
};
