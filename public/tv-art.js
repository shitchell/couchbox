// Drawings made from somebody's start (games/scribble.js) on the TV: as cards on a table, and one at a time, played back.
var cardsUp = null; // {key, table, step, away: {card number: true}} while there are cards on the TV

// v.deal: {key, step, cards: [{drawing, turn, start, who, hearts, to, spare}]}. With the same key it's the same cards, going on from
// where they are. step: 0 with whose they are, 1 without, going to people one by one, 2 shuffled and dealt.
function showCards(v, m) {
  var d = v.deal,
    now = cardsUp && cardsUp.key === d.key ? cardsUp : null,
    fresh = !now,
    spare = {};
  put(m, el('div', 'title long', v.title));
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
        cv.width = cv.height = 400;
        return { pic: paintArt(cv, c), who: c.who, hearts: c.hearts };
      })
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

// v.art: {drawing, turn, secs, start: {drawing}, who}. First the start, the way it was drawn; then the page turns like the artist
// turned it; then the rest is drawn, in secs.
function showArt(v, m) {
  var a = v.art,
    cv = el('canvas'),
    x = cv.getContext('2d'),
    side = el('div', 'half'),
    start = a.start.drawing,
    after = turned(start, a.turn),
    turns = a.turn === 3 ? -1 : a.turn || 0, // the short way
    all = a.drawing.reduce(function (n, s) {
      return n + s.p.length / 2;
    }, 0),
    LOOK = 1100, // ms for the start by itself
    TURN = 550, // ...and a quarter turn
    from = LOOK + Math.abs(turns) * TURN + 200,
    began = Date.now();
  cv.width = cv.height = 800;
  m.className = 'side';
  put(
    side,
    put(el('div', 'artist'), face(a.who)),
    el('div', 'title long', v.title),
    v.note ? el('div', 'note', v.note) : null,
    put(el('div', 'hearts'), heart(false))
  );
  put(m, put(el('div', 'half'), cv), side);
  fitPicture(m);
  function frame() {
    var t = Date.now() - began,
      k;
    if (t < from) {
      k = Math.max(0, Math.min(1, (t - LOOK) / (Math.abs(turns) * TURN || 1)));
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 800, 800);
      x.translate(400, 400);
      x.rotate((EASE.both(k) * turns * Math.PI) / 2);
      x.translate(-400, -400);
      startGlow(x, 0.8, start);
      startLines(x, 0.8, start);
      x.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      k = (t - from) / (a.secs * 1000);
      strokes(cv, a.drawing, k < 1 ? all * k : null, after);
      if (k >= 1) clearInterval(replay);
    }
  }
  replay = setInterval(frame, 40);
  frame();
}
// Who gave the drawing on the TV a heart. They come in one by one, so without a redraw.
function giveHearts(list) {
  var box = document.querySelector('#main .hearts'),
    i,
    e;
  if (!box) return;
  for (i = box.children.length - 1; i < list.length; i++) {
    box.firstChild.className = 'heart full';
    e = put(el('span', 'fan'), face(list[i]));
    put(box, e);
    e = el('div', 'floating');
    put(e, heart(true));
    e.style.left = 55 + Math.random() * 35 + 'vw';
    put($('fx'), e);
    setTimeout(
      function (e) {
        $('fx').removeChild(e);
      }.bind(null, e),
      2000
    );
    tone(660 + 70 * i, 0.12);
    tone(990 + 70 * i, 0.2, 0.08);
  }
}
