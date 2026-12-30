// The loop that most games share: the rules, then so many rounds of 3-2-1, play, reveal, and the winner at the end. It gives a game its
// start, tick, round, tv and phone: module.exports = { ...rounds({ ... }), name: ... }. What a game has to say for itself:
//   total         how many rounds (3), or a function of c, asked once at the start
//   secs          how long one lasts at most (30)
//   ready         seconds of 3-2-1 before each (3), 0 for none
//   secret        true hides the clock while it's on, for when the end is a surprise
//   grace         true waits a moment longer at the end, for texts and drawings that phones send at zero by themselves
//   show          seconds for the reveal (6)
//   screens(c)    how many screens the reveal has (1), each for that long: g.page counts them, 0, 1...
//   begin(c)      a new round. g.n is its number, and g.gain is empty. May return how many seconds this one lasts
//   during(c)     5 times a second while it's on
//   over(c)       is everybody done? Then it ends early: allDone(c, p => p.id in c.g.votes)
//   then(c)       it's over, or time is up: return seconds to go on with another step of the same round (g.step counts them: 0, 1...)
//   end(c)        the round is over: give the points here, with award()
//   tv(c), phone(c, p)   the screens while it's on, 3-2-1 included. The number of the round is added
//   after(c)      see title. told(c, p) is the same for the phones: anything else than the points
//   title(c)      above the scores afterwards, and after(c): anything more for the TV then, such as a drawing
// All of it is kept in g, so a restart goes on where it was: n, total, step, secs, gain, and phase: 'ready', 'play' or 'reveal'.
const { enter, breathe, betRound, late, pastGrace, secretly, who } = require('./lib'),
  say = require('./say');
const NOTHING = () => {},
  signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
// The scores, and what this round brought
const standings = c =>
  c.players
    .slice()
    .sort((a, b) => b.score - a.score)
    .map(p => ({ ...who(p), score: p.score, points: true, tag: c.g.gain[p.id] ? signed(c.g.gain[p.id]) : null }));
const rounds = ({
  total = 3,
  secs = 30,
  ready = 3,
  secret = false,
  grace = false,
  show = 6,
  screens = () => 1,
  begin = NOTHING,
  during = NOTHING,
  over = NOTHING,
  then = NOTHING,
  end = NOTHING,
  title = NOTHING,
  after = NOTHING,
  told = NOTHING,
  tv,
  phone,
}) => {
  const play = (c, n) => {
    c.g.secs = n;
    (secret ? secretly : enter)(c, 'play', n);
  };
  const reveal = c => breathe(c, 'reveal', show, c.g.n >= c.g.total && c.g.page + 1 >= screens(c));
  function next(c) {
    const { g } = c;
    if (g.n >= g.total) return c.finish();
    Object.assign(g, { n: g.n + 1, step: 0, gain: {} });
    g.secs = begin(c) || secs;
    if (ready) enter(c, 'ready', ready);
    else play(c, g.secs);
  }
  return {
    start(c) {
      Object.assign(c.g, { n: 0, step: 0, gain: {}, total: typeof total === 'function' ? total(c) : total });
    },
    tick(c) {
      const { g } = c;
      if (g.phase === 'play') {
        during(c);
        const before = g.deadline,
          done = over(c); // which may shorten the clock: allDone() in lib.js does. That's not time that has been played
        g.secs = Math.max(1, g.secs - ((before - g.deadline) / 1000) * c.speed);
        if (!(grace ? pastGrace(c) : late(c)) && !done) return;
        const more = then(c);
        if (more) {
          g.step++;
          return play(c, more);
        }
        end(c);
        g.page = 0;
        reveal(c);
      } else if (!late(c)) return;
      else if (g.phase === 'ready') play(c, g.secs);
      else if (g.phase === 'reveal' && g.page + 1 < screens(c)) {
        g.page++;
        reveal(c);
      } else next(c);
    },
    // Bets close when it starts, as these are over quickly and you can see who is winning.
    round: c => betRound(c.g.n, c.g.total, c.g.phase === 'reveal', false),
    tv(c) {
      const { n, total, phase } = c.g,
        kicker = say('Round {n} of {total}', { n, total });
      if (phase !== 'reveal') return { kicker, ...tv(c) };
      return { kicker, title: title(c) || say('Scores so far'), rows: standings(c), ...after(c) };
    },
    phone(c, p) {
      const { gain, n, total, phase } = c.g,
        got = gain[p.id];
      if (phase !== 'reveal') return phone(c, p);
      return {
        title: got ? signed(got) : say('No points this round'),
        note: n < total ? say('Next round coming up') : say('Look at the TV!'),
        ...told(c, p),
      };
    },
  };
};
module.exports = rounds;
// Seconds since this round (or step) began, not counting a pause. Use this rather than c.now, which jumps when somebody pauses.
module.exports.played = ({ g, now, speed }) => {
  if (g.phase !== 'play') return 0;
  return Math.max(0, Math.min(g.secs, g.secs - ((g.deadline - now) / 1000) * speed));
};
