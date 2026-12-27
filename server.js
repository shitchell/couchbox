// The web server: pages, sockets, live code reloading, and working out which address to put on the TV.
// Rooms are in rooms.js and room.js, and the games in games/.
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  dgram = require('dgram'),
  os = require('os');
const { WebSocketServer } = require('ws'),
  QR = require('qrcode');
const config = require('./config'),
  css = require('./css'),
  geo = require('./geo'),
  net = require('./net'),
  openKeeper = require('./bots/keeper'),
  openRooms = require('./rooms');

const PORT = +process.env.PORT || 8080,
  ROOMS = process.env.ROOMS || path.join(__dirname, 'rooms'),
  GAMES = path.join(__dirname, 'games'),
  PUBLIC = path.join(__dirname, 'public');
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const CONFIG = config.read(
  JSON.parse(fs.readFileSync(process.env.CONFIG || path.join(__dirname, 'config.json'), 'utf8')),
  name => log('config.json: ' + name + ' makes no sense, using the default')
);

// ---- live reloading: saving a file in games/ swaps the rules in place; public/ reloads every screen
const parts = {};
function loadGames() {
  const old = {};
  for (const k of Object.keys(require.cache))
    if (k.startsWith(GAMES + path.sep)) {
      old[k] = require.cache[k];
      delete require.cache[k];
    }
  try {
    Object.assign(parts, require(path.join(GAMES, 'index.js')));
    log('games loaded:', Object.keys(parts.games).join(', '));
    return true;
  } catch (e) {
    Object.assign(require.cache, old);
    if (!parts.games) throw e;
    log('!! LOAD FAILED, keeping old code:', e.stack);
  }
}
// games/ and the folders in it, such as games/lang/tl
const folders = dir => [
  dir,
  ...fs
    .readdirSync(dir, { withFileTypes: true })
    .filter(f => f.isDirectory())
    .flatMap(f => folders(path.join(dir, f.name))),
];
const newestChange = dir => Math.max(...fs.readdirSync(dir).map(f => fs.statSync(path.join(dir, f)).mtimeMs));
function onChange(dir, fn) {
  let timer;
  let watchers = [];
  function watch() {
    for (const w of watchers) w.close();
    watchers = folders(dir).map(d => fs.watch(d, changed).on('error', () => {})); // it's gone
  }
  watch();
  function changed() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        watch(); // afresh: folders come and go
        fn();
        rooms.flush();
      } catch (e) {
        log('!! reload', e.message);
      }
    }, 300);
  }
}
loadGames();

const qrs = {}; // room code -> QR picture for the current address
let url = '';
function qrFor(code) {
  if (qrs[code] == null) {
    qrs[code] = ''; // being drawn
    if (url)
      QR.toString(url + '/?c=' + code, { type: 'svg', margin: 1 }).then(svg => {
        qrs[code] = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
        rooms.flush();
      });
  }
  return qrs[code];
}
const keeper = openKeeper({ address: () => 'http://127.0.0.1:' + PORT, log });
const rooms = openRooms({
  dir: ROOMS,
  parts,
  address: code => ({ url, qr: qrFor(code) }),
  geo,
  log,
  keeper,
  defaults: process.env.BETS === '0' ? { bets: false, roundBets: false } : {},
  speed: +process.env.SPEED || 1,
  config: CONFIG,
});
if (!process.env.ROOMS) rooms.adopt(path.join(__dirname, 'state.json'), path.join(__dirname, 'history.jsonl'));
let cssVars;
const readCssVars = () => {
  const text = fs.readFileSync(path.join(PUBLIC, 'vars.css'), 'utf8');
  cssVars = css.read(text, name => log('!! vars.css uses ' + name + ', which isn’t above it'));
};
readCssVars();
rooms.setClientVersion(newestChange(PUBLIC));
onChange(GAMES, () => {
  if (loadGames()) keeper.restart(); // the host's bots use the questions and rules too
  rooms.reloaded();
});
onChange(PUBLIC, () => {
  readCssVars();
  rooms.setClientVersion(newestChange(PUBLIC));
  log('client code changed, reloading screens');
});

