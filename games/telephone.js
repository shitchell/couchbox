const { enter, late, shuffle, text, chips, drawing, pastGrace, award, votersFor, valid, note } = require('./lib');
const { has } = require('./shop'),
  { pick } = require('./items');
const IDEAS = require('./doodle-prompts'),
  MAX = 60,
  STEPS = 5; // odd = ends on a title
exports.name = 'Doodle Telephone';
exports.min = 3;
exports.color = '#e83e9c';
exports.blurb = 'Write, draw, describe, disaster';
exports.rules = [
  'Write a silly sentence. The next person has to draw it.',
  'The person after that describes the drawing, and so on.',
  'Then we watch how badly it all went wrong.',
  'Vote for the best moment in each chain: 500 points a vote.',
];
// chain i is handled at step s by ids[(i + s) % n], so nobody ever gets their own previous step (small groups do come back around to a chain). Even steps write, odd steps draw.
exports.start = c => {
  const g = c.g;
  g.ids = shuffle(g.ids);
  g.steps = STEPS;
  g.idea = {};
  g.ids.forEach(id => {
    g.idea[id] = pick(c, IDEAS);
  });
};
function step(c, s) {
  const g = c.g;
  g.s = s;
  enter(c, 'make', s % 2 ? 100 : s ? 45 : 60);
}
const mine = (g, id) => g.chains[(g.ids.indexOf(id) - g.s + g.ids.length * 5) % g.ids.length];
const done = (g, id) => mine(g, id).length > g.s;
const key = (g, id) => 'tel' + g.s + g.idea[g.ids[0]] + id;
const quote = s => '“' + s + '”';
exports.action = (c, p, a) => {
  const g = c.g;
  if (g.phase === 'make') {
    if (a.key !== key(g, p.id) || done(g, p.id)) return;
    if (g.s % 2) {
      const d = drawing(a.drawing);
      if (!d) return 'Draw something first!';
      mine(g, p.id).push({ by: p.id, d });
    } else {
      const t = text(a.text, MAX);
      if (!t) return 'Write something first';
      mine(g, p.id).push({ by: p.id, t });
    }
  }
  if (g.phase === 'vote') {
    const e = valid(g.chains[g.i], a.pick) ? g.chains[g.i][a.pick] : null;
    if (e && e.by !== p.id && !(p.id in g.votes)) g.votes[p.id] = a.pick;
  }
};
function show(c, i, j) {
  const g = c.g;
  g.i = i;
  g.j = j;
  if (i >= g.chains.length) return c.finish();
  if (j < g.steps) return enter(c, 'show', g.chains[i][j].d ? 7 : 5);
  g.votes = {};
  enter(c, 'vote', 20);
}
exports.tick = c => {
  const g = c.g;
  if (g.phase === 'intro') {
    if (late(c)) {
      g.chains = g.ids.map(() => []);
      step(c, 0);
    }
  } else if (g.phase === 'make') {
    // Phones auto-send unfinished work at zero; the grace period lets it arrive.
    if (!g.ids.every(id => done(g, id) || c.byId(id).sit) && !pastGrace(c)) return;
    for (const id of g.ids)
      if (!done(g, id))
        mine(g, id).push(g.s % 2 ? { by: id, none: true } : { by: id, t: g.s ? 'no idea what that was' : g.idea[id] });
    if (g.s + 1 < g.steps) step(c, g.s + 1);
    else show(c, 0, 0);
  } else if (g.phase === 'show') {
    if (late(c)) show(c, g.i, g.j + 1);
  } else if (g.phase === 'vote' && (late(c) || c.here.every(p => p.id in g.votes))) {
    g.gain = {};
    for (const id in g.votes) {
      const by = g.chains[g.i][g.votes[id]].by;
      note(c, 'like', id, by);
      award(c, g.gain, by, 500);
    }
    enter(c, 'reveal', 6);
  } else if (g.phase === 'reveal' && late(c)) show(c, g.i + 1, 0);
};
const label = (c, e) => (e.t ? quote(e.t) : c.byId(e.by).name + '’s ' + (e.d ? 'drawing' : 'blank page'));
// Only our own ideas count, never what people typed.
exports.showing = (c, p) => {
  const g = c.g,
    ideas = Object.values(g.idea),
    ours = list => list.map(e => e && e.t).filter(t => ideas.includes(t));
  if (g.phase === 'make') {
    if (done(g, p.id)) return [];
    return g.s ? ours([mine(g, p.id)[g.s - 1]]) : [g.idea[p.id]];
  }
  if (g.phase === 'show') return ours([g.chains[g.i][g.j]]);
  return g.phase === 'vote' || g.phase === 'reveal' ? ours(g.chains[g.i]) : [];
};
exports.tv = c => {
  const g = c.g;
  if (g.phase === 'make')
    return {
      kicker: 'Step ' + (g.s + 1) + ' of ' + g.steps,
      title:
        g.s % 2
          ? 'Draw what you’ve been given!'
          : g.s
            ? 'What on earth is that a drawing of?'
            : 'Write something silly to draw!',
      note: 'Look at your phone, and no peeking',
      chips: chips(c, c.players, p => done(g, p.id)),
    };
  const ch = g.chains[g.i],
    k = 'Chain ' + (g.i + 1) + ' of ' + g.chains.length + ', started by ' + c.byId(ch[0].by).name;
  if (g.phase === 'show') {
    const e = ch[g.j],
      n = c.byId(e.by).name;
    return e.d
      ? { kicker: k, title: n + ' drew', drawing: e.d }
      : {
          kicker: k,
          title: e.t ? quote(e.t) : '(a completely blank page)',
          note: g.j ? (e.t ? n + ' thought it was this' : n + ' drew this') : n + ' wrote this',
        };
  }
  const rev = g.phase === 'reveal',
    n = ch.map((e, i) => Object.values(g.votes).filter(v => v === i).length),
    top = Math.max(...n);
  return {
    kicker: k,
    title: 'Best moment in this chain?',
    reveal: rev,
    options: ch.map((e, i) => ({
      text: label(c, e),
      ...(rev
        ? {
            truth: top > 0 && n[i] === top,
            by: c.byId(e.by).name + (n[i] ? '  +' + n[i] * 500 : ''),
            voters: votersFor(c, g.votes, i),
          }
        : {}),
    })),
    chips: rev ? null : chips(c, c.players, p => p.id in g.votes),
  };
};
exports.phone = (c, p) => {
  const g = c.g;
  if (g.phase === 'make') {
    if (done(g, p.id)) return { title: 'Done!', note: 'Waiting for everyone else…' };
    const prev = mine(g, p.id)[g.s - 1];
    if (g.s % 2) return { title: 'Draw: ' + prev.t, draw: { key: key(g, p.id), mono: has(c, 'mono', p.id) } };
    if (!g.s)
      return {
        title: 'Write something silly for someone to draw',
        input: { key: key(g, p.id), max: MAX, placeholder: 'Like: ' + g.idea[p.id] },
      };
    return {
      title: prev.d ? 'Describe this drawing' : 'The artist fell asleep. Guess what it was meant to be!',
      drawing: prev.d,
      input: { key: key(g, p.id), max: MAX, placeholder: 'What is it?' },
    };
  }
  if (g.phase === 'vote' && !(p.id in g.votes))
    return {
      title: 'Best moment in this chain?',
      options: g.chains[g.i].map((e, i) => ({ label: label(c, e), pick: i, mine: e.by === p.id })),
    };
  if (g.phase === 'reveal' && g.gain[p.id]) return { title: '+' + g.gain[p.id] };
  return { title: 'Look at the TV!' };
};
exports.join = (c, p) => {
  if (c.g.phase === 'intro') c.g.idea[p.id] = pick(c, IDEAS);
};
// Chains are passed around a fixed circle, so newcomers wait until the drawing is done. They can still vote.
exports.busy = c => c.g.phase === 'make';
