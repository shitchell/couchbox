// How much somebody can bet and spend right now: usable(). Everything that takes points or shows how many there are asks here:
// bets, the shop, and the bar on the phone. The rules, with the reasons: docs/plans/2026-12-27-points-design.md
// What somebody has is their bank and the score in this game, which only goes to the bank at the end. When the bank is empty, spending
// moves a part of the score there early. The score itself never changes by it, so what people buy or bet can't decide who wins.
// g.purse = {player id: {early: how much of the score has moved already, used: what went into bets and the shop, minus what came out}}
// So early is never more than the score, and the bank is never below 0.
const { whole } = require('./lib'); // a game's numbers can be anything
const START = 500; // what everybody can use before their first points, when only points from this game can be used
const playing = c => c.S.screen === 'game' && !!c.g,
  game = c => c.games[c.S.gameId],
  purse = (c, p) => (c.g.purse && c.g.purse[p.id]) || { early: 0, used: 0 }, // none yet, also in rooms from before 2026-12-27
  change = (c, p, by) => {
    const { early, used } = purse(c, p);
    c.g.purse = { ...c.g.purse, [p.id]: { early: early + (by.early || 0), used: used + (by.used || 0) } };
  };
// What's left of the score: not in the bank, and not spent.
const kept = (c, p) => (playing(c) && !game(c).ownBank ? Math.max(0, whole(p.score) - purse(c, p).early) : 0);
// How much of that the game may still take away: its atRisk(c, p).
const atRisk = (c, p) => (playing(c) && game(c).atRisk ? Math.min(kept(c, p), whole(game(c).atRisk(c, p))) : 0);
const free = (c, p) => p.bank + kept(c, p) - atRisk(c, p);

exports.kept = kept;
// Is there anything at all, even if it can't be used now?
exports.any = (c, p) => p.bank + kept(c, p) > 0;
// Do only points from this game count? Never in a game that is about the bank itself.
exports.onlyGame = c => playing(c) && c.settings.spend === 'game' && !game(c).ownBank;
exports.usable = (c, p) => {
  if (playing(c) && game(c).has) return whole(game(c).has(c, p)); // it knows better: chips on a table
  if (!exports.onlyGame(c)) return free(c, p);
  return Math.max(0, Math.min(free(c, p), START + whole(p.score) - purse(c, p).used - atRisk(c, p)));
};

// ---- moving points. Never take more than usable() says.
function take(c, p, n) {
  const early = Math.max(0, n - p.bank);
  p.bank -= n - early;
  if (early) change(c, p, { early });
}
// What moved early is made up for first, so somebody has either points in the bank or a part of their score spent.
function give(c, p, n) {
  const early = playing(c) ? Math.min(n, purse(c, p).early) : 0;
  p.bank += n - early;
  if (early) change(c, p, { early: -early });
}
// Into a bet or the shop, and back from a bet.
exports.spend = (c, p, n) => {
  take(c, p, n);
  change(c, p, { used: n });
};
exports.earn = (c, p, n) => {
  give(c, p, n);
  if (playing(c)) change(c, p, { used: -n });
};
// Won or spent in another room: n more, or less, as far as there's enough.
exports.elsewhere = (c, p, n) => (n < 0 ? take(c, p, Math.min(-n, free(c, p))) : give(c, p, n));
// The game is over, whichever way: what's left of the scores goes to the bank. Once, and after everything else.
exports.bringHome = c => {
  if (!playing(c) || game(c).ownBank) return;
  for (const p of c.players) p.bank += kept(c, p);
};
