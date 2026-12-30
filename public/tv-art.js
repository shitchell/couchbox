// Drawings made from somebody's start (games/scribble.js) on the TV: as cards on a table, which can draw themselves.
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
};
