exports.enter = (c, phase, secs) => {
  c.g.phase = phase;
  c.g.deadline = c.now + (secs * 1000) / c.speed;
};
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
exports.chips = (c, players, done) =>
  players.map(p => ({ name: p.name, color: p.color, done: !!done(p), off: !c.isOn(p) }));
exports.who = p => ({ name: p.name, color: p.color });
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
    .map(p => ({ name: p.name, color: p.color, score: p.score, wins: p.wins || 0 }));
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
