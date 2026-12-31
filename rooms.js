// All the rooms: one per TV. Finds them by code, makes new ones, offers the ones on your network, and tidies up.
// Each lives in a few small files, CODE.json, CODE.games.json and CODE.seen.json, and is only in memory while somebody is
// using it.
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  createRoom = require('./room'),
  say = require('./games/say'),
  { writeSafely } = require('./files'),
  tell = require('./tell'),
  openMoves = require('./moves'),
  net = require('./net'),
  limiter = require('./limits'),
  openProblems = require('./problems'),
  watchdog = require('./watchdog');
const HOUR = 36e5,
  IDLE = 60000, // out of memory after this long empty
  EXPIRES = 30 * 24 * HOUR, // and forgotten after this long unused
  UNPLAYED = 24 * HOUR, // ...or this long, if it's a stranger's and nobody ever started a game there
  MAX_ROOMS = 2000,
  FULL = 500e6, // bytes in the rooms folder, and then strangers can't add rooms. The largest possible room is about 4 MB, most are 20 KB
  TOO_FULL = 1e9, // and then theirs aren't saved any more. They play on, but wouldn't survive a restart
  MAX_BOTS = 33, // that hosts added, in all rooms
  STRANGER_BOTS = 12, // ...of those, for strangers
  NETWORK_BOTS = 5, // ...and for the rooms of one network of strangers
  LAN = 'lan'; // the server's own network (see net.js): people at home, so no limits
const isCode = code => /^[A-Z]{4}$/.test(code);
// No vowels, so codes never spell anything.
const randomCode = () => Array.from({ length: 4 }, () => 'BCDFGHJKLMNPQRSTVWXZ'[crypto.randomInt(20)]).join('');

