const B = require('./bluff'),
  { enter, late, shuffle, pick, chips, drawing, rows } = require('./lib');
const { has } = require('./shop');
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
    c.g.secret[p.id] = pick(c, 'doodle', PROMPTS);
  });
};
function next(c) {
  const g = c.g,
    id = g.queue.shift();
  if (!id) return c.finish();
  B.begin(c, {
    key: id + c.S.used.doodle.length,
    kicker: 'Drawn by ' + c.byId(id).name,
    title: 'What is this?',
    truth: g.secret[id],
    decoys: shuffle(PROMPTS.filter(x => !Object.values(g.secret).includes(x))).slice(0, 4),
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
    if (c.here.every(p => g.art[p.id])) g.deadline = Math.min(g.deadline, c.now);
    // Phones auto-send unfinished drawings at zero; the grace period lets them arrive.
    if (c.here.every(p => g.art[p.id]) || c.now >= g.deadline + (g.deadline ? 2500 / c.speed : 0)) {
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
exports.tv = c =>
  c.g.phase === 'draw'
    ? {
        kicker: 'Doodle Bluff',
        title: 'Draw what’s on your phone!',
        note: 'Keep it secret',
        chips: chips(c, c.players, p => c.g.art[p.id]),
      }
    : c.g.phase === 'scores'
      ? { kicker: 'Doodle Bluff', title: 'Scores so far', rows: rows(c) }
      : B.tv(c);
exports.phone = (c, p) => {
  if (c.g.phase === 'draw')
    return c.g.art[p.id]
      ? { title: 'Beautiful.', note: 'Waiting for the other artists…' }
      : { title: 'Draw: ' + c.g.secret[p.id], draw: { key: 'art' + c.g.secret[p.id], mono: has(c, 'mono', p.id) } };
  return c.g.phase === 'scores' ? { title: 'Next drawing coming up', note: 'Look at the TV!' } : B.phone(c, p);
};
