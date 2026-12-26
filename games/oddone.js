const { enter, late, text, pick, chips, who, rows } = require('./lib');
const PAIRS = require('./oddone-questions'),
  ROUNDS = 6,
  MAX = 40,
  GRACE = 2500;
exports.name = 'Odd One Out';
exports.min = 3;
exports.color = '#5a6acf';
exports.blurb = 'One of you got a different question';
exports.rules = [
  'Everyone secretly answers the same question… except one person.',
  'The odd one out gets a slightly different question, and isn’t told!',
  'See the answers on the TV, argue about it, then vote on your phone.',
  'Catch them for 500. The odd one scores 500 for everyone they fool.',
];
exports.start = c => {
  c.g.n = 0;
  c.g.past = [];
};
function round(c) {
  const g = c.g;
  if (g.n >= ROUNDS) return c.finish();
  g.n++;
  const pair = pick(c, 'oddone', PAIRS, x => x[0]),
    flip = Math.random() < 0.5 ? 1 : 0;
  g.real = pair[flip];
  g.fake = pair[1 - flip];
  // Random, but never the same person three times running.
  const [a, b] = g.past.slice(-2),
    pool = (c.here.length > 1 ? c.here : c.players).filter(p => !(a === b && p.id === a));
  g.odd = pool[Math.floor(Math.random() * pool.length)].id;
  g.past.push(g.odd);
  g.ans = {};
  g.votes = {};
  g.gain = {};
  enter(c, 'write', 50);
}
exports.action = (c, p, a) => {
  const g = c.g;
  if (g.phase === 'write' && a.key === 'odd' + g.n + p.id && !g.ans[p.id]) {
    const t = text(a.text, MAX);
    if (!t) return 'Write something first';
    g.ans[p.id] = t;
  }
  if (g.phase === 'vote') {
    const x = c.players[a.pick];
    if (a.q === g.n && x && x !== p && !g.votes[p.id]) g.votes[p.id] = x.id;
  }
};
exports.tick = c => {
  const g = c.g;
  if (g.phase === 'intro' || g.phase === 'scores') {
    if (late(c)) round(c);
  } else if (g.phase === 'write') {
    if (c.here.every(p => g.ans[p.id]) || c.now >= g.deadline + (g.deadline ? GRACE / c.speed : 0))
      enter(c, 'vote', 75);
  } else if (g.phase === 'vote' && (late(c) || c.here.every(p => g.votes[p.id]))) {
    const add = (id, n) => {
      g.gain[id] = (g.gain[id] || 0) + n;
      c.byId(id).score += n;
    };
    for (const p of c.players) if (p.id !== g.odd) add(g.votes[p.id] === g.odd ? p.id : g.odd, 500);
    enter(c, 'reveal', 12);
  } else if (g.phase === 'reveal' && late(c)) {
    if (g.n < ROUNDS) enter(c, 'scores', 6);
    else c.finish();
  }
};
exports.tv = c => {
  const g = c.g,
    k = 'Round ' + g.n + ' of ' + ROUNDS;
  if (g.phase === 'scores') return { kicker: 'Odd One Out', title: 'Scores so far', rows: rows(c) };
  if (g.phase === 'write')
    return {
      kicker: k,
      title: 'Answer the question on your phone',
      note: 'Don’t read it out loud. Somebody’s is different!',
      chips: chips(c, c.players, p => g.ans[p.id]),
    };
  const rev = g.phase === 'reveal';
  return {
    kicker: rev ? k : k + '  ·  Who got a different question?',
    title: g.real,
    reveal: rev,
    options: c.players.map(p => ({
      text: g.ans[p.id] || '(no answer)',
      by: rev && p.id === g.odd ? p.name + ' was asked: ' + g.fake : p.name,
      ...(rev
        ? {
            truth: p.id === g.odd,
            voters: Object.keys(g.votes)
              .filter(v => g.votes[v] === p.id)
              .map(v => who(c.byId(v))),
          }
        : {}),
    })),
    chips: rev ? null : chips(c, c.players, p => g.votes[p.id]),
  };
};
exports.phone = (c, p) => {
  const g = c.g;
  if (g.phase === 'scores') return { title: 'Next question coming up', note: 'Look at the TV!' };
  if (g.phase === 'write')
    return g.ans[p.id]
      ? { title: 'Got it!', note: 'Waiting for everyone else…' }
      : {
          title: g.odd === p.id ? g.fake : g.real,
          input: { key: 'odd' + g.n + p.id, max: MAX, placeholder: 'Your answer' },
        };
  if (g.phase === 'reveal')
    return { title: g.gain[p.id] ? '+' + g.gain[p.id] : 'No points this time', note: 'Look at the TV!' };
  if (g.votes[p.id]) return { title: 'Vote is in!', note: 'Keep arguing.' };
  // Same layout for everyone, so a glance at a phone gives nothing away.
  return {
    title: 'Who’s the odd one out?',
    note: 'You were asked: ' + (g.odd === p.id ? g.fake : g.real) + ' Compare that with the TV!',
    options: c.players.map((x, i) => ({ label: x.name, pick: i, q: g.n, mine: x === p })),
  };
};