// ---- the address on the TV, checked now and then in case the network changes
function showAddress(ip) {
  const now = CONFIG.url || 'http://' + ip + (PORT === 80 ? '' : ':' + PORT);
  if (now === url) return;
  url = now;
  log('address', url);
  for (const code of Object.keys(qrs)) delete qrs[code];
  rooms.flush();
}
function findAddress() {
  const s = dgram.createSocket('udp4');
  let done = false;
  const found = routed => {
    if (done) return;
    done = true;
    try {
      s.close();
    } catch {
      // already closed
    }
    showAddress(net.pickAddress(routed, os.networkInterfaces()));
  };
  s.on('error', () => found(null)); // no internet: still fine on a local network
  try {
    s.connect(53, '1.1.1.1', e => found(e ? null : s.address().address)); // only picks a route; nothing is sent
  } catch {
    found(null);
  }
}
findAddress();
setInterval(findAddress, 15000);

// ---- pages
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
};
const IS_TV = /SMART-TV|SmartTV|Tizen.*TV|Web0S/i;
function serve(res, file, cache) {
  fs.readFile(file, (e, data) => {
    const type = TYPES[path.extname(file)] || 'text/plain';
    if (!e && /\.(css|js)$/.test(file))
      data = css.fill(data.toString(), cssVars, name => log('!! ' + path.basename(file) + ': no variable ' + name));
    res.writeHead(e ? 404 : 200, { 'Content-Type': e ? 'text/plain' : type, 'Cache-Control': cache });
    res.end(e ? 'not found' : data);
  });
}
const server = http.createServer((req, res) => {
  const page = req.url.split('?')[0],
    agent = req.headers['user-agent'] || '',
    name = path.basename(page); // basename: nothing outside these folders can be asked for
  if (page.startsWith('/geo/') && geo.isPublic(name)) return serve(res, path.join(geo.dir, name), 'max-age=86400');
  if (page === '/tv' || (page === '/' && IS_TV.test(agent))) {
    log('TV browser:', agent);
    return serve(res, path.join(PUBLIC, 'tv.html'), 'no-store');
  }
  serve(res, path.join(PUBLIC, page === '/' ? 'play.html' : name), 'no-store');
});

// ---- sockets
const MAX_SOCKETS = 60, // per network, for strangers
  MAX_MESSAGES = 300, // per socket per second
  sockets = {},
  wss = new WebSocketServer({ server, maxPayload: 400000 });
wss.on('connection', (ws, req) => {
  ws.ip = net.clientIp(req, CONFIG.trustProxy);
  ws.net = net.network(ws.ip);
  sockets[ws.net] = (sockets[ws.net] || 0) + 1;
  ws.on('close', () => {
    if (!--sockets[ws.net]) delete sockets[ws.net];
  });
  if (ws.net !== 'lan' && sockets[ws.net] > MAX_SOCKETS) return ws.terminate();
  let second = 0,
    messages = 0; // in this second
  ws.missed = 0;
  rooms.connect(ws);
  ws.on('error', () => {});
  ws.on('pong', () => {
    ws.missed = 0;
  });
  ws.on('close', () => rooms.disconnect(ws));
  ws.on('message', data => {
    let m;
    try {
      m = JSON.parse(data);
    } catch {
      return;
    }
    if (!m || typeof m !== 'object') return;
    const now = Math.floor(Date.now() / 1000);
    messages = now === second ? messages + 1 : 1;
    second = now;
    if (messages > MAX_MESSAGES) return ws.terminate();
    try {
      rooms.message(ws, m);
    } catch (e) {
      log('!! message', e.stack); // anybody can send anything: it mustn't stop the server
    }
  });
});
// Clients treat silence as a dead link; also drop sockets that stop answering (locked phones).
setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.missed > 2) {
      ws.terminate();
      continue;
    }
    ws.missed++;
    ws.ping();
    if (ws.readyState === 1) ws.send('{"t":"hb"}');
  }
}, 4000);

setInterval(rooms.tick, 200);
let lastFrame = Date.now();
setInterval(() => {
  const now = Date.now();
  rooms.frame(Math.min(0.1, (now - lastFrame) / 1000)); // after a hiccup, slow down rather than jump
  lastFrame = now;
}, 33);

server.listen(PORT, () => log('listening on', PORT));
