// Phone screens around drawings: picking one of several, giving one a heart, and looking at your own.

// p: {k, list: [{i, start, drawing, turn, off: it can't be this one}]}. One tap picks.
function picturesForm(m, p) {
  var box = el('div', 'pictures' + (p.list.length > 6 ? ' many' : ''));
  p.list.forEach(function (o, n) {
    var cv = el('canvas'),
      b = btn('', '', function () {
        act({ take: o.i, k: p.k });
      });
    cv.width = cv.height = 300;
    b.disabled = !!o.off;
    b.setAttribute('aria-label', T('Drawing {n}', { n: n + 1 }));
    put(box, put(b, paintArt(cv, o)));
  });
  put(m, box);
}
// h: {k, on}. As large as it can be: a child has to find it without reading.
function heartForm(m, h) {
  var b = btn('bigheart', '', function () {
    act({ heart: h.k });
    given();
  });
  function given() {
    b.className = 'bigheart on';
    b.firstChild.className = 'heart full';
    b.disabled = true;
  }
  b.setAttribute('aria-label', T('Give it a heart'));
  put(b, heart(false));
  if (h.on) given();
  put(m, b);
}
function artForm(m, a) {
  var cv = el('canvas', 'thumb');
  cv.width = cv.height = 600;
  put(m, paintArt(cv, a));
}
