// The web server: pages, sockets, live code reloading, and working out which address to put on the TV.
// Rooms are in rooms.js and room.js, and the games in games/.
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  dgram = require('dgram'),
  os = require('os');
const { WebSocketServer } = require('ws'),
  { randomBytes } = require('crypto'),
  QR = require('qrcode');
const config = require('./config'),
  drafts = require('./drafts'),
  packs = require('./packs'),
  pages = require('./pack-pages'),
  css = require('./css'),
  tell = require('./tell'),
  diaries = require('./diary'),
  openProblems = require('./problems'),
  updated = require('./updated'),
  watchdog = require('./watchdog'),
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

// ---- updated while it runs: see updated.js
let old = false; // some of what we're made of isn't what's on the disk any more
updated.remember();
function isOld() {
  if (old || updated.busy()) return old;
  const files = updated.changed();
  if (!files.length) return false;
  old = true;
  const back = updated.comesBack();
  log('!! Couchbox was updated (' + files.join(', ') + '). ' + (back ? 'It starts again between two games.' : 'Restart it: until then it stays as it was.')); // prettier-ignore
  if (!back) rooms.outdated();
  return true;
}
setInterval(() => {
  if (!isOld() || !updated.comesBack() || updated.busy() || rooms.playing()) return;
  log('starting again, with the new version');
  process.exit(updated.CODE);
}, 2000);

