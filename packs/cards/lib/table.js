// What every kind of Points Poker shares: bringing points to the table, and taking them home.
// g.stack: what each player has there. g.bought: how much of it came from their bank. g.gift: how much from the house.
module.exports = ({ num, say }) => {
  const exports = {};
  exports.BUYS = {
    small: { label: say('Bring 1,000'), n: 1000 },
    mid: { label: say('Bring 3,000'), n: 3000 },
    all: { label: say('Bring it all'), n: Infinity },
  };
  exports.LENS = {
    short: { label: say('6 hands'), n: 6 },
    long: { label: say('12 hands'), n: 12 },
    last: { label: say('Last one standing'), n: Infinity },
  };
  const HOUSE = 500, // everybody has at least this much to start with
    MOST = 1e9; // in a bank: phones can't bring more to another room (MAX_BANK in room.js)
  exports.open = c => Object.assign(c.g, { stack: {}, bought: {}, gift: {}, n: 0 });
  // What somebody without chips could still bring from their bank.
  exports.canBring = (c, p) =>
    Math.max(0, Math.min((p.bank || 0) - (c.g.bought[p.id] || 0), exports.BUYS[c.g.opt.buy].n));
  // What somebody can still play with: their chips, and what's in the bank besides. What the house lent counts too, as they can bet it.
  exports.has = (c, { id, bank }) => {
    const { stack, bought } = c.g;
    return stack && id in stack ? Math.max(0, bank - bought[id]) + stack[id] : bank;
  };
  // For their phone, which shows all of that in the bar: how many chips they have, when that's not the same.
  exports.chipsNote = (c, p) => {
    const n = c.g.stack[p.id];
    return n && n !== exports.has(c, p) ? say('You have {points} on the table', { points: num(n) }) : '';
  };
  // The house tops up anyone who can't bring much, once.
  exports.buyIn = (c, p) => {
    const g = c.g,
      { id } = p,
      real = exports.canBring(c, p),
      extra = g.gift[id] ? 0 : Math.max(0, HOUSE - real);
    g.stack[id] = (g.stack[id] || 0) + real + extra;
    g.bought[id] = (g.bought[id] || 0) + real;
    g.gift[id] = (g.gift[id] || 0) + extra;
  };
  // Everybody takes their chips home. lent: what came from the house goes back first, as far as there's enough.
  exports.settle = (c, lent) => {
    const g = c.g;
    if (!g.stack || g.settled) return;
    g.settled = true;
    for (const p of c.players) {
      const bought = g.bought[p.id],
        left = g.stack[p.id] - bought;
      p.score = left - g.gift[p.id];
      p.bank = Math.min(MOST, Math.max(0, (p.bank || 0) + (lent ? Math.max(-bought, p.score) : left)));
    }
  };
  return exports;
};
