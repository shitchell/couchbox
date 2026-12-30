const B = require('./bluff'),
  { breathe, late, betRound, scoreboard } = require('./lib'),
  { pick } = require('./items'),
  say = require('./say');
const FACTS = require('./fib-facts'),
  ROUNDS = 6;
exports.name = 'Fib Factory';
exports.min = 2;
exports.color = '#9b30d9';
exports.blurb = say('Strange true facts, made-up answers');
exports.rules = [
  { text: say('A strange but true fact, with a word missing'), pic: 'blank' },
  { text: say('Make up a fake answer that sounds real'), pic: 'mask' },
  { text: say('Then find the truth. The last question counts double!'), pic: 'search' },
];
exports.scoring = [
  { n: '+1000', what: say('the truth') },
  { n: '+500', what: say('for each one you fool') },
];
exports.thumb = 'type';
exports.shot = true;
exports.start = c => {
  c.g.n = 0;
};
function next(c) {
  const g = c.g;
  g.n++;
  const f = pick(c, FACTS, x => x.q);
  B.begin(c, {
    key: f.q,
    kicker: g.n === ROUNDS ? say('Double points!') : say('Fact {n} of {total}', { n: g.n, total: ROUNDS }),
    pool: 'fib',
    item: f.q,
    title: f.q,
    truth: f.a,
    alts: f.alts,
    decoys: f.decoys,
    mult: g.n === ROUNDS ? 2 : 1,
  });
}
exports.action = (c, p, a) => c.g.r && B.action(c, p, a);
exports.tick = c => {
  if (c.g.phase === 'intro' || c.g.phase === 'scores') {
    if (late(c)) next(c);
  } else if (B.tick(c, c.g.n >= ROUNDS)) {
    if (c.g.n >= ROUNDS) c.finish();
    else breathe(c, 'scores', 6);
  }
};
exports.round = c =>
  betRound(c.g.n, ROUNDS, ['reveal', 'scores'].includes(c.g.phase), c.g.phase !== 'intro' && B.open(c));
exports.showing = c => (['lie', 'vote', 'reveal'].includes(c.g.phase) ? [c.g.r.title] : []);
exports.tv = c => (c.g.phase === 'scores' ? scoreboard(c, exports.name) : B.tv(c));
exports.phone = (c, p) =>
  c.g.phase === 'scores' ? { title: say('Next fact coming up'), note: say('Look at the TV!') } : B.phone(c, p);
