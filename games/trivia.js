const {
  enter,
  breathe,
  late,
  waiting,
  waitFor,
  allDone,
  betRound,
  shuffle,
  chips,
  who,
  num,
  award,
  scoreboard,
  valid,
} = require('./lib');
const say = require('./say'),
  { fx, has, soon, until } = require('./shop'),
  { kept } = require('./points'),
  { topics, fromTopic } = require('./items');
const QS = require('./trivia-questions'),
  ROUNDS = 10,
  SECS = 20;
exports.name = 'Brain Freeze';
exports.min = 2;
exports.color = '#2f7fff';
exports.blurb = say('Fast trivia, loser picks the topic');
exports.rules = [
  { text: say('Whoever is last picks the category'), pic: 'last' },
  { text: say('Answer fast! Faster is worth more'), pic: 'fast' },
  { text: say('Ten questions, and the last one is worth the most'), pic: 'double' },
];
exports.scoring = [{ n: '+500–1000', what: say('a right answer') }];
exports.thumb = 'pick';
exports.shot = true;
exports.start = c => {
  c.g.n = 0;
};
const staked = g => g.n === ROUNDS && !!g.wager,
  mult = g => (g.n === ROUNDS && !g.wager ? 2 : 1),
  purse = (c, p) => Math.max(1000, kept(c, p)); // what's already spent can't be risked
