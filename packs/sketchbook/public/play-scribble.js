// Phone screens around drawings: picking one of several, giving them hearts, and looking at your own.

// p: {k, list: [{i, start, drawing, turn, who, off: it can't be this one}], hearts}. One tap picks. Or with hearts, every tap sends one,
// and three quick ones are a super heart; then it's your own that's off. As large as they can be with all of them in view.
var QUICK = 600; // ms between two taps that belong together
function picturesForm(m, p) {
  var box = el('div', 'pictures'),
    key = 'hearts' + p.k,
    given = (p.hearts && draft('hearts', key)) || {}; // drawing -> 1, or 2 for a super heart: only this phone keeps it
  p.list.forEach(function (o, n) {
    var cv = el('canvas'),
      taps = 0,
      last = 0,
      b = btn(o.off && p.hearts ? 'mine' : '', '', function () {
        if (!p.hearts) return act({ take: o.i, k: p.k });
        var now = Date.now();
        taps = now - last < QUICK ? taps + 1 : 1;
        last = now;
        if (!act({ heart: o.i, k: p.k, taps: taps })) return;
        given[o.i] = Math.max(given[o.i] || 0, taps >= 3 ? 2 : 1);
        draft('hearts', key, given);
        mark();
        popHearts(b, taps === 3 ? 9 : 1);
      });
    function mark() {
      var old = b.querySelector('.given');
      if (old) b.removeChild(old);
      if (given[o.i]) put(b, put(el('span', 'given' + (given[o.i] > 1 ? ' super' : '')), heart(true)));
    }
    cv.width = cv.height = 300;
    b.disabled = !!o.off;
    b.setAttribute('aria-label', o.who ? o.who.name : T('Drawing {n}', { n: n + 1 }));
    put(b, paintArt(cv, o), o.who ? face(o.who) : null, o.off && p.hearts ? el('small', '', T('Yours')) : null);
    mark();
    put(box, b);
  });
  put(m, box);
  fitted(function () {
    var n = p.list.length,
      GAP = 8, // as in play.css
      wide = box.clientWidth,
      high = roomFor(box),
      best = 0,
      i,
      size;
    for (i = 1; i <= n; i++) {
      size = Math.min(wide / i, high / Math.ceil(n / i));
      best = Math.max(best, size);
    }
    // A finger has to hit it: rather some scrolling than smaller than this.
    best = Math.floor(Math.max(best, Math.min(84, wide / 2))) - GAP;
    [].forEach.call(box.children, function (b) {
      b.style.width = b.style.height = best + 'px';
    });
  });
}
// Some hearts that fly out of a button.
function popHearts(b, n) {
  var i, e, a;
  for (i = 0; i < n && b.querySelectorAll('.pophearts').length < 24; i++) {
    e = put(el('span', 'pophearts'), heart(true));
    put(b, e);
    void e.offsetWidth;
    a = n > 1 ? (i / n) * 6.28 : -1.57 + (Math.random() - 0.5);
    e.style.transform = 'translate(' + Math.cos(a) * 70 + 'px,' + Math.sin(a) * 70 + 'px) scale(1.4)';
    e.style.opacity = 0;
    setTimeout(
      function (e) {
        if (e.parentNode) e.parentNode.removeChild(e);
      }.bind(null, e),
      800
    );
  }
}
function artForm(m, a) {
  var cv = el('canvas', 'thumb');
  cv.width = cv.height = 600;
  put(m, paintArt(cv, a));
}

CONTROLS.art = { form: artForm, asks: never, first: true };
CONTROLS.pictures = { form: picturesForm };
