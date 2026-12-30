const {
  enter,
  breathe,
  late,
  waiting,
  waitFor,
  allDone,
  shuffle,
  norm,
  text,
  chips,
  award,
  scoreboard,
  votersFor,
  pastGrace,
  valid,
  note,
  betRound,
} = require('./lib');
const { pick } = require('./items'),
  cast = require('./cast'),
  say = require('./say');
const PROMPTS = require('./comeback-prompts'),
  MAX = 80,
  DULL = say('(stunned silence)');
exports.name = 'Comeback';
exports.min = 3;
exports.color = '#e6194b';
exports.blurb = say('Funniest answer wins the vote');
exports.rules = [
  { text: say('Finish two silly prompts'), pic: 'write' },
  { text: say('Somebody else secretly gets the same ones'), pic: 'versus' },
  { text: say('Everybody else votes for the funnier answer'), pic: 'vote' },
  { text: say('Round 2 counts double, then one prompt for everybody!'), pic: 'double' },
];
exports.thumb = 'type';
exports.shot = true;
// A match is a prompt answered by ids: two players in a duel, everybody in round 3.
function setup(c) {
  const g = c.g,
    // Small children only vote, if there are enough others to write.
    o = shuffle([waitFor(c), c.here, c.players].find((l, i) => l.length > 2 || i === 2).map(p => p.id));
  const mk = ids => {
    const others = c.players.filter(p => !ids.includes(p.id)),
      [about = null] = shuffle(others), // who {P} is
      who = about ? about.name : 'Santa',
      item = pick(
        c,
        PROMPTS.filter(x => cast.works(c, x, [], about))
      ),
      people = cast.draw(c, item, [], about).asked;
    return {
      ids,
      ans: {},
      votes: {},
      item,
      who,
      people,
      prompt: item.replace('{P}', () => who), // in English, for the key
    };
  };
  g.matches = g.round < 3 ? o.map((id, i) => mk([id, o[(i + 1) % o.length]])) : [mk(o)];
  g.i = -1;
  enter(c, 'write', g.round < 3 ? 100 : 60);
}
const prompt = (c, m) =>
  m.who ? say.from('comeback', m.item, m.item, { P: m.who, ...cast.names(c, m.people) }) : m.prompt; // older rooms have no who
