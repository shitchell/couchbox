// The web server: pages, sockets, live code reloading, and working out which address to put on the TV.
// The game itself is in room.js and games/.
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  dgram = require('dgram'),
  os = require('os');
const { WebSocketServer } = require('ws'),
  QR = require('qrcode');
const geo = require('./geo'),
  net = require('./net'),
  createRoom = require('./room'),
  openHistory = require('./history');

const CONFIG = JSON.parse(fs.readFileSync(process.env.CONFIG || path.join(__dirname, 'config.json'), 'utf8')),
  PORT = +process.env.PORT || 8080,
  STATE = process.env.STATE || path.join(__dirname, 'state.json'),
  GAMES = path.join(__dirname, 'games'),
  PUBLIC = path.join(__dirname, 'public');
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ---- live reloading: saving a file in games/ swaps the rules in place; public/ reloads every screen
const code = {};
function loadGames() {
  const old = {};
  for (const k of Object.keys(require.cache))
    if (k.startsWith(GAMES + path.sep)) {
      old[k] = require.cache[k];
      delete require.cache[k];
    }
  try {
    Object.assign(code, require(path.join(GAMES, 'index.js')));
    log('games loaded:', Object.keys(code.games).join(', '));
  } catch (e) {
    Object.assign(require.cache, old);
    if (!code.games) throw e;
    log('!! LOAD FAILED, keeping old code:', e.stack);
  }
}
const newestChange = dir => Math.max(...fs.readdirSync(dir).map(f => fs.statSync(path.join(dir, f)).mtimeMs));
function onChange(dir, fn) {
  let timer;
  fs.watch(dir, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        fn();
        room.flush();
      } catch (e) {
        log('!! reload', e.message);
      }
    }, 300);
  });
}
loadGames();

const address = { url: '', qr: '' };
const room = createRoom({
  file: STATE,
  history: openHistory(path.join(path.dirname(STATE), 'history.jsonl'), log),
  code,
  address: () => address,
  geo,
  log,
  defaults: process.env.BETS === '0' ? { bets: false } : {},
  speed: +process.env.SPEED || 1,
});
room.setClientVersion(newestChange(PUBLIC));
onChange(GAMES, () => {
  loadGames();
  room.reloaded();
});
onChange(PUBLIC, () => {
  room.setClientVersion(newestChange(PUBLIC));
  log('client code changed, reloading screens');
});

// ---- the address on the TV, checked now and then in case the network changes
function showAddress(ip) {
  const url = CONFIG.url || 'http://' + ip + (PORT === 80 ? '' : ':' + PORT);
  if (url === address.url) return;
  address.url = url;
  log('address', url);
  QR.toString(url + '/?c=' + room.code, { type: 'svg', margin: 1 }).then(svg => {
    address.qr = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
    room.flush();
  });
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
    res.writeHead(e ? 404 : 200, { 'Content-Type': e ? 'text/plain' : type, 'Cache-Control': cache });
    res.end(e ? 'not found' : data);
  });
}
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0],
    agent = req.headers['user-agent'] || '',
    name = path.basename(url); // basename: nothing outside these folders can be asked for
  if (url.startsWith('/geo/') && geo.isPublic(name)) return serve(res, path.join(geo.dir, name), 'max-age=86400');
  if (url === '/tv' || (url === '/' && IS_TV.test(agent))) {
    log('TV browser:', agent);
    return serve(res, path.join(PUBLIC, 'tv.html'), 'no-store');
  }
  serve(res, path.join(PUBLIC, url === '/' ? 'play.html' : name), 'no-store');
});

// ---- sockets
const wss = new WebSocketServer({ server, maxPayload: 400000 });
wss.on('connection', (ws, req) => {
  ws.net = net.network(net.clientIp(req, CONFIG.trustProxy));
  ws.missed = 0;
  room.connect(ws);
  ws.on('error', () => {});
  ws.on('pong', () => {
    ws.missed = 0;
  });
  ws.on('close', () => room.disconnect(ws));
  ws.on('message', data => {
    let m;
    try {
      m = JSON.parse(data);
    } catch {
      return;
    }
    if (m && typeof m === 'object') room.message(ws, m);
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

setInterval(room.tick, 200);
let lastFrame = Date.now();
setInterval(() => {
  const now = Date.now();
  room.frame(Math.min(0.1, (now - lastFrame) / 1000)); // after a hiccup, slow down rather than jump
  lastFrame = now;
}, 33);

server.listen(PORT, () => log('listening on', PORT));
geo.upgrade();
