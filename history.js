// Who played whom, and how it went. One line of JSON per finished game, in a file next to the saved state.
// People are tracked by id, so a new name or icon doesn't start them over.
const fs = require('fs');

// What games record about pairs of players, through note() in games/lib.js. Each counts [yes, no].
// from: about something I did to them. to: about something they did to me.
const KINDS = {
  know: { from: 'You read their mind', to: 'They read yours' },
  art: { from: 'You guessed their drawings', to: 'They guessed yours' },
  odd: { from: 'You caught them as the odd one out', to: 'They caught you' },
  fool: { from: 'You fell for their fakes', to: 'They fell for yours', plain: true },
  like: { from: 'Your votes for them', to: 'Their votes for you', plain: true },
  ko: { from: 'You knocked them out', to: 'They knocked you out', plain: true },
};

module.exports = function openHistory(file, log) {
  let games = [];
  try {
    games = fs
      .readFileSync(file, 'utf8')
      .split('\n')
      .filter(Boolean)
      .flatMap(line => {
        try {
          return [JSON.parse(line)];
        } catch {
          return []; // cut off mid-write
        }
      });
  } catch (e) {
    if (e.code !== 'ENOENT') log('history unreadable', e.message);
  }
  return {
    // players: [{id, name, icon, color, score}]; pairs: {kind: {fromId: {toId: [yes, no]}}}
    add(game, players, pairs = {}) {
      const entry = { at: Date.now(), game, players, pairs };
      games.push(entry);
      fs.appendFile(file, JSON.stringify(entry) + '\n', e => e && log('history not saved', e.message));
    },
    // Everything one player may see: their own totals, and each person they've played, most recent first.
    of(id) {
      const mine = games.filter(g => g.players.some(p => p.id === id)),
        rivals = {},
        byGame = {};
      let wins = 0;
      for (const g of mine) {
        const me = g.players.find(p => p.id === id),
          won = me.score > 0 && g.players.every(p => p.score <= me.score),
          tally = (byGame[g.game] = byGame[g.game] || { game: g.game, played: 0, won: 0, best: -Infinity });
        wins += won;
        tally.played++;
        tally.won += won;
        tally.best = Math.max(tally.best, me.score);
        for (const p of g.players) {
          if (p.id === id) continue;
          const r = (rivals[p.id] = rivals[p.id] || { id: p.id, ahead: 0, behind: 0, tied: 0, kinds: {} });
          Object.assign(r, { name: p.name, icon: p.icon, color: p.color, last: g.at }); // as you last saw them
          r[me.score > p.score ? 'ahead' : me.score < p.score ? 'behind' : 'tied']++;
          for (const kind of Object.keys(KINDS)) {
            const all = g.pairs[kind] || {},
              sum = (r.kinds[kind] = r.kinds[kind] || { from: [0, 0], to: [0, 0] });
            const count = (into, pair) => pair && pair.forEach((n, i) => (into[i] += n));
            count(sum.from, (all[id] || {})[p.id]);
            count(sum.to, (all[p.id] || {})[id]);
          }
        }
      }
      const facts = r =>
        Object.entries(KINDS).flatMap(([kind, words]) =>
          ['from', 'to'].flatMap(way => {
            const [yes, no] = r.kinds[kind][way],
              tries = yes + no;
            if (!tries) return [];
            return [{ label: words[way], value: words.plain ? yes + '×' : yes + ' of ' + tries }];
          })
        );
      return {
        played: mine.length,
        wins,
        byGame: Object.values(byGame).sort((a, b) => b.played - a.played),
        rivals: Object.values(rivals)
          .sort((a, b) => b.last - a.last)
          .map(({ kinds, ...r }) => ({ ...r, facts: facts({ kinds }) })),
      };
    },
  };
};
