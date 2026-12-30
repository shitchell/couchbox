// Shared by Doodle Bluff and Fib Factory: write a fake answer, find the real one, score.
// The round (c.g.r) holds the pool's English texts. Everyone sees those in their own language, and what people typed as typed.
// pool: which one. item: the question they belong to, or none if every text is an item of its own.
const {
    enter,
    breathe,
    late,
    waiting,
    allDone,
    shuffle,
    norm,
    text,
    chips,
    award,
    votersFor,
    pastGrace,
    valid,
    note,
    num,
    excused,
  } = require('./lib'),
  say = require('./say');
const MAX = 45;
const doers = c => c.players.filter(p => p.id !== c.g.r.artist);
const ours = (r, t) => (r.pool ? say.from(r.pool, r.item || t, t) : t); // rounds saved by older code have no pool
// A person's words stay as they are, but a bot's lie may be one of our decoys.
const said = (c, r, id, t = r.lies[id]) => (c.byId(id).bot ? ours(r, t) : t);
const shown = (c, r, o) => (o.by ? said(c, r, o.by, o.text) : ours(r, o.text));
// Do these look the same in any language?
const ways = t => Object.keys(say.LANGUAGES).map(lang => norm(say.render(lang, t)));
const same = (a, b) => ways(a).some(x => ways(b).includes(x));
const truths = r => [ours(r, r.truth), ...r.alts, ...(r.pool ? say.answers(r.pool, r.item || r.truth) : [])];
exports.begin = (c, r) => {
  c.g.r = { alts: [], decoys: [], mult: 1, ...r, lies: {}, votes: {}, options: null };
  enter(c, 'lie', 60);
};
exports.action = (c, p, a) => {
  const r = c.g.r;
  if (p.id === r.artist) return;
  if (c.g.phase === 'lie' && a.text != null && !r.lies[p.id]) {
    const t = text(a.text, MAX),
      lie = said(c, r, p.id, t);
    if (!norm(t)) return say('Write something first');
    if (truths(r).some(x => same(x, lie))) return say('That’s too close to the REAL answer! Make up a fake one.');
    if (Object.keys(r.lies).some(id => same(said(c, r, id), lie)))
      return say('Somebody already wrote that. Try another!');
    r.lies[p.id] = t;
  }
  if (c.g.phase === 'vote' && valid(r.options, a.pick) && !(p.id in r.votes) && r.options[a.pick].by !== p.id)
    r.votes[p.id] = a.pick;
};
// Can people still bet on this round?
exports.open = c => c.g.phase !== 'vote' || waiting(c, p => p.id === c.g.r.artist || p.id in c.g.r.votes);
exports.tick = (c, last) => {
  // returns true when the round is over. last: it's the last one
  const g = c.g,
    r = g.r,
    all = f => allDone(c, f, { list: doers(c) });
  if (g.phase === 'lie' && (pastGrace(c) || all(p => r.lies[p.id]))) {
    const o = Object.keys(r.lies).map(id => ({ text: r.lies[id], by: id }));
    o.push({ text: r.truth, truth: true });
    const taken = [...truths(r), ...Object.keys(r.lies).map(id => said(c, r, id))];
    for (const d of shuffle(r.decoys))
      if (o.length < 4 && !taken.some(x => same(x, ours(r, d)))) {
        o.push({ text: d });
        taken.push(ours(r, d));
      }
    r.options = shuffle(o);
    enter(c, 'vote', 40);
  } else if (g.phase === 'vote' && (late(c) || all(p => p.id in r.votes))) {
    r.gain = {};
    const add = (id, n) => award(c, r.gain, id, n * r.mult);
    for (const id in r.votes) {
      const o = r.options[r.votes[id]];
      if (r.artist) note(c, 'art', id, r.artist, !!o.truth);
      if (o.by) note(c, 'fool', id, o.by);
      if (o.truth) {
        add(id, 1000);
        if (r.artist) add(r.artist, 1000);
      } else if (o.by) add(o.by, 500);
    }
    breathe(c, 'reveal', 9 + r.options.length, last);
  } else if (g.phase === 'reveal' && late(c)) return true;
  return false;
};
const title = r => (r.item ? ours(r, r.item) : r.title);
exports.tv = c => {
  const g = c.g,
    r = g.r,
    base = { kicker: r.kicker, title: title(r), drawing: r.drawing };
  if (g.phase === 'lie')
    return {
      ...base,
      note: say('Make up a fake answer on your phone'),
      chips: chips(c, doers(c), p => r.lies[p.id] || excused(c, p)),
    };
  const votes = i => Object.values(r.votes).filter(v => v === i).length,
    // What it brought, next to whose it is. The truth: for everybody who picked it.
    worth = (what, n) => (n ? say.join('  ', what, '+' + num(n * r.mult)) : what);
  const opts = r.options.map((o, i) => ({
    text: say.upper(shown(c, r, o)),
    ...(g.phase === 'reveal'
      ? {
          truth: !!o.truth,
          by: o.truth
            ? worth(say('THE TRUTH'), votes(i) && 1000)
            : o.by
              ? worth(say('{name}’s fake', { name: c.byId(o.by).name }), votes(i) * 500)
              : say('our fake'),
          voters: votersFor(c, r.votes, i),
        }
      : {}),
  }));
  return {
    ...base,
    options: opts,
    reveal: g.phase === 'reveal',
    ...(g.phase === 'reveal' && r.artist
      ? {
          note: worth(
            say('{name} drew this', { name: c.byId(r.artist).name }),
            votes(r.options.findIndex(o => o.truth)) * 1000
          ),
        }
      : {}),
    ...(g.phase === 'vote' ? { note: say('Which one is real?'), chips: chips(c, doers(c), p => p.id in r.votes) } : {}),
  };
};
exports.phone = (c, p) => {
  const g = c.g,
    r = g.r;
  if (g.phase === 'reveal')
    return { title: r.gain[p.id] ? '+' + r.gain[p.id] : say('No points this time'), note: say('Look at the TV!') };
  if (p.id === r.artist)
    return { title: say('This is your masterpiece'), note: say('Keep a straight face while they guess.') };
  if (g.phase === 'lie')
    return r.lies[p.id]
      ? { title: say('Sneaky.'), note: say('Waiting for everyone else…') }
      : {
          title: title(r),
          drawing: r.drawing,
          input: { key: 'lie' + r.key, max: MAX, placeholder: say('Your fake answer') },
        };
  if (p.id in r.votes) return { title: say('Locked in!'), note: say('Waiting for everyone else…') };
  return {
    title: say('Which one is real?'),
    options: r.options.map((o, i) => ({ label: say.upper(shown(c, r, o)), pick: i, mine: o.by === p.id })),
  };
};
