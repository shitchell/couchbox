const B = require('./bluff'),
  { enter, late, shuffle, chips, drawing, pastGrace, scoreboard } = require('./lib');
const { has } = require('./shop'),
  { pick } = require('./items');
const PROMPTS = require('./doodle-prompts');
exports.name = 'Doodle Bluff';
exports.min = 3;
exports.color = '#f58231';
exports.blurb = 'Draw badly, then fool everyone';
exports.rules = [
  'Everyone gets a weird secret thing to draw on their phone.',
  'For each drawing, everyone else invents a fake title.',
  'Spot the real title for 1000. Fool someone with yours for 500.',
  'Artists score 1000 for everyone who guesses right.',
];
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
    kicker: 'Drawn by ' + c.byId(id).name,
    title: 'What is this?',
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
    if (!d) return 'Draw something first!';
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
    if (c.here.every(p => g.art[p.id]) || pastGrace(c)) {
      g.queue = shuffle(Object.keys(g.art));
      next(c);
    }
    return;
  }
  if (g.phase === 'scores') {
    if (late(c)) next(c);
    return;
  }
  if (B.tick(c)) {
    if (g.queue.length) enter(c, 'scores', 6);
    else c.finish();
  }
};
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
        kicker: 'Doodle Bluff',
        title: 'Draw what’s on your phone!',
        note: 'Keep it secret',
        chips: chips(c, c.players, p => c.g.art[p.id]),
      }
    : c.g.phase === 'scores'
      ? scoreboard(c, exports.name)
      : B.tv(c);
exports.phone = (c, p) => {
  if (c.g.phase === 'draw')
    return c.g.art[p.id]
      ? { title: 'Beautiful.', note: 'Waiting for the other artists…' }
      : { title: 'Draw: ' + c.g.secret[p.id], draw: { key: 'art' + c.g.secret[p.id], mono: has(c, 'mono', p.id) } };
  return c.g.phase === 'scores' ? { title: 'Next drawing coming up', note: 'Look at the TV!' } : B.phone(c, p);
};
exports.join = (c, p) => {
  if (!c.g.queue) c.g.secret[p.id] = pick(c, PROMPTS);
};
