const {
    enter,
    breathe,
    late,
    waiting,
    waitFor,
    allDone,
    betRound,
    text,
    chips,
    pastGrace,
    award,
    scoreboard,
    votersFor,
    valid,
    note,
    num,
    excused,
  } = require('./lib'),
  { pick } = require('./items'),
  { tvLang } = require('./people'),
  say = require('./say');
const PAIRS = require('./oddone-questions'),
  ROUNDS = 6,
  MAX = 40;
exports.name = 'Odd One Out';
exports.min = 3;
exports.color = '#5a6acf';
exports.blurb = say('One of you got a different question');
exports.rules = [
  { text: say('Everybody gets the same question… except one of you'), pic: 'odd' },
  { text: say('And the odd one out isn’t told!'), pic: 'puzzled' },
  { text: say('Look at all the answers, argue, and vote'), pic: 'vote' },
];
exports.scoring = [
  { n: '+500', what: say('catching the odd one') },
  { n: '+500', what: say('the odd one: for each one fooled') },
];
exports.thumb = 'type';
exports.shot = true;
exports.start = c => {
  c.g.n = 0;
  c.g.past = [];
};
function round(c) {
  const g = c.g;
  if (g.n >= ROUNDS) return c.finish();
  g.n++;
  const pair = pick(c, PAIRS, x => x[0]),
    flip = Math.random() < 0.5 ? 1 : 0;
  g.item = pair[0]; // stands for both of them
  g.real = pair[flip];
  g.fake = pair[1 - flip];
  // Random, but never the same person three times running, nor a small child who can't read the question.
  const [a, b] = g.past.slice(-2),
    pool = [waitFor(c), c.here, c.players]
      .find((l, i) => l.length > 1 || i === 2)
      .filter(p => !(a === b && p.id === a));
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
    if (!t) return say('Write something first');
    g.ans[p.id] = t;
  }
  if (g.phase === 'vote') {
    const x = valid(c.players, a.pick) ? c.players[a.pick] : null;
    if (a.q === g.n && x && x !== p && !g.votes[p.id]) g.votes[p.id] = x.id;
  }
};
exports.tick = c => {
  const g = c.g;
  if (g.phase === 'intro' || g.phase === 'scores') {
    if (late(c)) round(c);
  } else if (g.phase === 'write') {
    if (allDone(c, p => g.ans[p.id]) || pastGrace(c)) enter(c, 'vote', 75);
  } else if (g.phase === 'vote' && (late(c) || allDone(c, p => g.votes[p.id]))) {
    const add = (id, n) => award(c, g.gain, id, n);
    for (const p of c.players) {
      if (p.id === g.odd || !g.votes[p.id]) continue;
      const caught = g.votes[p.id] === g.odd;
      note(c, 'odd', p.id, g.odd, caught);
      add(caught ? p.id : g.odd, 500);
    }
    breathe(c, 'reveal', 12, g.n >= ROUNDS);
  } else if (g.phase === 'reveal' && late(c)) {
    if (g.n < ROUNDS) breathe(c, 'scores', 6);
    else c.finish();
  }
};
// Closed as soon as the answers go up: that's when the odd one out can work out who they are.
exports.round = c =>
  betRound(
    c.g.n,
    ROUNDS,
    ['reveal', 'scores'].includes(c.g.phase),
    c.g.phase === 'write' && waiting(c, p => c.g.ans[p.id])
  );
const shown = (g, text) => say.from('oddone', g.item, text);
exports.showing = c => (['write', 'vote', 'reveal'].includes(c.g.phase) ? [c.g.item] : []);
// Not a small child who couldn't answer: they're never the odd one, so a vote for them would be wasted.
const suspects = c => c.players.filter(p => c.g.ans[p.id] || p.id === c.g.odd || !excused(c, p));
exports.tv = c => {
  const g = c.g,
    k = say('Round {n} of {total}', { n: g.n, total: ROUNDS });
  if (g.phase === 'scores') return scoreboard(c, exports.name);
  if (g.phase === 'write')
    return {
      kicker: k,
      title: say('Answer the question on your phone'),
      note: say('Don’t read it out loud. Somebody’s is different!'),
      chips: chips(c, c.players, p => g.ans[p.id] || excused(c, p)),
    };
  const rev = g.phase === 'reveal',
    { name } = c.byId(g.odd),
    found = votersFor(c, g.votes, g.odd).length,
    fooled = Object.keys(g.votes).filter(id => id !== g.odd).length - found;
  return {
    kicker: rev ? k : say.join('  ·  ', k, say('Who got a different question?')),
    title: shown(g, g.real),
    reveal: rev,
    options: suspects(c).map(p => ({
      text: g.ans[p.id] || say('(no answer)'),
      by:
        rev && p.id === g.odd
          ? say('{name} was asked: {question}', { name: p.name, question: shown(g, g.fake) })
          : p.name,
      ...(rev
        ? {
            truth: p.id === g.odd,
            voters: votersFor(c, g.votes, p.id),
          }
        : {}),
    })),
    note: rev
      ? say.join(
          '  ·  ',
          found ? say('Found the odd one: +500') : '',
          fooled ? say('{name} fooled {n}: +{points}', { name, n: fooled, points: num(fooled * 500) }) : ''
        )
      : null,
    chips: rev ? null : chips(c, c.players, p => g.votes[p.id]),
  };
};
exports.phone = (c, p) => {
  const g = c.g,
    mine = shown(g, g.odd === p.id ? g.fake : g.real);
  if (g.phase === 'scores') return { title: say('Next question coming up'), note: say('Look at the TV!') };
  if (g.phase === 'write')
    return g.ans[p.id]
      ? { title: say('Got it!'), note: say('Waiting for everyone else…') }
      : {
          title: mine,
          input: { key: 'odd' + g.n + p.id, max: MAX, placeholder: say('Your answer') },
        };
  if (g.phase === 'reveal')
    return {
      title: g.gain[p.id] ? '+' + g.gain[p.id] : say('No points this time'),
      note: p.id === g.odd ? say('You were the odd one out!') : say('Look at the TV!'),
    };
  if (g.votes[p.id]) return { title: say('Vote is in!'), note: say('Keep arguing.') };
  // Same layout for everyone, so a glance at a phone gives nothing away. The question is in the TV's language, or it couldn't be
  // compared. Bots see the TV in English.
  return {
    title: say('Who’s the odd one out?'),
    note: say('You were asked: {question} Compare that with the TV!', {
      question: say.in(p.bot ? 'en' : tvLang(c), mine),
    }),
    options: c.players
      .map((x, i) => ({ label: x.name, pick: i, q: g.n, mine: x === p }))
      .filter(o => suspects(c).includes(c.players[o.pick])),
  };
};
