// Helpers shared by the games. c is the context room.js builds for every call (see ctx() there).
const say = require('./say'),
  { STANDARD } = require('../config');
// Starts a phase with a countdown: time somebody has to use.
exports.enter = (c, phase, secs) => {
  c.g.phase = phase;
  c.g.part = (c.g.part || 0) + 1; // so Skip ahead can say what it's about
  c.g.deadline = c.now + (secs * 1000) / c.speed;
  c.g.breather = c.g.ending = c.g.noClock = false;
};
// What Skip ahead would skip now: different for each part of each game. The button says it, so a second tap doesn't skip the next part too.
exports.skipping = ({ g }) => g.uid + '.' + (g.part || 0);
// The same, but no screen shows the clock, or even gets it: for when nobody may know when it ends.
exports.secretly = (c, phase, secs) => {
  exports.enter(c, phase, secs);
  c.g.noClock = true;
};
// Starts a phase with nothing to do but look, such as a reveal or the scores. Screens hide its clock.
// last: there's no round after it, so it's kept short (lastBreather in config.json).
exports.breathe = (c, phase, secs, last) => {
  exports.enter(c, phase, last ? Math.min(secs, (c.config || STANDARD).lastBreather) : secs);
  c.g.breather = true;
  c.g.ending = !!last;
};
exports.INTRO = 14; // seconds the rules stay up
exports.late = c => c.now >= c.g.deadline;
exports.shuffle = a => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
exports.norm = s =>
  String(s)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/^(a|an|the|ang mga|ang|mga|isang) /, '')
    .trim();
exports.text = (s, n) => (typeof s === 'string' ? s : '').replace(/\s+/g, ' ').trim().slice(0, n);
exports.chips = (c, players, done) => players.map(p => ({ ...exports.who(p), done: !!done(p), off: !c.isOn(p) }));
// How a player appears on any screen.
// Ann & Bob. Each name stays a text of its own, or the censor couldn't tell that it's one (typed in room.js).
exports.namesOf = people => say.join(' & ', ...people.map(p => p.name));
exports.who = p => ({ name: p.name, color: p.color, icon: p.icon });
exports.rows = c =>
  c.players
    .slice()
    .sort((a, b) => b.score - a.score)
    .map(p => ({ ...exports.who(p), score: exports.whole(p.score), points: true, wins: p.wins || 0 }));
// Drawings are lists of strokes {c: colour index, p: [x,y,x,y...]} on a 0-1000 square. Somebody who draws quickly for a whole two
// minutes sends up to about 35,000 numbers, and most people far fewer. All of it goes in the room's file and to the screens, so a
// busy drawing loses points that are close together until DRAWN are left: finer than a finger or a TV shows.
const DRAWN = 10000,
  SENT = 60000; // more than that isn't somebody drawing: the rest is dropped
// Without the points less than this far from the one before. The ends of a stroke stay.
const thin = (p, far) => {
  const out = p.slice(0, 2);
  for (let i = 2; i < p.length; i += 2)
    if (i === p.length - 2 || Math.hypot(p[i] - out.at(-2), p[i + 1] - out.at(-1)) >= far) out.push(p[i], p[i + 1]);
  return out;
};
// most: how many numbers to keep, for a small picture or one of many.
exports.drawing = (d, most = DRAWN) => {
  if (!Array.isArray(d)) return null;
  let n = 0,
    out = [];
  for (const s of d.slice(0, 600)) {
    if (!s || !Array.isArray(s.p)) continue;
    const p = s.p.slice(0, SENT).map(v => Math.max(0, Math.min(1000, Math.round(+v) || 0)));
    if (p.length % 2) p.pop();
    if ((n += p.length) > SENT) break;
    if (p.length) out.push({ c: Math.max(0, Math.min(5, s.c | 0)), p });
  }
  const size = () => out.reduce((all, s) => all + s.p.length, 0);
  for (let far = 6; size() > most; far *= 1.3) out = out.map(s => ({ ...s, p: thin(s.p, far) }));
  return out.length ? out : null;
};
// Phones send unfinished work by themselves when the clock hits zero; this waits a moment longer for it to arrive.
// (Skipping sets the deadline to 0, which skips the wait too.)
exports.pastGrace = c => c.now >= c.g.deadline + (c.g.deadline ? 2500 / c.speed : 0);
exports.num = n => Math.round(n || 0).toLocaleString('en-US');
// Points are whole numbers. A fraction is rounded, and anything else, such as a sum with something undefined in it, is nothing.
exports.whole = n => (Number.isFinite(n) ? Math.round(n) : 0);
// Give (or take) points, and note it in gains so phones can show "+500".
exports.award = (c, gains, id, n) => {
  gains[id] = (gains[id] || 0) + exports.whole(n);
  c.byId(id).score += exports.whole(n);
};
exports.scoreboard = (c, kicker) => ({ kicker, title: say('Scores so far'), rows: exports.rows(c) });
// Who chose this option? votes: {playerId: choice}
exports.votersFor = (c, votes, choice) =>
  Object.keys(votes)
    .filter(id => votes[id] === choice)
    .map(id => exports.who(c.byId(id)));
