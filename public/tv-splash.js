// The rules before a game: its name, a picture of it, what your thumb does, and a few short rules with a picture each. What's on it comes from
// games/splash.js, so a game says it in its own file.

// What your thumb does, on a small phone: {art: what's on its screen, in 90 x 150, move: how the thumb goes (th-... in
// tv-splash.css)}. at: where the thumb starts.
var THUMBS = {
  stick: { move: 'circle', at: [45, 78], art: '<circle cx="45" cy="78" r="30" class="ln"/><circle cx="45" cy="78" r="13" class="hot th-circle"/>' }, // prettier-ignore
  both: { move: 'both', at: [27, 90], art: '<rect x="5" y="34" width="44" height="102" rx="8" class="ln"/><circle cx="27" cy="90" r="11" class="hot th-both"/><rect x="55" y="34" width="30" height="102" rx="8" class="hot th-blink"/>' }, // prettier-ignore
  swipe: { move: 'swipe', at: [22, 80], art: '<path d="M14 80h54M56 68l13 12-13 12M45 24v26M36 34l9-10 9 10M45 136v-26M36 126l9 10 9-10" class="ln"/>' }, // prettier-ignore
  tap: { move: 'press', at: [45, 76], art: '<circle cx="45" cy="76" r="30" class="hot"/>' },
  type: { move: 'type', at: [24, 118], art: '<rect x="9" y="18" width="72" height="34" rx="6" class="pa"/><path d="M17 30h40M17 41h24" class="dk"/><path d="M12 82h66M12 98h66M12 114h66M26 130h38" class="keys"/>' }, // prettier-ignore
  draw: { move: 'draw', at: [22, 98], art: '<rect x="8" y="14" width="74" height="100" rx="6" class="pa"/><path d="M22 98C24 40 50 30 52 58S30 88 42 92 66 80 70 66" class="dk pen"/><path d="M16 130h12M38 130h12M60 130h12" class="keys"/>' }, // prettier-ignore
  pick: { move: 'press', at: [58, 78], art: '<path d="M16 30h58M16 54h58M16 102h58M16 126h58" class="bar"/><path d="M16 78h58" class="bar hotline"/>' }, // prettier-ignore
  flick: { move: 'flick', at: [40, 120], art: '<rect x="8" y="14" width="74" height="122" rx="6" class="pa"/><circle cx="40" cy="112" r="10" class="hot"/><path d="M44 100L62 30" class="dk" stroke-dasharray="3 9"/><path d="M53 38l10-10 5 13" class="dk"/>' }, // prettier-ignore
  aim: { move: 'aim', at: [52, 64], art: '<path d="M52 60L18 22" class="ln" stroke-dasharray="3 9"/><path d="M16 36V20h16" class="ln"/><circle cx="52" cy="60" r="12" class="hot"/>' }, // prettier-ignore
  map: { move: 'press', at: [50, 84], art: '<rect x="6" y="12" width="78" height="126" rx="6" class="pa"/><path d="M6 50l78-18M6 104l78 12M30 12v126M66 12L56 138" class="keys"/><path d="M50 82C38 64 34 60 34 50a16 16 0 0 1 32 0c0 10-4 14-16 32z" class="hot"/>' }, // prettier-ignore
  cards: { move: 'press', at: [60, 122], art: '<rect x="14" y="26" width="30" height="44" rx="4" class="pa"/><rect x="46" y="26" width="30" height="44" rx="4" class="pa"/><path d="M29 58c-9-8-11-11-9-16 2-3 7-3 9 1 2-4 7-4 9-1 2 5 0 8-9 16z" fill="#d4183d"/><path d="M54 60l7-22 7 22M56 53h10" class="dk"/><path d="M16 96h26M50 96h26" class="bar"/><path d="M16 122h58" class="bar hotline"/>' }, // prettier-ignore
};
// Written out, so that they're translated.
function thumbWord(name) {
  return {
    stick: T('Steer'),
    both: T('Two thumbs'),
    swipe: T('Swipe'),
    tap: T('Tap'),
    type: T('Type'),
    draw: T('Draw'),
    pick: T('Choose'),
    flick: T('Flick'),
    aim: T('Pull back'),
    map: T('Drop a pin'),
    cards: T('Secret!'),
  }[name];
}
function thumbPhone(name) {
  var t = THUMBS[name],
    box = el('div', 'sp-phone'),
    pic = el('div', 'sp-handset');
  pic.innerHTML =
    '<svg viewBox="-6 -6 102 172" width="100%" height="100%"><rect x="-3" y="-3" width="96" height="166" rx="15" fill="#120c2b" stroke="#fff" stroke-width="5"/>' +
    t.art +
    '<g transform="translate(' + t.at + ')"><g class="th-' + t.move + '">' +
    '<path d="M-9 4C-12-14 12-16 11 4l3 26c12 6 14 16 10 34h-34C-22 50-20 38-9 34z" fill="#ffd9b0" stroke="#1b1b2f" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M-3 1c0-7 7-7 7 0" fill="none" stroke="#1b1b2f" stroke-width="2.5" stroke-linecap="round" opacity=".5"/></g></g></svg>'; // prettier-ignore
  return put(box, pic, el('div', 'sp-thumb', thumbWord(name)));
}

