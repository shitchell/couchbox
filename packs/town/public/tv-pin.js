// Pin Drop on the TV: the map with everybody's pins, or a photo, and the words next to it.
function place(v, m) {
  // map or photo on the left, words on the right
  var side = el('div', 'words'),
    cv,
    i;
  m.className = 'side place' + (v.rows && v.rows.length > 6 ? ' tight' : '');
  if (v.map) {
    cv = el('canvas', 'map fits');
    cv.width = cv.height = 900;
    fitPicture(put(m, cv));
    townMap.get(v.map.id, cv, function (map) {
      var x = cv.getContext('2d'),
        s = 0.045,
        u = 1.6,
        t = v.map;
      townMap.paint(x, map, 900, 900, s, 450, 450, u, t.bare);
      if (t.lines) {
        x.setTransform(s, 0, 0, s, 450, 450);
        x.lineWidth = 9 / s;
        x.strokeStyle = '#e6007a';
        x.stroke(townMap.trace(t.lines));
        x.setTransform(1, 0, 0, 1, 0, 0);
      }
      (t.pts || []).forEach(function (p) {
        x.beginPath();
        x.arc(p[0] * s + 450, p[1] * s + 450, 13, 0, 7);
        x.fillStyle = '#e6007a';
        x.fill();
        x.lineWidth = 4;
        x.strokeStyle = '#fff';
        x.stroke();
      });
      (t.pins || []).forEach(function (p) {
        x.beginPath();
        x.moveTo(p.at[0] * s + 450, p.at[1] * s + 450);
        x.lineTo(p.to[0] * s + 450, p.to[1] * s + 450);
        x.lineWidth = 3;
        x.strokeStyle = p.color;
        x.stroke();
      });
      (t.pins || [])
        .slice()
        .reverse()
        .forEach(function (p) {
          townMap.pin(x, p.at[0] * s + 450, p.at[1] * s + 450, u, p);
        });
      x.font = '15px sans-serif';
      x.textAlign = 'right';
      x.fillStyle = '#555';
      x.fillText(T('\u00a9 OpenStreetMap contributors'), 890, 890);
    });
  } else {
    i = el('div', 'photo fits');
    i.style.backgroundImage = 'url("' + v.photo + '")';
    fitPicture(put(m, i));
  }
  put(
    m,
    put(
      side,
      el('div', 'title' + (widthOf(v.title) > 26 ? ' long' : ''), v.title),
      v.note ? el('div', 'note', v.note) : null
    )
  );
  if (v.rows) put(side, rowList(v.rows));
}
SCREENS.map = SCREENS.photo = { show: place };
