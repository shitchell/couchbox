// Bumper Brawl on the TV: a round floe in a cold sea. Sea and ice are one picture, drawn again only when the ice has melted by a pixel.
var ICE = { x: 480, y: 270, k: 540 / 2160 };
function prepFloe() {
  var cvs = ['sea', 'cv'],
    F = { r: -1, bits: newBits() };
  cvs.forEach(function (name) {
    F[name] = el('canvas');
    F[name].width = 960;
    F[name].height = 540;
    F[name].getContext('2d', { alpha: false }); // nothing to see through, so it's copied faster
  });
  return F;
}
function drawFloe(F, r) {
  var x = F.cv.getContext('2d'),
    i,
    a,
    X,
    Y;
  if (F.r < 0) pageUnder(F.sea.getContext('2d'));
  F.r = r;
  x.drawImage(F.sea, 0, 0);
  disc(x, 'rgba(255,255,255,.2)', ICE.x, ICE.y + 5, r + 13);
  disc(x, '#2f789f', ICE.x, ICE.y + 13, r);
  disc(x, '#8fd6f3', ICE.x, ICE.y, r);
  disc(x, '#dff4fd', ICE.x, ICE.y, Math.max(0, r - 6));
  x.save();
  x.clip(); // what's on the ice stays on it
  disc(x, '#eefaff', ICE.x - 40, ICE.y - 50, 170, 130);
  x.lineCap = 'round';
  for (i = 0; i < 26; i++) {
    a = i * 2.4;
    X = ICE.x + Math.cos(a) * i * 9.5;
    Y = ICE.y + Math.sin(a) * i * 9.5;
    if (i % 3) bow(x, i % 2 ? '#c4e8f7' : '#ffffff', 3, X, Y, 30 + i, a, a + 0.9);
    else stroke(x, '#b4deef', 3, [X, Y, X + 16, Y - 9, X + 25, Y + 5, X + 44, Y - 3]);
  }
  x.restore();
}
function paintFloe(A) {
  var F = A.brawl || (A.brawl = prepFloe()), // the view has nothing for prep()
    x = A.x,
    t = between(A),
    r = Math.round(glide(A.a.R, A.b.R, t) * ICE.k),
    a;
  if (r !== F.r) {
    if (r < F.r) {
      a = Math.random() * 6.28; // a crumb of the edge floats off
      addBit(F.bits, { x: ICE.x + Math.cos(a) * r, y: ICE.y + Math.sin(a) * r, vx: Math.cos(a) * 26, vy: Math.sin(a) * 26, g: 0, life: 2, size: 11, color: '#dff4fd', shape: 'square' }); // prettier-ignore
    }
    drawFloe(F, r);
  }
  x.drawImage(F.cv, 0, 0);
  A.b.b.forEach(function (q) {
    var p = before(A.a.b, q),
      w = A.who[q[0]],
      X = ICE.x + glide(p[1], q[1], t) * ICE.k,
      Y = ICE.y + glide(p[2], q[2], t) * ICE.k,
      r = (A.b.r * ICE.k * q[3]) / 100;
    if (!w || r < 1) return; // gone, or too small for a picture of it
    if (q[3] === 100) stamp(x, 'shadow', X + 2, Y + 5, r * 2.3, '', {});
    if (q[4]) bow(x, 'var(--accent)', 7, X, Y, r + 3, 0, 7);
    stamp(x, 'player', X, Y, r * 2, w.color, w);
    stampFace(x, w, X, Y, r * 1.5);
    if (q[3] === 100) paintLabel(x, w.name, X, Y - r - 11, 17, '#fff');
  });
  paintBits(x, F.bits);
  paintCount(A, true);
}
// Somebody went over the edge: splash! And snow flies up behind a dash.
function floeMoved(F, was, now) {
  if (!F) return; // not drawn yet
  now.b.forEach(function (q) {
    var p = was && before(was.b, q),
      X = ICE.x + q[1] * ICE.k,
      Y = ICE.y + q[2] * ICE.k;
    if (p && p[3] === 100 && q[3] < 100)
      burst(F.bits, X, Y, 22, { colors: ['#fff', '#bfe9fb', '#6cc3e6'], speed: 150, up: 90, g: 420, size: 6, shape: 'dot' }); // prettier-ignore
    else if (p && q[4] && q[3] === 100)
      addBit(F.bits, { x: X, y: Y, vx: 0, vy: 0, g: 0, life: 0.4, size: 9, color: '#fff', shape: 'puff' });
  });
}
PAINTERS.brawl = { paint: paintFloe, moved: floeMoved };