// keeper: bots/keeper.js
module.exports = function openRooms({ dir, log, keeper, ...forRooms }) {
  fs.mkdirSync(dir, { recursive: true });
  const rooms = new Map(), // the ones in memory
    visitors = new Set(), // sockets that aren't in a room yet
    wrongCodes = limiter(15, 10 * 60000),
    newRooms = limiter(10, HOUR),
    joins = limiter(60, 60000), // going into a room is the most work somebody can ask for. A whole party comes back at once after a restart
    newBots = limiter(40, 10 * 60000),
    moves = openMoves(forRooms),
    problems = openProblems(log);
  // Whether to mind the difference between strangers and people at home. At home nobody is a stranger, even over a VPN.
  const hosted = !!(forRooms.config && forRooms.config.trustProxy),
    secret = crypto.randomBytes(32); // for owners of bots, new at each start
  const file = (code, kind = '') => path.join(dir, code + kind + '.json');
  const allCodes = () => fs.readdirSync(dir).flatMap(f => (/^[A-Z]{4}\.json$/.test(f) ? [f.slice(0, 4)] : []));
  let outdated = false,
    clientVersion = 0,
    size = { at: -Infinity, bytes: 0 }; // of the folder
  function folderSize() {
    if (performance.now() - size.at > 60000) {
      size.at = performance.now();
      try {
        size.bytes = fs.readdirSync(dir).reduce((n, f) => {
          const stat = fs.statSync(path.join(dir, f), { throwIfNoEntry: false });
          return n + (stat ? stat.size : 0);
        }, 0);
      } catch (e) {
        log('!! rooms folder', e.message); // what it was a minute ago will do
      }
    }
    return size.bytes;
  }

  // stranger: a new room that belongs to one, on a server that has strangers
  function open(code, stranger) {
    const room = createRoom({
      ...forRooms,
      code,
      file: file(code),
      gamesFile: file(code, '.games'),
      seenFile: file(code, '.seen'),
      log,
      stranger,
      wasStuck: !!watchdog.wasIn(dir, code),
      maySave: isStrangers => !isStrangers || folderSize() < TOO_FULL,
      admitBot: (net, here) => admitBot(code, net, here),
      release(ws) {
        leave(ws);
        visitors.add(ws);
        flushVisitor(ws);
      },
    });
    room.setClientVersion(clientVersion);
    if (outdated) room.outdated();
    rooms.set(code, room);
    return room;
  }
  // The host of a room wants a bot: see admitBot in room.js. Whose it is stays with the bot, so closing the phone doesn't make room
  // for more. here: how many the room has.
  function admitBot(room, net, here) {
    const home = net === LAN,
      by = home ? LAN : crypto.createHmac('sha256', secret).update(String(net)).digest('hex').slice(0, 12), // it's saved: nobody can work out the address
      all = [...rooms.values()].flatMap(r => r.botOwners()),
      count = of => all.filter(of).length,
      key = home ? room : by,
      no = refused => ({ refused });
    if (!keeper || !keeper.works()) return no(say('Bots aren’t working right now. Wait a few minutes and try again.'));
    if (
      !home &&
      Math.max(
        here,
        count(x => x === by)
      ) >= NETWORK_BOTS
    )
      return no(say('You can have {n} bots here', { n: NETWORK_BOTS }));
    if (all.length >= MAX_BOTS || (!home && count(x => x !== LAN) >= STRANGER_BOTS))
      return no(say('All bots are busy in other rooms. Try again later.'));
    if (newBots.full(key)) return no(say('That’s a lot of new bots! Wait a few minutes and try again.'));
    newBots.hit(key);
    return { by };
  }
  // The bots that should be playing, for keeper.js. More than MAX_BOTS could be if many rooms wake up at once.
  function wantedBots() {
    let left = MAX_BOTS;
    return [...rooms.values()].flatMap(r => {
      const bots = r.bots().slice(0, left);
      left -= bots.length;
      return bots.length ? [{ code: r.code, bots }] : [];
    });
  }
  const whose = ws => net.whose(ws.net),
    tooManyCodes = ws => ws.net !== LAN && wrongCodes.full(whose(ws)),
    TOO_MANY = say('Too many wrong codes. Wait a few minutes and try again.');
  function find(text) {
    const code = typeof text === 'string' ? text.toUpperCase().trim() : '';
    if (!isCode(code)) return null;
    return rooms.get(code) || (fs.existsSync(file(code)) ? open(code) : null);
  }
  function create(ws) {
    if (ws.net !== LAN && newRooms.full(whose(ws))) return say('That’s a lot of new rooms! Try again in an hour.');
    const codes = allCodes(),
      stranger = hosted && ws.net !== LAN;
    if (codes.length >= MAX_ROOMS || (stranger && folderSize() > FULL))
      return say('The server is full right now. Try again later.');
    newRooms.hit(whose(ws));
    let code;
    do code = randomCode();
    while (codes.includes(code) || rooms.has(code));
    log('new room', code);
    return open(code, stranger);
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
  const langOf = m =>
    typeof m.lang === 'string' && Object.hasOwn(forRooms.parts.say.LANGUAGES, m.lang) ? m.lang : 'en';
  const send = (ws, o, m = {}) => tell(ws, JSON.stringify(forRooms.parts.say.render(langOf(m), o)));

  // The TV on top of a phone's page (public/play-tv.js). It only ever looks at a room its phone has already woken up: it never
  // makes one, or chooses. After a restart it can be here before its phone. Then it's let go, and tries again by itself.
  function attachPeek(ws, m) {
    if (tooManyCodes(ws)) return send(ws, { t: 'err', m: TOO_MANY }, m);
    const code = typeof m.code === 'string' ? m.code.toUpperCase() : '',
      room = isCode(code) && rooms.get(code);
    if (room) {
      ws.tv = ws.peek = true;
      return enter(ws, room);
    }
    if (isCode(code) && fs.existsSync(file(code))) return ws.terminate();
    wrongCodes.hit(whose(ws));
    send(ws, { t: 'err', m: say('Wrong code. Check the TV!') }, m);
  }
  // A TV comes back to the room it had, shows one it was given the code for, or gets a new one.
  function attachTv(ws, m) {
    if (m.code && tooManyCodes(ws)) return send(ws, { t: 'err', m: TOO_MANY }, m);
    const known = find(m.code);
    if (m.code && !known) wrongCodes.hit(whose(ws));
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
    if (tooManyCodes(ws)) return TOO_MANY;
    // Phones from before rooms existed only have a token. Looking for it opens every room, so that's only for people at home.
    const room = m.code
      ? find(m.code)
      : ws.net === LAN && m.token
        ? allCodes()
            .map(find)
            .find(r => r.hasToken(m.token))
        : null;
    if (!room) {
      wrongCodes.hit(whose(ws));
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

  // A room where nobody ever played says so in its file, which is small then. Rooms from before it did are never taken for one.
  function unplayed(code, bytes) {
    if (!hosted || bytes > 50000) return false;
    try {
      const { stranger, played } = JSON.parse(fs.readFileSync(file(code), 'utf8'));
      return stranger === true && !played;
    } catch {
      return false; // for a person to look at
    }
  }
  function tidy(starting) {
    for (const code of allCodes()) {
      if (rooms.has(code)) continue;
      const stat = fs.statSync(file(code)),
        age = Date.now() - stat.mtimeMs;
      // Just after a restart its TV may still be on its way back.
      if (age < EXPIRES && (starting || age < UNPLAYED || !unplayed(code, stat.size))) continue;
      log('room expired', code);
      for (const f of fs.readdirSync(dir)) if (f.startsWith(code + '.')) fs.rmSync(path.join(dir, f), { force: true });
    }
  }
  tidy(true);
  setInterval(tidy, HOUR).unref();

  // Whatever goes wrong in one room, the others don't notice.
  const each = (what, fn) => {
    for (const [code, room] of rooms)
      try {
        fn(room, code);
      } catch (e) {
        problems.note(code + ' ' + what, e);
      }
  };
  return {
    connect(ws) {
      visitors.add(ws);
      flushVisitor(ws);
    },
    disconnect(ws) {
      moves.disconnect(ws);
      visitors.delete(ws);
      leave(ws);
    },
    // Whose screen it is, for diary.js: {is, name}. null for bots, a TV on top of a phone's page, and whoever isn't in a room.
    who: ws => (ws.room && !ws.bot && !ws.peek ? { is: ws.tv ? 'tv' : 'phone', name: ws.room.nameOf(ws) } : null),
    message(ws, m) {
      if (m.t === 'give' || m.t === 'take') return moves.message(ws, m); // in a room or not
      if (ws.room && m.t !== 'join' && m.t !== 'tv') {
        ws.room.message(ws, m);
        return;
      }
      if (m.t !== 'join' && m.t !== 'tv') return;
      if (ws.net !== LAN) {
        if (joins.full(whose(ws))) {
          ws.why = 'limit'; // for diary.js
          return ws.terminate(); // without a word: the page tries again by itself
        }
        joins.hit(whose(ws));
      }
      leave(ws);
      visitors.add(ws);
      if (m.t === 'tv') (m.peek === true ? attachPeek : attachTv)(ws, m);
      if (m.t === 'join') {
        const error = attachPhone(ws, m);
        if (error) send(ws, m.auto ? { t: 'gone' } : { t: 'err', m: error }, m);
      }
    },
    tick() {
      each('tick', (room, code) => {
        room.tick();
        // One that couldn't be saved stays a little longer, in case that gets better.
        if (room.emptyFor() > IDLE && !room.needed() && (room.saved() || room.emptyFor() > 10 * IDLE)) {
          rooms.delete(code);
          room.close();
        }
      });
      watchdog.playing(Object.fromEntries([...rooms].flatMap(([code, r]) => (r.game() ? [[code, r.game()]] : []))));
      if (keeper) keeper.want(wantedBots());
      visitors.forEach(flushVisitor);
    },
    frame: seconds => each('frame', r => r.frame(seconds)),
    flush: () => each('flush', r => r.flush()),
    reloaded: () => each('reload', r => r.reloaded()),
    // Is anybody playing? One where everybody has gone can go on after a restart just as well.
    playing: () => [...rooms.values()].some(r => r.game() && !r.emptyFor()),
    // There's a newer version on the disk, and only a restart brings it in (updated.js): the hosts should know.
    outdated() {
      outdated = true;
      each('outdated', r => r.outdated());
    },
    setClientVersion(v) {
      clientVersion = v;
      each('version', r => r.setClientVersion(v));
    },
    // Bring in the single room from before there were many.
    adopt(stateFile, historyFile) {
      if (!fs.existsSync(stateFile)) return;
      const { code } = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      if (isCode(code) && !fs.existsSync(file(code))) {
        fs.copyFileSync(stateFile, file(code));
        if (fs.existsSync(historyFile)) {
          const games = fs.readFileSync(historyFile, 'utf8').split('\n').filter(Boolean);
          writeSafely(file(code, '.games'), '[' + games.join(',') + ']');
        }
        log('brought in room', code);
      }
      fs.renameSync(stateFile, stateFile + '.old');
    },
  };
};
