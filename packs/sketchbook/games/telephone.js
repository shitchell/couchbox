module.exports = ({
  allDone,
  award,
  breathe,
  chips,
  drawing,
  enter,
  excused,
  items: { pick },
  late,
  note,
  pastGrace,
  pool,
  say,
  shop: { has, mono },
  shuffle,
  text,
  valid,
  votersFor,
}) => {
  const exports = {};
  const IDEAS = pool('doodle'), // Doodle Bluff's too
    MAX = 60,
    STEPS = 5; // odd = ends on a title
  exports.name = 'Doodle Telephone';
  exports.min = 3;
  exports.color = '#e83e9c';
  exports.icon = '<path d="M5 14h11v18H5zM32 14h11v18H32z"/><path d="M16 23c4 8 12-8 16 0"/>';
  exports.blurb = say('Write, draw, describe, disaster');
  exports.rules = [
    { text: say('Write a silly sentence'), pic: 'write' },
    { text: say('The next person draws it'), pic: 'pencil' },
    { text: say('The one after that says what they see, and so on'), pic: 'talk' },
    { text: say('Then watch how wrong it all went, and vote'), pic: 'oops' },
  ];
  exports.scoring = [{ n: '+500', what: say('a vote') }];
  exports.thumb = 'draw';
  exports.shot = true;
  exports.brain = require('../lib/telephone-bot');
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
  // What a step says. Our own ideas are in everyone's language, also when a bot picked one; what people typed stays as typed.
  const words = (c, e) => (e.ours || (c.byId(e.by).bot && typeof e.t === 'string') ? say.from('doodle', e.t) : e.t);
  const quote = (c, e) => say.join('', '“', words(c, e), '”');
  exports.action = (c, p, a) => {
    const g = c.g;
    if (g.phase === 'make') {
      if (a.key !== key(g, p.id) || done(g, p.id)) return;
      if (g.s % 2) {
        const d = drawing(a.drawing);
        if (!d) return say('Draw something first!');
        mine(g, p.id).push({ by: p.id, d });
      } else {
        const t = text(a.text, MAX);
        if (!t) return say('Write something first');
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
    if (j < g.steps) return breathe(c, 'show', g.chains[i][j].d ? 7 : 5);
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
      if (!allDone(c, p => done(g, p.id), { list: c.players, grace: g.s % 2 ? 8 : 0 }) && !pastGrace(c)) return;
      for (const id of g.ids)
        if (!done(g, id))
          mine(g, id).push(
            g.s % 2
              ? { by: id, none: true }
              : g.s
                ? excused(c, c.byId(id)) // a small child can't type: something silly of ours keeps the chain going
                  ? { by: id, t: pick(c, IDEAS), ours: true }
                  : { by: id, t: say('no idea what that was') }
                : { by: id, t: g.idea[id], ours: true }
          );
      if (g.s + 1 < g.steps) step(c, g.s + 1);
      else show(c, 0, 0);
    } else if (g.phase === 'show') {
      if (late(c)) show(c, g.i, g.j + 1);
    } else if (g.phase === 'vote' && (late(c) || allDone(c, p => p.id in g.votes))) {
      g.gain = {};
      for (const id in g.votes) {
        const by = g.chains[g.i][g.votes[id]].by;
        note(c, 'like', id, by);
        award(c, g.gain, by, 500);
      }
      breathe(c, 'reveal', 6, g.i + 1 >= g.chains.length);
    } else if (g.phase === 'reveal' && late(c)) show(c, g.i + 1, 0);
  };
  const label = (c, e) => {
    const { name } = c.byId(e.by);
    return e.t ? quote(c, e) : e.d ? say('{name}’s drawing', { name }) : say('{name}’s blank page', { name });
  };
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
        kicker: say('Step {n} of {total}', { n: g.s + 1, total: g.steps }),
        title:
          g.s % 2
            ? say('Draw what you’ve been given!')
            : g.s
              ? say('What on earth is that a drawing of?')
              : say('Write something silly to draw!'),
        note: say('Look at your phone, and no peeking'),
        chips: chips(c, c.players, p => done(g, p.id) || (g.s % 2 === 0 && excused(c, p))),
      };
    const ch = g.chains[g.i],
      k = say('Chain {n} of {total}, started by {name}', {
        n: g.i + 1,
        total: g.chains.length,
        name: c.byId(ch[0].by).name,
      });
    if (g.phase === 'show') {
      const e = ch[g.j],
        { name } = c.byId(e.by);
      return e.d
        ? { kicker: k, title: say('{name} drew', { name }), drawing: e.d }
        : {
            kicker: k,
            title: e.t ? quote(c, e) : say('(a completely blank page)'),
            note: !g.j
              ? say('{name} wrote this', { name })
              : e.t
                ? say('{name} thought it was this', { name })
                : say('{name} drew this', { name }),
          };
    }
    const rev = g.phase === 'reveal',
      n = ch.map((e, i) => Object.values(g.votes).filter(v => v === i).length),
      top = Math.max(...n);
    return {
      kicker: k,
      title: say('Best moment in this chain?'),
      reveal: rev,
      options: ch.map((e, i) => ({
        text: label(c, e),
        ...(rev
          ? {
              truth: top > 0 && n[i] === top,
              by: say.join('  ', c.byId(e.by).name, n[i] ? '+' + n[i] * 500 : ''),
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
      if (done(g, p.id)) return { title: say('Done!'), note: say('Waiting for everyone else…') };
      const prev = mine(g, p.id)[g.s - 1];
      if (g.s % 2)
        return {
          title: say('Draw: {thing}', { thing: words(c, prev) }),
          draw: { key: key(g, p.id), mono: has(c, 'mono', p.id) },
        };
      if (!g.s)
        return {
          title: say('Write something silly for someone to draw'),
          input: {
            key: key(g, p.id),
            max: MAX,
            placeholder: say('Like: {idea}', { idea: say.from('doodle', g.idea[p.id]) }),
          },
        };
      return {
        title: prev.d ? say('Describe this drawing') : say('The artist fell asleep. Guess what it was meant to be!'),
        drawing: prev.d,
        input: { key: key(g, p.id), max: MAX, placeholder: say('What is it?') },
      };
    }
    if (g.phase === 'vote' && !(p.id in g.votes))
      return {
        title: say('Best moment in this chain?'),
        options: g.chains[g.i].map((e, i) => ({ label: label(c, e), pick: i, mine: e.by === p.id })),
      };
    if (g.phase === 'vote') return { title: say('Vote is in!'), note: say('Look at the TV!') };
    if (g.phase === 'reveal' && g.gain[p.id]) return { title: '+' + g.gain[p.id] };
    return { title: say('Look at the TV!') };
  };
  exports.join = (c, p) => {
    if (c.g.phase === 'intro') c.g.idea[p.id] = pick(c, IDEAS);
  };
  // Chains are passed around a fixed circle, so newcomers wait until the drawing is done. They can still vote.
  exports.busy = c => c.g.phase === 'make';

  // ---- the shop
  exports.sells = [mono(c => c.g.phase === 'make' && c.g.s % 2 === 1)];
  return exports;
};
