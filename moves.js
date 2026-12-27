// "Move my player": somebody's phone hands us what makes them that player, we keep it under a short code, and whoever types the code
// on another phone gets it, once. A code is worth as much as the key itself, so: only in memory, never in the log, for 10 minutes,
// and with few tries. How likely it is that somebody guesses one is worked out in docs/plans/2026-12-26-webapp-design.md; the numbers
// here are part of that. Needs no room: rooms.js passes on {t: 'give'} and {t: 'take'} from any phone.
//
// It can be more than fits in one message (a long history), so it goes in parts, both ways:
//   {t: 'give', i, n, text}, part i of n              -> {t: 'code', code, secs} after the last one, and {t: 'given'} once it's used
//   {t: 'take', code}, then {t: 'take', i} for part i -> {t: 'moved', i, n, text} each time
//   {t: 'move', no: why}: 'wrong' (or too old, or used), 'tries', 'busy', 'big' or 'bad'
const { randomInt } = require('crypto'),
  AVATARS = require('./public/avatars'),
  { isObject } = require('./files'),
  { isTheirs } = require('./keys'),
  { clean: cleanSeen, newest } = require('./seen'),
  ledgers = require('./ledger'),
  limiter = require('./limits'),
  tell = require('./tell'),
  { whose } = require('./net');
const LETTERS = 'BCDFHJKMNPRTWXYZ', // no vowels, so no words, and none that look alike: no G, L, Q, S or V, and no digits
  LENGTH = 9,
  LASTS = 10 * 60000,
  LOADING = 60000, // for sending or getting all the parts
  WRONG = 10, // tries per network, in...
  WRONG_ALL = 200, // ...and by all strangers together. Fewer would let a few networks keep everybody else from it
  WINDOW = 10 * 60000,
  GIVES = 20, // new codes per network in that time
  PART = 100000, // letters in one message, which may have at most 400,000 bytes (server.js)
  MOST = 2.5e6, // bytes for one player. Also in public/keep.js. A network of strangers may send 5 MB in 10 seconds
  WAITING = 100, // at the same time
  NETWORK_WAITING = 10,
  NETWORK_ALL = 8e6, // bytes, of what's waiting for one network of strangers
  ALL = 40e6, // ...and for everybody
  BIGGEST = 1e9; // points, as in room.js

const count = (n, most = BIGGEST) => (Number.isInteger(n) && n >= 0 ? Math.min(n, most) : 0),
  text = (s, max) => (typeof s === 'string' ? s.slice(0, max) : ''),
  own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k),
  isCode = code => typeof code === 'string' && /^[A-Z]{4}$/.test(code),
  isColor = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c),
  isId = id => typeof id === 'string' && /^([0-9a-f]{8}|[0-9a-f]{16})$/.test(id);
// The first ones only, without going through all of what may be a hundred thousand.
function lines(o, most) {
  const out = [];
  if (isObject(o))
    for (const k in o) {
      if (out.length >= most) break;
      out.push([k, o[k]]);
    }
  return out;
}
// {room code: something}, for the rooms somebody has been in
const byRoom = (all, fix) =>
  Object.fromEntries(lines(all, 500).flatMap(([code, x]) => (isCode(code) ? [[code, fix(x)]] : [])));
