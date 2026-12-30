const B = require('./bluff'),
  { enter, breathe, late, betRound, shuffle, allDone, chips, drawing, pastGrace, scoreboard } = require('./lib');
const { has, mono } = require('./shop'),
  { pick } = require('./items'),
  say = require('./say');
const PROMPTS = require('./doodle-prompts');
exports.name = 'Doodle Bluff';
exports.min = 3;
exports.color = '#f58231';
exports.blurb = say('Draw badly, then fool everyone');
exports.rules = [
  { text: say('Draw the weird secret thing on your phone'), pic: 'pencil' },
  { text: say('Invent fake titles for the others’ drawings'), pic: 'mask' },
  { text: say('Then find the real title'), pic: 'search' },
];
exports.scoring = [
  { n: '+1000', what: say('the real title') },
  { n: '+500', what: say('fooling somebody') },
  { n: '+1000', what: say('your drawing is guessed') },
];
exports.thumb = 'draw';
exports.shot = true;
exports.start = c => {
  c.g.secret = {};
  c.g.art = {};
  c.players.forEach(p => {
    c.g.secret[p.id] = pick(c, PROMPTS);
  });
};
// Prompts nobody was asked to draw, to fill up the options when there are few players. Picked like the real ones, or the
// only title nobody had seen before would be the truth.
function fakes(c) {
  const secrets = Object.values(c.g.secret),
    others = PROMPTS.filter(x => !secrets.includes(x));
  return others.length ? [...new Set([1, 2, 3].map(() => pick(c, others)))] : [];
}
function next(c) {
  const g = c.g,
    id = g.queue.shift();
  if (!id) return c.finish();
  B.begin(c, {
    key: id + g.uid,
    kicker: say('Drawn by {name}', { name: c.byId(id).name }),
    title: say('What is this?'),
    pool: 'doodle',
    truth: g.secret[id],
    decoys: fakes(c),
    artist: id,
    drawing: g.art[id],
  });
}
exports.action = (c, p, a) => {
  if (c.g.phase !== 'draw') return c.g.r && B.action(c, p, a);
  if (a.drawing && !c.g.art[p.id]) {
    const d = drawing(a.drawing);
    if (!d) return say('Draw something first!');
    c.g.art[p.id] = d;
  }
};
exports.tick = c => {
  const g = c.g;
  if (g.phase === 'intro') {
    if (late(c)) enter(c, 'draw', 120);
    return;
  }
  if (g.phase === 'draw') {
    // Phones auto-send unfinished drawings at zero; the grace period lets them arrive.
    if (allDone(c, p => g.art[p.id], { grace: 8 }) || pastGrace(c)) {
      g.queue = shuffle(Object.keys(g.art));
      next(c);
    }
    return;
  }
  if (g.phase === 'scores') {
    if (late(c)) next(c);
    return;
  }
  if (B.tick(c, !g.queue.length)) {
    if (g.queue.length) breathe(c, 'scores', 6);
    else c.finish();
  }
};
exports.round = c => {
  const { phase, art, queue } = c.g;
  if (!queue) return null;
  const total = Object.keys(art).length;
  return betRound(total - queue.length, total, ['reveal', 'scores'].includes(phase), B.open(c));
};
// The artist can't bet on their own drawing: only they know the title.
exports.mayBet = (c, p) => p.id !== (['reveal', 'scores'].includes(c.g.phase) ? c.g.queue[0] : c.g.r.artist);
exports.showing = (c, p) => {
  const { phase, secret, r } = c.g;
  if (phase === 'draw') return [secret[p.id]];
  if (phase === 'lie') return p.id === r.artist ? [r.truth] : [];
  if (phase === 'vote' || phase === 'reveal') return r.options.filter(o => !o.by).map(o => o.text);
  return [];
};
exports.tv = c =>
  c.g.phase === 'draw'
    ? {
        kicker: exports.name,
        title: say('Draw what’s on your phone!'),
        note: say('Keep it secret'),
        chips: chips(c, c.players, p => c.g.art[p.id]),
      }
    : c.g.phase === 'scores'
      ? scoreboard(c, exports.name)
      : B.tv(c);
exports.phone = (c, p) => {
  if (c.g.phase === 'draw')
    return c.g.art[p.id]
      ? { title: say('Beautiful.'), note: say('Waiting for the other artists…') }
      : {
          title: say('Draw: {thing}', { thing: say.from('doodle', c.g.secret[p.id]) }),
          draw: { key: 'art' + c.g.secret[p.id], mono: has(c, 'mono', p.id) },
        };
  return c.g.phase === 'scores'
    ? { title: say('Next drawing coming up'), note: say('Look at the TV!') }
    : B.phone(c, p);
};
exports.join = (c, p) => {
  if (!c.g.queue) c.g.secret[p.id] = pick(c, PROMPTS);
};

// ---- the shop
exports.sells = [mono((c, t) => c.g.phase === 'draw' && !c.g.art[t.id])];
