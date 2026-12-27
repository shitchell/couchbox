// Works out how you've done against each person, from the finished games this phone has kept.
// Each game: {at, game, title, players: [{id, name, icon, color, score}], pairs: {kind: {fromId: {toId: [yes, no]}}}}
// People are matched by id, and shown as they looked in the last game you played together.

// What games record about pairs of players, through note() in games/lib.js.
// from: about something I did to them. to: about something they did to me.
function kinds() {
  return {
    know: { from: T('You read their mind'), to: T('They read yours') },
    art: { from: T('You guessed their drawings'), to: T('They guessed yours') },
    odd: { from: T('You caught them as the odd one out'), to: T('They caught you') },
    fool: { from: T('You fell for their fakes'), to: T('They fell for yours'), plain: true },
    like: { from: T('Your votes for them'), to: T('Their votes for you'), plain: true },
    ko: { from: T('You knocked them out'), to: T('They knocked you out'), plain: true },
  };
}
function summarize(games, myId) {
  var KINDS = kinds(),
    rivals = Object.create(null), // by id
    titles = Object.create(null),
    wins = 0;
  function add(into, pair) {
    if (!pair) return;
    into[0] += pair[0];
    into[1] += pair[1];
  }
  function onlyMe(p) {
    return p.id === myId;
  }
  var mine = games.filter(function (g) {
    return g.players.some(onlyMe);
  });
  mine.forEach(function (g) {
    var me = g.players.filter(onlyMe)[0],
      won =
        me.score > 0 &&
        g.players.every(function (p) {
          return p.score <= me.score;
        }),
      tally = (titles[g.game] = titles[g.game] || { title: g.title || g.game, played: 0, won: 0 });
    tally.played++;
    if (won) {
      wins++;
      tally.won++;
    }
    g.players.forEach(function (p) {
      if (p.id === myId) return;
      var r = (rivals[p.id] = rivals[p.id] || { ahead: 0, behind: 0, tied: 0, sums: {} });
      r.name = p.name;
      r.icon = p.icon;
      r.color = p.color;
      r.last = g.at;
      r[me.score > p.score ? 'ahead' : me.score < p.score ? 'behind' : 'tied']++;
      Object.keys(KINDS).forEach(function (kind) {
        var all = (g.pairs || {})[kind] || {},
          sum = (r.sums[kind] = r.sums[kind] || { from: [0, 0], to: [0, 0] });
        add(sum.from, (all[myId] || {})[p.id]);
        add(sum.to, (all[p.id] || {})[myId]);
      });
    });
  });
  function facts(r) {
    var list = [];
    Object.keys(KINDS).forEach(function (kind) {
      ['from', 'to'].forEach(function (way) {
        var yes = r.sums[kind][way][0],
          tries = yes + r.sums[kind][way][1];
        if (tries)
          list.push({
            label: KINDS[kind][way],
            value: KINDS[kind].plain ? yes + '\u00d7' : T('{n} of {total}', { n: yes, total: tries }),
          });
      });
    });
    return list;
  }
  return {
    played: mine.length,
    wins: wins,
    byGame: Object.keys(titles)
      .map(function (id) {
        return titles[id];
      })
      .sort(function (a, b) {
        return b.played - a.played;
      }),
    rivals: Object.keys(rivals)
      .map(function (id) {
        var r = rivals[id];
        r.id = id;
        r.facts = facts(r);
        return r;
      })
      .sort(function (a, b) {
        return b.last - a.last;
      }),
  };
}
if (typeof module !== 'undefined') module.exports = summarize;
