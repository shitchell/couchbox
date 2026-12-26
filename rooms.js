// All the rooms: one per TV. Finds them by code, makes new ones, offers the ones on your network, and tidies up.
// Each lives in a few small files, CODE.json, CODE.games.json and CODE.seen.json, and is only in memory while somebody is
// using it.
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  createRoom = require('./room'),
  say = require('./games/say'),
  limiter = require('./limits');
const HOUR = 36e5,
  IDLE = 10 * 60000, // out of memory after this long empty
  EXPIRES = 30 * 24 * HOUR, // and forgotten after this long unused
  MAX_ROOMS = 2000,
  LAN = 'lan'; // the server's own network (see net.js): people at home, so no limits
const isCode = code => /^[A-Z]{4}$/.test(code);
// No vowels, so codes never spell anything.
const randomCode = () => Array.from({ length: 4 }, () => 'BCDFGHJKLMNPQRSTVWXZ'[crypto.randomInt(20)]).join('');

module.exports = function openRooms({ dir, log, ...forRooms }) {
  fs.mkdirSync(dir, { recursive: true });
  const rooms = new Map(), // the ones in memory
    visitors = new Set(), // sockets that aren't in a room yet
    wrongCodes = limiter(15, 10 * 60000),
    newRooms = limiter(10, HOUR);
  const file = (code, kind = '') => path.join(dir, code + kind + '.json');
  const allCodes = () => fs.readdirSync(dir).flatMap(f => (/^[A-Z]{4}\.json$/.test(f) ? [f.slice(0, 4)] : []));
  let clientVersion = 0;

  function open(code) {
    const room = createRoom({
      ...forRooms,
      code,
      file: file(code),
      gamesFile: file(code, '.games'),
      seenFile: file(code, '.seen'),
      log,
      release(ws) {
        leave(ws);
        visitors.add(ws);
        flushVisitor(ws);
      },
    });
    room.setClientVersion(clientVersion);
    rooms.set(code, room);
    return room;
  }
  function find(text) {
    const code = String(text || '')
      .toUpperCase()
      .trim();
    if (!isCode(code)) return null;
    return rooms.get(code) || (fs.existsSync(file(code)) ? open(code) : null);
  }
  function create(ws) {
    if (ws.net !== LAN && newRooms.full(ws.net)) return say('That’s a lot of new rooms! Try again in an hour.');
    const codes = allCodes();
    if (codes.length >= MAX_ROOMS) return say('The server is full right now. Try again later.');
    newRooms.hit(ws.net);
    let code;
    do code = randomCode();
    while (codes.includes(code) || rooms.has(code));
    log('new room', code);
    return open(code);
  }
  const withTvOn = net => [...rooms.values()].filter(r => net && r.tvNets().includes(net));
  const brief = room => ({ code: room.code, players: room.players() });

  function enter(ws, room) {
    visitors.delete(ws);
    ws.room = room;
    room.connect(ws);
  }
  function leave(ws) {
    if (ws.room) ws.room.disconnect(ws);
    ws.room = null;
    ws.sent = null;
  }
  // Whoever isn't in a room yet gets the language of their join form (m.lang), or English.
  const langOf = m => (typeof m.lang === 'string' && Object.hasOwn(say.LANGUAGES, m.lang) ? m.lang : 'en');
  const send = (ws, o, m = {}) =>
    ws.readyState === 1 && ws.send(JSON.stringify(forRooms.parts.say.render(langOf(m), o)));

  // A TV comes back to the room it had, shows one it was given the code for, or gets a new one.
  function attachTv(ws, m) {
    const known = find(m.code);
    let room = known;
    if (!room && !m.fresh) {
      const near = ws.net === LAN ? allCodes().map(find) : withTvOn(ws.net),
        idle = near.filter(r => !r.tvNets().length);
      if (ws.net === LAN && near.length === 1 && idle.length === 1)
        room = near[0]; // at home, and that's the only one
      else if (near.length) {
        ws.choosing = true;
        return flushVisitor(ws);
      }
    }
    room = room || create(ws);
    if (say.isText(room)) return send(ws, { t: 'err', m: room });
    ws.choosing = false;
    ws.tv = true;
    ws.bot = m.bot === true;
    enter(ws, room);
    send(ws, { t: 'room', code: room.code });
  }
  function attachPhone(ws, m) {
    if (ws.net !== LAN && wrongCodes.full(ws.net))
      return say('Too many wrong codes. Wait a few minutes and try again.');
    // Phones from before rooms existed only have a token. Looking for it opens every room, so that's only for people at home.
    const room = m.code
      ? find(m.code)
      : ws.net === LAN && m.token
        ? allCodes()
            .map(find)
            .find(r => r.hasToken(m.token))
        : null;
    if (!room) {
      wrongCodes.hit(ws.net);
      return say('Wrong code. Check the TV!');
    }
    const error = room.join(ws, m);
    if (error) return error;
    enter(ws, room);
  }
  // Screens that aren't in a room yet: a phone's join form, or a TV choosing what to show.
  function flushVisitor(ws) {
    const near = (ws.choosing && ws.net === LAN ? allCodes().map(find) : withTvOn(ws.net)).map(brief),
      v = ws.choosing ? { choose: near } : { join: true, near },
      json = JSON.stringify([v, clientVersion]);
    if (json === ws.sent) return;
    ws.sent = json;
    send(ws, { t: 'view', v, ver: clientVersion, uid: null, paused: false, deadline: 0, now: Date.now() });
  }

  function tidy() {
    for (const code of allCodes())
      if (!rooms.has(code) && Date.now() - fs.statSync(file(code)).mtimeMs > EXPIRES) {
        log('room expired', code);
        for (const kind of ['', '.games', '.seen']) fs.rmSync(file(code, kind), { force: true });
      }
  }
  tidy();
  setInterval(tidy, HOUR).unref();

  const each = fn => rooms.forEach(fn);
  return {
    connect(ws) {
      visitors.add(ws);
      flushVisitor(ws);
    },
    disconnect(ws) {
      visitors.delete(ws);
      leave(ws);
    },
    message(ws, m) {
      if (ws.room && m.t !== 'join' && m.t !== 'tv') {
        ws.room.message(ws, m);
        return;
      }
      leave(ws);
      visitors.add(ws);
      if (m.t === 'tv') attachTv(ws, m);
      if (m.t === 'join') {
        const error = attachPhone(ws, m);
        if (error) send(ws, m.auto ? { t: 'gone' } : { t: 'err', m: error }, m);
      }
    },
    tick() {
      for (const [code, room] of rooms) {
        room.tick();
        if (room.emptyFor() > IDLE) rooms.delete(code);
      }
      visitors.forEach(flushVisitor);
    },
    frame: seconds => each(r => r.frame(seconds)),
    flush: () => each(r => r.flush()),
    reloaded: () => each(r => r.reloaded()),
    setClientVersion(v) {
      clientVersion = v;
      each(r => r.setClientVersion(v));
    },
    // Bring in the single room from before there were many.
    adopt(stateFile, historyFile) {
      if (!fs.existsSync(stateFile)) return;
      const { code } = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      if (isCode(code) && !fs.existsSync(file(code))) {
        fs.copyFileSync(stateFile, file(code));
        if (fs.existsSync(historyFile)) {
          const games = fs.readFileSync(historyFile, 'utf8').split('\n').filter(Boolean);
          fs.writeFileSync(file(code, '.games'), '[' + games.join(',') + ']');
        }
        log('brought in room', code);
      }
      fs.renameSync(stateFile, stateFile + '.old');
    },
  };
};