// A finished game, as finish() in room.js makes them, or null
function game(g) {
  if (!isObject(g) || !Number.isInteger(g.at) || g.at < 0 || !Array.isArray(g.players) || g.players.length > 12)
    return null;
  if (typeof g.game !== 'string' || !/^\w{1,20}$/.test(g.game)) return null;
  if (!g.players.every(p => isObject(p) && isId(p.id) && isColor(p.color) && Math.abs(p.score) < 1e12)) return null;
  const pairs = {};
  for (const [kind, from] of lines(g.pairs, 10)) {
    if (!/^[a-z]{1,10}$/.test(kind)) continue;
    pairs[kind] = {};
    for (const [a, to] of lines(from, 12))
      for (const [b, pair] of lines(to, 12))
        if (isId(a) && isId(b) && Array.isArray(pair))
          pairs[kind][a] = { ...pairs[kind][a], [b]: [count(pair[0]), count(pair[1])] };
  }
  return {
    at: g.at,
    game: g.game,
    title: text(g.title, 40),
    players: g.players.map(({ id, name, icon, color, score }) => ({
      id,
      name: text(name, 12),
      icon: own(AVATARS, icon) ? icon : 'ghost',
      color,
      score: +score,
    })),
    pairs,
  };
}
// What a phone sent, made again from only what belongs in it, or null when it isn't a player. The other phone trusts this, keeps it
// and brings it to every room, and anybody could make something up and hand out its code.
function clean(json, { games, settings }) {
  const all = JSON.parse(json);
  if (!isObject(all) || !isObject(all.me) || !isTheirs(all.me)) return null;
  const { me } = all,
    name = text(me.name, 12),
    bank = count(me.bank),
    prefs = {};
  if (!name) return null;
  for (const { id } of settings.MINE) {
    const value = settings.check(settings.MINE, id, Object(me.prefs)[id]);
    if (value !== undefined) prefs[id] = value;
  }
  return {
    me: {
      id: me.id,
      token: me.token,
      rev: count(me.rev), // far from where numbers stop going up by one
      name,
      icon: own(AVATARS, me.icon) ? me.icon : 'ghost',
      color: isColor(me.color) ? me.color : '#888888',
      bank,
      wins: count(me.wins),
      favs: Array.isArray(me.favs) ? [...new Set(me.favs.slice(0, 100))].filter(id => own(games, id)) : [],
      prefs,
      ledger: ledgers.read(me.ledger, bank) || undefined,
    },
    told: byRoom(all.told, x => ({ rev: count(Object(x).rev), bank: count(Object(x).bank) })),
    since: byRoom(all.since, x => count(x, 1e14)),
    games: Array.isArray(all.games) ? all.games.slice(-500).map(game).filter(Boolean) : [],
    seen: newest(cleanSeen(all.seen)),
    room: isCode(all.room) ? all.room : null,
  };
}
// {token, json}, or null. Never says why, nor logs it: an error can quote what's in there. In plain ASCII, so that a letter is a byte
// in memory too.
function pack(sent, parts) {
  try {
    const all = clean(sent, parts),
      write = () =>
        JSON.stringify(all).replace(/[\u0080-\uffff]/g, x => '\\u' + x.charCodeAt(0).toString(16).padStart(4, '0'));
    if (!all) return null;
    let json = write();
    while (json.length > MOST && all.games.length) {
      all.games = all.games.slice(Math.ceil(all.games.length / 4)); // without the oldest, as in keep.js
      json = write();
    }
    return json.length > MOST ? null : { token: all.me.token, json };
  } catch {
    return null;
  }
}

