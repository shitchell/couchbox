// Everything around the games: jumping in, voting, betting and shopping.
const { isBot } = require('../names');
// The button for getting into the game, if we should. An earlier bot of our name may have got up from this seat: fine, sit down.
// But a game that started without bots counts, and a bot in it makes it practice for everybody, so stay out of that unless there's
// only one person playing (or --jump-in).
const seat = b => {
  const { v } = b,
    button = [...(v.buttons || []), ...(v.ctl || [])].find(x => x.send && x.send.t === 'sit' && /^Jump/.test(x.label));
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
const betting = v => v.picks && v.picks[0].key === 'who';
module.exports = {
  delay: b => (b.v.cards ? [0.3, 1.5] : [1.5, 6]),
  asks(b) {
    if (seat(b)) return 'sit ' + b.v.title;
    if (betting(b.v)) return 'bet';
    const id = agreed(b);
    return id && 'vote ' + id;
  },
  answer(b) {
    if (seat(b)) return seat(b).send;
    if (!betting(b.v)) return { t: 'vote', game: agreed(b) };
    const act = a => ({ t: 'act', a }),
      runners = b.v.picks[0].options;
    if (b.chance(0.5)) return act({ pass: 1 });
    const who = b.chance(0.5) ? runners.find(x => x.label === 'Me!') : null;
    return [act({ set: 'who', v: (who || b.pick(runners)).v }), act({ place: 1 })];
  },
  // Now and then, buy what's offered: called for every screen, decides once per item and game.
  shop(b) {
    for (const item of b.v.shop || []) {
      const id = 'shop ' + item.id;
      if (id in b.mem) continue;
      const mem = b.mem;
      mem[id] = b.chance(0.2);
      if (!mem[id]) continue;
      const who = item.who && b.pick(item.who).id;
      setTimeout(
        () => {
          if (b.mem === mem && (b.v.shop || []).some(x => x.id === item.id)) b.send({ t: 'buy', item: item.id, who });
        },
        ((1 + Math.random() * 6) * 1000) / b.speed
      );
    }
  },
};
