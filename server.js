// Couchbox: one room, TV + phones over WebSocket.
// All state is plain JSON in S (saved to state.json), so games/ hot-swaps in place
// and a full server restart resumes mid-round.
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  dgram = require('dgram');
const { WebSocketServer } = require('ws'),
  QR = require('qrcode'),
  crypto = require('crypto'),
  os = require('os'),
  geo = require('./geo'),
  net = require('./net');
const CONFIG = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
const PORT = +process.env.PORT || 8080;
const STATE = process.env.STATE || path.join(__dirname, 'state.json');
const SPEED = +process.env.SPEED || 1; // tests shorten the timers
const GAMES = path.join(__dirname, 'games'),
  PUB = path.join(__dirname, 'public');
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
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

let S = {
  code: Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPRSTUVWXYZ'[crypto.randomInt(22)]).join(''),
  players: [],
  hostId: null,
  screen: 'lobby',
  gameId: null,
  g: null,
  used: {},
  pausedAt: 0,
};
try {
  S = JSON.parse(fs.readFileSync(STATE, 'utf8'));
  log('resumed', S.code, S.screen);
} catch (e) {
  if (e.code !== 'ENOENT') log('state unreadable', e.message);
}

const START_BANK = 2000;
// Points weren't kept before the bank existed, so earlier wins are credited at 1000 each.
for (const p of S.players) if (p.bank == null) p.bank = START_BANK + 1000 * (p.wins || 0);

// ---- hot-reloaded code ----
let games = {},
  screens = null,
  menu = null,
  bets = null,
  shop = null,
  ver = 0;
function loadGames() {
  const old = {};
  for (const k of Object.keys(require.cache))
    if (k.startsWith(GAMES + path.sep)) {
      old[k] = require.cache[k];
      delete require.cache[k];
    }
  try {
    const idx = require(path.join(GAMES, 'index.js'));
    games = idx.games;
    screens = idx.screens;
    menu = idx.menu;
    bets = idx.bets;
    shop = idx.shop;
    S.settings = {
      ...Object.fromEntries(idx.settings.LIST.map(x => [x.id, x.id !== 'bets' || process.env.BETS !== '0'])),
      ...S.settings,
    };
    log('games loaded:', Object.keys(games).join(', '));
  } catch (e) {
    Object.assign(require.cache, old);
    log('!! LOAD FAILED, keeping old code:', e.stack);
    if (!screens) throw e;
  }
}
const pubVer = () => {
  ver = Math.max(...fs.readdirSync(PUB).map(f => fs.statSync(path.join(PUB, f)).mtimeMs));
};
loadGames();
pubVer();
function watch(dir, fn) {
  let t;
  fs.watch(dir, () => {
    clearTimeout(t);
    t = setTimeout(() => {
      try {
        fn();
        flush();
      } catch (e) {
        log('!! reload', e.message);
      }
    }, 300);
  });
}
watch(GAMES, loadGames);
watch(PUB, () => {
  pubVer();
  log('client code changed, reloading screens');
});

// ---- address + QR ----
let url = '',
  qr = '';
function findUrl() {
  const s = dgram.createSocket('udp4');
  let done = false;
  const use = routed => {
    if (done) return;
    done = true;
    try {
      s.close();
    } catch (e) {}
    const ip = net.pickAddress(routed, os.networkInterfaces()),
      u = CONFIG.url || 'http://' + ip + (PORT === 80 ? '' : ':' + PORT);
    if (u === url) return;
    url = u;
    log('address', url);
    QR.toString(url + '/?c=' + S.code, { type: 'svg', margin: 1 }).then(x => {
      qr = 'data:image/svg+xml;base64,' + Buffer.from(x).toString('base64');
      flush();
    });
  };
  s.on('error', () => use(null)); // no internet: still fine on a local network
  try {
    s.connect(53, '1.1.1.1', e => use(e ? null : s.address().address));
  } catch (e) {
    use(null);
  } // UDP connect only picks a route; nothing is sent
}
findUrl();
setInterval(findUrl, 15000);