// The name, a letter at a time, a bit untidy.
function bigName(name) {
  var box = el('div', 'sp-name'),
    n = 0,
    most = 1;
  name.split(' ').forEach(function (word) {
    var w = el('span', 'sp-word');
    most = Math.max(most, widthOf(word));
    word.split('').forEach(function (letter) {
      var e = el('span', '', letter);
      e.style.animationDelay = n * 0.04 + 's';
      e.className = 'sp-l' + (n++ % 4);
      put(w, e);
    });
    put(box, w, document.createTextNode(' '));
  });
  box.style.fontSize = Math.min(5.6, 38 / most) + 'rem'; // the longest word fits beside the icon
  return box;
}

// Pictures of the game: from this room's own games if there are any (tv-shots.js), or the one that came with it.
function shotBox(s) {
  var box = el('div', 'sp-shot'),
    own = myShots(s.id),
    list = own.length ? own : s.shot ? [s.shot] : [];
  // The game has a drawing that explains it: that first, and then what it looks like
  if (s.poster)
    list = [
      'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" width="960" height="540">' + s.poster.svg + '</svg>'), // prettier-ignore
    ].concat(list.slice(0, 1));
  // Below them, so it's never empty: they may take a moment, or not come at all.
  put(box, icon(s.id, s.icon));
  list.forEach(function (src, i) {
    var img = el('img', list.length > 1 ? 'sp-fade sp-of' + list.length : '');
    img.style.animationDelay = i * 4 + 's';
    img.onerror = function () {
      if (img.parentNode) img.parentNode.removeChild(img); // no browser's sign for a broken picture
    };
    img.src = src;
    put(box, img);
  });
  if (own.length && !s.poster) put(box, el('div', 'sp-own', T('From your last game')));
  return box;
}

function splash(v, m) {
  var s = v.splash,
    left = el('div', 'sp-left'),
    right = el('div', 'sp-right'),
    badge = icon(s.id, s.icon),
    dark = mix(s.color, '#0b0718', 0.62),
    pts,
    n = s.rules.length;
  m.className = 'splash' + (n > 4 ? ' sp-many' : n < 3 ? ' sp-few' : '');
  if (!v.look || !v.look.page)
    document.body.style.background = 'linear-gradient(160deg, ' + s.color + ', ' + dark + ')';
  badge.className += ' sp-badge';
  badge.style.background = s.color;
  put(left, put(el('div', 'sp-head'), badge, bigName(s.name)));
  put(left, put(el('div', 'sp-look'), shotBox(s), owns(THUMBS, s.thumb) ? thumbPhone(s.thumb) : null));
  if (s.demo) put(right, showDemo(s.demo));
  if (s.legend) put(right, legend(s.legend));
  s.rules.forEach(function (r, i) {
    var row = put(
        el('div', 'sp-rule' + (widthOf(r.text) > 74 ? ' sp-long' : '')),
        sign(r.pic, i + 1),
        el('div', 'sp-text', r.text)
      ),
      wait = 0.25 + i * 0.18;
    row.style.animationDelay = wait + 's';
    row.firstChild.style.animationDelay = 1.5 + (i * 11) / n + 's'; // each has its turn while the rules are up
    put(right, row);
  });
  if (s.points.length) {
    pts = el('div', 'sp-points');
    s.points.forEach(function (p) {
      put(pts, put(el('div', 'sp-point'), el('b', '', p.n), el('span', '', p.what)));
    });
    put(right, pts);
  }
  put(
    m,
    put(el('div', 'sp-both'), left, right),
    v.note ? put(el('div', 'sp-note'), icon('dice'), el('span', '', v.note)) : null
  );
}
