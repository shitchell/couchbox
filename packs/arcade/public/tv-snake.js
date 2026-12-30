// Snake Pit on the TV. Each snake moves about 8 times a second, when its own time has come; in between, heads and tails glide to the next cell.
function snakeCells(packed) {
  var cells = [],
    i;
  for (i = 0; i < packed.length; i += 2) cells.push(parseInt(packed.substr(i, 2), 36));
  return cells;
}

// The still parts, drawn once.
function prepSnake(z) {
  var s = Math.min(950 / z.w, 530 / z.h),
    cv = el('canvas'),
    x,
    i,
    j,
    R = { w: z.w, h: z.h, s: s, ox: (960 - z.w * s) / 2, oy: (540 - z.h * s) / 2, cv: cv, was: {}, at: {} };
  cv.width = 960;
  cv.height = 540;
  x = cv.getContext('2d');
  x.fillStyle = 'var(--page)';
  x.fillRect(0, 0, 960, 540);
  for (i = 0; i < z.w; i++)
    for (j = 0; j < z.h; j++) {
      x.fillStyle = (i + j) % 2 ? '#1b2a1c' : '#203322';
      x.fillRect(R.ox + i * s, R.oy + j * s, s + 0.5, s + 0.5);
    }
  x.lineWidth = z.walls ? 8 : 2;
  x.strokeStyle = z.walls ? '#c8553d' : '#3f6b43';
  if (!z.walls && x.setLineDash) x.setLineDash([8, 8]); // open edges
  x.strokeRect(R.ox - 1, R.oy - 1, z.w * s + 2, z.h * s + 2);
  return R;
}

function paintSnakes(A) {
  var R = A.snake,
    B = A.b,
    x = A.x,
    s = R.s,
    now = Date.now(),
    gold = B.gold,
    slips = [], // drawn last, or the other snake might cover them
    i;
  function center(c) {
    return [R.ox + ((c % R.w) + 0.5) * s, R.oy + (Math.floor(c / R.w) + 0.5) * s];
  }
  function near(a, b) {
    return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < s * 1.5; // not across a wrapped edge
  }
  function between(a, b, t) {
    return near(a, b) ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : b;
  }
  // Which way it goes: [1, 0] is right. Across an open edge the cells are far apart, the other way around.
  function ahead(a, b) {
    var dx = b[0] - a[0],
      dy = b[1] - a[1],
      way = near(a, b) ? 1 : -1;
    return Math.abs(dx) > Math.abs(dy) ? [dx > 0 ? way : -way, 0] : [0, dy > 0 ? way : -way];
  }
  x.drawImage(R.cv, 0, 0);
  snakeCells(B.food).forEach(function (c) {
    var p = center(c),
      shiny = gold.indexOf(c) >= 0,
      r = s * (shiny ? 0.42 + 0.07 * Math.sin(now / 120) : 0.27);
    x.fillStyle = shiny ? 'var(--accent)' : '#ff6b6b';
    x.beginPath();
    x.arc(p[0], p[1], r, 0, 7);
    x.fill();
  });
  B.s.forEach(function (snake) {
    var w = A.who[snake[0]],
      cells = snakeCells(snake[1]).map(center),
      tail = R.was[snake[0]], // the cell this snake's tail just left
      n = cells.length,
      q = Math.min(1, (now - (R.at[snake[0]] || 0)) / snake[4]), // how far into its move it is
      head,
      end;
    if (!w || !n) return;
    head = n > 1 ? between(cells[1], cells[0], q) : cells[0];
    end = tail && near(tail, cells[n - 1]) ? between(tail, cells[n - 1], q) : cells[n - 1];
    x.globalAlpha = snake[2] ? 0.45 + 0.2 * Math.sin(now / 90) : 1; // can't be hurt yet
    x.lineCap = x.lineJoin = 'round';
    x.strokeStyle = w.color;
    x.lineWidth = s * 0.78;
    x.beginPath();
    x.moveTo(head[0], head[1]);
    for (i = 1; i < n; i++)
      if (near(cells[i - 1], cells[i])) x.lineTo(cells[i][0], cells[i][1]);
      else x.moveTo(cells[i][0], cells[i][1]);
    x.lineTo(end[0] + 0.1, end[1]); // the last bit of tail, still catching up
    x.stroke();
    x.fillStyle = w.color;
    x.strokeStyle = '#fff';
    x.lineWidth = 2;
    x.beginPath();
    x.arc(head[0], head[1], s * 0.62, 0, 7);
    x.fill();
    x.stroke();
    paintFace(x, w, head[0], head[1], s * 0.95);
    if (snake[5] && n > 1) slips.push([head, ahead(cells[1], cells[0]), snake[5], snake[6]]);
    x.globalAlpha = 1;
    if (A.count) {
      x.font = 'bold 17px sans-serif';
      x.textAlign = 'center';
      x.fillStyle = '#fff';
      x.fillText(w.name, head[0], head[1] - s);
    }
  });
  slips.forEach(function (o) {
    paintSlip(x, o[0], o[1], s, o[2], o[3], now);
  });
  paintCount(A, true);
}

// In a slipstream: streaks that fly back along the side where the other body is. Only a few plain lines, for old TVs.
// much: 0 to 1. sides: 1 is left, 2 right, 3 both
function paintSlip(x, head, way, s, much, sides, now) {
  var side, k, back, X, Y;
  x.lineCap = 'round';
  for (side = 1; side <= 2; side++) {
    if (!(sides & side)) continue;
    X = head[0] + way[1] * (side === 1 ? 1 : -1) * s * 0.5; // on the line between the two
    Y = head[1] - way[0] * (side === 1 ? 1 : -1) * s * 0.5;
    x.globalAlpha = 0.8 * much;
    x.strokeStyle = 'var(--accent)';
    x.lineWidth = s * 0.36;
    x.beginPath();
    x.moveTo(X + way[0] * s * 0.4, Y + way[1] * s * 0.4);
    x.lineTo(X - way[0] * s * 2.6 * much, Y - way[1] * s * 2.6 * much);
    x.stroke();
    x.strokeStyle = '#fff';
    x.lineWidth = s * 0.16;
    for (k = 0; k < 3; k++) {
      back = (now / 260 + k / 3) % 1; // 0 at the head, 1 where it's gone
      x.globalAlpha = much * (1 - back);
      x.beginPath();
      x.moveTo(X + way[0] * s * (0.6 - back * 3.2), Y + way[1] * s * (0.6 - back * 3.2));
      x.lineTo(X - way[0] * s * back * 3.2, Y - way[1] * s * back * 3.2);
      x.stroke();
    }
  }
  x.globalAlpha = 1;
}

// Which snakes have moved: when, and where their tails were, so they can glide too.
function snakeMoved(R, before, after) {
  if (!before) return;
  before.s.forEach(function (old) {
    var now = after.s.filter(function (n) {
        return n[0] === old[0];
      })[0],
      last = parseInt(old[1].slice(-2), 36);
    if (now && now[3] === old[3]) return; // it's still on its way
    delete R.was[old[0]];
    R.at[old[0]] = now ? Date.now() : 0; // one that's new is just there
    if (now && now[1].length === old[1].length)
      R.was[old[0]] = [R.ox + ((last % R.w) + 0.5) * R.s, R.oy + (Math.floor(last / R.w) + 0.5) * R.s];
  });
}
PAINTERS.snake = { prep: prepSnake, paint: paintSnakes, moved: snakeMoved };
