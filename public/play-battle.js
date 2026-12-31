// Paper Army on the phone: the whole sheet, small, and below it (or next to it) your own piece from close by, to flick from.
// Arrows there, or a tap on another of your pieces, take the view across the paper to that one.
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
  return !!v && (v.draws > 0 || myTurn(v) || hiding(v));
}
// Everybody places their army at once and in secret. v.hide: what only we know about ours, see secret() in games/battle.js
function hiding(v) {
  return v.do === 'place' && !!v.hide && !!v.hide.on;
}
function placesNow(v) {
  return v.do === 'place' && (myTurn(v) || hiding(v));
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
    mode = 'dash', // or 'fire'. A turn starts with moving. After that only a tap on Move or Fire changes it, whatever is used up:
    // whoever thinks there's one more move left mustn't fire with it
    turn = null, // the turn we chose things for
    chosen = null, // which piece
    finger = null, // what's going on under it: {kind: 'flick', 'line' or 'place', ...}
    ghost = null, // what we did that the server hasn't shown yet: {kind, until, ...}
    said = '', // why the last flick wasn't one
    warned = false, // and whether that's a warning,
    shaken = false, // which shakes once
    sentLines = 0,
    view = null, // the middle of what's seen from close by, on the sheet: {x, y}
    glide = null, // on its way to another piece: {x, y: where it left, at: when}
    painting = false,
    ticking = null,
    was = 0,
    learned = store('flicked') === '1', // whether this phone ever did it right
    drew = store('drew') === '1', // the same for drawing a dash
    zoom = null, // how close the view is: {k: now, from, to, at: when that began}
    waiting = null, // a dash that was drawn before we heard about the one before
    misses = 0, // in this turn, as far as we've said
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
    }),
    no = btn('ghost', T('No'), function () {
      act({ no: 1, k: v.k });
    }),
    yes = btn('ghost on', T('Yes'), function () {
      act({ yes: 1, k: v.k });
    });
  put(m, line, cv, row);
  sheetForm = { cv: cv, news: news };
  // For the tests: a canvas can't be asked what's on it.
  sheetForm.teaching = teaching;
  sheetForm.arrows = arrows;
  sheetForm.chosen = whichPiece;
  sheetForm.view = seen;
  sheetForm.close = closeUp;
  sheetForm.state = function () {
    return {
      ghost: ghost && ghost.kind,
      offer: offer(),
      waiting: !!waiting,
      zoom: zoom && zoom.k,
      zooming: !!zoom && zoom.k !== zoom.to,
    };
  };
  sheetForm.sheet = function () {
    return S;
  };

  // One line, whatever it says: its place is kept, so the paper doesn't jump. Two long names get smaller letters.
  function fitLine() {
    var size;
    line.style.fontSize = line.style.marginBottom = row.style.marginTop = '';
    for (size = parseFloat(getComputedStyle(line).fontSize); size > 11 && line.scrollWidth > line.clientWidth; size--)
      line.style.fontSize = size + 'px';
    // The names of everybody in a tie: more lines. That takes the space around it, and then the room of the buttons, which aren't there
    // at the end, so the page stays as high as it was.
    if (line.scrollWidth <= line.clientWidth) return;
    line.style.fontSize = '';
    var high = line.offsetHeight,
      more;
    line.className += ' names';
    line.style.fontSize = '13px';
    more = line.offsetHeight - high;
    size = Math.min(more, 6);
    line.style.marginBottom = 8 - size + 'px'; // of --phone-space-3
    row.style.marginTop = size - more + 'px';
  }
  function heard(what) {
    if ((what === 'poof' || what === 'land') && navigator.vibrate) navigator.vibrate(60);
  }
  // Has this happened to a piece ('x': gone, 'b': boxed in)? By the list, as drawing it takes a moment longer.
  function is(kind, i) {
    return v.ink.some(function (t) {
      return t[0] === kind && t[2] === i;
    });
  }
  function mine() {
    return S.men
      .map(function (man, i) {
        return man && man.w === v.me && !is('x', i) ? i : -1;
      })
      .filter(function (i) {
        return i >= 0;
      });
  }
  // Another piece. The view goes there like a camera; what's flicked meanwhile already counts for the new one.
  function pick(i) {
    if (i === chosen) return;
    if (view) glide = { x: view.x, y: view.y, at: Date.now() };
    chosen = i;
    said = '';
    paint();
  }
  // From left to right on the paper, round and round
  function pickNext(by) {
    var all = mine().sort(function (a, b) {
      return S.men[a].x - S.men[b].x || a - b;
    });
    pick(all[(all.indexOf(chosen) + by + all.length) % all.length]);
  }
  function whichPiece() {
    return chosen;
  }
  function seen() {
    return view && { x: view.x, y: view.y, gliding: !!glide };
  }
  function closeUp() {
    return near;
  }
  // Our pieces that are in the coffee and can still get out: those that have the least left first
  function soaking() {
    return mine()
      .filter(function (i) {
        return canMove(i) && healthOf(S, i).wet;
      })
      .sort(function (a, b) {
        return healthOf(S, a).h - healthOf(S, b).h;
      });
  }
  // Is one of ours where the next coffee goes, and can it leave? Everybody has one turn before it comes, so this is the last one.
  function threatened() {
    return (
      v.coffee &&
      mine().some(function (i) {
        var man = S.men[i];
        return (
          canMove(i) &&
          v.coffee.next.some(function (step) {
            return stainHas(step[1], man.x, man.y);
          })
        );
      })
    );
  }
  // Is a dash drawn by hand right now, rather than something flicked?
  function drawing() {
    return !!z.draw && mode === 'dash' && myTurn(v) && v.do === 'turn';
  }
  // The dash the server thinks we may mean: see draw() in games/battle.js
  function offer() {
    return drawing() && v.miss && v.miss.offer && canMove(v.miss.m) ? v.miss.offer : null;
  }
  function canMove(i) {
    var man = S.men[i];
    return v.left > 0 && !!man && !is('x', i) && !is('b', i);
  }
  function news(now) {
    var before = v && v.ink.length,
      hid = v && v.hide,
      fresh = turn !== now.k; // a new turn
    v = now;
    if (v.ink.length > before && ghost && ghost.kind === 'dash') {
      // It hops along its new dash, and the view follows slowly, not with each hop.
      if (view) glide = { x: view.x, y: view.y, at: Date.now() };
      if (!drew) {
        drew = true;
        store('drew', '1');
      }
    }
    battleNews(S, v);
    if (ghost && ghost.kind === 'flick' && v.ink.length > before && !learned) {
      learned = true;
      store('flicked', '1');
    }
    if (v.ink.length !== before || (ghost && ghost.k !== v.k)) ghost = null;
    if (hid && v.hide && (hid.when !== v.hide.when || hid.on !== v.hide.on || (v.hide.no && !hid.no))) ghost = null;
    if (hid && v.hide && v.hide.no && !hid.no) warn(''); // its words stay until there's another one: see words()
    missed(fresh);
    if (myTurn(v) && v.do === 'turn') {
      if (fresh) {
        turn = v.k;
        mode = 'dash';
        said = '';
        if (navigator.vibrate) navigator.vibrate(soaking().length ? [80, 60, 80] : 30);
      }
      if (mine().indexOf(chosen) < 0) {
        // The coffee took it from under our finger: that flick wasn't meant for another one.
        if (finger && (finger.kind === 'flick' || finger.kind === 'dash')) finger = null;
        pick(mine()[0]);
      }
      if (fresh && !canMove(chosen) && mine().some(canMove)) pick(mine().filter(canMove)[0]);
      // One in the coffee comes first: it has seconds.
      if (fresh && soaking().length) pick(soaking()[0]);
    } else if (finger && (finger.kind === 'flick' || finger.kind === 'dash')) finger = null;
    if (finger && finger.kind === 'place' && !placesNow(v)) finger = null;
    if (finger && finger.kind === 'line' && !v.draws && !v.doodles) finger = null;
    if (mine().indexOf(chosen) < 0) pick(mine()[0]); // also when it isn't our turn, for without the map
    words();
    layout();
    paint();
    // What was drawn while we waited
    if (waiting && !ghost && drawing()) sendDash(waiting);
    if (!ghost || ghost.kind !== 'dash') waiting = null;
  }
  // A dash that wasn't made: why, and it fades away.
  function missed(fresh) {
    var n = (myTurn(v) && v.missed) || 0,
      p = S.strokes[v.me];
    if (fresh) misses = 0;
    if (n > misses && v.miss) {
      delete S.strokes[v.me];
      waiting = null;
      if (p) ghost = { kind: 'gone', p: p, at: Date.now() };
      if (!v.miss.offer) warn(v.miss.say);
      else {
        said = '';
        pick(v.miss.m);
        if (navigator.vibrate) navigator.vibrate(30);
      }
    }
    misses = n;
  }
  function choose(to) {
    mode = to;
    said = '';
    words();
    layout();
    paint();
  }
  // Why a flick does nothing now, if there's nothing left for it
  function usedUp() {
    if (mode === 'dash' && !v.left) return T('No moves left. Tap Fire or Done');
    if (mode === 'dash' && !mine().some(canMove)) return T('It’s boxed in! It can fire, but not move');
    if (mode === 'fire' && v.shot) return v.half ? noFire() : T('Already fired. Tap Move or Done');
    return '';
  }
  // How to flick better is said for a moment: then it's again what can be done, and why something is grey
  function hint(text) {
    setTimeout(function () {
      if (!text || said !== text || !document.body.contains(cv)) return;
      said = '';
      words();
    }, 2500);
  }
  // Said in red, with a shake and a buzz
  function warn(text) {
    said = text;
    warned = true;
    if (navigator.vibrate) navigator.vibrate([60, 50, 60]);
    line.classList.remove('shaken');
    void line.offsetWidth; // or it wouldn't shake a second time
    shaken = true;
  }
  // Why Fire is grey in our own turn, or nothing when it isn't. In the very first turn of a battle a move costs the shot.
  function noFire() {
    if (!v.shot) return '';
    if (v.half) return T('First turn: move or fire. Next turn, both!');
    return soaking().length ? T('Fired. Now out of the coffee, quick!') : T('You’ve fired. You can still move');
  }
  // And the same for Move, while there's a shot left. (With neither the turn is over.)
  function noMove() {
    if (v.shot || mine().some(canMove)) return '';
    return v.left ? T('All boxed in. Flick to fire!') : T('No moves left. Flick to fire!');
  }
  function words() {
    var mineNow = myTurn(v),
      flicking = mineNow && v.do === 'turn',
      again = hiding(v) && !!v.hide.no && v.hide.todo > 0, // it was too close to somebody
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
    else if (again) text = T('Too close to somebody! Pick another spot');
    else if (hiding(v) && !v.hide.todo) text = T('Tap Done, or somewhere else to change it');
    else if (placesNow(v)) {
      var todo = v.hide ? v.hide.todo : v.todo;
      text = v.base
        ? T('Tap where your base goes')
        : todo > 1
          ? T('Tap where a piece goes ({n} left)', { n: todo })
          : T('Tap where your piece goes');
    } else if (v.do === 'place') text = v.hide && v.hide.men ? T('Nice! Waiting for the others…') : placeTitle(v);
    else if (v.moved && v.do === 'look') text = T('Too close to somebody, so yours moved a bit');
    else if (flicking && !said && offer()) text = T('Trying to go here?');
    else if (flicking && v.half && !said) text = noFire() || T('Very first turn: move or fire, not both');
    else if (flicking && !said && mode === 'dash' && !v.shot && soaking().length) text = T('Out of the coffee, quick!');
    else if (flicking && !said && mode === 'dash' && threatened())
      text = T('Coffee is coming to your pieces: move them!');
    else if (flicking)
      text =
        said ||
        usedUp() ||
        noFire() ||
        noMove() ||
        (mode === 'fire'
          ? T('Flick to fire!')
          : z.draw
            ? T('Draw one dash, from your piece')
            : T('Flick to move, dash by dash'));
    else if (v.doodles) text = T('You’re out! Doodle something in pencil');
    else text = v.said || turnTitle(v) || T('Get ready');
    line.textContent = text;
    line.className =
      'paperline' + ((said && warned) || again ? (shaken ? ' warn shaken' : ' warn') : sheetAsks(v) ? ' on' : '');
    fitLine();
    // They're always there, grey when there's nothing to do with them: so nothing jumps, and there's never a gap.
    var buttons = v.do === 'draw' ? [rub] : offer() ? [no, yes] : [move, fire, done];
    if (row.firstChild !== buttons[0]) {
      clear(row);
      buttons.forEach(function (b) {
        put(row, b);
      });
    }
    rub.disabled = !v.drawn;
    move.className = 'ghost' + (flicking && mode === 'dash' ? ' on' : '');
    fire.className = 'ghost' + (flicking && mode === 'fire' ? ' on' : '');
    move.disabled = !flicking || !mine().some(canMove);
    fire.disabled = !flicking || v.shot;
    done.disabled = !flicking && !(hiding(v) && !v.hide.todo);
    done.className = 'ghost' + (hiding(v) && !v.hide.todo ? ' on' : '');
  }

  // ---- where everything is
  // z.map: is the whole sheet here too while we play? If not, that's what the TV is for, and your piece gets all the room, also while
  // others have their turn. To draw and to place something everybody needs all of it.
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
    if (!z.map && (v.do === 'turn' || v.do === 'look') && mine().length) {
      board = null;
      near = { x: 0, y: 0, w: W, h: H, k: (Math.max(0.4, Math.min(0.55, W / 700)) * 28) / z.r };
      closer();
      return;
    }
    if (!close) return;
    near = wide
      ? { x: board.w + 8, y: 0, w: W - board.w - 8, h: H }
      : { x: 0, y: board.h + 8, w: W, h: H - board.h - 8 };
    if (near.h < 60 || near.w < 100) near = null;
    else near.k = (Math.max(0.36, Math.min(0.5, near.w / 760)) * 28) / z.r; // a piece is as large on every size of paper
    closer();
  }
  // As much paper around a piece to draw a dash as to flick one: from closer by nobody sees where they are.
  function closer() {
    if (near && (!zoom || zoom.to !== near.k)) zoom = { k: zoom ? zoom.k : near.k, from: zoom ? zoom.k : near.k, to: near.k, at: Date.now() }; // prettier-ignore
  }
  // The arrows' places, or nothing when there's only one piece. In the corners, where they hide the least of what's aimed at.
  // Something that starts on one is still a flick: only a tap goes to the next piece.
  function arrows() {
    var r = 24;
    if (!near || mine().length < 2) return [];
    return [-1, 1].map(function (by) {
      return {
        by: by,
        x: by < 0 ? near.x + r + 8 : near.x + near.w - r - 8,
        y: near.y + near.h - r - 8,
        r: r,
      };
    });
  }
  function paintArrows() {
    x.save();
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    arrows().forEach(function (b) {
      x.fillStyle = 'var(--raised)';
      x.globalAlpha = 0.88;
      x.beginPath();
      x.arc(b.x, b.y, b.r, 0, 7);
      x.fill();
      x.globalAlpha = 1;
      x.strokeStyle = 'var(--text)';
      x.lineWidth = 5;
      x.lineCap = x.lineJoin = 'round';
      x.beginPath();
      x.moveTo(b.x - b.by * 5, b.y - 10);
      x.lineTo(b.x + b.by * 6, b.y);
      x.lineTo(b.x - b.by * 5, b.y + 10);
      x.stroke();
    });
    x.restore();
  }
  // A tap on the view from close by: an arrow, or one of our pieces. Returns whether it was either.
  function tapped(X, Y) {
    var best = 34, // px: a fingertip
      found = null,
      hit = arrows().filter(function (b) {
        return Math.abs(X - b.x) < b.r + 10 && Math.abs(Y - b.y) < b.r + 10;
      })[0];
    if (hit) {
      pickNext(hit.by);
      return true;
    }
    if (!near || !view || !inside(near, X, Y)) return false;
    mine().forEach(function (i) {
      var dx = near.x + near.w / 2 + (S.men[i].x - view.x) * zoom.k - X,
        dy = near.y + near.h / 2 + (S.men[i].y - view.y) * zoom.k - Y,
        d = Math.sqrt(dx * dx + dy * dy);
      if (d < best) {
        best = d;
        found = i;
      }
    });
    if (found === null || found === chosen) return false;
    pick(found);
    return true;
  }
  // A place on the paper, for a dash: from close by, or on the map if that's where they draw
  function onPaper(X, Y, close) {
    if (!close) return onSheet(X, Y);
    return [
      Math.round((view.x + (X - near.x - near.w / 2) / zoom.k) * 10) / 10,
      Math.round((view.y + (Y - near.y - near.h / 2) / zoom.k) * 10) / 10,
    ];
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
      var p = board ? onSheet(X, Y) : null,
        man,
        best = board && 30 / board.k; // a fingertip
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
      if (hiding(v)) {
        finger = { kind: 'place', p: p, i: hiddenAt(p, best) };
        paint();
        return;
      }
      if (!myTurn(v)) {
        if (!near) return false;
        finger = { kind: 'look', x: X, y: Y, far: 0 }; // at our other pieces, while somebody else has their turn
        return;
      }
      net.send({ t: 'j', hi: 1 }); // we're awake: see patience() in games/battle.js
      if (v.do === 'place') {
        finger = { kind: 'place', p: p };
        paint();
        return;
      }
      if (v.do !== 'turn') return false;
      if (drawing()) return startDash(X, Y);
      finger = { kind: 'flick', aim: null, tap: false, x: X, y: Y, far: 0 };
      if (!near || !inside(near, X, Y))
        mine().forEach(function (i) {
          man = S.men[i];
          var d = Math.sqrt((man.x - p[0]) * (man.x - p[0]) + (man.y - p[1]) * (man.y - p[1]));
          if (d < best) {
            best = d;
            pick(i);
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
      if (finger.kind === 'dash') moreDash(X, Y);
      if (finger.far != null) finger.far = Math.max(finger.far, Math.abs(X - finger.x), Math.abs(Y - finger.y));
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
    up: function (flick, why, X, Y) {
      var f = finger;
      if (f && f.kind === 'dash') moreDash(X, Y); // where it was lifted: a busy phone tells us late
      finger = null;
      if (!f) return;
      if (f.kind === 'place') {
        act(f.i == null ? { at: f.p, k: v.k } : { at: f.p, i: f.i, k: v.k });
        wait({ kind: 'place', p: f.p, i: f.i });
      }
      if (f.kind === 'line') {
        finger = f;
        stream(true);
        finger = null;
        act(v.do === 'draw' ? { line: f.p } : { pencil: f.p });
        wait({ kind: 'line', p: f.p });
      }
      if (f.kind === 'dash') endDash(f);
      if (f.kind === 'look' && f.far < 14) tapped(f.x, f.y);
      if (f.kind === 'flick') shootOrStep(flick, why, f.tap || (!flick && f.far < 14 && tapped(f.x, f.y)));
      words();
      paint();
    },
    cancel: function () {
      if (finger && finger.kind === 'dash') delete S.strokes[v.me];
      finger = null;
      paint();
    },
  });
  // Which of our pieces that nobody has seen yet is under this finger, to drag it. None with a base: that goes where they tap.
  function hiddenAt(p, best) {
    var found = null;
    if (!v.base)
      v.hide.men.forEach(function (m, i) {
        var d = wayLong([m[0], m[1], p[0], p[1]]);
        if (i < v.hide.kept || d >= Math.max(best, z.r)) return;
        best = d;
        found = i;
      });
    return found;
  }
  function inside(b, X, Y) {
    return X >= b.x && X <= b.x + b.w && Y >= b.y && Y <= b.y + b.h;
  }
  // ---- a dash drawn by hand. The view stays where it is under the finger, also while our piece still hops along the last one.
  function startDash(X, Y) {
    var close = !!near && !!view && inside(near, X, Y),
      p,
      best = Infinity,
      from = chosen;
    if (!close && !board) return false;
    p = onPaper(X, Y, close);
    // It belongs to the piece it starts from.
    mine().forEach(function (i) {
      var d = wayLong([S.men[i].x, S.men[i].y, p[0], p[1]]);
      if (d < best && (d < (close ? z.r * 1.3 : 30 / board.k) || i === chosen)) {
        best = d;
        from = i;
      }
    });
    finger = { kind: 'dash', p: p, close: close, man: from, x: X, y: Y, far: 0, sent: 0, n: ++sentLines, at: 0 };
    said = '';
    words();
    paint();
  }
  function moreDash(X, Y) {
    var p = onPaper(X, Y, finger.close),
      n = finger.p.length;
    if (n > 800 || wayLong([finger.p[n - 2], finger.p[n - 1], p[0], p[1]]) < 2) return;
    finger.p.push(p[0], p[1]);
    if (!ghost) stream(false);
  }
  function endDash(f) {
    if (f.far < 14) {
      if (!tapped(f.x, f.y) && !f.close && f.man !== chosen) pick(f.man);
      return;
    }
    if (f.man !== chosen) pick(f.man);
    else if (view) glide = { x: view.x, y: view.y, at: Date.now() };
    if (ghost && ghost.kind === 'dash') waiting = f;
    else sendDash(f);
  }
  function sendDash(f) {
    var now;
    waiting = null;
    if (!canMove(f.man)) {
      warn(is('b', f.man) ? T('It’s boxed in! It can fire, but not move') : usedUp());
      return words();
    }
    now = finger; // it may be drawing the next one already
    finger = f;
    stream(true);
    finger = now;
    S.strokes[v.me] = f.p;
    act({ draw: { m: f.man, p: f.p }, k: v.k });
    if (navigator.vibrate) navigator.vibrate(12);
    wait({ kind: 'dash', p: f.p });
  }
  function shootOrStep(flick, why, tap) {
    var o;
    warned = shaken = false;
    if (ghost && ghost.kind === 'flick') return; // the last one is still on its way
    if (!flick) {
      if (!tap)
        said =
          why === 'crooked' ? T('Straighter! One quick flick') : why === 'slow' ? T('Faster! Flick it like a pen') : T('Longer! Flick across the paper'); // prettier-ignore
      hint(said);
      return;
    }
    if (usedUp()) return warn(usedUp());
    if (mode === 'dash' && is('b', chosen)) return warn(T('It’s boxed in! It can fire, but not move'));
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
        ghost = waiting = null; // refused, or lost on the way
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
    if (board) part(board, board.x, board.y, board.k, false);
    if (!near) tips();
    if (near && S.men[chosen]) {
      follow(now);
      part(near, near.x + near.w / 2 - view.x * zoom.k, near.y + near.h / 2 - view.y * zoom.k, zoom.k, true);
      paintArrows();
    } else view = glide = null;
    if (teaching()) teach(now);
    else lesson = 0;
    if (
      S.B.todo.length ||
      !loaded() ||
      lesson ||
      glide ||
      (zoom && zoom.k !== zoom.to) ||
      (ghost && ghost.kind === 'gone')
    )
      paint();
    else {
      was = 0;
      if ((healthMoves(S) || coffeeGrows(S)) && !ticking) ticking = setTimeout(again, healthMoves(S) ? 50 : 100);
    }
  }
  // Only a ring that goes round
  function again() {
    ticking = null;
    paint();
  }
  // Keeps our piece in the middle, also while it hops. After another was picked it takes a moment to get there: slow, fast, slow.
  function follow(now) {
    if (finger && finger.kind === 'dash' && finger.close && view) return;
    var man = S.men[chosen],
      z1 = Math.min(1, (now - zoom.at) / 300),
      t = glide ? Math.min(1, (now - glide.at) / 350) : 1,
      s = t * t * (3 - 2 * t);
    view = glide ? { x: glide.x + (man.x - glide.x) * s, y: glide.y + (man.y - glide.y) * s } : { x: man.x, y: man.y };
    if (t === 1) glide = null;
    zoom.k = z1 === 1 ? zoom.to : zoom.from + (zoom.to - zoom.from) * z1 * z1 * (3 - 2 * z1);
  }
  // Until somebody's first good flick, a finger on the paper shows how: down on your own piece, and off quickly towards an enemy.
  function teaching() {
    return (
      !(drawing() ? drew : learned) &&
      !(drawing() && v.missed) &&
      !finger &&
      !ghost &&
      !glide &&
      myTurn(v) &&
      v.do === 'turn' &&
      !!S.men[chosen] &&
      !usedUp() &&
      !S.B.todo.length
    );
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
    if (drawing()) {
      // Slower, and no further than one dash
      t = ((now - lesson) % 2400) / 1000;
      part = Math.max(0, Math.min(1, (t - 0.4) / 0.9));
      far = part * z.dash * (near ? zoom.k : board.k);
      t = part < 1 ? Math.min(t, 0.8) : t - 0.5;
    }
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
    else if (v.do === 'place')
      text = [
        v.back ? T('Whoever places first plays last.') : '',
        v.hide ? T('Only you see this until everybody is ready.') : '',
        myTurn(v) || (hiding(v) && (v.hide.no || foes().length)) ? T('Red is too close to an enemy.') : '',
      ].filter(Boolean);
    else if (v.me >= 0 && mine().length)
      text = [T('Your pieces are the solid ones.'), v.coffee ? T('Stay away from the coffee!') : ''];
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
      turning = myTurn(v) && v.do === 'turn',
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
    x.drawImage(S.B.cv, 0, 0, z.w, z.h); // in the sheet's units, however many pixels it has
    paintCoffee(x, S, v.coffee);
    if (turning && man) {
      x.fillStyle = 'rgba(255,214,40,.6)';
      x.beginPath();
      x.arc(man.x, man.y, z.r * (close ? 1.45 : 2), 0, 7);
      x.fill();
    }
    paintOver(x, S, { me: v.me });
    if (turning && man) {
      aim = finger && finger.kind === 'flick' && !usedUp() ? finger.aim : null;
      if (aim) ray(man, aim.a, reach(aim.v), 0.5, k);
      if (ghost && ghost.kind === 'flick' && S.men[ghost.man]) ray(S.men[ghost.man], ghost.a, ghost.long, 0.9, k);
    }
    if (finger && finger.kind === 'dash') byHand(finger.p, 1);
    if (waiting) byHand(waiting.p, 1);
    if (ghost && ghost.kind === 'dash') byHand(ghost.p, 1);
    if (ghost && ghost.kind === 'gone') {
      aim = 1 - (Date.now() - ghost.at) / 600;
      if (aim > 0) byHand(ghost.p, aim);
      else ghost = null;
    }
    if (offer() && !finger && !ghost) dotted(offer(), k);
    if (finger && finger.kind === 'line') drawn(finger.p);
    if (ghost && ghost.kind === 'line') drawn(ghost.p);
    if (finger && finger.kind === 'place') spot(finger.p);
    if (ghost && ghost.kind === 'place') spot(ghost.p);
    if (v.do === 'place' && v.hide && v.hide.men) paintHidden();
    if (placesNow(v)) paintNearEnemies();
    x.restore();
  }
  function foes() {
    return S.men.filter(function (q) {
      return q && q.s < 2 && q.w !== v.me;
    });
  }
  // And where ours was, when that was too close to somebody we can't see
  function paintNearEnemies() {
    var no = ((v.hide && v.hide.no) || []).map(function (p) {
      return { x: p[0], y: p[1], far: z.r * 1.8 };
    });
    x.fillStyle = 'rgba(190,60,60,.1)';
    foes()
      .concat(no)
      .forEach(function (q) {
        if (q.far) x.fillStyle = 'rgba(190,60,60,.28)';
        x.beginPath();
        x.arc(q.x, q.y, q.far || v.near, 0, 7);
        x.fill();
      });
  }
  // Our own army before the others see it. What's under the finger, or on its way to the server, is drawn there instead.
  function paintHidden() {
    var now = finger && finger.kind === 'place' ? finger : ghost && ghost.kind === 'place' ? ghost : null;
    if (now && v.base) return;
    v.hide.men.forEach(function (m, i) {
      if (!now || now.i !== i) paintMan(x, S, { w: v.me, x: m[0], y: m[1], s: 0, grown: 1 }, { mine: true });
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
  // A dash as it's being drawn. A longer line becomes a smaller one, up to z.most dashes. What's more than that is pale: it won't be one.
  function byHand(p, strong) {
    var path = inkPath(p, { smooth: true, steady: 1 }) /* as it is: the wobbles are the finger's */,
      most = z.dash * (z.most || 1),
      full = Math.max(1, Math.round((path.length * most) / Math.max(most, wayLong(p)))),
      color = v.who[v.me].color;
    x.save();
    x.globalAlpha = strong * 0.35;
    inkPart(x, path, { color: color, width: 5.5 }, full, 1e9);
    x.globalAlpha = strong;
    inkPart(x, path, { color: color, width: 5.5 }, 0, full);
    x.restore();
  }
  // The dash we may mean, and our piece at its end
  function dotted(p, k) {
    var n = Math.max(3, Math.round((wayLong(p) * k) / 13)),
      i,
      at = p.slice(-2);
    x.save();
    x.fillStyle = v.who[v.me].color;
    x.strokeStyle = OLD_INK;
    x.lineWidth = 3;
    x.beginPath();
    x.arc(at[0], at[1], z.r, 0, 7);
    x.globalAlpha = 0.3;
    x.fill();
    x.globalAlpha = 0.6;
    x.stroke();
    x.globalAlpha = 1;
    for (i = 0; i <= n; i++) {
      at = wayAt(p, i / n);
      x.fillStyle = '#fffaf0';
      x.beginPath();
      x.arc(at[0], at[1], 5.5 / k, 0, 7);
      x.fill();
      x.fillStyle = OLD_INK;
      x.beginPath();
      x.arc(at[0], at[1], 3.8 / k, 0, 7);
      x.fill();
    }
    x.restore();
  }
  // A base: about where everybody will stand. The server looks for free places.
  function spot(p) {
    var i,
      a,
      far = v.base ? ((z.base === 2 ? 68 : 88) * z.r) / 28 : 0;
    x.save();
    x.globalAlpha = 0.6;
    for (i = 0; i < (v.base ? z.base : 1); i++) {
      a = v.base ? -1.57 + (i / z.base) * 6.283 : 0;
      paintMan(
        x,
        S,
        { w: v.me, x: p[0] + far * Math.cos(a), y: p[1] + far * Math.sin(a), s: 0, grown: 1 },
        { mine: true }
      );
    }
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

CONTROLS.paper = {
  form: function (m, z, v) {
    paperForm(m, z, v.sheet); // then showSheet() keeps it up to date
  },
  asks: function (v) {
    return sheetAsks(v.sheet);
  },
};