const todo = (c, p) => c.g.matches.find(m => m.ids.includes(p.id) && !m.ans[p.id]);
const voters = (c, m) => (c.g.round < 3 ? c.players.filter(p => !m.ids.includes(p.id)) : c.players);
function next(c) {
  const g = c.g;
  g.i++;
  if (g.i < g.matches.length) {
    const m = g.matches[g.i];
    m.ids = shuffle(m.ids);
    return enter(c, 'vote', g.round < 3 ? 25 : 40);
  }
  if (g.round >= 3) return c.finish();
  breathe(c, 'scores', 8);
}
exports.start = c => {
  c.g.round = 1;
};
exports.action = (c, p, a) => {
  const g = c.g;
  if (g.phase === 'write' && a.text != null) {
    const m = todo(c, p),
      t = text(a.text, MAX);
    if (!m || (a.key && a.key !== key(c, m))) return;
    if (!t) return say('Write something first');
    m.ans[p.id] = t;
  }
  if (g.phase === 'vote') {
    const m = g.matches[g.i],
      id = valid(m.ids, a.pick) ? m.ids[a.pick] : null;
    if (id && id !== p.id && m.ans[id] && voters(c, m).includes(p) && !(p.id in m.votes)) m.votes[p.id] = id;
  }
};
const key = (c, m) => 'cb' + c.g.round + m.prompt;
exports.tick = c => {
  const g = c.g;
  if (g.phase === 'intro') {
    if (late(c)) setup(c);
  } else if (g.phase === 'write') {
    if (pastGrace(c) || allDone(c, p => !todo(c, p))) {
      g.matches = g.matches.filter(m => Object.keys(m.ans).length);
      next(c);
    }
  } else if (g.phase === 'vote') {
    const m = g.matches[g.i];
    if (!late(c) && !allDone(c, p => p.id in m.votes, { list: voters(c, m) })) return;
    const v = Object.values(m.votes),
      duel = g.round < 3;
    m.gain = {};
    for (const id in m.votes) note(c, 'like', id, m.votes[id]);
    m.jinx = duel && m.ids.every(id => m.ans[id]) && norm(m.ans[m.ids[0]]) === norm(m.ans[m.ids[1]]);
    if (!m.jinx)
      for (const id of m.ids) {
        const n = v.filter(x => x === id).length;
        if (!n) continue;
        const pts =
          Math.round(((duel ? 1000 * g.round : 3000) * n) / v.length) +
          (duel && n === v.length && n > 1 ? 500 * g.round : 0);
        award(c, m.gain, id, pts);
      }
    breathe(c, 'reveal', duel ? 8 : 12, g.round >= 3);
  } else if (g.phase === 'reveal') {
    if (late(c)) next(c);
  } else if (g.phase === 'scores' && late(c)) {
    g.round++;
    setup(c);
  }
};
// Open until everybody has written, also in round 1, as it's a long wait for whoever is done first. Not while voting: then
// people know which answers are theirs, and decide who wins.
exports.round = c => {
  const { round, phase, matches, i } = c.g,
    over = phase === 'scores' || (phase === 'reveal' && i + 1 >= matches.length),
    open = phase === 'write' && waiting(c, p => !todo(c, p));
  if (phase === 'intro') return null;
  return round === 1 && !over ? { n: 1, open } : betRound(round, 3, over, open);
};
exports.showing = (c, p) => {
  const { phase, round, matches, i } = c.g;
  if (phase === 'vote' || phase === 'reveal') return [matches[i].item];
  if (phase !== 'write') return [];
  const m = round < 3 ? todo(c, p) : matches[0]; // the one for everybody is on the TV
  return m ? [m.item] : [];
};
exports.tv = c => {
  const g = c.g,
    k = g.round < 3 ? say('Round {n}', { n: g.round }) : say('Everybody round');
  if (g.phase === 'write')
    return {
      kicker: k,
      title: g.round < 3 ? say('Answer the prompts on your phone!') : prompt(c, g.matches[0]),
      note: say('Be funny. Or at least be fast.'),
      chips: chips(c, c.players, p => !todo(c, p)),
    };
  if (g.phase === 'scores') return scoreboard(c, k);
  const m = g.matches[g.i],
    rev = g.phase === 'reveal',
    top = rev ? Math.max(0, ...Object.values(m.gain)) : 0;
  return {
    kicker: k,
    title: prompt(c, m),
    reveal: rev,
    options: m.ids.map(id => ({
      text: m.ans[id] || DULL,
      ...(rev
        ? {
            truth: top > 0 && m.gain[id] === top,
            by: say.join('  ', c.byId(id).name, m.gain[id] ? '+' + m.gain[id] : ''),
            voters: votersFor(c, m.votes, id),
          }
        : {}),
    })),
    note: rev ? (m.jinx ? say('JINX! Same answer, no points') : '') : say('Vote for your favorite'),
    chips: rev ? null : chips(c, voters(c, m), p => p.id in m.votes),
  };
};
exports.phone = (c, p) => {
  const g = c.g;
  if (g.phase === 'write') {
    const m = todo(c, p);
    return m
      ? { title: prompt(c, m), input: { key: key(c, m), max: MAX, placeholder: say('Your funniest answer') } }
      : { title: say('Nice.'), note: say('Waiting for the slowpokes…') };
  }
  if (g.phase === 'scores') return { title: say('Next round coming up'), note: say('Look at the TV!') };
  const m = g.matches[g.i];
  if (g.phase === 'reveal') return { title: m.gain[p.id] ? '+' + m.gain[p.id] : say('Look at the TV!') };
  if (!voters(c, m).includes(p)) return { title: say('Your answer is up!'), note: say('Act natural.') };
  if (p.id in m.votes) return { title: say('Vote is in!'), note: say('Look at the TV!') };
  return {
    title: prompt(c, m),
    options: m.ids.map((id, i) => ({ label: m.ans[id] || DULL, pick: i, mine: id === p.id || !m.ans[id] })),
  };
};
