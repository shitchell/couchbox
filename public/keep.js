// What this phone remembers, in localStorage: who you are (id, name, icon, points, hearts), your finished games, which
// questions you've seen, and the room you're in. You bring all of it to any room on the same site. Accounts could sit
// behind these same functions later.
var keep = (function () {
  var MAX_GAMES = 500,
    MAX_SEEN = 8000,
    MOST = 2.4e6; // bytes for moving to another phone, a little less than in moves.js. 500 games with four people are about 0.5e6
  // {id: minute}, with only the newest
  function newest(all) {
    var kept = {};
    Object.keys(all)
      .sort(function (a, b) {
        return all[b] - all[a];
      })
      .slice(0, MAX_SEEN)
      .forEach(function (id) {
        kept[id] = all[id];
      });
    return kept;
  }
  function latest(a, b) {
    var all = {};
    [a, b].forEach(function (x) {
      Object.keys(x).forEach(function (k) {
        all[k] = Math.max(all[k] || 0, x[k]);
      });
    });
    return all;
  }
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
      store('seen', JSON.stringify(newest(latest(keep.seen(), items))));
    },
    // Everything that makes somebody this player, as text, for another phone or browser (play-move.js). What's only about this phone
    // stays: the TV on top, the side of the joystick, and drafts.
    pack: function () {
      var me = keep.me(),
        games = keep.games(),
        text;
      if (!me) return null;
      if (!me.ledger) {
        // From before 2026-12-27. Both phones need the same one, or their points could count twice (ledger.js).
        me.ledger = { id: ((Math.random() + 1).toString(16) + '0000000').slice(2, 10), base: me.bank, made: {} };
        keep.me(me);
      }
      do {
        text = JSON.stringify({
          me: me,
          told: read('told', {}),
          games: games,
          since: read('since', {}),
          seen: keep.seen(),
          room: keep.room(),
        });
        games = games.slice(Math.ceil(games.length / 10)); // if that's too much, without the oldest
      } while (new Blob([text]).size > MOST && games.length);
      return text;
    },
    // Become the player from another phone. If it's who we are already, history and questions from both are kept. Returns whether that
    // worked: some browsers don't let us keep anything.
    unpack: function (all) {
      var had = keep.me(),
        games = all.games,
        since = all.since,
        seen = all.seen,
        known = {},
        before = {},
        now,
        fine;
      if (had && had.id === all.me.id && had.token === all.me.token) {
        games.forEach(function (g) {
          known[g.at + g.game] = 1;
        });
        games = keep
          .games()
          .filter(function (g) {
            return !known[g.at + g.game];
          })
          .concat(games)
          .sort(function (a, b) {
            return a.at - b.at;
          })
          .slice(-MAX_GAMES);
        since = latest(read('since', {}), since);
        seen = newest(latest(keep.seen(), seen));
      }
      now = {
        me: JSON.stringify(all.me),
        games: JSON.stringify(games),
        since: JSON.stringify(since),
        seen: JSON.stringify(seen),
        told: JSON.stringify(all.told),
        name: all.me.name,
        room: keep.room() || all.room, // stay where we are
      };
      Object.keys(now).forEach(function (k) {
        before[k] = store(k);
        store(k, now[k]);
      });
      fine = Object.keys(now).every(function (k) {
        return store(k) === now[k];
      });
      // No room for all of it, for instance. Then it's as if nothing happened.
      if (!fine) {
        Object.keys(now).forEach(function (k) {
          store(k, null);
        });
        Object.keys(now).forEach(function (k) {
          store(k, before[k]);
        });
      }
      return fine;
    },
  };
})();