// ---- context handed to games ----
const seen = {}; // player id -> last time connected
const isOn = p => Date.now() - (seen[p.id] || 0) < 15000;
const host = () => {
  const h = S.players.find(p => p.id === S.hostId);
  return h && isOn(h) ? h : S.players.find(isOn) || h;
};
function ctx() {
  const now = S.pausedAt || Date.now(),
    ids = S.g ? S.g.ids : S.players.map(p => p.id);
  return {
    S,
    g: S.g,
    now,
    speed: SPEED,
    all: S.players,
    players: S.players.filter(p => ids.includes(p.id)),
    byId: id => S.players.find(p => p.id === id) || { id, name: '???', color: '#888', score: 0 },
    host: host(),
    isOn: p => isOn(p) && !p.sit,
    near: S.players.filter(isOn),
    here: S.players.filter(p => ids.includes(p.id) && !p.sit),
    settings: S.settings,
    games,
    url,
    qr,
    finish,
    geo,
  };
}
function finish() {
  const top = Math.max(...ctx().players.map(p => p.score));
  if (top > 0) for (const p of ctx().players) if (p.score === top) p.wins = (p.wins || 0) + 1;
  if (!games[S.gameId].ownBank) for (const p of ctx().players) p.bank = (p.bank || 0) + Math.max(0, p.score); // points carry over, to spend at poker
  bets.settle(ctx());
  S.screen = 'final';
}

// ---- http ----
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};
const server = http.createServer((req, res) => {
  const p = req.url.split('?')[0],
    ua = req.headers['user-agent'] || '';
  let f = path.basename(p);
  if (p.startsWith('/geo/') && /^(map|p)-[\w-]+\.(json|jpg)$/.test(f))
    return fs.readFile(path.join(geo.dir, f), (e, d) => {
      res.writeHead(e ? 404 : 200, {
        'Content-Type': f.endsWith('jpg') ? 'image/jpeg' : 'application/json',
        'Cache-Control': 'max-age=86400',
      });
      res.end(e ? '' : d);
    });
  if (p === '/tv' || (p === '/' && /SMART-TV|SmartTV|Tizen.*TV|Web0S/i.test(ua))) {
    f = 'tv.html';
    log('TV browser:', ua);
  } else if (p === '/') f = 'play.html';
  fs.readFile(path.join(PUB, f), (e, d) => {
    res.writeHead(e ? 404 : 200, {
      'Content-Type': TYPES[path.extname(f)] || 'text/plain',
      'Cache-Control': 'no-store',
    });
    res.end(e ? 'not found' : d);
  });
});

// ---- sockets ----
const wss = new WebSocketServer({ server, maxPayload: 400000 });
const send = (ws, o) => {
  if (ws.readyState === 1) ws.send(JSON.stringify(o));
};
let saved = '';
function save() {
  const j = JSON.stringify(S);
  if (j === saved) return;
  saved = j;
  fs.writeFileSync(STATE + '.tmp', j);
  fs.renameSync(STATE + '.tmp', STATE);
}
function flush() {
  const c = ctx();
  for (const ws of wss.clients) {
    try {
      const p = ws.pid && S.players.find(x => x.id === ws.pid);
      const v = ws.tv ? screens.tv(c) : p ? screens.phone(c, p) : { join: true, near: nearby(ws) };
      const o = {
        t: 'view',
        v,
        ver,
        paused: !!S.pausedAt,
        deadline:
          S.screen === 'game'
            ? S.g.deadline
            : S.screen === 'menu' && S.menu
              ? S.menu.deadline
              : S.screen === 'bets'
                ? S.bet.deadline
                : 0,
      };
      const j = JSON.stringify(o);
      if (j === ws.sent) continue;
      ws.sent = j;
      o.now = c.now;
      send(ws, o);
    } catch (e) {
      logOnce('view', e);
    }
  }
  save();
}
let lastErr = '';
function logOnce(w, e) {
  if (e.stack !== lastErr) {
    lastErr = e.stack;
    log('!!', w, e.stack);
  }
}

const clean = (s, n) =>
  String(s == null ? '' : s)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