function choose(c) {
  const g = c.g;
  if (g.n >= ROUNDS) return c.finish();
  g.n++;
  const on = waitFor(c, c.players.filter(c.isOn)), // not a small child: categories have to be read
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
const stake = (c, p, i) => Math.round((purse(c, p) * [0, 0.25, 0.5, 1][i]) / 10) * 10; // everyone can risk at least 1000, so last place still has a shot
exports.action = (c, p, a) => {
  const g = c.g;
  if (g.phase === 'choose' && p.id === g.picker && valid(g.cats, a.pick)) g.choice = a.pick;
  if (g.phase === 'wager' && a.q === 'wager' && [0, 1, 2, 3].includes(a.pick) && !(p.id in g.wager))
    g.wager[p.id] = stake(c, p, a.pick);
  if (until(c, 'ice', p.id)) return say('You’re frozen!');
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
    if (late(c) || allDone(c, p => p.id in g.wager)) {
      c.players.forEach(p => {
        if (!(p.id in g.wager)) g.wager[p.id] = 0;
      });
      ask(c);
    }
  } else if (g.phase === 'ask' && (late(c) || allDone(c, p => g.votes[p.id]))) {
    for (const p of c.players) {
      const v = g.votes[p.id];
      const bet = (g.wager || {})[p.id] || 0; // 0 for somebody who joined after the betting
      if (staked(g)) {
        const n = v && v.i === g.right ? bet : -Math.min(kept(c, p), bet);
        award(c, g.gain, p.id, n);
      } else if (v && v.i === g.right) award(c, g.gain, p.id, Math.round((500 + 500 * v.left) / 10) * 10 * mult(g));
    }
    breathe(c, 'reveal', 7, g.n >= ROUNDS);
  } else if (g.phase === 'reveal' && late(c)) {
    if (g.n % 3 === 0 && g.n < ROUNDS) breathe(c, 'scores', 6);
    else choose(c);
  } else if (g.phase === 'scores' && late(c)) choose(c);
};
// What a wager can take away, from when it's chosen until the answer.
exports.atRisk = (c, p) => (['wager', 'ask'].includes(c.g.phase) && staked(c.g) && c.g.wager[p.id]) || 0;
exports.round = c => {
  const { n, phase, votes } = c.g;
  return betRound(n, ROUNDS, ['reveal', 'scores'].includes(phase), phase !== 'ask' || waiting(c, p => votes[p.id]));
};
// Not on yourself once you've answered: being first with the right answer is all but a sure win.
exports.mayBet = (c, p, who) => !(who === p && c.g.phase === 'ask' && c.g.votes[p.id]);
const shown = (g, text) => say.from('trivia', g.item, text);
exports.showing = c => (['ask', 'reveal'].includes(c.g.phase) ? [c.g.item] : []);
exports.tv = c => {
  const g = c.g,
    k =
      g.n === ROUNDS
        ? c.settings.wagers
          ? g.phase === 'wager'
            ? say('Last question: place your wagers!')
            : say('Last question!')
          : say('Last question: DOUBLE points!')
        : say('Question {n} of {total}', { n: g.n, total: ROUNDS });
  if (g.phase === 'scores') return scoreboard(c, exports.name);
  if (g.phase === 'choose')
    return {
      kicker: k,
      title: say('{name} picks the category', { name: c.byId(g.picker).name }),
      lines: g.cats.map(say.category),
    };
  if (g.phase === 'wager')
    return {
      kicker: k,
      title: say('The category is {category}', { category: say.category(g.cat) }),
      note: say('How much will you risk?'),
      chips: chips(c, c.players, p => p.id in g.wager),
    };
  const rev = g.phase === 'reveal';
  return {
    kicker: say.join('  ·  ', k, say.category(g.cat)),
    title: shown(g, g.q),
    reveal: rev,
    options: g.opts.map((t, i) => ({
      text: shown(g, t),
      ...(rev
        ? { truth: i === g.right, voters: c.players.filter(p => g.votes[p.id] && g.votes[p.id].i === i).map(who) }
        : {}),
    })),
    chips: rev ? null : chips(c, c.players, p => g.votes[p.id]),
  };
};
exports.phone = (c, p) => {
  const g = c.g,
    answer = () => say('Answer: {answer}', { answer: shown(g, g.opts[g.right]) });
  if (g.phase === 'scores') return { title: say('More questions coming'), note: say('Look at the TV!') };
  if (g.phase === 'choose')
    return p.id === g.picker
      ? { title: say('You pick the category!'), options: g.cats.map((x, i) => ({ label: say.category(x), pick: i })) }
      : { title: say('Get ready…'), note: say('{name} is picking the category', { name: c.byId(g.picker).name }) };
  if (g.phase === 'wager')
    return p.id in g.wager
      ? { title: say('Risking {points}', { points: num(g.wager[p.id]) }), note: say('Good luck!') }
      : {
          title: say('Last question: {category}', { category: say.category(g.cat) }),
          note: say('Get it right to win your wager. Get it wrong and you lose it.'),
          options: [0, 1, 2, 3].map(i => ({
            label: !i
              ? say('Nothing, I’m good')
              : i === 3
                ? say('{points}  (everything!)', { points: num(stake(c, p, i)) })
                : num(stake(c, p, i)),
            pick: i,
            q: 'wager',
          })),
        };
  if (g.phase === 'reveal' && staked(g))
    return {
      title:
        g.gain[p.id] > 0
          ? say('Yes! +{points}', { points: num(g.gain[p.id]) })
          : g.gain[p.id] < 0
            ? say('Ouch. {points}', { points: num(g.gain[p.id]) })
            : g.votes[p.id] && g.votes[p.id].i === g.right
              ? say('Right! Should’ve wagered…')
              : say('Nope, but it cost you nothing'),
      note: answer(),
    };
  if (until(c, 'ice', p.id) && g.phase === 'ask') return { title: say('❄️ You’re frozen!'), note: say('Thawing out…') };
  if (g.phase === 'reveal')
    return {
      title: g.gain[p.id]
        ? say('Correct! +{points}', { points: g.gain[p.id] })
        : say(g.votes[p.id] ? 'Nope!' : 'Too slow!'),
      note: answer(),
    };
  const half = has(c, 'half', p.id);
  return g.votes[p.id]
    ? { title: say('Locked in!'), note: say('Waiting for everyone else…') }
    : {
        title: shown(g, g.q),
        options: g.opts.map((x, i) => ({
          label: shown(g, x),
          pick: i,
          q: g.n,
          mine: !!(half && half.n === g.n && half.bad.includes(i)),
        })),
      };
};

// ---- the shop
exports.sells = [
  {
    id: 'half',
    icon: '✂️',
    label: say('50/50'),
    did: names => say('{name} used a 50/50!', names),
    ok: (c, t) => c.g.phase === 'ask' && !c.g.votes[t.id],
    use: (c, t) => {
      const g = c.g,
        bad = g.opts
          .map((_, i) => i)
          .filter(i => i !== g.right)
          .sort(() => Math.random() - 0.5)
          .slice(0, 2);
      fx(g, 'half')[t.id] = { n: g.n, bad };
    },
  },
  {
    id: 'ice',
    bad: true,
    icon: '❄️',
    label: say('Freeze their buttons'),
    did: names => say('{name} froze {who}!', names),
    to: say('You’re frozen!'),
    ok: (c, t) => c.g.phase === 'ask' && !c.g.votes[t.id],
    use: (c, t) => {
      fx(c.g, 'ice')[t.id] = soon(c);
    },
  },
];
