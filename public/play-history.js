// How you've done, and how you've done against each person. Tap a person for the details.
function openHistory() {
  var h = summarize(keep.games(), (keep.me() || {}).id);
  function plural(n, word) {
    return n + ' ' + word + (n === 1 ? '' : 's');
  }
  function line(label, value) {
    return put(el('div', 'fact'), el('span', '', label), el('b', '', value));
  }
  function person(r) {
    var games = r.ahead + r.behind + r.tied,
      box = el('div', 'rival'),
      more = el('div', 'facts'),
      record = r.ahead + '\u2013' + r.behind,
      b = btn('', '', function () {
        var open = more.style.display === 'block';
        more.style.display = open ? 'none' : 'block';
        b.setAttribute('aria-expanded', open ? 'false' : 'true');
      });
    b.setAttribute('aria-expanded', 'false');
    put(b, face(r), put(el('span', 'who'), el('b', '', r.name), el('small', '', plural(games, 'game') + ' together')));
    put(
      b,
      put(
        el('span', 'record'),
        el('b', '', record),
        el('small', '', r.ahead > r.behind ? 'you lead' : r.ahead < r.behind ? 'they lead' : 'even')
      )
    );
    if (r.tied) put(more, line('Tied games', r.tied + '\u00d7'));
    r.facts.forEach(function (f) {
      put(more, line(f.label, f.value));
    });
    return put(box, b, more);
  }
  openModal(function () {
    var parts = h.rivals.map(person);
    if (h.byGame.length) {
      parts.push(el('h2', '', 'Your games'));
      h.byGame.forEach(function (g) {
        parts.push(line(g.title, plural(g.played, 'game') + ', ' + plural(g.won, 'win')));
      });
    }
    return {
      title: 'History',
      note: h.played
        ? plural(h.played, 'game') + ' and ' + plural(h.wins, 'win') + ' so far. Tap someone for details.'
        : 'Nothing yet. Finish a game and it will show up here.',
      buttons: parts,
      keep: true,
    };
  });
}
