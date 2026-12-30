// Leap Frog: everybody watches the TV and presses when the frog is there. From the third round on something else may come first, to trick
// them. Pressing too early only costs a moment. Each phone measures by itself how long it took, so a slow connection is no disadvantage.
const { rounds, say, allDone, any, award, played, reaction, who } = require('./kit');
// feel: tweak these live
const POINTS = [500, 300, 200, 100],
  REST = 50, // for whoever comes after those
  WAIT = [2, 6], // seconds until the frog, at least and at most
  ANSWER = 5, // seconds for everybody to press
  LOCKED = 1.5, // after a press that was too early
  TRICKS = 3, // the first round that has them
  LONG = 1.3; // seconds that one is on the screen
const OTHERS = [
  { picture: 'duck', color: '#1b6fa8' },
  { picture: 'cactus', color: '#c79f55' },
  { picture: 'monster', color: '#b45309' },
  { picture: 'fish', color: '#0f5f8f' },
];
const locked = (c, p) => c.g.locked[p.id] > played(c),
  // Different each time the button changes: that's from when the phone counts.
  key = (c, p) => [c.g.n, c.g.since ? 'go' : 'wait', c.g.locked[p.id] || 0].join(' '),
  best = ({ g }) => Object.keys(g.ms).sort((a, b) => g.ms[a] - g.ms[b]);
module.exports = {
  ...rounds({
    total: 5,
    ready: 0,
    secs: WAIT[1] + ANSWER,
    secret: true,
    begin(c) {
      const at = WAIT[0] + Math.random() * (WAIT[1] - WAIT[0]);
      Object.assign(c.g, {
        ms: {}, // who pressed, and how long that took
        locked: {}, // until when, in seconds of this round
        at,
        since: 0,
        // It's gone well before the frog comes.
        trick: c.g.n >= TRICKS && at > 3.2 && Math.random() < 0.8 ? { ...any(OTHERS), at: at - 1.9 } : null,
      });
      return at + ANSWER;
    },
    // Everybody's screen changes right after this.
    during(c) {
      const t = played(c);
      if (!c.g.since && t >= c.g.at) c.g.since = c.now;
      c.g.tricking = !!c.g.trick && t >= c.g.trick.at && t < c.g.trick.at + LONG;
    },
    over: c => allDone(c, p => p.id in c.g.ms, { grace: 2 }),
    end: c => best(c).forEach((id, i) => award(c, c.g.gain, id, POINTS[i] || REST)),
    title(c) {
      const [id] = best(c);
      return id
        ? say('{name} was fastest: {secs} seconds!', { name: c.byId(id).name, secs: (c.g.ms[id] / 1000).toFixed(2) })
        : say('The frog got away!');
    },
    tv({ g }) {
      if (g.since) return { big: { picture: 'frog', color: '#c2257a', sound: 'boing' } };
      if (g.tricking) return { big: { picture: g.trick.picture, color: g.trick.color, sound: 'pop' } };
      return { title: say('Wait for the frog…'), big: { picture: 'flower' } };
    },
    phone(c, p) {
      if (p.id in c.g.ms)
        return { title: say('Got it!'), note: say('{secs} seconds', { secs: (c.g.ms[p.id] / 1000).toFixed(2) }) };
      if (locked(c, p)) return { title: say('Too early!'), note: say('That wasn’t the frog. Wait…') };
      return { tap: { ...who(p), ...(c.g.since ? {} : { color: '#5a5480' }), picture: 'frog', key: key(c, p) } };
    },
  }),
  action() {},
  input(c, p, m) {
    const { g } = c;
    // Only what was pressed on the button as it is now: what's on its way when the frog comes was too early.
    if (!m.tap || g.phase !== 'play' || p.id in g.ms || locked(c, p)) return;
    if (m.k === key(c, p) && g.since) {
      const since = Math.max(0, (g.locked[p.id] || 0) - g.at) * 1000; // they could only press again after this
      g.ms[p.id] = Math.round(since + reaction(c, p, m, g.since + since / c.speed));
    } else if (/ wait /.test(m.k) && m.k.startsWith(g.n + ' '))
      g.locked[p.id] = Math.round((played(c) + LOCKED) * 10) / 10;
  },
  name: 'Leap Frog',
  min: 1,
  color: '#15803d',
  icon: '<circle cx="14" cy="13" r="6"/><circle cx="34" cy="13" r="6"/><path d="M8 18c-8 14 4 23 16 23s24-9 16-23M15 30c5 4 13 4 18 0"/>',
  blurb: say('Tap as soon as you see the frog'),
  legend: [
    { picture: 'frog', color: '#c2257a', word: say('Tap!') },
    { picture: 'duck', word: say('Wait…') },
  ],
  thumb: 'tap',
  shot: true,
  rules: [
    { text: say('Watch the TV. When the frog is there, tap!'), pic: 'frog' },
    { text: say('The fastest gets 500. Too early costs you a moment.'), pic: 'duck' },
  ],
};