// ---- live reloading: saving a file in games/ swaps the rules in place; public/ reloads every screen
const parts = {};
let real = {}; // the games without the drafts
// Questions left out because of their label, each once. Drafts bring their own.
const told = new Set();
function tellWrong() {
  for (const what of parts.labels.wrong)
    if (!told.has(what)) {
      told.add(what);
      log('!! questions:', what);
    }
}
// Returns whether a draft came, went or changed.
function addDrafts() {
  const { games, changed } = drafts.load(parts.kit);
  parts.games = { __proto__: null, ...games, ...real };
  tellWrong();
  return changed;
}
function loadGames() {
  const old = {};
  for (const k of Object.keys(require.cache))
    if (k.startsWith(GAMES + path.sep)) {
      old[k] = require.cache[k];
      delete require.cache[k];
    }
  try {
    Object.assign(parts, require(path.join(GAMES, 'index.js')));
    real = parts.games;
    addDrafts();
    log('games loaded:', Object.keys(parts.games).join(', '));
    log('packs:', parts.packs.summary());
    for (const what of parts.optionsCheck.problems(parts.games)) log('!! options.json:', what); // and it goes on without that
    return true;
  } catch (e) {
    Object.assign(require.cache, old);
    if (!parts.games) throw e;
    log('!! LOAD FAILED, keeping old code:', e.stack);
  }
}
// games/ and the folders in it, such as games/lang/tl. Drafts have a look of their own, below.
const folders = dir => [
  dir,
  ...fs
    .readdirSync(dir, { withFileTypes: true })
    .filter(f => f.isDirectory() && f.name !== 'drafts')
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
      if (updated.busy()) return changed(); // all of it, when git is done
      try {
        watch(); // afresh: folders come and go
        if (isOld()) return;
        fn();
        rooms.flush();
      } catch (e) {
        log('!! reload', e.message);
      }
    }, 300);
  }
}
let gotStuck = false; // last time
watchdog.leaveOut(ROOMS, (id, why) => {
  gotStuck = true;
  log('last time,', id, 'stopped everything:', why);
  for (const from of [drafts, packs]) from.leaveOut(id, why); // which does nothing if it isn't one of theirs
});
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
  gap: 16, // too short to notice, and it grows with how much work a room is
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
// The pages as they are now, so that they stay with this server when it's updated under it.
const kept = new Map();
let clientVersion;
const readVersion = () => {
  for (const f of fs.readdirSync(PUBLIC)) kept.set(path.join(PUBLIC, f), fs.readFileSync(path.join(PUBLIC, f)));
  rooms.setClientVersion((clientVersion = newestChange(PUBLIC)));
};
readVersion();
onChange(GAMES, () => {
  if (loadGames()) keeper.restart(); // the host's bots use the questions and rules too
  rooms.reloaded();
});
// Drafts and packs can be in a folder that isn't there yet, or is replaced as a whole, which fs.watch wouldn't tell us.
setInterval(() => {
  if (updated.busy() || isOld()) return;
  // A pack came, went or changed: all of games/ again, as its games are among those.
  const other = packs.load(parts.kit).changed && loadGames();
  if (other) keeper.restart();
  if (!addDrafts() && !other) return;
  rooms.reloaded();
  rooms.flush();
}, 1000);
onChange(PUBLIC, () => {
  readCssVars();
  readVersion();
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
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff': 'application/font-woff',
  '.mp3': 'audio/mpeg',
  '.webmanifest': 'application/manifest+json',
};
// A small word on the TV and in the phones' menu, for a second site that shouldn't be taken for the first. Only plain letters: it goes into the pages.
const LABEL = (process.env.SITE_LABEL || '')
  .replace(/[^\w .-]/g, '')
  .trim()
  .slice(0, 12);
const labelled = text =>
  text
    .replace('<html ', '<html data-site="' + LABEL + '" ')
    .replace(/(<title>|name": ")Couchbox/g, '$1Couchbox ' + LABEL);
const IS_TV = /SMART-TV|SmartTV|Tizen.*TV|Web0S/i;
// data: null if there's no such thing
function answer(res, file, data, cache) {
  res.writeHead(data === null ? 404 : 200, {
    'Content-Type': (data !== null && TYPES[path.extname(file)]) || 'text/plain',
    'Cache-Control': cache,
  });
  res.end(data === null ? 'not found' : data);
}
function serve(res, file, cache) {
  const read = done => (kept.has(file) ? done(null, kept.get(file)) : fs.readFile(file, done));
  read((e, data) => {
    if (!e && /\.(css|js|html|webmanifest)$/.test(file))
      data = css.fill(data.toString(), cssVars, name => log('!! ' + path.basename(file) + ': no variable ' + name));
    if (!e && LABEL && /\.(html|webmanifest)$/.test(file)) data = labelled(data);
    // A browser looks for a new service worker by comparing the file. So each update has to change it, or it would keep old copies.
    if (!e && path.basename(file).startsWith('sw')) data = '// ' + clientVersion + '\n' + data;
    answer(res, file, e ? null : data, cache);
  });
}
const server = http.createServer((req, res) => {
  const page = req.url.split('?')[0],
    agent = req.headers['user-agent'] || '',
    name = path.basename(page); // basename: nothing outside these folders can be asked for
  // A screen that has lost its socket asks whether we can be reached: connect() in public/common.js
  // Each time with a new connection, as an old one could be just as dead.
  if (page === '/alive') return res.writeHead(204, { 'Cache-Control': 'no-store', Connection: 'close' }).end();
  if (page.startsWith('/geo/') && geo.isPublic(name)) return serve(res, path.join(geo.dir, name), 'max-age=86400');
  // What a pack brings: pack-pages.js. Nothing is looked up on disk here. What isn't there, or not in this version, may not be kept.
  if (page.startsWith('/p/')) {
    const [pack, version, file, ...more] = page.slice(3).split('/'),
      it = more.length ? null : pages.find(pack, version, file);
    return answer(res, name, it && it.data, it && it.current ? 'public, max-age=31536000, immutable' : 'no-store');
  }
  if (page === '/tv' || (page === '/' && IS_TV.test(agent))) {
    log('TV browser:', agent);
    return serve(res, path.join(PUBLIC, 'tv.html'), 'no-store');
  }
  // "webapp": false in config.json takes the service worker off the phones that have it, the next time they come by.
  if (name === 'sw.js' && !CONFIG.webapp) return serve(res, path.join(PUBLIC, 'sw-off.js'), 'no-store');
  serve(res, path.join(PUBLIC, page === '/' ? 'play.html' : name), 'no-store');
});

// ---- sockets
// The joystick is the busiest: 60 messages a second (EVERY in play-controls.js). Of everything else, the most is one per tap.
// Counted over a few seconds, as what a phone sent while its wifi was gone for a moment comes in all at once.
const SECS = 5,
  MAX_MESSAGES = 200 * SECS, // per socket
  MAX_OTHERS = 40 * SECS, // ...of those, anything but the joystick
  // The rest is for each network of strangers. A phone's biggest messages are the questions it has seen (up to 160 KB) and a
  // drawing (up to about 140 KB), and a whole party may send those at once.
  MAX_SOCKETS = 60,
  MAX_BYTES = 5e6, // per...
  WINDOW = 10000, // ...this many ms
  sockets = {}, // network -> how many
  bytes = {}, // network -> how much it sent in this window
  wss = new WebSocketServer({
    server,
    maxPayload: 400000,
    verifyClient: ({ origin, req }, answer) => answer(net.isOurs(origin, req.headers.host, CONFIG.url), 403),
  });
let diary = null; // from when we're up
// Whatever goes wrong with the diary, the games go on without it.
function note(what, ...about) {
  try {
    if (diary) diary[what](...about);
  } catch (e) {
    diary = null;
    log('!! the diary stopped:', e.stack);
  }
}
// why: for the diary
function letGo(ws, why) {
  ws.why = why;
  ws.terminate();
}
// The answer also says how long it takes there and back (ws.delay).
function ping(ws) {
  const word = randomBytes(6).toString('hex');
  ws.pings = [...ws.pings.slice(-3), word];
  ws.pinged = performance.now();
  ws.ping(word);
}
wss.on('connection', (ws, req) => {
  ws.on('error', () => {}); // before anything else: without this, one bad message stops the server
  ws.net = net.network(net.clientIp(req, CONFIG.trustProxy));
  const who = net.whose(ws.net);
  sockets[who] = (sockets[who] || 0) + 1;
  note('came', ws, req);
  ws.on('close', code => {
    note('gone', ws, code);
    if (!--sockets[who]) delete sockets[who];
  });
  if (ws.net !== 'lan' && sockets[who] > MAX_SOCKETS) return letGo(ws, 'limit');
  let since = 0,
    messages = 0, // since then
    others = 0;
  ws.missed = 0;
  ws.pings = []; // the latest ones, which only somebody who still reads can answer
  rooms.connect(ws);
  ws.on('pong', word => {
    note('heard', ws);
    if (ws.pings.includes(word.toString())) ws.missed = 0;
    if (ws.pings.at(-1) === word.toString()) ws.delay = performance.now() - ws.pinged;
  });
  ping(ws);
  ws.on('close', () => rooms.disconnect(ws));
  ws.on('message', data => {
    note('heard', ws);
    if (ws.readyState !== 1) return; // what was still coming in when we let them go
    if (performance.now() - since > SECS * 1000) {
      since = performance.now();
      messages = others = 0;
    }
    if (ws.net !== 'lan') bytes[who] = (bytes[who] || 0) + data.length;
    if (++messages > MAX_MESSAGES || bytes[who] > MAX_BYTES) return letGo(ws, 'limit');
    let m = null;
    try {
      m = JSON.parse(data);
    } catch {
      // not from our pages
    }
    if (!(m && m.t === 'j') && ++others > MAX_OTHERS) return letGo(ws, 'limit');
    if (!m || typeof m.t !== 'string') return;
    // A screen wants to know our time (public/clock.js). At once, or it's no use.
    if (m.t === 'clock')
      return Number.isFinite(m.at) ? tell(ws, JSON.stringify({ t: 'clock', at: m.at, now: Date.now() })) : undefined;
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
      letGo(ws, 'silent');
      continue;
    }
    ws.missed++;
    ping(ws);
    tell(ws, '{"t":"hb"}');
  }
}, 4000);
setInterval(() => {
  for (const net of Object.keys(bytes)) delete bytes[net];
}, WINDOW);

setInterval(rooms.tick, 200);
let lastFrame = Date.now();
setInterval(() => {
  const now = Date.now();
  rooms.frame(Math.min(0.1, (now - lastFrame) / 1000)); // after a hiccup, slow down rather than jump
  lastFrame = now;
}, 33);

// Without a port there's nothing to survive for. Whatever started us tries again.
server.on('error', e => {
  log('!!', e.message);
  if (!server.listening) process.exit(1);
});
wss.on('error', () => {}); // it passes on the same ones
server.listen(PORT, () => {
  log('listening on', PORT);
  // Only now: a second one that finds the port taken would write into the diary of the first.
  diary = diaries.open({ dir: ROOMS, who: rooms.who, stuck: gotStuck });
  setInterval(note, diaries.EVERY, 'look');
  process.on('exit', code => note('end', code));
  watchdog.start(ROOMS, log, process.env.WATCHDOG ? +process.env.WATCHDOG : undefined); // seconds, or 0 for none
  // A mistake in a timer or a promise, of a game's for instance, mustn't stop everybody else's. Only from here on: a server that
  // can't start should say so and stop.
  const problems = openProblems(log);
  process.on('uncaughtException', e => problems.note('in a timer or an event:', e));
  process.on('unhandledRejection', e => problems.note('in a promise:', e));
});
