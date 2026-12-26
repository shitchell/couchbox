// Helpers shared by the games. c is the context room.js builds for every call (see ctx() there).
exports.enter = (c, phase, secs) => {
  c.g.phase = phase;
  c.g.deadline = c.now + (secs * 1000) / c.speed;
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
    .replace(/^(a|an|the) /, '')
    .trim();
exports.text = (s, n) =>
  String(s == null ? '' : s)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
exports.chips = (c, players, done) => players.map(p => ({ ...exports.who(p), done: !!done(p), off: !c.isOn(p) }));
// How a player appears on any screen.
exports.who = p => ({ name: p.name, color: p.color, icon: p.icon });
// Pick an unused item; reuses only once a list is exhausted.
exports.pick = (c, bucket, list, key = x => x) => {
  const used = (c.S.used[bucket] = c.S.used[bucket] || []);
  let left = list.filter(x => !used.includes(key(x)));
  if (!left.length) {
    const keys = list.map(key);
    c.S.used[bucket] = used.filter(k => !keys.includes(k));
    left = list;
  }
  const x = left[Math.floor(Math.random() * left.length)];
  c.S.used[bucket].push(key(x));
  return x;
};
exports.rows = c =>
  c.players
    .slice()
    .sort((a, b) => b.score - a.score)
    .map(p => ({ ...exports.who(p), score: p.score, wins: p.wins || 0 }));
// Drawings are lists of strokes {c: colour index, p: [x,y,x,y...]} on a 0-1000 square.
exports.drawing = d => {
  if (!Array.isArray(d)) return null;
  let n = 0;
  const out = [];
  for (const s of d.slice(0, 600)) {
    if (!s || !Array.isArray(s.p)) continue;
    const p = s.p.slice(0, 4000).map(v => Math.max(0, Math.min(1000, Math.round(+v) || 0)));
    if (p.length % 2) p.pop();
    if ((n += p.length) > 60000) break;
    if (p.length) out.push({ c: Math.max(0, Math.min(5, s.c | 0)), p });
  }
  return out.length ? out : null;
};
// Phones send unfinished work by themselves when the clock hits zero; this waits a moment longer for it to arrive.
// (Skipping sets the deadline to 0, which skips the wait too.)
exports.pastGrace = c => c.now >= c.g.deadline + (c.g.deadline ? 2500 / c.speed : 0);
exports.num = n => Math.round(n || 0).toLocaleString('en-US');
// Give (or take) points, and note it in gains so phones can show "+500".
exports.award = (c, gains, id, n) => {
  gains[id] = (gains[id] || 0) + n;
  c.byId(id).score += n;
};
exports.scoreboard = (c, kicker) => ({ kicker, title: 'Scores so far', rows: exports.rows(c) });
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
// Is i a real position in this list? (Phones can send anything.)
exports.valid = (list, i) => Number.isInteger(i) && i >= 0 && i < list.length;
// Remember how one player did with another, for their history. kinds are listed in history.js.
exports.note = (c, kind, from, to, yes = true) => {
  if (from === to) return;
  const pairs = (c.g.pairs = c.g.pairs || {}),
    mine = ((pairs[kind] = pairs[kind] || {})[from] = pairs[kind][from] || {}),
    count = (mine[to] = mine[to] || [0, 0]);
  count[yes ? 0 : 1]++;
};
