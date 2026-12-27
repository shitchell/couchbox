// Everything around the games: jumping in, voting, betting and shopping.
const { isBot } = require('../names');
// The button for getting into the game, if we should. An earlier bot of our name may have got up from this seat: fine, sit down.
// But a game that started without bots counts, and a bot in it makes it practice for everybody, so stay out of that unless there's
// only one person playing (or --jump-in).
const seat = b => {
  const { v } = b,
    button = [...(v.buttons || []), ...(v.you ? [v.you.sit] : [])].find(
      x => x.send && x.send.t === 'sit' && /^Jump/.test(x.label)
    );
  if (!button || v.title === 'Almost there!') return null;
  const ours = button.label === 'Jump back in' || v.title === 'You’re watching';
  return ours || (v.title === 'There’s a game on!' && (b.jumpIn || b.board.people === 1)) ? button : null;
};
// Bots only ever hurry the vote along: once everybody else has voted and one game is ahead, they agree with it.
// If somebody then changes their mind, so do the bots.
function agreed(b) {
  const menu = b.board.v && b.board.v.menu;
  if (!b.v.cards || !menu) return;
  const people = b.board.v.chips.filter(x => !x.off && !isBot(x.name)).length,
    voters = menu.map(x => ({ id: x.id, n: x.votes.filter(w => !isBot(w.name)).length })).sort((x, y) => y.n - x.n);
  const mine = b.v.cards.find(x => x.on);
  if (mine && mine.id === voters[0].id) return;
  if (people && voters.reduce((n, x) => n + x.n, 0) >= people && voters[0].n > voters[1].n) return voters[0].id;
}
module.exports = {
  games: [], // it's for what's around them
  delay: b => (b.v.cards ? [0.3, 1.5] : [1.5, 6]),
  asks(b) {
    if (seat(b)) return 'sit ' + b.v.title;
    const id = agreed(b);
    return id && 'vote ' + id;
  },
  answer(b) {
    if (seat(b)) return seat(b).send;
    return { t: 'vote', game: agreed(b) };
  },
  // Things to do on the side, which never hold up an answer: bet and buy, now and then. Called for every screen; each is decided once.
  extras(b) {
    const later = (key, odds, still, message) => {
      const { mem } = b;
      if (key in mem) return;
      mem[key] = b.chance(odds);
      if (mem[key])
        setTimeout(
          () => {
            if (b.mem === mem && still()) b.send(message);
          },
          ((1 + Math.random() * 6) * 1000) / b.speed
        );
    };
    const { bet, shop } = b.v;
    if (bet && !bet.mine) {
      const me = b.chance(0.5) && bet.who.find(x => x.name === 'Me!'),
        now = () => b.v.bet && b.v.bet.id === bet.id;
      later('bet ' + bet.id, / game$/.test(bet.id) ? 0.5 : 0.15, now, {
        t: 'bet',
        id: bet.id,
        who: (me || b.pick(bet.who)).id,
        amt: bet.start,
      });
    }
    for (const item of shop || [])
      later('shop ' + item.id, 0.2, () => (b.v.shop || []).some(x => x.id === item.id), {
        t: 'buy',
        item: item.id,
        who: item.who && b.pick(item.who).id,
      });
  },
};