const playing = () => S.players.filter(p => isOn(p) && !p.sit);
function startGame(id) {
  // first the side bets, then the game
  if (playing().length < games[id].min) return 'That one needs ' + games[id].min + ' players';
  S.pausedAt = 0;
  if (!bets.worth(ctx(), id)) {
    S.bet = null;
    return begin(id);
  }
  S.screen = 'bets';
  S.menu = null;
  S.g = null;
  bets.open(ctx(), id);
}
function begin(id) {
  const on = playing();
  if (on.length < games[id].min) {
    S.bet = null;
    S.screen = 'menu';
    S.g = null;
    menu.open(ctx());
    return 'That one needs ' + games[id].min + ' players';
  }
  S.players.forEach(x => {
    x.score = 0;
  });
  S.gameId = id;
  S.screen = 'game';
  S.menu = null;
  S.g = { ids: on.map(x => x.id), phase: 'intro', deadline: Date.now() + 14000 / SPEED };
  bets.lock(ctx());
  games[id].start(ctx());
  log('start', id);
}
const say = (o, id) => {
  for (const ws of wss.clients) if (id ? ws.pid === id : ws.tv) send(ws, { t: 'say', ...o });
};
function handle(ws, m) {
  if (m.t === 'tv') {
    ws.tv = true;
    return;
  }
  if (m.t === 'join') {
    let p = m.token && S.players.find(x => x.token === m.token);
    if (!p) {
      if (m.auto) return send(ws, { t: 'gone' });
      if (clean(m.code, 9).toUpperCase() !== S.code) return 'Wrong code. Check the TV!';
      const name = clean(m.name, 12);
      if (!name) return 'Type your name first';
      p = S.players.find(x => x.name.toLowerCase() === name.toLowerCase());
      if (p && isOn(p)) return 'Somebody already has that name';
      if (!p) {
        if (S.players.length >= COLORS.length) return 'The room is full';
        const color = COLORS.find(c => !S.players.some(x => x.color === c));
        p = {
          id: crypto.randomBytes(4).toString('hex'),
          token: crypto.randomBytes(12).toString('hex'),
          name,
          color,
          score: 0,
          wins: 0,
          bank: START_BANK,
        };
        S.players.push(p);
        if (!S.hostId) S.hostId = p.id;
        log('joined', name);
      }
    }
    ws.pid = p.id;
    seen[p.id] = Date.now();
    return send(ws, { t: 'token', token: p.token });
  }
  const p = S.players.find(x => x.id === ws.pid);
  if (!p) return;
  const isHost = host() === p;
  if (m.t === 'sit') {
    p.sit = !p.sit;
    const g = S.screen === 'game' && games[S.gameId];
    if (g && p.sit && g.leave && S.g.ids.includes(p.id)) g.leave(ctx(), p);
    return;
  }
  if (m.t === 'buy') {
    if (!realtime()) return;
    const r = shop.buy(ctx(), p, m);
    if (typeof r === 'string') return r;
    say({ m: r.tv, color: r.color });
    if (r.to) say({ m: r.say }, r.to);
    return;
  }
  if (m.t === 'act' && S.screen === 'bets') return bets.action(ctx(), p, m.a || {});
  if (m.t === 'act') {
    if (S.screen === 'game' && !S.pausedAt && S.g.ids.includes(p.id) && !p.sit)
      return games[S.gameId].action(ctx(), p, m.a || {});
    return;
  }
  if (m.t === 'vote') return S.screen === 'menu' ? menu.vote(ctx(), p, m.game) : undefined;
  if (!isHost) return;
  if (m.t === 'geo') {
    if (typeof m.lat === 'number' && typeof m.lon === 'number') {
      geo.set(async () => [m.lat, m.lon], m.r);
      return;
    }
    if (m.guess) {
      const u = geo.guess;
      if (u) geo.set(async () => [u.lat, u.lon], m.r);
      return;
    }
    const q = clean(m.q, 80);
    if (q.length < 2) return 'Type a town, ZIP code or address';
    geo.search(q, m.r);
    return;
  }
  if (m.t === 'start' && games[m.game] && ['menu', 'final', 'lobby'].includes(S.screen)) return startGame(m.game);
  if (m.t === 'menu') {
    const g = S.screen === 'game' && games[S.gameId];
    if (g && g.abort) g.abort(ctx());
    bets.refund(ctx());
    S.bet = null;
    S.screen = 'menu';
    S.g = null;
    S.pausedAt = 0;
    menu.open(ctx());
  }
  if (m.t === 'go' && S.screen === 'menu') menu.decide(ctx());
  if (m.t === 'go' && S.screen === 'bets') S.bet.deadline = 0;
  if (m.t === 'set' && Object.hasOwn(S.settings, m.id)) S.settings[m.id] = !!m.on;
  if (m.t === 'kick' && S.screen !== 'game' && m.id !== p.id) S.players = S.players.filter(x => x.id !== m.id);
  if (S.screen !== 'game') return;
  if (m.t === 'pause' && !S.pausedAt) S.pausedAt = Date.now();
  else if (m.t === 'pause') {
    S.g.deadline += Date.now() - S.pausedAt;
    S.pausedAt = 0;
  }
  if (m.t === 'skip' && !S.pausedAt) S.g.deadline = 0;
}
const realtime = () => S.screen === 'game' && !S.pausedAt && games[S.gameId];
function stick(id, m) {
  const g = realtime(),
    p = S.players.find(x => x.id === id);
  if (g && g.input && p && !p.sit && S.g.ids.includes(id)) g.input(ctx(), p, m);
}
const taps = {}; // player id -> {at, n}: quick taps in a row make bigger effects
function horn(id) {
  const p = S.players.find(x => x.id === id),
    now = Date.now(),
    t = (taps[id] = taps[id] || { at: 0, n: 0 });
  if (!p || now - t.at < 110 || !S.settings.horns) return;
  if (p.horn == null) p.horn = [...Array(12).keys()].find(i => !S.players.some(x => x.horn === i)) || 0;
  t.n = now - t.at < 450 ? t.n + 1 : 1;
  t.at = now;
  for (const ws of wss.clients)
    if (ws.tv)
      send(ws, {
        t: 'horn',
        id,
        name: p.name,
        color: p.color,
        snd: p.horn,
        n: S.settings.shake ? t.n : Math.min(t.n, 4),
      });
}
let lastFrame = Date.now();
setInterval(() => {
  const now = Date.now(),
    dt = Math.min(0.1, (now - lastFrame) / 1000) * SPEED,
    g = realtime();
  lastFrame = now;
  if (!g || !g.frame) return;
  try {
    const f = g.frame(ctx(), dt);
    if (f) {
      const j = JSON.stringify({ t: 'f', f });
      for (const ws of wss.clients) if (ws.tv && ws.readyState === 1 && ws.bufferedAmount < 20000) ws.send(j);
    }
  } catch (e) {
    logOnce('frame', e);
  }
}, 33);
// A game is nearby when its TV is open on the same network as this visitor.
const nearby = ws =>
  ws.net && [...wss.clients].some(t => t.tv && t.readyState === 1 && t.net === ws.net) ? S.code : null;
