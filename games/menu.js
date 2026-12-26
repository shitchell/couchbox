// Game menu: everybody votes. The first vote starts a countdown; when it ends (or everyone has voted) the top pick plays.
const { pick } = require('./lib');
const WAIT = 20,
  SHOW = 3.5;
const on = c => c.all.filter(c.isOn),
  okay = (c, id) => id === 'random' || (c.games[id] && on(c).length >= c.games[id].min);
exports.open = c => {
  c.S.menu = { votes: {}, deadline: 0, result: null };
};
exports.vote = (c, p, id) => {
  const m = c.S.menu;
  if (m.result) return;
  if (!okay(c, id)) return c.games[id] ? 'That one needs ' + c.games[id].min + ' players' : undefined;
  m.votes[p.id] = id;
  if (!m.deadline) m.deadline = c.now + (WAIT * 1000) / c.speed;
};
exports.decide = c => {
  const m = c.S.menu,
    n = {};
  if (m.result) return;
  for (const p of on(c)) {
    const v = m.votes[p.id];
    if (v && okay(c, v)) n[v] = (n[v] || 0) + 1;
  }
  const top = Math.max(0, ...Object.values(n)),
    tied = Object.keys(n).filter(k => n[k] === top),
    h = c.host && m.votes[c.host.id];
  let id = tied.includes(h) ? h : tied[Math.floor(Math.random() * tied.length)] || 'random';
  const random = id === 'random';
  if (random) {
    // something not played lately
    const can = Object.keys(c.games).filter(k => okay(c, k));
    if (!can.length) {
      exports.open(c);
      return;
    }
    id = pick(c, 'random game', can.length > 1 ? can.filter(k => k !== c.S.gameId) : can);
  }
  m.result = { id, random };
  m.deadline = c.now + (SHOW * 1000) / c.speed;
};
exports.tick = c => {
  // returns a game id when it's time to start
  const m = c.S.menu;
  if (!m) return exports.open(c);
  if (m.result) return c.now >= m.deadline ? m.result.id : undefined;
  if (m.deadline && (c.now >= m.deadline || (on(c).length && on(c).every(p => m.votes[p.id])))) exports.decide(c);
};
const cards = c => [
  ...Object.keys(c.games).map(id => ({
    id,
    name: c.games[id].name,
    sub: c.games[id].blurb,
    min: c.games[id].min,
    color: c.games[id].color,
    off: !okay(c, id),
  })),
  { id: 'random', name: 'Surprise me', sub: 'Play a random game', min: 0, color: '#b8860b', off: false },
];
exports.tv = c => {
  const m = c.S.menu || { votes: {} };
  return {
    menu: cards(c).map(x => ({
      ...x,
      votes: c.all.filter(p => m.votes[p.id] === x.id).map(p => ({ name: p.name, color: p.color })),
    })),
    result: m.result || null,
    voting: !!m.deadline,
  };
};
exports.phone = (c, p) => {
  const m = c.S.menu || { votes: {} },
    mine = m.votes[p.id];
  if (m.result) return { title: c.games[m.result.id].name + '!', note: 'Here we go…' };
  return {
    title: 'What should we play?',
    note: mine ? 'Tap another to change your vote' : 'Everybody votes. Tap your pick!',
    cards: cards(c).map(x => ({
      id: x.id,
      name: x.name,
      sub: x.off ? 'Needs ' + x.min + ' players' : x.sub,
      color: x.color,
      on: x.id === mine,
      off: x.off,
    })),
  };
};
