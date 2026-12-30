const {
  enter,
  breathe,

  late,
  waiting,
  excused,
  allDone,
  betRound,
  shuffle,
  chips,
  who,
  award,
  scoreboard,
  valid,
  note,
  num,
} = require('./lib');
const say = require('./say'),
  setup = require('./setup'),
  { categories } = require('./pools'),
  { fromTopics } = require('./items'),
  cast = require('./cast');
const QS = require('./mindreader-questions'),
  CATS = categories(QS, x => x.q),
  before = setup('mindreader', {
    cats: {
      type: 'many',
      values: Object.fromEntries(CATS.map(({ cat, when }) => [cat, { label: say.category(cat), when }])),
      default: CATS.map(x => x.cat),
      least: 1,
    },
  });
exports.options = before.options;
exports.name = 'Mind Reader';
exports.min = 2;
exports.color = '#c2571a';
exports.blurb = say('How well do you know each other?');
exports.rules = [
  { text: say('Every question is about one of you'), pic: 'you' },
  { text: say('That person secretly picks their honest answer'), pic: 'secret' },
  { text: say('Everybody else: read their mind!'), pic: 'brain' },
];
exports.scoring = [
  { n: '+1000', what: say('guessing right. Less with fewer answers') },
  { n: '+500', what: say('it’s about you: for each right guess') },
];
exports.thumb = 'pick';
// What’s on somebody’s mind: see look.js
exports.look = {
  page: ['#6b2fa0', '#c2571a'],
  pattern: 'rays',
  round: 'chip',
  roundAt: 'left',
  clock: 'round',
  answers: 'clouds',
  phone: '#451d6b',
};
exports.shot = true;
// Everybody is the subject equally often, and never twice in a row.
exports.start = c => {
  const ids = c.players.filter(p => !excused(c, p)).map(p => p.id), // a small child can't read it, so it's never about them
    each = ids.length > 6 ? 1 : Math.ceil(8 / ids.length),
    o = [];
  for (let i = 0; i < each; i++) {
    const s = shuffle(ids);
    if (s.length > 1 && s[0] === o[o.length - 1]) s.push(s.shift());
    o.push(...s);
  }
  c.g.order = o;
  c.g.n = 0;
  before.open(c);
};
const subject = c => c.byId(c.g.about);
// Guessing blindly is right half the time with two answers and a quarter of it with four. So a right guess is worth 500, 750 or 1000, and
// on average a blind one earns the same whatever comes. Half of it goes to the one it's about.
const worth = g => 250 * g.opts.length;
// Who the next question is about, if there is one. People who left are skipped.
const skipped = (c, id) => c.byId(id).sit || excused(c, c.byId(id)); // or it's a small child, who can't read it
const next = c => c.g.order.slice(c.g.n).find(id => !skipped(c, id));
function round(c) {
  const g = c.g;
  if (g.n >= g.order.length) return c.finish();
  while (g.n < g.order.length && skipped(c, g.order[g.n])) g.order.splice(g.n, 1);
  if (g.n >= g.order.length) return c.finish(); // skip people who left
  g.about = g.order[g.n++];
  ask(c);
}
function ask(c) {
  const g = c.g,
    can = QS.filter(x => cast.works(c, x.q, x.opts, subject(c))),
    q = fromTopics(c, can, g.opt ? g.opt.cats : CATS.map(x => x.cat), x => x.q); // a game begun by older code has no opt
  g.cat = q.cat;
  g.item = q.q;
  g.q = q.q;
  const { asked, answers } = cast.draw(c, q.q, q.opts, subject(c));
  g.people = asked;
  g.opts = shuffle(answers); // {text, people}. Older code kept only the texts
  g.raw = true; // {P} is still in them
  g.votes = {};
  g.gain = {};
  enter(c, 'ask', 35);
}
exports.action = (c, p, a) => {
  const g = c.g;
  if (g.phase === 'setup') return before.action(c, p, a);
  if (g.phase === 'ask' && a.q === g.n && valid(g.opts, a.pick) && !(p.id in g.votes)) g.votes[p.id] = a.pick;
};
exports.tick = c => {
  const g = c.g;
  if (g.phase === 'setup') {
    before.tick(c);
  } else if (g.phase === 'intro' || g.phase === 'scores') {
    if (late(c)) round(c);
  } else if (g.phase === 'choose') {
    ask(c); // older code had the subject pick a category here
  } else if (g.phase === 'ask' && (late(c) || allDone(c, p => p.id in g.votes))) {
    g.truth = g.about in g.votes ? g.votes[g.about] : null;
    const add = (id, n) => award(c, g.gain, id, n);
    if (g.truth !== null)
      for (const p of c.players)
        if (p.id !== g.about && p.id in g.votes) note(c, 'know', p.id, g.about, g.votes[p.id] === g.truth);
    if (g.truth !== null)
      for (const p of c.players)
        if (p.id !== g.about && g.votes[p.id] === g.truth) {
          add(p.id, worth(g));
          add(g.about, worth(g) / 2);
        }
    breathe(c, 'reveal', 9, !next(c));
  } else if (g.phase === 'reveal' && late(c)) {
    if (g.n % 3 === 0 && next(c)) breathe(c, 'scores', 6);
    else round(c);
  }
};
const over = c => ['reveal', 'scores'].includes(c.g.phase);
// With two players there's a single guesser: they'd win, or nobody would score and they'd get their bet back.
exports.round = c => {
  const { n, phase, votes } = c.g;
  if (c.here.length < 3) return null;
  return betRound(n, next(c) ? Infinity : n, over(c), phase !== 'ask' || waiting(c, p => p.id in votes));
};
// The subject can't bet on their own question: their answer decides who's right.
exports.mayBet = (c, p) => p.id !== (over(c) ? next(c) : c.g.about);
// In a round begun by older code the name is filled in already, so it can't be found in the pool: it stays in English, whole.
const shown = (c, text, people) =>
  c.g.raw ? say.from('mindreader', c.g.item, text, { P: subject(c).name, ...cast.names(c, people) }) : text;