wss.on('connection', (ws, req) => {
  ws.net = net.network(net.clientIp(req, CONFIG.trustProxy));
  ws.on('error', () => {});
  ws.on('pong', () => {
    ws.missed = 0;
  });
  ws.on('close', () => {
    try {
      stick(ws.pid, { x: 0, y: 0 });
    } catch (e) {
      logOnce('close', e);
    }
  });
  ws.on('message', d => {
    try {
      const m = JSON.parse(d);
      if (m.t === 'j') return stick(ws.pid, m); // joystick traffic: no view flush
      if (m.t === 'horn') return horn(ws.pid);
      const err = handle(ws, m);
      if (typeof err === 'string') send(ws, { t: 'err', m: err });
    } catch (e) {
      logOnce('message', e);
    }
    flush();
  });
});
setInterval(() => {
  for (const ws of wss.clients) if (ws.pid && ws.readyState === 1) seen[ws.pid] = Date.now();
  if (S.screen === 'game' && !S.pausedAt)
    try {
      games[S.gameId].tick(ctx());
    } catch (e) {
      logOnce('tick', e);
    }
  if (S.screen === 'bets')
    try {
      if (bets.ready(ctx())) begin(S.bet.game);
    } catch (e) {
      logOnce('bets', e);
    }
  if (S.screen === 'menu')
    try {
      const id = menu.tick(ctx());
      if (id && startGame(id)) menu.open(ctx());
    } catch (e) {
      logOnce('menu', e);
    }
  flush();
}, 200);
// Clients treat silence as a dead link; also drop sockets that stop answering pings (locked phones).
setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.missed > 2) {
      ws.terminate();
      continue;
    }
    ws.missed = (ws.missed || 0) + 1;
    ws.ping();
    send(ws, { t: 'hb' });
  }
}, 4000);
server.listen(PORT, () => log('listening on', PORT));
geo.upgrade();
