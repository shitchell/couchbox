// One room: its players, the current screen and game, and everything phones can ask for.
// All state is plain JSON in S and is saved to a file, so new code can be swapped in and a restart resumes mid-round.
// server.js makes a single room; running several means making more of these and routing sockets by code.
const fs = require('fs'),
  crypto = require('crypto');

const COLORS = [
  '#e6194b',
  '#2f7fff',
  '#14a44d',
  '#f58231',
  '#9b30d9',
  '#00a5a5',
  '#e83e9c',
  '#8a6d1d',
  '#5a6acf',
  '#6b8e23',
  '#b5452c',
  '#607d8b',
];
const ICONS = Object.keys(require('./public/avatars'));
const START_BANK = 2000,
  AWAY_MS = 15000, // a phone may lock or change networks for this long before it counts as gone
  TAP_MS = 110, // fastest honking allowed
  COMBO_MS = 450, // taps closer together than this add up to bigger effects
  HORNS = 12;

const makeCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPRSTUVWXYZ'[crypto.randomInt(22)]).join('');
const randomHex = bytes => crypto.randomBytes(bytes).toString('hex');
const clean = (s, max) =>
  String(s == null ? '' : s)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

function loadState(file, log) {
  const fresh = {
    code: makeCode(),
    players: [],
    hostId: null,
    screen: 'lobby', // lobby -> menu -> game -> final -> menu
    gameId: null,
    g: null, // the running game's own state
    used: {}, // questions already asked
    plays: {}, // game id -> times played, for the menu's order
    pausedAt: 0,
  };
  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    log('resumed', saved.code, saved.screen);
    return { ...fresh, ...saved };
  } catch (e) {
    if (e.code !== 'ENOENT') log('state unreadable', e.message);
    return fresh;
  }
}