// An answer for a screen, with whose icon it has if it's somebody
function answer(c, o) {
  const { text, people } = typeof o === 'string' ? { text: o } : o;
  return {
    text: shown(c, text, people),
    ...(cast.isPerson(text) && { who: cast.first(c, people) || who(subject(c)) }),
  };
}
exports.showing = c => (['ask', 'reveal'].includes(c.g.phase) ? [c.g.item] : []);
exports.tv = c => {
  const g = c.g;
  if (g.phase === 'setup') {
    const n = g.opt.cats.length;
    return {
      kicker: exports.name,
      title: n < CATS.length ? say('{n} of {total} categories', { n, total: CATS.length }) : say('All categories'),
      note: setup.choosing(c),
    };
  }
  if (g.phase === 'scores') return scoreboard(c, exports.name);
  const rev = g.phase === 'reveal',
    s = subject(c),
    right = rev ? c.players.filter(p => p.id !== g.about && g.votes[p.id] === g.truth).length : 0,
    k = say('{n} of {total}', { n: g.n, total: g.order.length });
  if (g.phase === 'choose') return { kicker: k, title: say('Get ready…') };
  return {
    kicker: say.join('  ·  ', k, say.category(g.cat)),
    title: shown(c, g.q, g.people),
    reveal: rev,
    options: g.opts.map((t, i) => ({
      ...answer(c, t),
      ...(rev
        ? {
            truth: i === g.truth,
            by: i === g.truth ? say('{name}’s answer', { name: s.name }) : '',
            voters: c.players.filter(p => p.id !== g.about && g.votes[p.id] === i).map(who),
          }
        : {}),
    })),
    note: !rev
      ? say('What will {name} say?', { name: s.name })
      : g.truth === null
        ? say('{name} never answered, so no points!', { name: s.name })
        : right
          ? say.join(
              '  ·  ',
              say('Guessed right: +{n}', { n: num(worth(g)) }),
              say.join(': ', s.name, '+' + num((right * worth(g)) / 2))
            )
          : say('Nobody guessed it!'),
    chips: rev ? null : chips(c, c.players, p => p.id in g.votes),
  };
};
exports.phone = (c, p) => {
  if (c.g.phase === 'setup')
    return c.lead !== p
      ? { title: exports.name, note: say('The host is choosing the categories') }
      : {
          title: say('What should we ask about?'),
          picks: before.picks(c),
          buttons: [setup.go()],
        };
  const g = c.g,
    s = subject(c),
    me = p.id === g.about;
  if (g.phase === 'scores') return { title: say('More questions coming'), note: say('Look at the TV!') };
  if (g.phase === 'choose') return { title: say('Get ready…') };
  if (g.phase === 'reveal')
    return {
      title: g.gain[p.id]
        ? '+' + g.gain[p.id]
        : say(me ? 'Nobody knows you!' : g.truth === null ? 'No answer this time' : 'Nope!'),
      note: say('Look at the TV!'),
    };
  if (p.id in g.votes)
    return {
      title: say(me ? 'Our lips are sealed.' : 'Locked in!'),
      note: say(me ? 'Poker face! Let’s see who knows you.' : 'Waiting for everyone else…'),
    };
  return {
    title: shown(c, g.q, g.people),
    note: me ? say('⭐ This one’s about YOU. Be honest!') : say('Guess what {name} will pick', { name: s.name }),
    options: g.opts.map((t, i) => {
      const { text: label, ...more } = answer(c, t);
      return { label, ...more, pick: i, q: g.n };
    }),
  };
};
// A newcomer gets a question of their own at the end.
exports.join = (c, p) => {
  if (c.g.order && !excused(c, p)) c.g.order.push(p.id);
};
