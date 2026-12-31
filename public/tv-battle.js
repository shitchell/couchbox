// Paper Army on the TV: the sheet on a table, the pen that writes on it, and what goes poof.
var TABLE_W = 1280,
  TABLE_H = 720;

function prepBattle(sizes, cv) {
  var S,
    fx = [],
    scale = TABLE_H / sizes.h,
    table = el('canvas'),
    x = table.getContext('2d'),
    i;
  // Half as sharp again as the other arenas: thin lines show it. Wider would be a lot of work for an old TV.
  cv.width = table.width = TABLE_W;
  cv.height = table.height = TABLE_H;
  S = battleSheet(sizes, scale, function (what, X, Y) {
    if (what === 'poof') {
      fx.push({ x: X, y: Y, gone: 0 });
      poofSound();
    }
    if (what === 'box') {
      tone(300, 0.1);
      tone(220, 0.18, 0.1);
    }
    if (what === 'down') tone(520, 0.06);
    if (what === 'drum') tone(90 + 70 * Y, 0.07); // higher and higher
    if (what === 'land') {
      tone(70, 0.3);
      tone(140, 0.16);
      X.forEach(function (m) {
        fx.push({ x: m.x, y: m.y, gone: 0, dust: true });
      });
    }
    if (what === 'soak') {
      tone(240, 0.12);
      tone(170, 0.2, 0.12);
    }
    if (what === 'coffee') {
      splashSound();
      if (X !== null) fx.push({ x: X, y: Y, gone: 0, wet: true });
    }
  });
  // The table: planks, left and right of the sheet. Unless the whole page is one.
  if (!look.page) {
    x.fillStyle = '#7a5233';
    x.fillRect(0, 0, TABLE_W, TABLE_H);
  }
  for (i = 0; !look.page && i < 90; i++) {
    x.fillStyle = i % 3 ? 'rgba(50,28,12,.12)' : 'rgba(255,220,170,.06)';
    x.fillRect(0, inkChance(i) * TABLE_H, TABLE_W, 1 + 3 * inkChance(i + 40));
  }
  return {
    S: S,
    fx: fx,
    table: table,
    left: (TABLE_W - sizes.w * scale) / 2,
    scale: scale,
    live: {}, // whose place in who -> the line they're drawing right now: {n, p: points}
    v: null, // the latest from the server
    at: 0,
    still: false, // nothing moves, so there's nothing to draw
  };
}
// A new sheet from the server: see sheetFor in games/battle.js.
function battleTv(A, v) {
  var P = A.battle,
    k;
  // A dash that wasn't made
  if (P.v && v.missed > (P.v.missed || 0)) delete P.S.strokes[v.turn];
  battleNews(P.S, v);
  // Whoever had their turn before doesn't draw any more.
  for (k in P.S.strokes) if (v.do !== 'turn' || +k !== v.turn) delete P.S.strokes[k];
  // Somebody's own line is finished now, or was rubbed out.
  for (k in P.live) if ((v.do !== 'draw' && !P.live[k].pencil) || (P.live[k].dash && !P.S.strokes[k])) delete P.live[k];
  P.v = v;
  P.still = P.rings = false;
  $('kicker').textContent = battleTitle(v);
  $('kicker').classList.toggle('long', $('kicker').offsetWidth > innerWidth * 0.28);
}
function battleTitle(v) {
  if (v.do === 'draw') return T('Draw your battlefield! Everybody at once');
  if (v.do === 'place') return placeTitle(v);
  if (v.said) return v.said;
  if (v.do === 'turn') return turnTitle(v);
  return T('Get ready');
}
// Points of lines as they're being drawn: [whose, which line, pencil, x, y, ...]
function battleLive(A, f) {
  var P = A.battle;
  (f.live || []).forEach(function (t) {
    var l = P.live[t[0]];
    if (!l || l.n !== t[1]) l = P.live[t[0]] = { n: t[1], pencil: t[2] === 1, dash: t[2] === 2, p: [] };
    l.p = l.p.concat(t.slice(3));
    l.at = Date.now();
    if (l.dash)
      P.S.strokes[t[0]] = l.p; // it turns into one that fits
    else P.S.given[t[0]] = 1; // so it isn't drawn a second time when it's finished
  });
  P.still = P.rings = false;
}
function paintBattle(A) {
  var P = A.battle,
    S = P.S,
    x = A.x,
    now = Date.now(),
    secs = Math.min(0.1, (now - (P.at || now)) / 1000),
    v = P.v,
    pens = [],
    k,
    tip;
  P.at = now;
  if (!v || P.still) return;
  // Only rings that go round, or coffee that grows a px or two per second: a few times a second is smooth enough, and all an old TV should
  // have to do for it.
  if (P.rings && now - P.drawn < P.rings) return;
  P.drawn = now;
  tip = inkStep(S.B, secs);
  if (tip) pens.push(tip);
  x.setTransform(1, 0, 0, 1, 0, 0);
  if (look.page) x.clearRect(0, 0, TABLE_W, TABLE_H);
  else x.drawImage(P.table, 0, 0);
  x.fillStyle = 'rgba(30,14,4,.35)';
  x.fillRect(P.left + 5, 0, S.z.w * P.scale + 4, TABLE_H);
  x.drawImage(S.B.cv, P.left, 0);
  x.save();
  x.beginPath();
  x.rect(P.left, 0, S.z.w * P.scale, TABLE_H);
  x.clip();
  x.setTransform(P.scale, 0, 0, P.scale, P.left, 0);
  paintCoffee(x, S, v.coffee);
  paintOver(x, S, { lit: v.turn });
  for (k in P.live) {
    var l = P.live[k],
      who = v.who[k],
      n = l.p.length;
    // Its owner's finished line has taken its place, or never came: refused, or their phone is gone.
    if (!who || !(l.dash ? S.strokes[k] : S.given[k]) || now - l.at > 4000) {
      delete P.live[k];
      delete S.strokes[k];
      delete S.given[k];
      continue;
    }
    if (n < 2) continue;
    inkPart(
      x,
      inkPath(l.p, { smooth: true, steady: l.dash ? 1 : 0 }),
      { color: l.pencil ? paler(who.color) : who.color, width: l.pencil ? 3 : l.dash ? 5.5 : 6.5 },
      0,
      1e9
    );
    if (now - l.at < 400) pens.push({ x: l.p[n - 2], y: l.p[n - 1], color: who.color });
  }
  if (!tip && pens.length) scratch(700);
  for (k = P.fx.length - 1; k >= 0; k--) {
    P.fx[k].gone += secs;
    if (P.fx[k].gone > 0.9) P.fx.splice(k, 1);
    else if (P.fx[k].wet) paintSplash(x, P.fx[k]);
    else if (P.fx[k].dust) paintDust(x, P.fx[k], S.z.r);
    else paintPoof(x, P.fx[k]);
  }
  if (v.do === 'place' && v.turn >= 0 && !tip) paintNear(x, S, v);
  x.restore();
  pens.forEach(function (p) {
    paintPen(x, P.left + p.x * P.scale, p.y * P.scale, p.color, 0.8);
  });
  x.setTransform(1, 0, 0, 1, 0, 0);
  if (v.do === 'reveal' && !S.B.todo.length) paintNote(x, v);
  P.still = !S.B.todo.length && !P.fx.length && !pens.length && !Object.keys(P.live).length && facesReady(v);
  P.rings = P.still && (healthMoves(S) ? 60 : coffeeGrows(S) ? 100 : 0);
  if (P.rings) P.still = false;
}
// Icons load in a moment: keep drawing until they're there.
function facesReady(v) {
  return v.who.every(function (p) {
    var ink = inkFaces[p.icon + p.color],
      note = faceImages[p.icon + p.color];
    return (!ink || ink.complete) && (!note || note.complete);
  });
}
// Where enemies are too close to place something
function paintNear(x, S, v) {
  x.save();
  x.strokeStyle = 'rgba(150,60,60,.28)';
  x.lineWidth = 3;
  if (x.setLineDash) x.setLineDash([9, 12]);
  S.men.forEach(function (m) {
    if (!m || m.s === 2 || m.w === v.turn) return;
    x.beginPath();
    x.arc(m.x, m.y, v.near, 0, 7);
    x.stroke();
  });
  x.restore();
}
// A comic-book star, and what flies out of it
function paintPoof(x, f) {
  var d = f.gone / 0.9,
    big = Math.min(1, d * 5),
    i,
    a,
    r;
  x.save();
  x.translate(f.x, f.y);
  x.globalAlpha = d < 0.55 ? 1 : Math.max(0, (1 - d) / 0.45);
  x.rotate(inkChance(f.x) - 0.5);
  [
    ['#ff8c2b', 96],
    ['#ffd23f', 68],
  ].forEach(function (s) {
    x.fillStyle = s[0];
    x.strokeStyle = OLD_INK;
    x.lineWidth = 4;
    x.lineJoin = 'round';
    x.beginPath();
    for (i = 0; i < 22; i++) {
      a = (i / 22) * 6.283;
      r = s[1] * big * (i % 2 ? 0.62 : 0.9 + 0.2 * inkChance(i + f.y));
      x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    x.closePath();
    x.fill();
    x.stroke();
  });
  x.fillStyle = OLD_INK;
  x.textAlign = 'center';
  x.font = 'bold ' + Math.round(34 * big + 1) + 'px sans-serif';
  x.fillText(T('POOF!'), 0, 12, 130);
  for (i = 0; i < 12; i++) {
    a = i * 0.52 + f.x;
    r = 60 + 90 * Math.sqrt(d) * (0.6 + inkChance(i + f.x));
    x.beginPath();
    x.arc(Math.cos(a) * r, Math.sin(a) * r + 60 * d * d, 6 * (1 - d) + 1, 0, 7);
    x.fill();
  }
  x.restore();
}
// A piece has dropped on the paper: a ring of dust around it
function paintDust(x, f, R) {
  var d = f.gone / 0.9,
    i,
    a,
    r = R * (1 + 1.5 * Math.sqrt(d));
  x.save();
  x.fillStyle = 'rgba(120,96,60,' + (1 - d) * 0.4 + ')';
  for (i = 0; i < 10; i++) {
    a = i * 0.6283 + inkChance(f.x + i);
    x.beginPath();
    x.arc(f.x + r * Math.cos(a), f.y + r * Math.sin(a), R * 0.3 * (1 - d * 0.5), 0, 7);
    x.fill();
  }
  x.restore();
}
// Coffee that hits the paper: drops that fly up and fall
function paintSplash(x, f) {
  var d = f.gone / 0.9,
    i,
    a,
    r;
  x.save();
  x.fillStyle = 'rgba(96,52,14,' + (1 - d) * 0.85 + ')';
  for (i = 0; i < 22; i++) {
    a = i * 0.2856 + inkChance(i + f.x) * 0.3;
    r = (90 + 190 * inkChance(i + f.y)) * Math.sqrt(d);
    x.beginPath();
    x.arc(
      f.x + r * Math.cos(a),
      f.y + r * Math.sin(a) - 60 * Math.sin(d * 3.14),
      (4 + 11 * inkChance(i)) * (1 - d * 0.6),
      0,
      7
    );
    x.fill();
  }
  x.restore();
}
// Splash, and three glugs from the cup
function splashSound() {
  if (!ac || ac.state !== 'running') return;
  puff(0.35, 3200, 500, 0.22);
  [0.12, 0.34, 0.6].forEach(function (at, i) {
    var t = ac.currentTime + at,
      o = ac.createOscillator(),
      g = ac.createGain();
    o.frequency.setValueAtTime(150 + i * 25, t);
    o.frequency.exponentialRampToValueAtTime(330 + i * 40, t + 0.13);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + 0.16);
  });
}
// Who won, on a yellow note stuck to the sheet
function paintNote(x, v) {
  var names = v.said || '',
    who = v.won && v.won.length === 1 ? v.who[v.won[0]] : null;
  x.save();
  x.translate(TABLE_W / 2, 66);
  x.rotate(-0.015);
  x.fillStyle = 'rgba(40,20,5,.28)';
  x.fillRect(-275, -44, 560, 98);
  x.fillStyle = '#ffe873';
  x.fillRect(-280, -50, 560, 98);
  x.fillStyle = 'rgba(255,255,255,.35)';
  x.fillRect(-280, -50, 560, 18);
  if (who) {
    x.fillStyle = who.color;
    x.beginPath();
    x.arc(-228, 5, 34, 0, 7);
    x.fill();
    paintFace(x, who, -228, 5, 50);
  }
  x.fillStyle = OLD_INK;
  x.textAlign = 'center';
  x.font = 'bold 38px sans-serif';
  x.fillText(names, who ? 40 : 0, 18, who ? 440 : 530);
  x.restore();
}
// A puff of noise that gets duller: from and to in Hz
function puff(secs, from, to, loud) {
  var t = ac.currentTime,
    n = Math.floor(ac.sampleRate * secs),
    noise = ac.createBuffer(1, n, ac.sampleRate),
    d = noise.getChannelData(0),
    source = ac.createBufferSource(),
    low = ac.createBiquadFilter(),
    g = ac.createGain(),
    i;
  for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  source.buffer = noise;
  low.type = 'lowpass';
  low.frequency.setValueAtTime(from, t);
  low.frequency.exponentialRampToValueAtTime(to, t + secs * 0.8);
  g.gain.value = loud;
  source.connect(low);
  low.connect(g);
  g.connect(ac.destination);
  source.start(t);
}
// A silly explosion: a puff, and a whistle that falls.
function poofSound() {
  if (!ac || ac.state !== 'running') return;
  try {
    var t = ac.currentTime,
      o = ac.createOscillator(),
      g = ac.createGain();
    puff(0.5, 2400, 180, 0.5);
    o.type = 'square';
    o.frequency.setValueAtTime(900 + Math.random() * 300, t + 0.04);
    o.frequency.exponentialRampToValueAtTime(90, t + 0.5);
    g.gain.setValueAtTime(0.06, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t + 0.04);
    o.stop(t + 0.56);
  } catch (e) {}
}

PAINTERS.paper = { prep: prepBattle, paint: paintBattle, live: battleLive, as: 'battle', early: true };
