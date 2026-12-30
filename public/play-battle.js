// Paper Army on the phone: the whole sheet, small, and below it (or next to it) your own piece from close by, to flick from.
// It stays on the page for the whole game: what changes comes in v.sheet (see APART in play.js, and sheetFor in games/battle.js).
var sheetForm = null; // what's on the page now: {news(sheet)}

function showSheet(v) {
  if (v && sheetForm && document.body.contains(sheetForm.cv)) sheetForm.news(v);
}
function myTurn(v) {
  return !!v && v.me >= 0 && v.turn === v.me;
}
// Is there something to do? For the bet sheet: see todoOf in play-bets.js.
function sheetAsks(v) {
  return !!v && (v.draws > 0 || myTurn(v));
}

function paperForm(m, z, first) {
  var cv = el('canvas', 'pad paper'),
    line = el('p', 'paperline'),
    row = el('div', 'pair guns pens'),
    x = cv.getContext('2d'),
    dpr = Math.min(2, window.devicePixelRatio || 1),
    S = battleSheet(z, 1, heard),
    v = null,
    W = 0,
    H = 0,
    board, // where the whole sheet is on the canvas: {x, y, w, h, k: px per unit}
    near, // and where your piece is from close by, or null
    mode = 'fire',
    turn = null, // the turn we chose things for
    chosen = null, // which piece
    finger = null, // what's going on under it: {kind: 'flick', 'line' or 'place', ...}
    ghost = null, // what we did that the server hasn't shown yet: {kind, until, ...}
    said = '', // why the last flick wasn't one
    sentLines = 0,
    painting = false,
    was = 0,
    learned = store('flicked') === '1', // whether this phone ever did it right
    lesson = 0, // when we began to show how
    rub = btn('ghost', T('Rub it out'), function () {
      act({ undo: 1 });
    }),
    move = btn('ghost', T('Move'), function () {
      choose('dash');
    }),
    fire = btn('ghost', T('Fire'), function () {
      choose('fire');
    }),
    done = btn('ghost', T('Done'), function () {
      act({ done: 1, k: v.k });
    });
  put(m, line, cv, row);
  sheetForm = { cv: cv, news: news, teaching: teaching };

  // One line, whatever it says: its place is kept, so the paper doesn't jump. Two long names get smaller letters.
  function fitLine() {
    var size;
    line.style.fontSize = '';
    for (size = parseFloat(getComputedStyle(line).fontSize); size > 11 && line.scrollWidth > line.clientWidth; size--)
      line.style.fontSize = size + 'px';
  }
  function heard(what) {
    if (what === 'poof' && navigator.vibrate) navigator.vibrate(60);
  }
  function mine() {
    return S.men
      .map(function (man, i) {
        return man && man.w === v.me && man.s < 2 ? i : -1;
      })
      .filter(function (i) {
        return i >= 0;
      });
  }
  function canMove(i) {
    var man = S.men[i];
    return v.left > 0 && !!man && !man.s && (v.mover === null || v.mover === i);
  }
  function news(now) {
    var before = v && v.ink.length;
    v = now;
    battleNews(S, v);
    if (ghost && ghost.kind === 'flick' && v.ink.length > before && !learned) {
      learned = true;
      store('flicked', '1');
    }
    if (v.ink.length !== before || (ghost && ghost.k !== v.k)) ghost = null;
    if (myTurn(v) && v.do === 'turn') {
      if (turn !== v.k) {
        turn = v.k;
        mode = 'fire';
        said = '';
        if (navigator.vibrate) navigator.vibrate(30);
      }
      if (v.mover !== null && mode === 'dash') chosen = v.mover;
      if (mine().indexOf(chosen) < 0) chosen = mine()[0];
      if (mode === 'fire' && v.shot) mode = 'dash';
      if (mode === 'dash' && !v.left && !v.shot) mode = 'fire';
      if (mode === 'dash' && !canMove(chosen))
        mine().forEach(function (i) {
          if (!canMove(chosen) && canMove(i)) chosen = i;
        });
    } else if (finger && finger.kind === 'flick') finger = null;
    if (finger && finger.kind === 'place' && !(v.do === 'place' && myTurn(v))) finger = null;
    if (finger && finger.kind === 'line' && !v.draws && !v.doodles) finger = null;
    words();
    layout();
    paint();
  }
  function choose(to) {
    mode = to;
    said = '';
    if (to === 'dash' && v.mover !== null) chosen = v.mover;
    if (to === 'dash' && !canMove(chosen))
      mine().forEach(function (i) {
        if (!canMove(chosen) && canMove(i)) chosen = i;
      });
    words();
    paint();
  }
  function words() {
    var mineNow = myTurn(v),
      name = v.turn >= 0 ? v.who[v.turn].name : '',
      flicking = mineNow && v.do === 'turn',
      text;
    if (v.do === 'draw')
      text =
        v.draws > 1
          ? T('Draw {n} shapes with your finger', { n: v.draws })
          : v.draws
            ? T('Draw a shape with your finger')
            : T('Nice! Waiting for the others…');
    else if (v.do === 'reveal') text = v.said || '';
    else if (v.me < 0) text = T('You’re watching this one');
    else if (v.waits) text = T('Your army comes with the next round');
    else if (v.do === 'place')
      text = mineNow
        ? v.todo > 1
          ? T('Tap where a piece goes ({n} left)', { n: v.todo })
          : T('Tap where your piece goes')
        : T('{name} places a piece', { name: name });
    else if (flicking && v.half && !said && !v.shot) text = T('Very first turn: fire, or only move');
    else if (flicking) text = said || (mode === 'fire' ? T('Flick to fire!') : T('Flick to move, dash by dash'));
    else if (v.doodles) text = T('You’re out! Doodle something in pencil');
    else text = v.said || (name ? T('{name}’s turn', { name: name }) : T('Get ready'));
    line.textContent = text;
    line.className = 'paperline' + (sheetAsks(v) ? ' on' : '');
    fitLine();
    var buttons = flicking ? [move, fire, done] : v.do === 'draw' && v.drawn ? [rub] : [];
    clear(row);
    (buttons.length ? buttons : [done]).forEach(function (b) {
      put(row, b);
    });
    row.style.visibility = buttons.length ? '' : 'hidden'; // it keeps its place, so the sheet doesn't jump
    if (!flicking) return;
    move.textContent = T('Move ({n})', { n: v.left });
    move.className = 'ghost' + (mode === 'dash' ? ' on' : '');
    fire.className = 'ghost' + (mode === 'fire' ? ' on' : '');
    move.disabled = !mine().some(canMove);
    fire.disabled = v.shot;
  }

  // ---- where everything is
  function layout() {
    var wide = W / H > 1.75,
      close = myTurn(v) && v.do === 'turn',
      w = close ? (wide ? Math.min(W * 0.5, H * (z.w / z.h)) : W) : W,
      h = close && !wide ? H * 0.52 : H,
      k = Math.min(w / z.w, h / z.h);
    board = { w: z.w * k, h: z.h * k, k: k };
    board.x = close && wide ? 0 : (W - board.w) / 2;
    board.y = 0;
    if (!close || wide) board.y = close || wide ? (H - board.h) / 2 : 0;
    near = null;
    if (!close) return;
    near = wide
      ? { x: board.w + 8, y: 0, w: W - board.w - 8, h: H }
      : { x: 0, y: board.h + 8, w: W, h: H - board.h - 8 };
    if (near.h < 60 || near.w < 100) near = null;
    else near.k = Math.max(0.36, Math.min(0.5, near.w / 760));
  }
  function onSheet(X, Y) {
    return [
      Math.round(Math.max(0, Math.min(z.w, (X - board.x) / board.k))),
      Math.round(Math.max(0, Math.min(z.h, (Y - board.y) / board.k))),
    ];
  }

  // ---- fingers
  flicks(cv, {
    down: function (X, Y) {
      var p = onSheet(X, Y),
        man,
        best = 30 / board.k; // a fingertip
      if (v.do === 'draw' ? v.draws : v.doodles && v.turn !== v.me) {
        finger = {
          kind: 'line',
          p: p,
          sent: 0,
          n: ++sentLines,
          at: 0,
          ink: v.do === 'draw' ? z.line : z.doodle,
          long: 0,
        };
        paint();
        return;
      }
      if (!myTurn(v)) return false;
      net.send({ t: 'j', hi: 1 }); // we're awake: see patience() in games/battle.js
      if (v.do === 'place') {
        finger = { kind: 'place', p: p };
        paint();
        return;
      }
      if (v.do !== 'turn') return false;
      finger = { kind: 'flick', aim: null, tap: false };
      if (!near || !inside(near, X, Y))
        mine().forEach(function (i) {
          man = S.men[i];
          var d = Math.sqrt((man.x - p[0]) * (man.x - p[0]) + (man.y - p[1]) * (man.y - p[1]));
          if (d < best && (mode === 'fire' || canMove(i))) {
            best = d;
            chosen = i;
            finger.tap = true;
          }
        });
      said = '';
      words();
      paint();
    },
    move: function (X, Y, aim) {
      if (!finger) return;
      if (finger.kind === 'place') finger.p = onSheet(X, Y);
      if (finger.kind === 'flick') finger.aim = aim || finger.aim;
      if (finger.kind === 'line') {
        var p = onSheet(X, Y),
          n = finger.p.length,
          l = Math.abs(p[0] - finger.p[n - 2]) + Math.abs(p[1] - finger.p[n - 1]);
        if (l < 7 || finger.long > finger.ink) return; // the pen runs dry
        finger.long += l;
        finger.p.push(p[0], p[1]);
        stream(false);
      }
      paint();
    },
    up: function (flick, why) {
      var f = finger;
      finger = null;
      if (!f) return;
      if (f.kind === 'place') {
        act({ at: f.p, k: v.k });
        wait({ kind: 'place', p: f.p });
      }
      if (f.kind === 'line') {
        finger = f;
        stream(true);
        finger = null;
        act(v.do === 'draw' ? { line: f.p } : { pencil: f.p });
        wait({ kind: 'line', p: f.p });
      }
      if (f.kind === 'flick') shootOrStep(flick, why, f.tap);
      words();
      paint();
    },
    cancel: function () {
      finger = null;
      paint();
    },
  });
  function inside(b, X, Y) {
    return X >= b.x && X <= b.x + b.w && Y >= b.y && Y <= b.y + b.h;
  }
  function shootOrStep(flick, why, tap) {
    var o;
    if (ghost && ghost.kind === 'flick') return; // the last one is still on its way
    if (!flick) {
      if (!tap)
        said =
          why === 'crooked' ? T('Straighter! One quick flick') : why === 'slow' ? T('Faster! Flick it like a pen') : T('Longer! Flick across the paper'); // prettier-ignore
      return;
    }
    if (mode === 'dash' ? !canMove(chosen) : v.shot) return;
    o = { k: v.k };
    o[mode] = { m: chosen, a: Math.round(flick.a * 1000) / 1000, v: Math.round(flick.v * 100) / 100 };
    act(o);
    if (navigator.vibrate) navigator.vibrate(12);
    wait({ kind: 'flick', a: flick.a, long: reach(flick.v), man: chosen });
  }
  // As in games/battle.js, for what we show until its answer comes.
  function reach(speed) {
    if (mode === 'dash') return z.dash;
    var f = Math.max(0, Math.min(1, (speed - z.flick[0]) / (z.flick[1] - z.flick[0])));
    return z.shot[0] + (z.shot[1] - z.shot[0]) * f;
  }
  function wait(g) {
    g.k = v.k;
    g.until = Date.now() + 1800;
    ghost = g;
    setTimeout(function () {
      if (ghost === g) {
        ghost = null; // refused, or lost on the way
        paint();
      }
    }, 1850);
  }
  // The TV sees lines while they're being drawn.
  function stream(all) {
    var now = Date.now(),
      p = finger.p.slice(finger.sent);
    if (!p.length || (!all && now - finger.at < 70)) return;
    for (; p.length; p = p.slice(80)) net.send({ t: 'j', p: p.slice(0, 80), n: finger.n });
    finger.sent = finger.p.length;
    finger.at = now;
  }

  // ---- drawing it
  function paint() {
    if (painting) return;
    painting = true;
    requestAnimationFrame(frame);
  }
  function frame() {
    var now = Date.now();
    painting = false;
    if (!document.body.contains(cv) || !v || !W) return;
    inkStep(S.B, Math.min(0.1, (now - (was || now)) / 1000));
    was = now;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, cv.width, cv.height);
    part(board, board.x, board.y, board.k, false);
    if (!near) tips();
    if (near && S.men[chosen]) {
      var man = S.men[chosen];
      part(near, near.x + near.w / 2 - man.x * near.k, near.y + near.h / 2 - man.y * near.k, near.k, true);
    }
    if (teaching()) teach(now);
    else lesson = 0;
    if (S.B.todo.length || !loaded() || lesson) paint();
    else was = 0;
  }
  // Until somebody's first good flick, a finger on the paper shows how: down on your own piece, and off quickly towards an enemy.
  function teaching() {
    return !learned && !finger && !ghost && myTurn(v) && v.do === 'turn' && !!S.men[chosen] && !S.B.todo.length;
  }
  function teach(now) {
    var man = S.men[chosen],
      b = near || board,
      X = near ? near.x + near.w / 2 : board.x + man.x * board.k,
      Y = near ? near.y + near.h / 2 : board.y + man.y * board.k,
      best = Infinity,
      a = -0.5,
      t,
      part,
      far,
      i;
    lesson = lesson || now;
    S.men.forEach(function (q) {
      if (!q || q.s === 2 || q.w === v.me) return;
      var d = Math.sqrt((q.x - man.x) * (q.x - man.x) + (q.y - man.y) * (q.y - man.y));
      if (d < best) {
        best = d;
        a = Math.atan2(q.y - man.y, q.x - man.x);
      }
    });
    t = ((now - lesson) % 1900) / 1000; // lands, waits, flicks, lifts, and again
    part = Math.max(0, Math.min(1, (t - 0.6) / 0.22));
    far = part * part * Math.min(120, b.h * 0.42);
    x.save();
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.beginPath();
    x.rect(b.x, b.y, b.w, b.h);
    x.clip();
    x.globalAlpha = t < 0.25 ? t * 4 : t > 1 ? Math.max(0, 1 - (t - 1) * 3) : 1;
    x.strokeStyle = 'var(--accent)';
    x.lineCap = 'round';
    for (i = 0; i < 8 && far; i++) {
      x.lineWidth = 3 + i * 1.6; // wider towards the finger
      x.beginPath();
      x.moveTo(X + (Math.cos(a) * far * i) / 8, Y + (Math.sin(a) * far * i) / 8);
      x.lineTo(X + (Math.cos(a) * far * (i + 1)) / 8, Y + (Math.sin(a) * far * (i + 1)) / 8);
      x.stroke();
    }
    x.translate(X + Math.cos(a) * far, Y + Math.sin(a) * far);
    if (t > 0.82) x.translate(0, -(t - 0.82) * 40); // it leaves the glass
    x.rotate(-0.45);
    x.fillStyle = '#f2c39b'; // a fingertip, from below right as it is on a real phone
    x.strokeStyle = OLD_INK;
    x.lineWidth = 2.5;
    x.beginPath();
    x.arc(0, 4, 13, Math.PI, 0);
    x.lineTo(15, 64);
    x.lineTo(-15, 64);
    x.closePath();
    x.fill();
    x.stroke();
    x.fillStyle = '#fbe3d0';
    x.beginPath();
    x.arc(0, 2, 7.5, Math.PI, 0);
    x.lineTo(7, 12);
    x.lineTo(-7, 12);
    x.closePath();
    x.fill();
    x.restore();
  }
  // Below the sheet, on a phone that's upright: what this is about, while there's nothing from close by
  function tips() {
    var room = H - board.y - board.h,
      text = [],
      y = board.y + board.h + 30;
    if (v.do === 'draw') text = [T('A closed shape is filled in.'), T('An open line is a wall.')];
    else if (v.do === 'place' && myTurn(v)) text = [T('Red is too close to an enemy.')];
    else if (v.me >= 0 && mine().length)
      text = [T('Your pieces are the solid ones.'), v.coffee[1] ? T('Stay away from the coffee!') : ''];
    if (room < 80) return;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.fillStyle = 'var(--faint)';
    x.textAlign = 'center';
    x.font = '16px sans-serif';
    text.forEach(function (t, i) {
      x.fillText(t, W / 2, y + i * 24, W - 16);
    });
  }
  function loaded() {
    return v.who.every(function (p) {
      var img = inkFaces[p.icon + p.color];
      return !img || img.complete;
    });
  }
  // The sheet inside a box, with its corner at (ox, oy)
  function part(b, ox, oy, k, close) {
    var man = S.men[chosen],
      turning = near || (myTurn(v) && v.do === 'turn'),
      aim;
    x.save();
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.beginPath();
    x.rect(b.x, b.y, b.w, b.h);
    x.clip();
    if (close) {
      x.fillStyle = '#7a5233'; // the table, as on the TV
      x.fillRect(b.x, b.y, b.w, b.h);
    }
    x.setTransform(dpr * k, 0, 0, dpr * k, ox * dpr, oy * dpr);
    x.drawImage(S.B.cv, 0, 0);
    if (turning && man) {
      x.fillStyle = 'rgba(255,214,40,.6)';
      x.beginPath();
      x.arc(man.x, man.y, z.r * (close ? 1.45 : 2), 0, 7);
      x.fill();
    }
    paintOver(x, S, { me: v.me, coffee: v.coffee });
    if (turning && man) {
      aim = finger && finger.kind === 'flick' ? finger.aim : null;
      if (aim) ray(man, aim.a, reach(aim.v), 0.5, k);
      if (ghost && ghost.kind === 'flick' && S.men[ghost.man]) ray(S.men[ghost.man], ghost.a, ghost.long, 0.9, k);
    }
    if (finger && finger.kind === 'line') drawn(finger.p);
    if (ghost && ghost.kind === 'line') drawn(ghost.p);
    if (finger && finger.kind === 'place') spot(finger.p);
    if (ghost && ghost.kind === 'place') spot(ghost.p);
    if (v.do === 'place' && myTurn(v)) paintNearEnemies();
    x.restore();
  }
  function paintNearEnemies() {
    x.fillStyle = 'rgba(190,60,60,.1)';
    S.men.forEach(function (q) {
      if (!q || q.s === 2 || q.w === v.me) return;
      x.beginPath();
      x.arc(q.x, q.y, v.near, 0, 7);
      x.fill();
    });
  }
  function drawn(p) {
    var color = v.who[v.me].color;
    inkPart(
      x,
      inkPath(p, { smooth: true }),
      { color: v.do === 'draw' ? color : paler(color), width: v.do === 'draw' ? 6.5 : 3 },
      0,
      1e9
    );
  }
  function spot(p) {
    x.save();
    x.globalAlpha = 0.6;
    paintMan(x, S, { w: v.me, x: p[0], y: p[1], s: 0, grown: 1 }, { mine: true });
    x.restore();
  }
  // Which way it goes, in pencil: straight, as the pen's own wobble is the server's
  function ray(man, a, long, strong, k) {
    var X = man.x + Math.cos(a) * long,
      Y = man.y + Math.sin(a) * long,
      s = 11 / k;
    x.save();
    x.globalAlpha = strong;
    x.strokeStyle = OLD_INK;
    x.lineWidth = 2.5 / k;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(man.x + Math.cos(a) * z.r, man.y + Math.sin(a) * z.r);
    x.lineTo(X, Y);
    x.moveTo(X - Math.cos(a - 0.45) * s, Y - Math.sin(a - 0.45) * s);
    x.lineTo(X, Y);
    x.lineTo(X - Math.cos(a + 0.45) * s, Y - Math.sin(a + 0.45) * s);
    x.stroke();
    x.restore();
  }

  news(first);
  fitted(function () {
    fitHeight(cv, row);
    W = cv.clientWidth;
    H = cv.clientHeight;
    cv.width = W * dpr;
    cv.height = H * dpr;
    layout();
    paint();
  });
}
