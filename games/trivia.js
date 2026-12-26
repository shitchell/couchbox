const { enter, late, shuffle, chips, who, num, award, scoreboard, valid } = require('./lib');
const { until, has } = require('./shop'),
  { topics, fromTopic } = require('./items');
const QS = require('./trivia-questions'),
  ROUNDS = 10,
  SECS = 20;
exports.name = 'Brain Freeze';
exports.min = 2;
exports.color = '#2f7fff';
exports.blurb = 'Fast trivia, loser picks the topic';
exports.rules = [
  'Whoever is in last place picks the category.',
  'Answer on your phone. Faster answers score more!',
  'Right answers are worth 500 to 1000 points.',
  'Ten questions, and the last one is worth the most.',
];
exports.start = c => {
  c.g.n = 0;
};
const staked = g => g.n === ROUNDS && !!g.wager,
  mult = g => (g.n === ROUNDS && !g.wager ? 2 : 1),
  purse = p => Math.max(1000, p.score);
function choose(c) {
  const g = c.g;
  if (g.n >= ROUNDS) return c.finish();
  g.n++;
  const on = c.players.filter(c.isOn),
    low = Math.min(...(on.length ? on : c.players).map(p => p.score));
  g.picker = shuffle((on.length ? on : c.players).filter(p => p.score === low))[0].id;
  g.cats = topics(c, QS, x => x.q);
  g.choice = null;
  enter(c, 'choose', 12);
}
function chosen(c) {
  const g = c.g;
  g.cat = g.cats[g.choice == null ? 0 : g.choice];
  if (g.n === ROUNDS && c.settings.wagers) {
    g.wager = {};
    enter(c, 'wager', 20);
  } else ask(c);
}
function ask(c) {
  const g = c.g,
    q = fromTopic(c, QS, g.cat, x => x.q);
  g.cat = q.cat;
  g.q = g.item = q.q;
  g.opts = shuffle([q.a, ...q.wrong]);
  g.right = g.opts.indexOf(q.a);
  g.votes = {};
  g.gain = {};
  enter(c, 'ask', SECS);
}
const stake = (p, i) => Math.round((purse(p) * [0, 0.25, 0.5, 1][i]) / 10) * 10; // everyone can risk at least 1000, so last place still has a shot
exports.action = (c, p, a) => {
  const g = c.g;
  if (g.phase === 'choose' && p.id === g.picker && valid(g.cats, a.pick)) g.choice = a.pick;
  if (g.phase === 'wager' && a.q === 'wager' && [0, 1, 2, 3].includes(a.pick) && !(p.id in g.wager))
    g.wager[p.id] = stake(p, a.pick);
  if (until(c, 'ice', p.id)) return 'You’re frozen!';
  if (g.phase === 'ask' && a.q === g.n && valid(g.opts, a.pick) && !g.votes[p.id])
    g.votes[p.id] = { i: a.pick, left: Math.max(0, Math.min(1, ((g.deadline - c.now) * c.speed) / 1000 / SECS)) };
};
exports.tick = c => {
  const g = c.g;
  if (g.phase === 'intro') {
    if (late(c)) choose(c);
  } else if (g.phase === 'choose') {
    if (g.choice != null || late(c)) chosen(c);
  } else if (g.phase === 'wager') {
    if (late(c) || c.here.every(p => p.id in g.wager)) {
      c.players.forEach(p => {
        if (!(p.id in g.wager)) g.wager[p.id] = 0;
      });
      ask(c);
    }
  } else if (g.phase === 'ask' && (late(c) || c.here.every(p => g.votes[p.id]))) {
    for (const p of c.players) {
      const v = g.votes[p.id];
      const bet = (g.wager || {})[p.id] || 0; // 0 for somebody who joined after the betting
      if (staked(g)) {
        const n = v && v.i === g.right ? bet : -Math.min(p.score, bet);
        award(c, g.gain, p.id, n);
      } else if (v && v.i === g.right) award(c, g.gain, p.id, Math.round((500 + 500 * v.left) / 10) * 10 * mult(g));
    }
    enter(c, 'reveal', 7);
  } else if (g.phase === 'reveal' && late(c)) {
    if (g.n % 3 === 0 && g.n < ROUNDS) enter(c, 'scores', 6);
    else choose(c);
  } else if (g.phase === 'scores' && late(c)) choose(c);
};
exports.showing = c => (['ask', 'reveal'].includes(c.g.phase) ? [c.g.item] : []);
exports.tv = c => {
  const g = c.g,
    k =
      g.n === ROUNDS
        ? c.settings.wagers
          ? 'Last question: place your wagers!'
          : 'Last question: DOUBLE points!'
        : 'Question ' + g.n + ' of ' + ROUNDS;
  if (g.phase === 'scores') return scoreboard(c, exports.name);
  if (g.phase === 'choose') return { kicker: k, title: c.byId(g.picker).name + ' picks the category', lines: g.cats };
  if (g.phase === 'wager')
    return {
      kicker: k,
      title: 'The category is ' + g.cat,
      note: 'How much will you risk?',
      chips: chips(c, c.players, p => p.id in g.wager),
    };
  const rev = g.phase === 'reveal';
  return {
    kicker: k + '  ·  ' + g.cat,
    title: g.q,
    reveal: rev,
    options: g.opts.map((t, i) => ({
      text: t,
      ...(rev
        ? { truth: i === g.right, voters: c.players.filter(p => g.votes[p.id] && g.votes[p.id].i === i).map(who) }
        : {}),
    })),
    chips: rev ? null : chips(c, c.players, p => g.votes[p.id]),
  };
};
exports.phone = (c, p) => {
  const g = c.g;
  if (g.phase === 'scores') return { title: 'More questions coming', note: 'Look at the TV!' };
  if (g.phase === 'choose')
    return p.id === g.picker
      ? { title: 'You pick the category!', options: g.cats.map((x, i) => ({ label: x, pick: i })) }
      : { title: 'Get ready…', note: c.byId(g.picker).name + ' is picking the category' };
  if (g.phase === 'wager')
    return p.id in g.wager
      ? { title: 'Risking ' + num(g.wager[p.id]), note: 'Good luck!' }
      : {
          title: 'Last question: ' + g.cat,
          note: 'Get it right to win your wager. Get it wrong and you lose it.',
          options: [0, 1, 2, 3].map(i => ({
            label: i ? num(stake(p, i)) + (i === 3 ? '  (everything!)' : '') : 'Nothing, I’m good',
            pick: i,
            q: 'wager',
          })),
        };
  if (g.phase === 'reveal' && staked(g))
    return {
      title:
        g.gain[p.id] > 0
          ? 'Yes! +' + num(g.gain[p.id])
          : g.gain[p.id] < 0
            ? 'Ouch. ' + num(g.gain[p.id])
            : g.votes[p.id] && g.votes[p.id].i === g.right
              ? 'Right! Should’ve wagered…'
              : 'Nope, but it cost you nothing',
      note: 'Answer: ' + g.opts[g.right],
    };
  if (until(c, 'ice', p.id) && g.phase === 'ask') return { title: '❄️ You’re frozen!', note: 'Thawing out…' };
  if (g.phase === 'reveal')
    return {
      title: g.gain[p.id] ? 'Correct! +' + g.gain[p.id] : g.votes[p.id] ? 'Nope!' : 'Too slow!',
      note: 'Answer: ' + g.opts[g.right],
    };
  const half = has(c, 'half', p.id);
  return g.votes[p.id]
    ? { title: 'Locked in!', note: 'Waiting for everyone else…' }
    : {
        title: g.q,
        options: g.opts.map((x, i) => ({
          label: x,
          pick: i,
          q: g.n,
          mine: !!(half && half.n === g.n && half.bad.includes(i)),
        })),
      };
};
