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
  { isObject } = require('./files'),
  { isTheirs } = require('./keys'),
  { clean: cleanSeen } = require('./seen'),
  ledgers = require('./ledger'),
  limiter = require('./limits'),
  tell = require('./tell'),
  { whose } = require('./net');
const LETTERS = 'BCDFHJKMNPRTWXYZ', // no vowels, so no words, and none that look alike: no G, L, Q, S or V, and no digits
  LENGTH = 9,
  LASTS = 10 * 60000,
  LOADING = 60000, // for sending or getting all the parts
  WRONG = 10, // tries per network, in...
  WRONG_ALL = 50, // ...and by everybody together
  WINDOW = 10 * 60000,
  GIVES = 20, // new codes per network in that time
  PART = 100000, // letters in one message, which may have at most 400,000 bytes (server.js)
  MOST = 2.5e6, // bytes for one player. Also in public/keep.js. A network of strangers may send 5 MB in 10 seconds
  WAITING = 100, // at the same time
  NETWORK_WAITING = 10,
  ALL = 40e6; // bytes, of all that are waiting

const count = (n, or = 0) => (Number.isSafeInteger(n) && n >= 0 ? n : or),
  text = (s, max) => (typeof s === 'string' ? s.slice(0, max) : ''),
  isCode = code => /^[A-Z]{4}$/.test(code),
  isGame = g =>
    isObject(g) &&
    Number.isFinite(g.at) &&
    typeof g.game === 'string' &&
    Array.isArray(g.players) &&
    g.players.length <= 12 &&
    g.players.every(
      p =>
        isObject(p) &&
        ['id', 'name', 'icon'].every(k => typeof p[k] === 'string') &&
        /^#[0-9a-f]{6}$/i.test(p.color) &&
        Number.isFinite(p.score)
    );
// By room code, only the lines that make sense.
const byRoom = (all, fix) => {
  const out = {};
  if (isObject(all)) for (const [code, x] of Object.entries(all)) if (isCode(code)) out[code] = fix(x);
  return out;
};
// What a phone sent, with only what belongs in it, or null when it isn't a player. The other phone trusts this, and anybody could make
// something up and hand out its code.
function clean(json) {
  let all;
  try {
    all = JSON.parse(json);
  } catch {
    return null; // and never log why: the error quotes what's in it
  }
  if (!isObject(all) || !isObject(all.me) || !isTheirs(all.me)) return null;
  const { me } = all,
    name = text(me.name, 12);
  if (!name) return null;
  const bank = count(me.bank);
  return {
    me: {
      id: me.id,
      token: me.token,
      rev: count(me.rev),
      name,
      icon: text(me.icon, 20),
      color: /^#[0-9a-f]{6}$/i.test(me.color) ? me.color : '#888888',
      bank,
      wins: count(me.wins),
      favs: Array.isArray(me.favs) ? me.favs.filter(id => typeof id === 'string').slice(0, 100) : [],
      prefs: isObject(me.prefs) ? me.prefs : {},
      ledger: ledgers.read(me.ledger, bank) || undefined,
    },
    told: byRoom(all.told, x => ({ rev: count(Object(x).rev), bank: count(Object(x).bank) })),
    since: byRoom(all.since, x => count(x)),
    games: Array.isArray(all.games) ? all.games.filter(isGame) : [],
    seen: cleanSeen(all.seen),
    room: isCode(all.room) ? all.room : null,
  };
}

// now: for tests
module.exports = function openMoves({ now = Date.now } = {}) {
  const tickets = new Set(), // {who, giver, parts, bytes, until}, then also token and code, then taker instead of code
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
  const room = () => [...tickets].reduce((n, t) => n - (t.token ? t.bytes : MOST), ALL) >= MOST;
  function begin(ws, n) {
    const who = whose(ws.net),
      theirs = [...tickets].filter(t => t.who === who).length;
    if (gives.full(who)) return no(ws, 'tries');
    if (tickets.size >= WAITING || theirs >= NETWORK_WAITING || !room()) return no(ws, 'busy');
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

    const all = clean(t.parts.join(''));
    if (!all) return drop('bad');
    const { token } = all.me,
      json = JSON.stringify(all),
      old = find(x => x.token === token && x.code);
    if (old) tickets.delete(old); // one at a time for each player: the newest
    let code;
    do code = Array.from({ length: LENGTH }, () => LETTERS[randomInt(LETTERS.length)]).join('');
    while (find(x => x.code === code));
    const parts = [];
    for (let at = 0; at < json.length; at += PART) parts.push(json.slice(at, at + PART));
    Object.assign(t, { token, code, parts, bytes: Buffer.byteLength(json), until: now() + LASTS });
    say(ws, { t: 'code', code, secs: LASTS / 1000 });
  }
  function take(ws, { code, i }) {
    if (code === undefined) {
      const t = find(t => t.taker === ws);
      return t && Number.isInteger(i) && t.parts[i] !== undefined ? part(t, i) : no(ws, 'wrong');
    }
    const who = whose(ws.net),
      // As people type it: small letters, spaces, dashes.
      typed = text(code, 40)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
    if (wrong.full(who) || wrongAll.full('')) return no(ws, 'tries');
    if (typed.length !== LENGTH || [...typed].some(x => !LETTERS.includes(x))) return no(ws, 'wrong'); // can't be one, so it's no guess either
    tidy();
    const t = find(t => t.code === typed);
    if (!t) {
      wrong.hit(who);
      wrongAll.hit('');
      return no(ws, 'wrong');
    }
    // Used, from here on, even if the rest never arrives.
    delete t.code;
    Object.assign(t, { taker: ws, until: now() + LOADING });
    say(t.giver, { t: 'given' });
    part(t, 0);
  }
  function part(t, i) {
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
