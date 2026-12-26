// How you've done, and how you've done against each person. Tap a person for the details.
function openHistory() {
  var h,
    opened = {}; // by player id
  function games(n) {
    return n === 1 ? T('1 game') : T('{n} games', { n: n });
  }
  function wins(n) {
    return n === 1 ? T('1 win') : T('{n} wins', { n: n });
  }
  function line(label, value) {
    return put(el('div', 'fact'), el('span', '', label), el('b', '', value));
  }
  function person(r) {
    var n = r.ahead + r.behind + r.tied,
      box = el('div', 'rival'),
      more = el('div', 'facts'),
      record = r.ahead + '\u2013' + r.behind,
      b = btn('', '', function () {
        opened[r.id] = !opened[r.id];
        show();
      });
    function show() {
      more.style.display = opened[r.id] ? 'block' : 'none';
      b.setAttribute('aria-expanded', opened[r.id] ? 'true' : 'false');
    }
    show();
    put(
      b,
      face(r),
      put(
        el('span', 'who'),
        el('b', '', r.name),
        el('small', '', n === 1 ? T('1 game together') : T('{n} games together', { n: n }))
      )
    );
    put(
      b,
      put(
        el('span', 'record'),
        el('b', '', record),
        el('small', '', r.ahead > r.behind ? T('you lead') : r.ahead < r.behind ? T('they lead') : T('even'))
      )
    );
    if (r.tied) put(more, line(T('Tied games'), r.tied + '\u00d7'));
    r.facts.forEach(function (f) {
      put(more, line(f.label, f.value));
    });
    return put(box, b, more);
  }
  openModal(function () {
    h = summarize(keep.games(), (keep.me() || {}).id);
    var parts = h.rivals.map(person);
    if (h.byGame.length) {
      parts.push(el('h2', '', T('Your games')));
      h.byGame.forEach(function (g) {
        parts.push(line(g.title, games(g.played) + ', ' + wins(g.won)));
      });
    }
    return {
      title: T('History'),
      note: h.played
        ? T('{games} and {wins} so far. Tap someone for details.', { games: games(h.played), wins: wins(h.wins) })
        : T('Nothing yet. Finish a game and it will show up here.'),
      buttons: parts,
      keep: true,
    };
  });
}