// code: the hot-reloaded modules from games/index.js (its fields are replaced on reload)
// address: () => ({url, qr}); defaults: starting values for settings; speed: tests shorten the timers
module.exports = function createRoom({ file, history, code, address, geo, log, defaults = {}, speed = 1 }) {
  const S = loadState(file, log),
    clients = new Set(), // sockets: {pid} for a phone that joined, {tv: true} for a TV
    seen = Object.fromEntries(S.players.map(p => [p.id, Date.now()])), // last time connected; after a restart, give everyone time to come back
    taps = {}; // player id -> {at, n}

  // ---- who's here
  const player = id => S.players.find(p => p.id === id);
  const online = p => Date.now() - (seen[p.id] || 0) < AWAY_MS;
  const playing = () => S.players.filter(p => online(p) && !p.sit);
  const host = () => {
    const h = player(S.hostId);
    return h && online(h) ? h : S.players.find(online) || h;
  };
  const game = () => (S.screen === 'game' ? code.games[S.gameId] : null);
  const running = () => (S.pausedAt ? null : game());
  const inGame = p => !!S.g && S.g.ids.includes(p.id) && !p.sit;
  // Makes a game's choices (location, table): the host, or somebody playing if the host is sitting out.
  const lead = () => {
    const h = host();
    return h && inGame(h) ? h : S.players.find(p => inGame(p) && online(p)) || h;
  };

  // What every game function receives.
  function ctx() {
    const ids = S.g ? S.g.ids : S.players.map(p => p.id),
      players = S.players.filter(p => ids.includes(p.id));
    return {
      S,
      g: S.g,
      now: S.pausedAt || Date.now(),
      speed,
      all: S.players, // everyone in the room
      near: S.players.filter(online), // ...who is connected
      players, // everyone who started this game
      here: players.filter(p => !p.sit), // ...and hasn't left it: wait for these
      isOn: p => online(p) && !p.sit,
      byId: id => player(id) || { id, name: '???', color: '#888888', icon: 'ghost', score: 0 },
      host: host(),
      lead: lead(),
      settings: S.settings,
      games: code.games,
      geo,
      ...address(),
      finish,
      quit: toMenu,
    };
  }

  // ---- moving between screens
  // People who jumped in start with 0 points as soon as the game can take them. A game can say "not yet" with busy(c),
  // and set them up (cards, a turn, a fairer starting score) with join(c, p).
  function letIn() {
    const g = running();
    if (!g || (g.busy && g.busy(ctx()))) return;
    for (const id of S.g.waiting.splice(0)) {
      const p = player(id);
      if (!p || p.sit) continue;
      p.score = 0;
      S.g.ids.push(id);
      if (g.join) g.join(ctx(), p);
    }
  }
  function toMenu() {
    const g = game(),
      c = ctx();
    if (g && g.abort) g.abort(c);
    code.bets.refund(c);
    Object.assign(S, { screen: 'menu', g: null, pausedAt: 0 });
    code.menu.open(ctx());
  }
  function startGame(id) {
    const on = playing(),
      { min } = code.games[id];
    if (on.length < min) return 'That one needs ' + min + ' players';
    for (const p of S.players) p.score = 0;
    Object.assign(S, { gameId: id, screen: 'game', menu: null, pausedAt: 0 });
    S.g = {
      uid: randomHex(4),
      waiting: [],
      ids: on.map(p => p.id),
      phase: 'intro',
      deadline: Date.now() + (code.INTRO * 1000) / speed,
    };
    code.bets.open(ctx());
    code.games[id].start(ctx());
    S.plays[id] = (S.plays[id] || 0) + 1;
    log('start', id);
  }
  function finish() {
    const c = ctx(),
      top = Math.max(...c.players.map(p => p.score));
    for (const p of c.players) {
      if (top > 0 && p.score === top) p.wins = (p.wins || 0) + 1;
      if (!game().ownBank) p.bank += Math.max(0, p.score); // points carry over, to spend later
    }
    code.bets.settle(c);
    if (c.players.length > 1)
      history.add(
        S.gameId,
        c.players.map(p => ({ id: p.id, name: p.name, icon: p.icon, color: p.color, score: p.score })),
        S.g.pairs
      );
    S.screen = 'final';
  }

  // Everything a player has besides a name and color; also brings older saved players up to date.
  function fillIn(p) {
    if (!ICONS.includes(p.icon)) {
      const free = ICONS.filter(i => !S.players.some(x => x.icon === i));
      p.icon = free[crypto.randomInt(free.length)];
    }
    p.bank = p.bank == null ? START_BANK : p.bank;
    p.wins = p.wins || 0;
    p.favs = p.favs || [];
  }

  // ---- what phones can send. Returning a string shows it to the sender as an error.
  const named = name => S.players.find(p => p.name.toLowerCase() === name.toLowerCase());
  function join(ws, m) {
    let p = m.token && S.players.find(x => x.token === m.token);
    if (!p) {
      if (m.auto) return send(ws, { t: 'gone' });
      if (clean(m.code, 9).toUpperCase() !== S.code) return 'Wrong code. Check the TV!';
      const name = clean(m.name, 12);
      if (!name) return 'Type your name first';
      p = named(name);
      if (p && online(p)) return 'Somebody already has that name';
      if (!p) {
        if (S.players.length >= COLORS.length) return 'The room is full';
        const color = COLORS.find(c => !S.players.some(x => x.color === c));
        p = { id: randomHex(4), token: randomHex(12), name, color, score: 0 };
        fillIn(p);
        S.players.push(p);
        if (!S.hostId) S.hostId = p.id;
        log('joined', name);
      }
    }
    ws.pid = p.id;
    seen[p.id] = Date.now();
    send(ws, { t: 'token', token: p.token });
  }
  const forEveryone = {
    act(p, m) {
      const a = m.a || {},
        g = running();
      if (!g) return;
      if (S.g.phase === 'intro' && code.bets.isOpen(ctx())) return code.bets.action(ctx(), p, a);
      if (inGame(p)) return g.action(ctx(), p, a);
    },
    vote: (p, m) => (S.screen === 'menu' ? code.menu.vote(ctx(), p, m.game) : undefined),
    profile(p, m) {
      const name = clean(m.name, 12),
        other = named(name);
      if (!name) return 'Type your name first';
      if (other && other !== p) return 'Somebody already has that name';
      p.name = name;
      if (ICONS.includes(m.icon)) p.icon = m.icon;
    },
    history(p, m, ws) {
      const h = history.of(p.id);
      for (const g of h.byGame) g.game = (code.games[g.game] || { name: g.game }).name;
      send(ws, { t: 'history', history: h });
    },
    fav(p, m) {
      if (!Object.hasOwn(Object(code.games), m.game)) return;
      p.favs = p.favs.filter(id => id !== m.game);
      if (m.on) p.favs.push(m.game);
    },
    // One button: leave, come back, or jump into a game that started without you.
    sit(p) {
      const g = game();
      if (!g) p.sit = !p.sit;
      else if (inGame(p)) {
        p.sit = true;
        if (g.leave) g.leave(ctx(), p);
      } else {
        p.sit = false;
        if (!S.g.ids.includes(p.id) && !S.g.waiting.includes(p.id)) S.g.waiting.push(p.id);
        letIn();
      }
    },
    buy(p, m) {
      if (!running()) return;
      const sale = code.shop.buy(ctx(), p, m);
      if (typeof sale === 'string') return sale;
      toTvs({ t: 'say', m: sale.tv, color: sale.color });
      if (sale.to) toPlayer(sale.to, { t: 'say', m: sale.say });
    },
  };
  const forHost = {
    menu: toMenu,
    start(p, m) {
      if (S.screen !== 'game' && Object.hasOwn(Object(code.games), m.game)) return startGame(m.game);
    },
    go() {
      if (S.screen === 'menu') code.menu.decide(ctx());
    },
    set(p, m) {
      if (Object.hasOwn(S.settings, m.id)) S.settings[m.id] = !!m.on;
    },
    kick(p, m) {
      if (S.screen !== 'game' && m.id !== p.id) S.players = S.players.filter(x => x.id !== m.id);
    },
    pause() {
      if (!game()) return;
      if (S.pausedAt) S.g.deadline += Date.now() - S.pausedAt;
      S.pausedAt = S.pausedAt ? 0 : Date.now();
    },
    skip() {
      if (running()) S.g.deadline = 0;
    },
    geo(p, m) {
      const { guess } = geo;
      if (typeof m.lat === 'number' && typeof m.lon === 'number') geo.set(async () => [m.lat, m.lon], m.r);
      else if (m.guess && guess) geo.set(async () => [guess.lat, guess.lon], m.r);
      else {
        const q = clean(m.q, 80);
        if (q.length < 2) return 'Type a town, ZIP code or address';
        geo.search(q, m.r);
      }
    },
  };
  function stick(p, m) {
    const g = game(); // even while paused, or letting go then would be missed (but no dashing)
    if (g && g.input && inGame(p) && !(S.pausedAt && m.d)) g.input(ctx(), p, m);
  }
  function honk(p) {
    const now = Date.now(),
      t = (taps[p.id] = taps[p.id] || { at: 0, n: 0 });
    if (now - t.at < TAP_MS || !S.settings.horns) return;
    if (p.horn == null) p.horn = [...Array(HORNS).keys()].find(i => !S.players.some(x => x.horn === i)) || 0;
    t.n = now - t.at < COMBO_MS ? t.n + 1 : 1;
    t.at = now;
    const n = S.settings.shake ? t.n : Math.min(t.n, 4); // the TV shakes from 5
    toTvs({ t: 'horn', id: p.id, name: p.name, color: p.color, icon: p.icon, snd: p.horn, n });
  }

  // ---- sockets
  const send = (ws, o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
  const toTvs = o => clients.forEach(ws => ws.tv && send(ws, o));
  const toPlayer = (id, o) => clients.forEach(ws => ws.pid === id && send(ws, o));
  // A game is nearby when its TV is open on the same network as this visitor.
  const nearby = ws => (ws.net && [...clients].some(t => t.tv && t.net === ws.net) ? S.code : null);

  function message(ws, m) {
    const p = player(ws.pid);
    if (m.t === 'j') return p && stick(p, m); // joystick and horn: too frequent to redraw screens for
    if (m.t === 'horn') return p && honk(p);
    const run = (table, ...args) => (Object.hasOwn(table, m.t) ? table[m.t](...args) : undefined);
    let error;
    if (m.t === 'tv') ws.tv = true;
    else if (m.t === 'join') error = join(ws, m);
    else if (p && (host() === p || (m.t === 'geo' && lead() === p)))
      error = run(forEveryone, p, m, ws) || run(forHost, p, m);
    else if (p) error = run(forEveryone, p, m, ws);
    if (typeof error === 'string') send(ws, { t: 'err', m: error });
    flush();
  }
  const attempt = (what, fn) => {
    try {
      fn();
    } catch (e) {
      logOnce(what, e);
    }
  };
  let lastError = '';
  function logOnce(what, e) {
    if (e.stack === lastError) return;
    lastError = e.stack;
    log('!!', what, e.stack);
  }

  // Send each screen its view, if it changed since last time.
  let clientVersion = 0;
  function flush() {
    save();
    const c = ctx(),
      timed = S.screen === 'game' ? S.g : S.screen === 'menu' ? S.menu : null,
      shared = {
        t: 'view',
        ver: clientVersion,
        uid: S.g ? S.g.uid : null,
        paused: !!S.pausedAt,
        deadline: timed ? timed.deadline : 0,
      };
    for (const ws of clients)
      attempt('view', () => {
        const p = player(ws.pid),
          v = ws.tv ? code.screens.tv(c) : p ? code.screens.phone(c, p) : { join: true, near: nearby(ws) },
          json = JSON.stringify({ ...shared, v });
        if (json === ws.sent) return;
        ws.sent = json;
        send(ws, { ...shared, v, now: c.now });
      });
  }
  let saved = '';
  function save() {
    const json = JSON.stringify(S);
    if (json === saved) return;
    saved = json;
    fs.writeFileSync(file + '.tmp', json);
    fs.renameSync(file + '.tmp', file);
  }

  // Call after the hot-reloaded code changes.
  function reloaded() {
    const on = Object.fromEntries(code.settings.LIST.map(x => [x.id, true]));
    S.settings = { ...on, ...defaults, ...S.settings };
  }
  S.players.forEach(fillIn);
  reloaded();

  return {
    connect(ws) {
      clients.add(ws);
    },
    disconnect(ws) {
      clients.delete(ws);
      const p = player(ws.pid);
      if (p) attempt('close', () => stick(p, { x: 0, y: 0 })); // don't keep rolling
    },
    message: (ws, m) => attempt('message', () => message(ws, m)),
    // About 5 times a second: clocks and phases.
    tick() {
      for (const ws of clients) if (ws.pid) seen[ws.pid] = Date.now();
      attempt('tick', () => {
        if (running()) {
          running().tick(ctx());
          if (S.screen === 'game') letIn();
          if (S.screen === 'game') code.bets.tick(ctx());
        } else if (S.screen === 'menu') {
          const id = code.menu.tick(ctx());
          if (id && startGame(id)) code.menu.open(ctx());
        }
      });
      flush();
    },
    // About 30 times a second: movement, for the TVs only.
    frame(seconds) {
      const g = running();
      if (!g || !g.frame) return;
      attempt('frame', () => {
        const f = g.frame(ctx(), seconds * speed);
        if (!f) return;
        const json = JSON.stringify({ t: 'f', f });
        for (const ws of clients) if (ws.tv && ws.readyState === 1 && ws.bufferedAmount < 20000) ws.send(json);
      });
    },
    flush: () => attempt('flush', flush),
    reloaded,
    setClientVersion(v) {
      clientVersion = v;
    },
    get code() {
      return S.code;
    },
  };
};
