// Game menu: everybody votes. The first vote starts a countdown; when it ends (or everyone has voted) the top pick plays.
const { votersFor, who } = require('./lib'),
  { rotate } = require('./items'),
  options = require('./options'),
  packs = require('./packs'),
  say = require('./say');
// For a draft that has none of its own: a magic wand
const ICON = '<path d="M7 41l22-22"/><path d="M34 5v8M34 21v2M25 14h2M39 14h4M41 7l-2 2M27 7l2 2M41 21l-2-2"/>';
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
  // Is it on the menu? One that was picked and is about to start stays, whatever the host does with its pack.
  listed = (c, id) => packs.isOn(c, id) || !!(c.S.menu && c.S.menu.result && c.S.menu.result.id === id),
  okay = (c, id) => id === 'random' || (isGame(c, id) && listed(c, id) && on(c).length >= c.games[id].min);
const fansOf = (c, id) => c.around.filter(p => p.favs.includes(id));
const fresh = (c, id) => !!c.games[id].draft;
// Most hearts, then most played, and then the order in index.js. Drafts are apart: those that nobody has played here come first.
const ranked = c => {
  const list = Object.keys(c.games)
      .filter(id => listed(c, id))
      .sort((a, b) => fansOf(c, b).length - fansOf(c, a).length || (c.S.plays[b] || 0) - (c.S.plays[a] || 0)),
    drafts = list.filter(id => fresh(c, id)),
    played = id => !!c.S.plays[id];
  return {
    done: list.filter(id => !fresh(c, id)),
    drafts: [...drafts.filter(id => !played(id)), ...drafts.filter(played)],
  };
};
const isNews = (c, id) => !!(c.S.menu && c.S.menu.order) && !c.S.menu.order.includes(id); // it came while the menu is up
// On the TV one row of drafts is first. All of them there would push the finished games out.
const ROW = 4; // COLUMNS in public/tv.js
const forTv = c => {
  const { done, drafts } = ranked(c),
    list = [...drafts.filter(id => isNews(c, id)), ...drafts.filter(id => !isNews(c, id))]; // somebody is waiting for that one
  return [...list.slice(0, ROW), ...done, ...list.slice(ROW)];
};
const forPhones = c => {
  const { done, drafts } = ranked(c);
  return [...done, ...drafts];
};
// S.menu.stopped: we're here because of that.
exports.STOPPED = say('That game had a problem, so it stopped');
exports.UPDATED = say('Couchbox was updated. Restart the server for the new version');
exports.open = c => {
  // Phones keep this order while the menu is up, so cards don't jump under your thumb; the TV re-sorts as hearts come in.
  c.S.menu = { votes: {}, deadline: 0, result: null, order: forPhones(c) };
};
exports.tooFew = n => (n > 1 ? say('That one needs {n} players', { n }) : say('That one needs 1 player'));
exports.vote = (c, p, id) => {
  const m = c.S.menu;
  if (m.result) return;
  if (!okay(c, id)) return isGame(c, id) && listed(c, id) ? exports.tooFew(c.games[id].min) : undefined;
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
    const can = Object.keys(c.games).filter(k => okay(c, k) && !fresh(c, k)); // a draft only when people ask for it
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
  // The host has just switched off what somebody voted for: they can vote again.
  for (const [who, id] of Object.entries(m.votes)) if (isGame(c, id) && !listed(c, id)) delete m.votes[who];
  if (m.deadline && !Object.keys(m.votes).length) m.deadline = 0;
  if (m.deadline && (c.now >= m.deadline || (on(c).length && deciders(c).every(p => m.votes[p.id])))) exports.decide(c);
};
const cards = (c, order) => [
  ...order.map(id => {
    const { name, blurb, min, color, icon } = c.games[id],
      off = !okay(c, id),
      needs = min > 1 ? say('Needs {n} players', { n: min }) : say('Needs 1 player');
    return {
      id,
      name,
      icon: icon || (fresh(c, id) ? ICON : undefined),
      fresh: fresh(c, id) ? say('New!') : undefined,
      sub: off ? needs : blurb,
      color,
      off,
    };
  }),
  { id: 'random', name: say('Surprise me'), sub: say('Play a random game'), color: '#b8860b', off: false },
];
// Games that the host could switch on: nobody misses what they've never seen.
const hidden = c => {
  const off = packs.off(c);
  if (!off.length || !c.host) return undefined;
  return say('{n} more: {packs}. {name}, tap “More games”', {
    n: off.reduce((n, p) => n + p.games.length, 0),
    packs: say.join(', ', ...off.map(p => p.name)),
    name: c.host.name,
  });
};
exports.tv = c => {
  const m = c.S.menu || { votes: {} };
  return {
    ...(m.stopped && !m.deadline ? { kicker: exports.STOPPED } : {}),
    hidden: hidden(c),
    menu: cards(c, forTv(c)).map(x => ({
      ...x,
      votes: votersFor(c, m.votes, x.id),
      fans: fansOf(c, x.id).map(who),
    })),
    result: m.result || null,
    heartCount: !!c.config.heartCount,
  };
};
exports.phone = (c, p) => {
  const m = c.S.menu || { votes: {} },
    all = forPhones(c),
    known = (m.order || []).filter(id => all.includes(id)),
    order = [...all.filter(id => !known.includes(id)), ...known], // what came while the menu is up goes first: somebody has just made it, or switched it on
    section = known.some(id => !fresh(c, id)) ? known.find(id => fresh(c, id)) : undefined, // where the drafts begin
    mine = m.votes[p.id];
  if (m.result) return { title: c.games[m.result.id].name + '!', note: say('Here we go…') };
  return {
    title: say('What should we play?'),
    note:
      c.outdated && p === c.host
        ? exports.UPDATED
        : mine
          ? say('Tap another to change your vote')
          : m.stopped && !m.deadline
            ? exports.STOPPED
            : say('Everybody votes. Tap your pick!'),
    favs: p.favs,
    more: p === c.host ? [!c.S.begun && options.tonight(c), packs.more(c)].filter(Boolean) : null,
    cards: cards(c, order).map(x => ({
      id: x.id,
      section: x.id === section ? say('New games') : undefined,
      name: x.name,
      icon: x.icon,
      fresh: x.fresh,
      sub: x.sub,
      color: x.color,
      on: x.id === mine,
      off: x.off,
    })),
  };
};
