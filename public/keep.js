// What this phone remembers, in localStorage: who you are (id, name, icon, points, hearts), your finished games, which
// questions you've seen, and the room you're in. You bring all of it to any room on the same site. Accounts could sit
// behind these same functions later.
var keep = (function () {
  var MAX_GAMES = 500,
    MAX_SEEN = 8000;
  function read(key, or) {
    try {
      return JSON.parse(store(key)) || or;
    } catch (e) {
      return or;
    }
  }
  return {
    me: function (value) {
      if (value === undefined) return read('me', null);
      store('me', JSON.stringify(value));
      store('token', null); // from before there were rooms
    },
    // A room said how many points we have. It hears that back when we return, to tell what changed elsewhere from what changed there.
    told: function (code, me) {
      var all = read('told', {});
      all[code] = { rev: me.rev, bank: me.bank };
      store('told', JSON.stringify(all));
    },
    // What to bring to a room: a copy of me, with that.
    bring: function (code) {
      var me = keep.me();
      if (me) me.told = read('told', {})[code];
      return me;
    },
    room: function (code) {
      if (code === undefined) return store('room');
      store('room', code);
    },
    games: function () {
      return read('games', []);
    },
    addGames: function (list, code) {
      var seen = read('since', {}),
        fresh = list.filter(function (g) {
          return g.at > keep.since(code);
        });
      if (!fresh.length) return;
      store('games', JSON.stringify(keep.games().concat(fresh).slice(-MAX_GAMES)));
      seen[code] = fresh[fresh.length - 1].at;
      store('since', JSON.stringify(seen));
    },
    // The newest finished game this phone has from a room, so the room only sends later ones.
    since: function (code) {
      return read('since', {})[code] || 0;
    },
    // Questions you've seen, in any room: {id: the minute you last saw it}. Another tab may have added some.
    seen: function () {
      return read('seen', {});
    },
    addSeen: function (items) {
      var all = keep.seen(),
        kept = {};
      Object.keys(items).forEach(function (id) {
        all[id] = Math.max(all[id] || 0, items[id]);
      });
      Object.keys(all)
        .sort(function (a, b) {
          return all[b] - all[a];
        })
        .slice(0, MAX_SEEN)
        .forEach(function (id) {
          kept[id] = all[id];
        });
      store('seen', JSON.stringify(kept));
    },
  };
})();
