const { enter, late, shuffle, chips, who, award, scoreboard, valid, note } = require('./lib');
const say = require('./say'),
  { topics, fromTopic } = require('./items');
const QS = require('./mindreader-questions');
exports.name = 'Mind Reader';
exports.min = 2;
exports.color = '#c2571a';
exports.blurb = say('How well do you know each other?');
exports.rules = [
  say('Every question is about one of you. That person picks the topic…'),
  say('…then secretly picks their honest answer.'),
  say('Everyone else guesses what they picked, for 1000 points.'),
  say('The person it’s about gets 500 for every right guess. So no lying!'),
];
// Everybody is the subject equally often, and never twice in a row.
exports.start = c => {
  const ids = c.players.map(p => p.id),
    each = ids.length > 6 ? 1 : Math.ceil(8 / ids.length),
    o = [];
  for (let i = 0; i < each; i++) {
    const s = shuffle(ids);
    if (s.length > 1 && s[0] === o[o.length - 1]) s.push(s.shift());
    o.push(...s);
  }
  c.g.order = o;
  c.g.n = 0;
};
const subject = c => c.byId(c.g.about);
function round(c) {
  const g = c.g;
  if (g.n >= g.order.length) return c.finish();
  while (g.n < g.order.length && c.byId(g.order[g.n]).sit) g.order.splice(g.n, 1);
  if (g.n >= g.order.length) return c.finish(); // skip people who left
  g.about = g.order[g.n++];
  g.cats = topics(c, QS, x => x.q);
  g.choice = null;
  enter(c, 'choose', 12);
}
function ask(c) {
  const g = c.g,
    q = fromTopic(c, QS, g.cats[g.choice == null ? 0 : g.choice], x => x.q);
  g.cat = q.cat;
  g.item = q.q;
  g.q = q.q;
  g.opts = shuffle(q.opts);
  g.raw = true; // {P} is still in them
  g.votes = {};
  g.gain = {};
  enter(c, 'ask', 35);
}
exports.action = (c, p, a) => {
  const g = c.g;
  if (g.phase === 'choose' && p.id === g.about && a.q === g.n && valid(g.cats, a.pick)) g.choice = a.pick;
  if (g.phase === 'ask' && a.q === g.n && valid(g.opts, a.pick) && !(p.id in g.votes)) g.votes[p.id] = a.pick;
};
exports.tick = c => {
  const g = c.g;
  if (g.phase === 'intro' || g.phase === 'scores') {
    if (late(c)) round(c);
  } else if (g.phase === 'choose') {
    if (g.choice !== null || late(c) || !c.isOn(subject(c))) ask(c);
  } else if (g.phase === 'ask' && (late(c) || c.here.every(p => p.id in g.votes))) {
    g.truth = g.about in g.votes ? g.votes[g.about] : null;
    const add = (id, n) => award(c, g.gain, id, n);
    if (g.truth !== null)
      for (const p of c.players)
        if (p.id !== g.about && p.id in g.votes) note(c, 'know', p.id, g.about, g.votes[p.id] === g.truth);
    if (g.truth !== null)
      for (const p of c.players)
        if (p.id !== g.about && g.votes[p.id] === g.truth) {
          add(p.id, 1000);
          add(g.about, 500);
        }
    enter(c, 'reveal', 9);
  } else if (g.phase === 'reveal' && late(c)) {
    if (g.n % 3 === 0 && g.n < g.order.length) enter(c, 'scores', 6);
    else round(c);
  }
};
// In a round begun by older code the name is filled in already, so it can't be found in the pool: it stays in English, whole.
const shown = (c, text) => (c.g.raw ? say.from('mindreader', c.g.item, text, { P: subject(c).name }) : text);
exports.showing = c => (['ask', 'reveal'].includes(c.g.phase) ? [c.g.item] : []);
exports.tv = c => {
  const g = c.g;
  if (g.phase === 'scores') return scoreboard(c, exports.name);
  const rev = g.phase === 'reveal',
    s = subject(c),
    k = say('{n} of {total}', { n: g.n, total: g.order.length });
  if (g.phase === 'choose')
    return {
      kicker: say.join('  ·  ', k, say('All about {name}', { name: s.name })),
      title: say('{name} is picking a topic', { name: s.name }),
      lines: g.cats.map(say.category),
    };
  return {
    kicker: say.join('  ·  ', k, say.category(g.cat)),
    title: shown(c, g.q),
    reveal: rev,
    options: g.opts.map((t, i) => ({
      text: shown(c, t),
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
        : '',
    chips: rev ? null : chips(c, c.players, p => p.id in g.votes),
  };
};
exports.phone = (c, p) => {
  const g = c.g,
    s = subject(c),
    me = p.id === g.about;
  if (g.phase === 'scores') return { title: say('More questions coming'), note: say('Look at the TV!') };
  if (g.phase === 'choose')
    return me
      ? {
          title: say('This one’s about you!'),
          note: say('Pick a topic'),
          options: g.cats.map((x, i) => ({ label: say.category(x), pick: i, q: g.n })),
        }
      : { title: say('Get ready…'), note: say('{name} is picking a topic', { name: s.name }) };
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
    title: shown(c, g.q),
    note: me ? say('⭐ This one’s about YOU. Be honest!') : say('Guess what {name} will pick', { name: s.name }),
    options: g.opts.map((t, i) => ({ label: shown(c, t), pick: i, q: g.n })),
  };
};
// A newcomer gets a question of their own at the end.
exports.join = (c, p) => {
  if (c.g.order) c.g.order.push(p.id);
};
