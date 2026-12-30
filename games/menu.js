// Game menu: everybody votes. The first vote starts a countdown; when it ends (or everyone has voted) the top pick plays.
const { votersFor, who } = require('./lib'),
  { rotate } = require('./items'),
  say = require('./say');
const WAIT = 20,
  SHOW = 3.5;
const on = c => c.all.filter(c.isOn),
  // Who decides when it starts: not a small child (the child lock), unless there's nobody else.
  deciders = c => {
    const list = on(c),
      big = list.filter(p => !p.little);
    return big.length ? big : list;
  },
  isGame = (c, id) => typeof id === 'string' && !!c.games[id], // phones can send anything
  okay = (c, id) => id === 'random' || (isGame(c, id) && on(c).length >= c.games[id].min);
const fansOf = (c, id) => c.around.filter(p => p.favs.includes(id));
// Most hearts first, then most played, then the order in index.js.
const ranked = c =>
  Object.keys(c.games).sort(
    (a, b) => fansOf(c, b).length - fansOf(c, a).length || (c.S.plays[b] || 0) - (c.S.plays[a] || 0)
  );
exports.open = c => {
  // Phones keep this order while the menu is up, so cards don't jump under your thumb; the TV re-sorts as hearts come in.
  c.S.menu = { votes: {}, deadline: 0, result: null, order: ranked(c) };
};
exports.tooFew = n => (n > 1 ? say('That one needs {n} players', { n }) : say('That one needs 1 player'));
exports.vote = (c, p, id) => {
  const m = c.S.menu;
  if (m.result) return;
  if (!okay(c, id)) return isGame(c, id) ? exports.tooFew(c.games[id].min) : undefined;
  m.votes[p.id] = id;
  if (!m.deadline && deciders(c).includes(p)) m.deadline = c.now + (WAIT * 1000) / c.speed;
};
// Is the countdown running, so there's something to skip? It starts with the first vote.
exports.waiting = c => !!c.S.menu && !!c.S.menu.deadline && !c.S.menu.result;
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
    id = rotate(c, 'random game', can.length > 1 ? can.filter(k => k !== c.S.gameId) : can);
  }
  m.result = { id, random };
  m.deadline = c.now + (SHOW * 1000) / c.speed;
};
exports.tick = c => {
  // returns a game id when it's time to start
  const m = c.S.menu;
  if (!m) return exports.open(c);
  if (m.result) return c.now >= m.deadline ? m.result.id : undefined;
  if (m.deadline && (c.now >= m.deadline || (on(c).length && deciders(c).every(p => m.votes[p.id])))) exports.decide(c);
};
const cards = (c, order) => [
  ...order.map(id => {
    const { name, blurb, min, color } = c.games[id],
      off = !okay(c, id),
      needs = min > 1 ? say('Needs {n} players', { n: min }) : say('Needs 1 player');
    return { id, name, sub: off ? needs : blurb, color, off };
  }),
  { id: 'random', name: say('Surprise me'), sub: say('Play a random game'), color: '#b8860b', off: false },
];
exports.tv = c => {
  const m = c.S.menu || { votes: {} };
  return {
    menu: cards(c, ranked(c)).map(x => ({
      ...x,
      votes: votersFor(c, m.votes, x.id),
      fans: fansOf(c, x.id).map(who),
    })),
    result: m.result || null,
    heartCount: !!(c.config && c.config.heartCount),
  };
};
exports.phone = (c, p) => {
  const m = c.S.menu || { votes: {} },
    known = (m.order || []).filter(id => c.games[id]),
    order = known.concat(ranked(c).filter(id => !known.includes(id))), // a game added while the menu is up goes last
    mine = m.votes[p.id];
  if (m.result) return { title: c.games[m.result.id].name + '!', note: say('Here we go…') };
  return {
    title: say('What should we play?'),
    note: mine ? say('Tap another to change your vote') : say('Everybody votes. Tap your pick!'),
    favs: p.favs,
    cards: cards(c, order).map(x => ({
      id: x.id,
      name: x.name,
      sub: x.sub,
      color: x.color,
      on: x.id === mine,
      off: x.off,
    })),
  };
};
