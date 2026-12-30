// For tests: what a game gets from the room, without a room. fakeGame({ n: 3, game: 'maze' }) gives w:
//   w.c      everything ctx() in room.js gives. "node test/fake.js" compares them
//   w.S, w.all, w.g, w.over     the room's state, its people, the game's own state, and whether it called finish() or quit()
//   w.now, w.pass(secs), w.away     the clock, and the ids of who isn't connected
// c looks at all of that again each time, so a test can change it, or let somebody sit (p.sit), and go on with the same c.
// n: how many people. players: or who, as ids, or with what should be different about them. game: an id, or a made-up one. S, g: what
// should be in there. settings, config: what isn't as usual. Anything else (geo, memory, isOn...) comes instead of what's in c.
const assert = require('assert'),
  { STANDARD } = require('../config');
const NOWHERE = { data: null, picks: 0, state: 'none', msg: '', guess: null, fresh: () => false, guessNow() {} };
const fill = (o, usual) => {
  for (const k in usual) if (!(k in o)) o[k] = usual[k];
  return o;
};
const OWN = ['n', 'players', 'game', 'S', 'g', 'settings', 'config', 'now'];
exports.fakeGame = (given = {}) => {
  const { n = 3, players, game = null, S = {}, g = {}, settings, config, now = 0 } = given;
  // Asked for each time, as some tests load the games anew
  const { games: real, options, NO_GAME } = require('../games'),
    { complete } = require('../games/every-game'),
    made = game && typeof game === 'object',
    games = made ? { ...real, x: complete(game) } : real;
  const all = (players || Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'N' + i }))).map(p =>
    fill(typeof p === 'string' ? { id: p } : p, {
      name: p.name || p.id || p,
      color: '#000000',
      icon: 'cat',
      score: 0,
      bank: 2000,
      favs: [],
      prefs: { units: 'auto' },
    })
  );
  fill(S, { screen: game ? 'game' : 'menu', gameId: made ? 'x' : game, used: {}, plays: {} });
  S.players = all;
  S.g = g && fill(g, { ids: all.map(p => p.id), waiting: [], phase: 'intro', deadline: 0 });
  const w = {
    S,
    all,
    now,
    over: false,
    away: new Set(),
    pass: secs => (w.now += secs * 1000),
    get g() {
      return S.g;
    },
  };
  const online = p => !w.away.has(p.id),
    playing = p => !S.g || S.g.ids.includes(p.id),
    first = list => list.find(p => !p.bot) || list[0],
    end = () => (w.over = true);
  let decided, chosen;
  const decide = () => (decided = decided || options.decide(c));
  const c = {
    S,
    get g() {
      return S.g;
    },
    set g(to) {
      S.g = to;
    },
    get now() {
      return w.now;
    },
    set now(to) {
      w.now = to;
    },
    speed: 1,
    all,
    get near() {
      return all.filter(online);
    },
    around: all,
    colors: ['#e6194b', '#2f7fff', '#14a44d'],
    get players() {
      return all.filter(playing);
    },
    get here() {
      return all.filter(p => playing(p) && !p.sit);
    },
    isOn: p => online(p) && !p.sit,
    delay: () => 0,
    connected: online,
    practice: false,
    byId: id => all.find(p => p.id === id) || { id, name: '???', color: '#888888', icon: 'ghost', score: 0, prefs: {} },
    get host() {
      return first(all.filter(online)) || all[0];
    },
    get lead() {
      const can = all.filter(p => online(p) && playing(p) && !p.sit);
      return can.find(p => !p.bot && !p.little) || first(can) || c.host;
    },
    tv: true,
    tvs: 1,
    started: {},
    outdated: false,
    get settings() {
      return (chosen = chosen || { ...decide().room, ...settings }); // the same one each time, so a test can change it
    },
    get packs() {
      return decide().packs;
    },
    config: { ...STANDARD, ...config },
    memory: { of: () => ({}), saw() {} },
    games,
    get game() {
      return c.games[S.gameId] || NO_GAME;
    },
    geo: NOWHERE,
    url: 'http://x',
    qr: '',
    finish: end,
    quit: end,
  };
  w.c = c;
  const more = Object.getOwnPropertyDescriptors(given); // so that a getter stays one
  for (const k of OWN) delete more[k];
  Object.defineProperties(c, more);
  // Or it would be ignored without a word
  const set = k => () => assert.fail('c.' + k + ' can’t be set: change S, away or somebody’s sit');
  for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(c)))
    if (d.get && !d.set) Object.defineProperty(c, k, { ...d, set: set(k) });
  return w;
};

// ---- is that all, and the same kind of things?
if (require.main === module) {
  const { open, parts } = require('./pretend-room'),
    { maze } = parts.games,
    { tick } = maze,
    r = open('FAKE'),
    ann = r.join('Ann');
  let real;
  maze.tick = c => tick((real = c));
  ann.say({ t: 'start', game: 'maze' });
  r.wait();
  const { c } = exports.fakeGame({ n: 1, game: 'maze' }),
    kinds = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, Array.isArray(o[k]) ? 'list' : typeof o[k]])); // prettier-ignore
  assert.deepEqual(kinds(c), kinds(real), 'c in fake.js isn’t what ctx() in room.js gives');
  assert.deepEqual(Object.keys(c.settings), Object.keys(real.settings));
  assert.equal(c.game, maze);
  console.log('PASS');
  process.exit();
}