// A joystick vector, never longer than 1.
exports.stick = m => {
  const x = Number.isFinite(m.x) ? m.x : 0,
    y = Number.isFinite(m.y) ? m.y : 0,
    l = Math.max(1, Math.hypot(x, y));
  return { x: x / l, y: y / l };
};
// The button beside a joystick: what a phone gets as stick.button, and what comes in as m.d. b is somebody on the field, t the round's
// clock, wait how many seconds until it works again.
// looks(b, v): remembers which way somebody pushed last, in b.look, as a button also has to work when that thumb is up.
// press(b, t, wait): somebody pressed it. True if it works. It may be a bit early, as messages don't all take equally long. The next wait
//   isn't any shorter for that.
// pressed(b, wait, off): for the phone's view, as press. off: it does nothing now
const EARLY = 0.15; // seconds
exports.looks = (b, { x, y }) => {
  const l = Math.hypot(x, y);
  if (l > 0.2) b.look = { x: x / l, y: y / l };
};
exports.press = (b, t, wait) => {
  const from = b.cd || 0;
  if (t < from - EARLY) return false;
  b.cd = Math.max(t, from) + wait;
  b.hits = (b.hits || 0) + 1;
  return true;
};
exports.pressed = (b, wait, off = false) => ({ n: b.hits || 0, secs: wait, off });
// Is i a real position in this list? (Phones can send anything.)
exports.valid = (list, i) => Number.isInteger(i) && i >= 0 && i < list.length;
// A choice of buttons for a phone's options, and which one somebody pressed. While rounds() (rounds.js) is playing, and for this question
// only: a double tap can't answer the next one. picked: its number, or -1. labels: a list of texts, the same one both times
exports.choices = (c, labels, off = () => false) =>
  labels.map((label, i) => ({ label, pick: i, q: exports.asking(c), mine: !!off(i) })); // mine: can't be chosen
exports.picked = (c, a, labels) =>
  c.g.phase === 'play' && a.q === exports.asking(c) && exports.valid(labels, a.pick) ? a.pick : -1;
exports.asking = ({ g }) => g.n + '.' + (g.step || 0); // also a good key for input and draw
// How long somebody took to press the big button, in ms, since it changed at the server's time since. The phone measures that itself
// (m.ms: from when it showed), as messages take up to a third of a second and not the same for everybody. It's believed as far as it
// can be true: it can't be longer than we waited, or so short that its way here took much longer than that phone's messages do.
const SLACK = 250; // ms
exports.reaction = (c, p, m, since) => {
  const most = c.now - since,
    delay = c.delay ? c.delay(p) : 0,
    said = Number.isFinite(m.ms) ? m.ms : most - delay;
  return Math.round(Math.max(0, most - delay - SLACK, Math.min(most, said)));
};
// When somebody pressed, by what their phone says (at, on our clock: public/clock.js), as far as that can be true. Without it: halfway its
// way here.
exports.believed = (c, p, at) => {
  const delay = c.delay ? c.delay(p) : 0;
  return Math.min(c.now, Number.isFinite(at) ? Math.max(at, c.now - delay - SLACK) : c.now - delay / 2);
};
// A phone with the child lock on (p.little) is never what everybody waits for, unless there's nobody else. Whoever holds it may not be
// able to read. These are the ones to wait for, or to give something to do that needs reading.
exports.waitFor = (c, list = c.here) => {
  const big = list.filter(p => !p.little);
  return big.length || c.here.some(p => !p.little) ? big : list;
};
exports.excused = (c, p) => !!p.little && c.here.some(q => !q.little);
// Is everybody done who has to be? list: who that is about. grace: seconds that small children still get when only they are left, for what
// they like doing, such as drawing. If all of it was up to them, they get 10: then nobody else has done anything yet.
exports.allDone = (c, done, { list = c.here, grace = 0 } = {}) => {
  const left = list.filter(p => !p.sit && !done(p)),
    big = exports.waitFor(c, list);
  if (big.some(p => left.includes(p))) return false;
  if (!left.length) return true;
  const secs = grace || (big.length ? 0 : 10);
  if (secs) c.g.deadline = Math.min(c.g.deadline, c.now + (secs * 1000) / c.speed);
  return !secs;
};
// Has the clock not run out, and is somebody here still to do this?
exports.waiting = (c, done) => !exports.late(c) && exports.waitFor(c).some(p => !done(p));
// What a game's round(c) returns, for bets on rounds (see bets.js): which round people can bet on, and whether they can now.
// over: round n is over and its points are given, so it's about the next. Before round 1 there's the bet on the whole game.
exports.betRound = (n, total, over, open) => {
  if (over) return n < total ? { n: n + 1, open: true } : null;
  return n > 1 ? { n, open } : null;
};
// Remember how one player did with another, for their history. kinds are listed in history.js.
exports.note = (c, kind, from, to, yes = true) => {
  if (from === to) return;
  const pairs = (c.g.pairs = c.g.pairs || {}),
    mine = ((pairs[kind] = pairs[kind] || {})[from] = pairs[kind][from] || {}),
    count = (mine[to] = mine[to] || [0, 0]);
  count[yes ? 0 : 1]++;
};