// parts: from games/index.js, for what the settings and games are; now: for tests
module.exports = function openMoves({ parts, now = Date.now }) {
  const tickets = new Set(), // {who, giver, parts, bytes, until}, then also token and code, then taker and next instead of code
    wrong = limiter(WRONG, WINDOW),
    wrongAll = limiter(WRONG_ALL, WINDOW),
    gives = limiter(GIVES, WINDOW);
  const say = (ws, m) => tell(ws, JSON.stringify(m)),
    no = (ws, why) => say(ws, { t: 'move', no: why }),
    find = is => [...tickets].find(is);
  function tidy() {
    for (const t of tickets) if (now() >= t.until) tickets.delete(t);
  }
  setInterval(tidy, 10000).unref();

  // The largest one that's still coming in counts as whole, so many at once can't get past ALL.
  const room = who =>
    [...tickets].reduce((n, t) => n - (who && t.who !== who ? 0 : t.token ? t.bytes : MOST), who ? NETWORK_ALL : ALL) >=
    MOST;
  function begin(ws, n) {
    const who = whose(ws.net),
      theirs = [...tickets].filter(t => t.who === who).length;
    if (gives.full(who)) return no(ws, 'tries');
    if (tickets.size >= WAITING || theirs >= NETWORK_WAITING || !room() || (who !== 'lan' && !room(who)))
      return no(ws, 'busy');
    gives.hit(who);
    const t = { who, giver: ws, parts: [], n, bytes: 0, until: now() + LOADING };
    tickets.add(t);
    return t;
  }
  function give(ws, { i, n, text }) {
    let t = find(t => t.giver === ws && !t.token);
    if (i === 0) {
      tickets.delete(t);
      if (!Number.isInteger(n) || n < 1 || n > MOST / PART + 1) return no(ws, 'big');
      t = begin(ws, n);
    }
    if (!t) return; // refused already
    const drop = why => {
      tickets.delete(t);
      no(ws, why);
    };
    if (typeof text !== 'string' || text.length > PART || i !== t.parts.length || n !== t.n) return drop('bad');
    t.bytes += Buffer.byteLength(text);
    if (t.bytes > MOST) return drop('big');
    t.parts.push(text);
    if (t.parts.length < n) return;

    const packed = pack(t.parts.join(''), parts);
    if (!packed) return drop('bad');
    const { token, json } = packed,
      old = find(x => x.token === token && x.code);
    if (old) tickets.delete(old); // one at a time for each player: the newest
    let code;
    do code = Array.from({ length: LENGTH }, () => LETTERS[randomInt(LETTERS.length)]).join('');
    while (find(x => x.code === code));
    t.parts = [];
    for (let at = 0; at < json.length; at += PART) t.parts.push(json.slice(at, at + PART));
    Object.assign(t, { token, code, bytes: json.length, until: now() + LASTS });
    say(ws, { t: 'code', code, secs: LASTS / 1000 });
  }
  function take(ws, { code, i }) {
    if (code === undefined) {
      const t = find(t => t.taker === ws);
      return t && i === t.next ? part(t, i) : no(ws, 'wrong');
    }
    const who = whose(ws.net),
      // As people type it: small letters, spaces, dashes.
      typed = text(code, 40)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
    if (wrong.full(who) || (who !== 'lan' && wrongAll.full(''))) return no(ws, 'tries');
    if (typed.length !== LENGTH || [...typed].some(x => !LETTERS.includes(x))) return no(ws, 'wrong'); // can't be one, so it's no guess either
    tidy();
    const t = find(t => t.code === typed);
    if (!t) {
      wrong.hit(who);
      if (who !== 'lan') wrongAll.hit('');
      return no(ws, 'wrong');
    }
    // Used, from here on, even if the rest never arrives.
    delete t.code;
    Object.assign(t, { taker: ws, until: now() + LOADING });
    say(t.giver, { t: 'given' });
    part(t, 0);
  }
  // Each part once, or asking for one again and again would be a cheap way to keep us sending.
  function part(t, i) {
    t.next = i + 1;
    say(t.taker, { t: 'moved', i, n: t.parts.length, text: t.parts[i] });
    if (i === t.parts.length - 1) tickets.delete(t);
  }
  return {
    message: (ws, m) => (m.t === 'give' ? give : take)(ws, m),
    // A code stays when its phone goes: on an iPhone that's the same phone, on its way to the app.
    disconnect(ws) {
      for (const t of tickets) if (t.taker === ws || (t.giver === ws && !t.token)) tickets.delete(t);
    },
    waiting: () => tickets.size,
  };
};
Object.assign(module.exports, {
  LETTERS,
  LENGTH,
  LASTS,
  LOADING,
  WRONG,
  WRONG_ALL,
  WAITING,
  NETWORK_WAITING,
  MOST,
  PART,
});
