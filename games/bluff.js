// Shared by Doodle Bluff and Fib Factory: write a fake answer, find the real one, score.
const { enter, late, shuffle, norm, text, chips, award, votersFor, pastGrace, valid, note } = require('./lib');
const MAX = 45;
const doers = c => c.players.filter(p => p.id !== c.g.r.artist);
exports.begin = (c, r) => {
  c.g.r = { alts: [], decoys: [], mult: 1, ...r, lies: {}, votes: {}, options: null };
  enter(c, 'lie', 60);
};
exports.action = (c, p, a) => {
  const r = c.g.r;
  if (p.id === r.artist) return;
  if (c.g.phase === 'lie' && a.text != null && !r.lies[p.id]) {
    const t = text(a.text, MAX),
      n = norm(t);
    if (!n) return 'Write something first';
    if ([r.truth, ...r.alts].some(x => norm(x) === n))
      return 'That’s too close to the REAL answer! Make up a fake one.';
    if (Object.values(r.lies).some(x => norm(x) === n)) return 'Somebody already wrote that. Try another!';
    r.lies[p.id] = t;
  }
  if (c.g.phase === 'vote' && valid(r.options, a.pick) && !(p.id in r.votes) && r.options[a.pick].by !== p.id)
    r.votes[p.id] = a.pick;
};
exports.tick = c => {
  // returns true when the round is over
  const g = c.g,
    r = g.r,
    all = f =>
      doers(c)
        .filter(p => !p.sit)
        .every(f);
  if (g.phase === 'lie' && (pastGrace(c) || all(p => r.lies[p.id]))) {
    const o = Object.keys(r.lies).map(id => ({ text: r.lies[id], by: id }));
    o.push({ text: r.truth, truth: true });
    for (const d of shuffle(r.decoys)) if (o.length < 4 && !o.some(x => norm(x.text) === norm(d))) o.push({ text: d });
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
    enter(c, 'reveal', 9 + r.options.length);
  } else if (g.phase === 'reveal' && late(c)) return true;
  return false;
};
exports.tv = c => {
  const g = c.g,
    r = g.r,
    base = { kicker: r.kicker, title: r.title, drawing: r.drawing };
  if (g.phase === 'lie')
    return { ...base, note: 'Make up a fake answer on your phone', chips: chips(c, doers(c), p => r.lies[p.id]) };
  const opts = r.options.map((o, i) => ({
    text: o.text.toUpperCase(),
    ...(g.phase === 'reveal'
      ? {
          truth: !!o.truth,
          by: o.truth ? 'THE TRUTH' : o.by ? c.byId(o.by).name + '’s fake' : 'our fake',
          voters: votersFor(c, r.votes, i),
        }
      : {}),
  }));
  return {
    ...base,
    options: opts,
    reveal: g.phase === 'reveal',
    ...(g.phase === 'vote' ? { note: 'Which one is real?', chips: chips(c, doers(c), p => p.id in r.votes) } : {}),
  };
};
exports.phone = (c, p) => {
  const g = c.g,
    r = g.r;
  if (g.phase === 'reveal')
    return { title: r.gain[p.id] ? '+' + r.gain[p.id] : 'No points this time', note: 'Look at the TV!' };
  if (p.id === r.artist) return { title: 'This is your masterpiece', note: 'Keep a straight face while they guess.' };
  if (g.phase === 'lie')
    return r.lies[p.id]
      ? { title: 'Sneaky.', note: 'Waiting for everyone else…' }
      : {
          title: r.title,
          drawing: r.drawing,
          input: { key: 'lie' + r.key, max: MAX, placeholder: 'Your fake answer' },
        };
  if (p.id in r.votes) return { title: 'Locked in!', note: 'Waiting for everyone else…' };
  return {
    title: 'Which one is real?',
    options: r.options.map((o, i) => ({ label: o.text.toUpperCase(), pick: i, mine: o.by === p.id })),
  };
};
