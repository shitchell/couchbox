// One room: its players, the current screen and game, and everything phones can ask for. rooms.js makes one per TV.
// All state is plain JSON in S and is saved to a file, so new code can be swapped in and a restart resumes mid-round.
const fs = require('fs'),
  crypto = require('crypto');
const { createMemory, itemId } = require('./seen'),
  { NAMES } = require('./bots/names'),
  { read: readConfig } = require('./config'),
  { isObject, readJson, writeSafely } = require('./files'),
  ledgers = require('./ledger'),
  { hearts, idOf, isTheirs, randomHex } = require('./keys'),
  { whose } = require('./net'),
  tell = require('./tell'),
  openProblems = require('./problems'),
  watchdog = require('./watchdog'),
  say = require('./games/say'); // only to make texts: parts.say, the reloaded one, turns them into somebody's language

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
  SHOWN = 5 * 60000, // and is still listed, dimmed, for this long. Their seat stays theirs
  AWAY_MS = 15000, // a phone may lock or change networks for this long before it counts as gone
  BOT_TRIES = 2, // one of the host's bots that has been gone for that long is asked for again this often, before it goes home
  TAP_MS = 110, // fastest honking allowed
  COMBO_MS = 450, // taps closer together than this add up to bigger effects
  HORNS = 12,
  SILLY_MS = 1500, // a small child's button does something on the TV this often
  SILLY = 4, // kinds of it: see prank() in public/tv-effects.js
  MAX_BANK = 1e9,
  TYPED = 1000, // letters of what somebody typed that are looked at for rude words: more than any game keeps
  KEEP_GAMES = 200, // finished games a phone can still catch up on
  PAUSE_AFTER = 4000, // with nobody connected
  // With too few people left to play, a game ends after...
  LEFT = 10000, // ...this long when they left it, as that may be a mistake
  DROPPED = 30000, // ...or this long when they'd be enough if whoever dropped out came back. On top of AWAY_MS
  // A game that keeps failing ends after...
  FAILING = 5000, // ...this long, from its first failure to its latest
  FINE = 1500, // and this long without any means it's all right again
  REMOVED = 30 * 60000, // that somebody the host removed can't come back
  GROWN_UP = 6 * 3600000, // with everybody gone, before a level for grown-ups is forgotten
  LONELY = 10 * 60000; // without any people, before the bots go home

const newPlayer = () => {
  const token = randomHex(12);
  return { id: idOf(token), token };
};
const clean = (s, max) =>
  (typeof s === 'string' ? s : '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

function loadState(file, code, log) {
  const fresh = {
    code,
    players: [],
    hostId: null,
    screen: 'lobby', // lobby -> menu -> game -> final -> menu
    gameId: null,
    g: null, // the running game's own state
    used: {}, // Pin Drop's places, and random games. What people have seen is in seen.js
    plays: {}, // game id -> times played, for the menu's order
    pausedAt: 0,
    asleep: false, // paused because everyone was gone, rather than by the host
    geo: {}, // which map this room is using
  };
  const saved = readJson(file, s => isObject(s) && Array.isArray(s.players) && s.players.every(isObject));
  if (!saved) return fresh;
  log('resumed', saved.code, saved.screen);
  const S = { ...fresh, ...saved },
    closed = Math.round(fs.statSync(file).mtimeMs);
  for (const p of S.players) p.left = p.left || closed; // whoever was still there when the server stopped
  if (S.screen === 'game' && !S.pausedAt) {
    // Pick up where the last save left off, however long ago, once somebody is back.
    S.pausedAt = closed;
    S.asleep = true;
  }
  return S;
}

// parts: the hot-reloaded modules from games/index.js (its fields are replaced on reload)
// release(ws): send a phone back to the join page; admitBot(net, how many are here): {refused: why the host can't add one now} or {by: whose it is, for the limits}; address(code): {url, qr}; stranger: it's new, and belongs to somebody who isn't at home here; maySave(is it a stranger's): false when the disk is needed for others; geo: the map library, which also guesses countries; defaults: what some settings start with, before anybody or options.json says otherwise; speed: tests shorten the timers; wasStuck: a game never returned here, and the server had to be killed (see watchdog.js); gap: how many ms at least between two updates of the screens, however much phones send (0: at once, which is simpler for tests); config: config.json
module.exports = function createRoom(options) {
  const config = readConfig(options.config);
  const {
    code,
    file,
    gamesFile,
    seenFile,
    parts,
    address,
    geo,
    log,
    release,
    admitBot = () => ({}),
    stranger = false,
    wasStuck = false,
    maySave = () => true,
    defaults = {},
    speed = 1,
    gap = 0,
  } = options;
  const S = loadState(file, code, log),
    removed = new Map(), // key or network of somebody the host removed -> until when. Never saved: no addresses
    clients = new Set(), // sockets: {pid} for a phone that joined, {tv: true} for a TV, {tv: true, peek: true} for one on top of a phone's page
    seen = Object.fromEntries(S.players.map(p => [p.id, Date.now()])), // last time connected; after a restart, give everyone time to come back
    sillyAt = {}, // player id -> when their button last did something
    taps = {}, // player id -> {at, n}
    again = {}, // id of one of the host's bots -> how often we've asked for it again
    missing = {}, // ...and while it isn't there: {n, at} of those times
    finished = readJson(gamesFile, Array.isArray) || [], // [{at, game, title, players, pairs}]
    memory = createMemory(seenFile); // which questions each person has seen
  const problems = openProblems((...a) => log(...a)),
    good = {}; // player id -> {score, bank}, the last ones that made sense
  if (stranger) S.stranger = true; // see tidy() in rooms.js
  let emptySince = Date.now(),
    fewSince = 0, // when a game that's on got too few people
    basics = { ids: [], waiting: [] }, // what every game has in S.g. A game that replaces that gets these back
    failing = null, // {since, last}: a game's failures
    newGames = false, // finished ones that aren't on disk yet
    outdated = false;

  // The network of somebody's phone. Friends of the host's are often on the same one.
  const netOf = p => ([...clients].find(ws => p && ws.pid === p.id) || {}).net; // none if they aren't connected
  const map = geo.open(S.geo, () => netOf(lead()) || 'lan');

  // ---- who's here
  const player = id => S.players.find(p => p.id === id);
  const online = p => Date.now() - (seen[p.id] || 0) < AWAY_MS;
  const around = p => !p.left || Date.now() - p.left < SHOWN; // left: when their phone went, unless it's here
  const playing = () => S.players.filter(p => online(p) && !p.sit);
  const humanFirst = list => list.find(p => !p.bot) || list[0];
  const host = () => {
    const h = player(S.hostId);
    return humanFirst([h, ...S.players].filter(p => p && online(p))) || h;
  };
  const game = () => (S.screen === 'game' ? parts.games[S.gameId] : null);
  // Is this a pause with nothing to do?
  const breather = () => !!(S.screen === 'menu' ? S.menu && S.menu.result : game() && S.g.breather);
  const running = () => (S.pausedAt ? null : game());
  const counts = ws => !ws.bot && !ws.peek, // bots look at the board as a TV too, and a peek is part of somebody's phone
    someone = () => [...clients].some(counts), // a person's phone, or a TV
    somePhone = () => [...clients].some(ws => ws.pid && !ws.bot); // a person's
  const inGame = p => !!S.g && S.g.ids.includes(p.id) && !p.sit;
  // Makes a game's choices (location, table): the host, or somebody playing if the host is sitting out.
  const lead = () => {
    const h = host(),
      can = [h, ...S.players].filter(p => p && inGame(p) && (p === h || online(p)));
    return can.find(p => !p.bot && !p.little) || humanFirst(can) || h; // rather not a small child (p.little)
  };

  // What every game function receives.
  function ctx() {
    const { g } = S,
      still = () => S.screen === 'game' && S.g === g; // a timer of a game that's over may still call these
    const ids = S.g ? S.g.ids : S.players.map(p => p.id),
      players = S.players.filter(p => ids.includes(p.id));
    let decided; // once per c, and only if somebody asks: this runs for every frame
    return {
      S,
      g: S.g,
      now: S.pausedAt || Date.now(),
      speed,
      all: S.players, // everyone in the room
      near: S.players.filter(online), // ...who is connected
      around: S.players.filter(around), // ...or was until a moment ago: who to show between games
      colors: COLORS,
      players, // everyone who started this game
      here: players.filter(p => !p.sit), // ...and hasn't left it: wait for these
      isOn: p => online(p) && !p.sit,
      delay: p => Math.max(0, ...[...clients].filter(ws => ws.pid === p.id).map(ws => ws.delay || 0)), // ms to their phone and back
      connected: p => [...clients].some(ws => ws.pid === p.id),
      practice: practice(),
      byId: id => player(id) || { id, name: '???', color: '#888888', icon: 'ghost', score: 0, prefs: {} },
      host: host(),
      lead: lead(),
      tv: [...clients].some(ws => ws.tv && counts(ws)),
      tvs: [...clients].filter(ws => ws.tv && counts(ws)).length,
      started: defaults,
      outdated, // is there a newer version on the disk, for which somebody has to restart the server?
      get settings() {
        return (decided = decided || parts.options.decide(this)).room;
      },
      get packs() {
        return (decided = decided || parts.options.decide(this)).packs; // which are on
      },
      config,
      memory: { of: memory.of, saw },
      games: parts.games,
      game: parts.games[S.gameId] || parts.NO_GAME, // the one that's on: see games/every-game.js for all it has
      geo: map,
      ...address(code),
      finish: few => still() && finish(few),
      quit: () => still() && toMenu(),
    };
  }

  const settings = () => ctx().settings; // what they are now. S.settings is only what the host chose

  // ---- what each person has seen: kept here in a file, and on their phone
  // Tells their phone about each new item with the next view.
  function saw(id, item, now, since) {
    const minute = memory.saw(id, item, now, since);
    if (minute) for (const ws of clients) if (ws.pid === id) ws.owed = { ...ws.owed, [item]: minute };
  }
  function keepMemory() {
    memory.keepOnly(S.players.map(p => p.id));
    if (maySave(!!S.stranger)) memory.save();
  }
  // Rooms used to remember what they had asked, whoever was there. Once, give that to the people who played those games.
  function shareOldMemory() {
    const old = Object.keys(S.used).filter(b =>
      /^(trivia .*|mindreader|comeback|doodle|telephone|fib|oddone)$/.test(b)
    );
    if (game() && !S.g.began) {
      // The game that was going on: what it asked is somewhere in those lists. (Pin Drop kept its own, by name.)
      S.g.began = Date.now();
      S.g.asked = (S.g.asked || old.filter(b => b.split(' ')[0] === S.gameId).flatMap(b => S.used[b])).map(itemId);
      S.g.banks = {};
      S.players.forEach(noteBank);
    }
    if (!old.length) return;
    for (const bucket of old) {
      const id = bucket.split(' ')[0],
        items = [].concat(S.used[bucket]).map(itemId);
      for (const p of S.players) {
        const played = finished.filter(g => g.game === id && g.players.some(x => x.id === p.id)),
          minute = Math.floor(Math.max(0, ...played.map(g => g.at)) / 60000);
        if (!p.bot) memory.bring(p.id, Object.fromEntries(items.map(item => [item, minute]))); // 0 is ignored
      }
    }
    keepMemory(); // before letting go of the old copy
    for (const bucket of old) delete S.used[bucket];
  }

  // ---- practice: a game with a bot in it at any point doesn't count, and nobody's points change. Nor does a draft (drafts.js), also
  // when its file has gone.
  const practice = () =>
    S.screen === 'game' && !!S.g && (!!S.g.draft || S.g.ids.some(id => player(id) && player(id).bot));
  // The points someone really has, whatever this game is doing to them.
  function noteBank(p) {
    if (game() && S.g.banks) S.g.banks[p.id] = p.bank;
  }
  const realBank = p => (practice() && S.g.banks && S.g.banks[p.id] != null ? S.g.banks[p.id] : p.bank);
  function undoPractice() {
    if (!practice()) return;
    for (const p of S.players) p.bank = realBank(p);
    S.plays[S.gameId]--;
    S.g.practice = true; // for the results screen
  }

  // ---- bots. The host's have p.run, their skill: bots/keeper.js plays them, for as long as they're in the list from bots() below.
  const hostsBots = () => S.players.filter(p => p.run && !p.out);
  // Bots that have left would fill up the room. Between games only: a game may still refer to them.
  function dropOldBots() {
    const old = p => p.out || (p.bot && !p.run && !online(p));
    if (['lobby', 'menu'].includes(S.screen) && S.players.some(old)) S.players = S.players.filter(p => !old(p));
  }
  // Takes somebody out of the room. A game may still refer to them, so there they get up (p.out) and are dropped afterwards.
  // reason: for the log, so without names
  function sendHome(p, why, reason) {
    if (p.bot) log(code, 'a bot left:', reason);
    delete again[p.id];
    delete missing[p.id];
    toPlayer(p.id, { t: 'gone', m: why }); // while we still know their language
    if (game() && S.g.ids.includes(p.id)) {
      if (inGame(p)) getUp(p);
      Object.assign(p, { out: true, color: '#888888' }); // somebody else may need the color
      seen[p.id] = 0;
    } else S.players = S.players.filter(x => x !== p);
    for (const ws of [...clients]) if (ws.pid === p.id) release(ws);
  }
  function dismissBots(list, why, reason) {
    list.forEach(p => sendHome(p, why, reason));
    S.botNews = why; // for the host
    flush();
  }
  // Asks for bots that should be here and aren't, and returns the ones where that didn't help. bots() passes it on to crew.js.
  function callBots(list) {
    const now = Date.now();
    return list.filter(({ id }) => {
      const m = (missing[id] = missing[id] || { n: 0, at: 0 });
      if (now - m.at < AWAY_MS) return false;
      if (m.n >= BOT_TRIES) return true;
      again[id] = (again[id] || 0) + 1;
      Object.assign(m, { n: m.n + 1, at: now });
      log(code, 'a bot has been gone for a while, asking for it again');
    });
  }
  // The host's bots go home when there have been no people for a while, also if that's while the server was off, or when they
  // can't be kept running.
  function checkBots() {
    const list = hostsBots(),
      now = Date.now();
    if (!list.length) return;
    const people = somePhone(),
      away = list.filter(p => !online(p));
    for (const p of list) if (online(p)) delete missing[p.id];
    if (people && now - S.peopleAt > 30000) S.peopleAt = now;
    if (!people && now - S.peopleAt > LONELY)
      dismissBots(list, say('The bots went home: nobody was here for a while'), 'no people for a while');
    else if (someone()) {
      const lost = callBots(away);
      if (lost.length) dismissBots(lost, say('Some bots stopped working, so they left'), 'it never came back');
    }
  }

  // ---- moving between screens
  // People who jumped in start with 0 points as soon as the game can take them. A game can say "not yet" with busy(c),
  // and set them up (cards, a turn, a fairer starting score) with join(c, p).
  function letIn() {
    const g = running();
    if (!g || g.busy(ctx())) return;
    for (const id of S.g.waiting.splice(0)) {
      const p = player(id);
      if (!p || p.sit) continue;
      p.score = 0;
      S.g.ids.push(id);
      // Somebody it can't take is told that there's a game on, as before, and the others play.
      if (!guard('join', () => g.join(ctx(), p))) S.g.ids.splice(S.g.ids.indexOf(id), 1);
      else parts.bets.joined(ctx(), p);
    }
  }
  // The end of a game that nobody has won. refund: what happens to the bets. Everybody keeps their points, whatever is wrong with the
  // game, and also when it isn't there any more.
  function callOff(refund) {
    const g = game() || parts.NO_GAME,
      ok = guard('abort', () => g.abort(ctx())),
      c = ctx();
    mend();
    if (!(S.g.ownBank || g.ownBank) || (ok && game())) {
      attempt('bets', () => refund(c));
      attempt('points', () => parts.points.bringHome(c)); // they may be spent already, and the bar has shown them all along
      return;
    }
    // A game with its own bank that can't say what's whose: what they came with.
    for (const p of S.players) if (S.g.banks && S.g.banks[p.id] != null) p.bank = S.g.banks[p.id];
    Object.assign(S, { bet: null, stakes: [], results: null });
    S.g.side = null;
  }
  // problem: the game was the reason, so say that
  function toMenu(problem = false) {
    if (S.screen === 'game') {
      mend();
      callOff(parts.bets.refund);
      undoPractice();
    } else attempt('bets', () => parts.bets.refund(ctx())); // none, unless paying them out failed
    tally();
    Object.assign(S, { screen: 'menu', g: null, pausedAt: 0 });
    dropUnsaveable();
    parts.menu.open(ctx());
    if (!problem) return;
    S.menu.stopped = true; // the menu says so until somebody votes...
    for (const ws of clients) attempt('say', () => send(ws, { t: 'say', m: parts.menu.STOPPED, color: COLORS[0] })); // ...but that may be soon
  }

  // ---- a game that's broken, which may be anything: some are made in a hurry. It never stops the room, or the others.
  // Takes out what a game left behind that can't be saved, or nothing here could be saved ever again.
  function dropUnsaveable() {
    for (const o of [...S.players, S])
      for (const k of Object.keys(o))
        try {
          JSON.stringify(o[k]);
        } catch {
          log(code, 'took out what can’t be saved:', k);
          delete o[k];
        }
    for (const k of ['used', 'plays', 'geo', 'chosen']) S[k] = S[k] || {};
    fillInAll();
  }
  // Puts back what a game can't be without, and points that aren't a number any more.
  function mend() {
    if (S.screen === 'game') {
      if (isObject(S.g) && Array.isArray(S.g.ids) && Array.isArray(S.g.waiting)) {
        const { uid, ids, waiting, banks, began, ownBank } = S.g;
        basics = { uid, ids, waiting, banks, began, ownBank };
      } else S.g = { phase: 'play', deadline: 0, ...S.g, ...basics };
    }
    for (const p of S.players) {
      const was = (good[p.id] = good[p.id] || { score: 0, bank: START_BANK });
      if (!Number.isFinite(p.score) || Math.abs(p.score) > MAX_BANK) p.score = was.score;
      p.bank = Number.isFinite(p.bank) ? Math.min(MAX_BANK, Math.max(0, Math.round(p.bank))) : was.bank;
      Object.assign(was, { score: p.score, bank: p.bank });
    }
  }
  // began: when what failed was started. It may have taken seconds, and those aren't seconds without failures.
  function failed(what, e, began = Date.now()) {
    if (!['game', 'final'].includes(S.screen)) return problems.note(what, e);
    problems.note(code + ' ' + S.gameId + ' ' + what, e);
    if (!failing || began - failing.last > FINE) failing = { since: began };
    failing.last = Date.now();
  }
  // Like attempt, for what runs something of a game's: too many failures, and it ends. Returns whether it worked.
  let depth = 0;
  function guard(what, fn) {
    const began = Date.now();
    if (!depth++) watchdog.at(code, S.gameId && S.screen !== 'menu' ? S.gameId : '');
    try {
      fn();
      return true;
    } catch (e) {
      failed(what, e, began);
      return false;
    } finally {
      mend();
      if (!--depth) watchdog.at();
    }
  }
  // What a game's function returned. If it's async, it can still fail.
  function mayFail(what, promise) {
    const { g } = S;
    if (promise && typeof promise.then === 'function') promise.then(null, e => S.g === g && failed(what, e)); // not of a game that's over
    return promise;
  }
  function endIfFailing() {
    if (!failing || Date.now() - failing.last > FINE || failing.last - failing.since < FAILING) return;
    log(code, 'gave up on', S.gameId);
    toMenu(true);
    guard('flush', flushSoon);
  }
  // How often it failed: each kind is in the log only once.
  function tally() {
    const n = problems.count();
    if (n && ['game', 'final'].includes(S.screen)) log('!!', code, S.gameId, 'failed', n, n > 1 ? 'times' : 'time');
    failing = null;
  }
  // Are there too few people left for this game, for long enough? Returns how many it needs then, or 0. Also sets g.held: the next round
  // waits for somebody who dropped out.
  function tooFew() {
    const { g } = S,
      { needs, playsOut } = game(),
      need = needs(ctx()),
      seated = [...g.ids, ...g.waiting].map(player).filter(p => p && !p.sit), // those who wait to jump in will be playing soon
      over = g.deadline <= Date.now();
    g.held = false;
    // With no phone here at all there's nobody to tell, and they may all be back in a moment.
    if (seated.filter(online).length >= need || !somePhone()) {
      fewSince = 0;
      return 0;
    }
    fewSince = fewSince || Date.now();
    // Never in the middle of a reveal: the next round just doesn't come. If there was none to come, this game ends as it always does.
    if ((g.breather && (g.ending || !over)) || playsOut(ctx())) return 0;
    const patience = seated.length >= need ? DROPPED : g.breather ? 0 : LEFT;
    if (Date.now() - fewSince >= patience / speed) return need;
    g.held = g.breather && g.deadline > 0; // unless the host skips ahead
    return 0;
  }
  function startGame(id) {
    const on = playing(),
      { min } = parts.games[id];
    if (on.length < min) return parts.menu.tooFew(min);
    tally(); // of the game before
    for (const p of S.players) p.score = 0;
    Object.assign(S, { gameId: id, screen: 'game', menu: null, pausedAt: 0, begun: true }); // begun: the evening has
    S.g = {
      uid: randomHex(4),
      waiting: [],
      ids: on.map(p => p.id),
      phase: 'intro',
      deadline: Date.now() + (parts.INTRO * 1000) / speed,
      began: Date.now(),
      banks: {},
      draft: !!parts.games[id].draft,
      ownBank: !!parts.games[id].ownBank, // both for when the game is gone
    };
    for (const ws of clients) guessPlace(ws);
    S.players.forEach(noteBank); // before anybody bets
    parts.bets.open(ctx());
    S.plays[id] = (S.plays[id] || 0) + 1;
    S.played = true; // also when it doesn't count
    fewSince = 0;
    log('start', id);
    watchdog.at(code, id);
    if (!guard('start', () => mayFail('start', parts.games[id].start(ctx())))) toMenu(true);
  }
  function setPaused(on) {
    if (!on) {
      const ms = Date.now() - S.pausedAt;
      S.g.deadline += ms;
      S.g.pausedFor = (S.g.pausedFor || 0) + ms; // for games that count from a moment. The deadline can't tell them: Skip ahead makes it 0
    }
    S.pausedAt = on ? Date.now() : 0;
    S.asleep = false;
    fewSince = 0; // whoever isn't back gets their time again
  }
  function wakeUp() {
    if (emptySince) for (const p of hostsBots()) seen[p.id] = Date.now(); // they'll be on their way
    emptySince = 0;
    if (!S.asleep || !S.g) return;
    for (const p of S.players) seen[p.id] = Date.now(); // everyone gets a moment to come back
    setPaused(false);
  }
  // few: it ends early, for lack of people, and needs this many. The same as when the host ends it: no win, no history, bets on it go
  // back, and everybody keeps their points, also whoever left. Only the results are shown, or nobody would know why.
  function finish(few = 0) {
    mend();
    if (few) callOff(parts.bets.cutShort); // poker's chips go home, for one
    const c = ctx(),
      counts = !practice() && !few,
      top = Math.max(...c.players.map(p => p.score));
    for (const p of c.players) if (counts && top > 0 && p.score === top) p.wins = (p.wins || 0) + 1;
    if (!few) {
      attempt('bets', () => parts.bets.settle(c));
      attempt('points', () => parts.points.bringHome(c)); // points carry over, to spend later
    }
    undoPractice();
    if (counts && c.players.length > 1) {
      const players = c.players.map(({ id, name, icon, color, score }) => ({
        id,
        name,
        icon,
        color,
        score: Math.round(score),
      }));
      const entry = { at: Date.now(), game: S.gameId, title: game().name, players, pairs: S.g.pairs || {} };
      guard('history', () => {
        finished.push(JSON.parse(JSON.stringify(entry)));
        finished.splice(0, finished.length - KEEP_GAMES);
        newGames = true;
      });
    }
    S.g.few = few; // for the results screen
    if (few) log('ended early', S.gameId);
    S.screen = 'final';
  }

  // Everything a player has besides a name and color; also brings older saved players up to date.
  function fillIn(p) {
    p.rev = p.rev || 1; // goes up whenever anything a phone keeps changes

    if (!ICONS.includes(p.icon)) {
      const free = ICONS.filter(i => !S.players.some(x => x.icon === i));
      p.icon = free[crypto.randomInt(free.length)];
    }
    p.bank = p.bank == null ? START_BANK : p.bank;
    p.wins = p.wins || 0;
    p.favs = p.favs || [];
    p.prefs = { ...parts.settings.defaults(parts.settings.MINE), ...p.prefs };
  }

  // ---- what belongs to the person rather than the room. Their phone keeps the copy that counts and brings it to every
  // room; rev says which copy is newer. (Accounts could replace the phone here later.)
  const keepsake = p => ({
    name: p.name,
    icon: p.icon,
    color: p.likes || p.color,
    bank: realBank(p),
    wins: p.wins,
    favs: p.favs,
    prefs: p.prefs,
  });
  const isGame = id => typeof id === 'string' && Object.hasOwn(Object(parts.games), id); // ['fib'] would pass for 'fib' otherwise
  const colorFree = (color, p) => COLORS.includes(color) && !S.players.some(x => x !== p && x.color === color);
  const whole = (n, or) => (Number.isInteger(n) && n >= 0 && n <= MAX_BANK ? n : or);
  const settle = p => (p.ledger = ledgers.settle(p.ledger, code, realBank(p)));
  // Only what changed elsewhere is news: meanwhile a stake may have left their bank here, or a win come in. Their ledger says what that
  // is. Without one, from an older page for instance, we compare with the last bank that both sides knew: what we told their phone (it
  // remembers: me.told, {rev, bank}), or what it brought last time.
  function bringBank(p, me, newer) {
    const bank = whole(me.bank, null),
      theirs = ledgers.read(me.ledger, bank),
      same = theirs && p.ledger && p.ledger.id === theirs.id && ledgers.merge(settle(p), theirs),
      known = [me.told, p.brought].filter(x => x && Number.isInteger(x.rev) && whole(x.bank, null) !== null),
      { bank: before } = known.sort((a, b) => b.rev - a.rev)[0] || { bank: newer ? realBank(p) : bank }; // an older page doesn't say
    if (bank === null || !Number.isInteger(me.rev)) return;
    const news = same ? same.news : bank - before,
      add = n => Math.min(MAX_BANK, Math.max(0, n + news));
    p.ledger = same ? same.ledger : theirs || p.ledger;
    if (game() && S.g.banks) S.g.banks[p.id] = add(S.g.banks[p.id]);
    parts.points.elsewhere(ctx(), p, news);
    p.bank = Math.min(MAX_BANK, p.bank);
    p.brought = { rev: me.rev, bank };
    if (realBank(p) !== bank) p.rev = Math.max(p.rev, me.rev + 1); // then ours is news to their phone
  }
  const lastKept = {}; // player id -> their keepsake, to notice changes
  function bring(p, me) {
    if (!me) return;
    const newer = me.rev > p.rev;
    bringBank(p, me, newer);
    if (!newer) return;
    const name = clean(me.name, 12),
      other = named(name);
    if (name && (!other || other === p)) p.name = name;
    if (ICONS.includes(me.icon)) p.icon = me.icon;
    if (COLORS.includes(me.color)) p.likes = me.color; // remembered even if it's taken in this room
    if (colorFree(p.likes, p)) p.color = p.likes;
    p.wins = whole(me.wins, p.wins);
    if (Array.isArray(me.favs)) p.favs = hearts(me.favs);
    for (const { id } of parts.settings.MINE) {
      const v = parts.settings.check(parts.settings.MINE, id, (me.prefs || {})[id]);
      if (v !== undefined) p.prefs[id] = v;
    }
    p.rev = Math.max(p.rev, me.rev);
    lastKept[p.id] = JSON.stringify(keepsake(p));
  }
  // Where people seem to be, for those who haven't said (see games/people.js). It never holds anybody up, and it stays in
  // this room: the phone isn't told, or it would become their own choice.
  function guessPlace(ws) {
    const p = player(ws.pid);
    if (!p || p.bot || p.place || p.prefs.from.length || !geo.country) return;
    geo.country(ws.net).then(country => {
      if (country) p.guess = country;
    });
  }
  // Tell a phone about its own changes, what it has seen, and any finished games it hasn't heard about.
  function syncPhone(ws, p) {
    const now = JSON.stringify(keepsake(p));
    if (lastKept[p.id] && lastKept[p.id] !== now) p.rev++;
    lastKept[p.id] = now;
    if (ws.kept !== p.rev) {
      ws.kept = p.rev;
      send(ws, {
        t: 'me',
        room: code,
        me: { id: p.id, token: p.token, rev: p.rev, ...keepsake(p), ledger: settle(p) },
      });
    }
    if (Object.keys(ws.owed).length) {
      send(ws, { t: 'seen', room: code, items: ws.owed });
      ws.owed = {};
    }
    const games = finished.filter(g => g.at > ws.heardOf && g.players.some(x => x.id === p.id));
    if (!games.length) return;
    ws.heardOf = games.at(-1).at;
    send(ws, { t: 'played', room: code, games });
  }

  // ---- what phones can send. Returning a text shows it to the sender as an error.
  const named = name => S.players.find(p => !p.out && p.name.toLowerCase() === name.toLowerCase());
  // Mom -> Mom 2
  function freeName(name) {
    let n = 2;
    while (named(name.slice(0, 10) + ' ' + n)) n++;
    return name.slice(0, 10) + ' ' + n;
  }
  // A new name is seen all evening, so a rude one isn't hidden but refused.
  const rudeName = name =>
    settings().censor !== 'off' && parts.censor.rude(name, settings().level, true)
      ? say('Pick another name for this group')
      : null;
  const isFull = () => S.players.filter(p => !p.out).length >= COLORS.length;
  // Drops a bot, even in the middle of a game, but rather one that has left. Without bots, whoever has been away the longest. A bot
  // can't push out anybody except a bot that has left.
  function makeRoom(name, forBot) {
    const busy = p => !!S.g && (S.g.ids.includes(p.id) || parts.bets.staked(S, p.id)),
      canGo = p => !p.out && ((p.bot && !forBot) || (!online(p) && !busy(p) && (p.bot || !forBot))),
      [first] = S.players
        .filter(canGo)
        .sort(
          (a, b) =>
            !!b.bot - !!a.bot || online(a) - online(b) || busy(a) - busy(b) || (seen[a.id] || 0) - (seen[b.id] || 0)
        );
    if (!first) return false;
    const why = say('{bot} made room for {name}', { bot: first.name, name });
    sendHome(first, why, 'somebody needed the seat');
    if (first.run) S.botNews = why;
    return true;
  }
  // A level for grown-ups, and whatever else was only for tonight, ends once everybody has been gone for a while: next time it may be
  // children who turn on the TV.
  function backToAll() {
    const { level } = S.settings,
      last = Math.max(...S.players.filter(p => !p.bot).map(p => p.left || Date.now()));
    if (Date.now() - last <= GROWN_UP) return;
    if (['R', 'NC-17'].includes(level)) delete S.settings.level;
    delete S.settings.evening; // it was "tonight"
    delete S.begun;
  }
  // Somebody new: {id, token, name, bot, run, by}
  function seat(who) {
    const color = COLORS.find(c => !S.players.some(x => x.color === c)),
      p = { ...who, color, score: 0 };
    fillIn(p);
    noteBank(p);
    delete lastKept[p.id]; // from before they were dropped from a full room
    S.players.push(p);
    seen[p.id] = Date.now();
    if (!player(S.hostId)) S.hostId = p.id;
    log(code, 'somebody joined');
    return p;
  }
  // m: {name, me: {id, token, ...}, seen} from a phone that has played before, or just {name} from a new one.
  // bot: true makes a new player a bot. Nobody ever changes from one to the other.
  function join(ws, m) {
    if (!somePhone()) backToAll();
    const me = m.me && isTheirs(m.me) ? m.me : null,
      isRemoved = key => Date.now() < removed.get(key);
    const bot = m.bot === true;
    let p = me ? player(me.id) : S.players.find(x => m.token && x.token === m.token && !x.out);
    if (p && me && p.token !== me.token) return say('Something’s off with this phone’s saved player');
    // Others on that network who are already in the room can stay.
    if (isRemoved(me ? me.token : m.token) || (!p && isRemoved(whose(ws.net)))) return say('The host removed you');
    if (!p) {
      const name = clean(m.name || (me && me.name), 12);
      if (!name) return say('Type your name first');
      p = named(name);
      if (p && (online(p) || me || p.run || !!p.bot !== bot)) return say('Somebody already has that name');
      // At home, typing your name again is enough to be yourself, on a new phone for instance. A stranger could be anybody, so they
      // never get somebody else's seat and key: only the name, once its owner has been away for long enough.
      if (p && ws.net !== 'lan') {
        if (around(p)) return say('Somebody already has that name');
        p.name = freeName(p.name);
        p = null;
      }
      if (!p) {
        if (!me && rudeName(name)) return rudeName(name); // one they've had elsewhere is only hidden
        if (isFull() && !makeRoom(name, bot)) return say('The room is full');
        const { id, token } = me || newPlayer();
        p = seat({ id, token, name, ...(bot && { bot }) });
        if (me) p.rev = 0; // take everything from the phone
      }
    }
    bring(p, me);
    if (!bot) {
      // Chosen on the join form just now, so it's newer than the phone's copy.
      forEveryone.prefer(p, { id: 'lang', value: m.lang });
      if (typeof m.little === 'boolean') p.little = m.little; // the phone has the child lock on
      if (parts.people.isCountry(m.region)) p.region = m.region; // of the browser's language
    }
    ws.pid = p.id;
    ws.bot = !!p.bot;
    delete p.left;
    ws.kept = null; // so the phone hears it's in, and which copy of it counts
    ws.owed = m.seen === undefined || p.bot ? {} : memory.bring(p.id, m.seen); // older pages don't send it
    ws.heardOf = Number.isFinite(m.since) ? m.since : 0;
    seen[p.id] = Date.now();
    guessPlace(ws);
  }
  function getUp(p) {
    p.sit = true;
    guard('leave', () => mayFail('leave', game().leave(ctx(), p)));
  }
  const forEveryone = {
    act(p, m) {
      const a = m.a || {},
        g = running();
      if (!g) return;
      const { censor, level } = settings();
      if (censor === 'block' && typeof a.text === 'string' && parts.censor.rude(clean(a.text, TYPED), level))
        return say('Not with that word. Try it another way');
      if (inGame(p)) return mayFail('action', g.action(ctx(), p, a));
    },
    // Fine while paused too: the clock isn't running. Too late gets its own answer, for the sheet that's open on that phone.
    bet(p, m, ws) {
      const said = game() ? parts.bets.place(ctx(), p, m) : 'late';
      if (said === 'late') send(ws, { t: 'late' });
      else if (said && said.tv) toTvs({ t: 'say', m: said.tv, color: p.color });
      else return said;
    },
    vote: (p, m) => (S.screen === 'menu' ? parts.menu.vote(ctx(), p, m.game) : undefined),
    profile(p, m) {
      const name = clean(m.name, 12),
        other = named(name);
      if (!name) return say('Type your name first');
      if (other && other !== p) return say('Somebody already has that name');
      if (name !== p.name && rudeName(name)) return rudeName(name);
      if (m.color !== p.color && COLORS.includes(m.color)) {
        if (!colorFree(m.color, p)) return say('Somebody already has that color');
        p.color = p.likes = m.color;
      }
      p.name = name;
      if (ICONS.includes(m.icon)) p.icon = m.icon;
    },
    prefer(p, m) {
      const v = parts.settings.check(parts.settings.MINE, m.id, m.value, p.prefs[m.id]);
      if (v !== undefined) p.prefs[m.id] = v;
    },
    // A long list was opened on this phone: here's what's in it (games/lists.js).
    values(p, m, ws) {
      const list = parts.lists.of(ctx(), p, m.of, langOf(ws));
      if (list) send(ws, { t: 'values', of: m.of, lang: langOf(ws), list });
    },
    // The child lock went on or off on this phone (public/play-lock.js), so nobody waits for this player: see waitFor() in lib.js.
    little(p, m) {
      if (!p.bot) p.little = m.on === true;
    },
    fav(p, m) {
      if (!isGame(m.game)) return;
      p.favs = p.favs.filter(id => id !== m.game);
      if (m.on) p.favs.push(m.game);
    },
    // One button: leave, come back, or jump into a game that started without you.
    sit(p, m, ws) {
      const g = game();
      if (!g) p.sit = !p.sit;
      else if (inGame(p)) getUp(p);
      else {
        // A bot would make it stop counting for the people in it. Only somebody at home here, or with the host, may bring one in.
        const withHost = !host().bot && ws.net === netOf(host());
        if (p.bot && !practice() && (p.run || (ws.net !== 'lan' && !withHost))) return;
        p.sit = false;
        if (!S.g.ids.includes(p.id) && !S.g.waiting.includes(p.id)) S.g.waiting.push(p.id);
        letIn();
      }
    },
    buy(p, m) {
      if (!running() || (p.bot && !inGame(p))) return; // a bot that waits mustn't meddle with a game that counts
      const sale = parts.shop.buy(ctx(), p, m);
      if (say.isText(sale)) return sale;
      toTvs({ t: 'say', m: sale.tv, color: sale.color });
      if (sale.to) toPlayer(sale.to, { t: 'say', m: sale.say });
    },
  };
  // Runs change(), which may switch off the pack of the game that's on, or about to start. That's played to the end all the same, and the
  // host should know.
  function tellIfHidden(p, change) {
    const id = S.screen === 'game' ? S.gameId : S.screen === 'menu' && S.menu && S.menu.result && S.menu.result.id,
      there = () => !!id && !!parts.games[id] && parts.packs.isOn(ctx(), id),
      before = there(),
      said = change();
    if (before && !there())
      toPlayer(p.id, { t: 'say', m: say('{game} is played to the end, and then it’s off the menu', { game: parts.games[id].name }) }); // prettier-ignore
    return said;
  }
  const forHost = {
    menu: () => toMenu(),
    start(p, m) {
      if (S.screen !== 'game' && isGame(m.game) && parts.packs.canStart(ctx(), m.game)) return startGame(m.game);
    },
    go() {
      if (S.screen === 'menu' && parts.menu.waiting(ctx())) parts.menu.decide(ctx());
    },
    set(p, m) {
      return tellIfHidden(p, () => parts.options.set(ctx(), m.id, m.value));
    },
    // Back to usual: a section of the settings ({section}), or one of them ({id}).
    unset(p, m) {
      tellIfHidden(p, () => parts.options.forget(ctx(), m));
    },
    // Where a player is from, in this room. No list: forget that, and go back to what they said or our guess.
    place(p, m) {
      const who = player(m.id),
        { only, COUNTRIES } = { ...parts.settings, ...parts.people };
      if (!who || who.bot) return;
      if (Array.isArray(m.from)) who.place = only(m.from, COUNTRIES);
      else if (m.from == null) delete who.place;
    },
    kick(p, m, ws) {
      const who = player(m.id);
      // people only between games
      if (!who || who === p || who.out || (!who.bot && S.screen === 'game')) return;
      // Somebody at home, or on the network of the host or the TV, can come straight back, as removing them may be a mistake. So can a
      // phone that wasn't there to begin with. (The first TV: anybody with the code can open another.)
      const theirs = netOf(who),
        tv = [...clients].find(x => x.tv && counts(x));
      if (theirs && theirs !== 'lan' && theirs !== ws.net && !(tv && theirs === tv.net))
        for (const key of [who.token, whose(theirs)]) removed.set(key, Date.now() + REMOVED);
      sendHome(who, say('The host removed you'), 'the host removed it');
    },
    addBot(p, m, ws) {
      if (p.bot) return;
      const name = NAMES.find(n => !named(n));
      if (isFull() || !name) return say('The room is full');
      const { refused, by } = admitBot(ws.net, hostsBots().length);
      if (refused) return refused;
      if (!hostsBots().length) S.peopleAt = Date.now();
      delete S.botNews;
      seat({ ...newPlayer(), name, bot: true, run: settings().botSkill, by });
    },
    pause() {
      if (game()) setPaused(!S.pausedAt);
    },
    // of: which part they meant. That may just have ended.
    skip(p, { of }) {
      if (running() && (of == null || of === parts.skipping(ctx()))) S.g.deadline = 0;
    },
    geo(p, m, { net }) {
      const { guess } = map;
      if (typeof m.lat === 'number' && typeof m.lon === 'number') map.set(async () => [m.lat, m.lon], m.r, net);
      else if (m.guess && guess) map.set(async () => [guess.lat, guess.lon], m.r, net);
      else {
        const q = clean(m.q, 80);
        if (q.length < 2) return say('Type a town, ZIP code or address');
        map.search(q, m.r, net);
      }
    },
  };
  function stick(p, m) {
    const g = game(); // even while paused, or letting go then would be missed (but no dashing or tapping)
    if (g && inGame(p) && !(S.pausedAt && (m.d || m.tap))) g.input(ctx(), p, m);
  }
  function honk(p) {
    const now = Date.now(),
      t = (taps[p.id] = taps[p.id] || { at: 0, n: 0 });
    if (now - t.at < TAP_MS || !settings().horns) return;
    if (p.horn == null) p.horn = [...Array(HORNS).keys()].find(i => !S.players.some(x => x.horn === i)) || 0;
    t.n = now - t.at < COMBO_MS ? t.n + 1 : 1;
    t.at = now;
    const n = settings().shake ? t.n : Math.min(t.n, 4); // the TV shakes from 5
    toTvs({ t: 'horn', id: p.id, name: p.name, color: p.color, icon: p.icon, snd: p.horn, n });
  }

  function silly(p) {
    const now = Date.now();
    if (!p.little || now - (sillyAt[p.id] || 0) < SILLY_MS) return;
    sillyAt[p.id] = now;
    const { name, color, icon } = p;
    toTvs({ t: 'silly', name, color, icon, kind: crypto.randomInt(SILLY), loud: settings().horns });
  }

  // ---- sockets
  // Bots, and the extra screen they look at, always get English.
  // now: the settings, if whoever asks has them already. Working them out for each screen again would be most of the work.
  const langOf = (ws, now) => {
    const { langOf, tvLang } = parts.people;
    if (ws.bot) return 'en';
    return ws.tv ? tvLang({ settings: now || settings(), host: host() }) : langOf(player(ws.pid));
  };
  // Everything goes through here, so nothing leaves without being put in the reader's language.
  // typed: hides rude words in what people typed (games/censor.js), unless that's off. Bots may see them. A text that's exactly what
  // somebody here is called is their name: so games have to send names as texts of their own (say.join, or values of say).
  const typed = (ws, { censor, level }, lang) => {
    if (ws.bot || censor === 'off') return undefined;
    const names = new Set(S.players.map(p => p.name));
    return text => parts.censor.hide(text, level, censor, lang, names.has(text));
  };
  const KEPT = ['me', 'seen', 'played']; // what a phone keeps has to stay as it is
  function send(ws, o, now = KEPT.includes(o.t) ? null : settings()) {
    const lang = langOf(ws, now);
    tell(ws, JSON.stringify(parts.say.render(lang, o, now ? typed(ws, now, lang) : undefined)));
  }
  function toTvs(o) {
    const now = settings();
    for (const ws of clients) if (ws.tv) send(ws, o, now);
  }
  const toPlayer = (id, o) => clients.forEach(ws => ws.pid === id && send(ws, o));

  function message(ws, m) {
    const p = player(ws.pid);
    if (m.t === 'j') return p && stick(p, m); // joystick and horn: too frequent to redraw screens for
    if (m.t === 'horn') return p && honk(p);
    if (m.t === 'silly') return p && silly(p);
    // A TV says when it had something on the screen: see games/quick.js. Also while paused, as that may have come right after.
    if (m.t === 'shown') return ws.tv && counts(ws) && game() && game().shown && game().shown(ctx(), m, ws.delay || 0);
    const can = table => Object.hasOwn(table, m.t);
    let error;
    if (!p) return;
    if (can(forEveryone)) error = forEveryone[m.t](p, m, ws);
    else if (can(forHost) && (host() === p || (m.t === 'geo' && lead() === p))) error = forHost[m.t](p, m, ws);
    else return; // nothing happened, so there's nothing to show
    if (say.isText(error)) send(ws, { t: 'err', m: error });
    flushSoon();
  }
  function attempt(what, fn) {
    try {
      fn();
    } catch (e) {
      problems.note(what, e);
    }
  }

  // Send each screen its view, if it changed since last time.
  let clientVersion = 0,
    flushed = 0, // when we last did
    work = [0, 0], // processor time of the last two, in ms. The least of them counts: one slow moment doesn't make a room slow
    later = null; // the next one, when it has to wait
  // At once if the last time was a while ago, so a tap shows right away. When a lot comes in, it's shown together: at most once
  // every gap ms, and a room that's a lot of work (big drawings) gets no more than a fifth of the processor.
  function flushSoon() {
    if (later) return;
    const wait = gap && flushed + Math.min(250, Math.max(gap, Math.min(...work) * 4)) - performance.now();
    if (wait <= 0) flush();
    else later = setTimeout(() => guard('flush', flush), wait);
  }
  function flush() {
    const before = process.cpuUsage();
    clearTimeout(later);
    later = null;
    try {
      update();
    } finally {
      flushed = performance.now();
      const { user, system } = process.cpuUsage(before);
      work = [work[1], (user + system) / 1000];
    }
  }
  function update() {
    mend(); // before anything is told or saved
    for (const ws of clients) if (player(ws.pid)) attempt('sync', () => syncPhone(ws, player(ws.pid)));
    guard('saving', save); // what phones have been told is part of it, and it's there before anybody sees the next screen
    const c = ctx(),
      timed = S.screen === 'game' ? S.g : S.screen === 'menu' ? S.menu : null,
      shared = {
        t: 'view',
        ver: clientVersion,
        uid: S.g ? S.g.uid : null,
        game: S.screen === 'game' ? S.gameId : null, // for bots: whose screens these are
        paused: !!S.pausedAt,
        // where the end is a surprise, only whether it's paused
        deadline: !timed ? 0 : timed.noClock ? +!!S.pausedAt : timed.deadline,
        breather: !config.breatherClock && breather(), // hide the clock
      };
    for (const ws of clients) {
      const p = player(ws.pid);
      // broken: what to show when that game's own page fails, with the host's buttons
      const show = broken => {
        const view = ws.tv ? parts.screens.tv(c, broken) : p && parts.screens.phone(c, p, broken);
        if (!view) return;
        const lang = langOf(ws, c.settings), // for what's written in the page itself
          v = parts.say.render(lang, view, typed(ws, c.settings, lang)),
          json = JSON.stringify({ ...shared, lang, v });
        if (json === ws.sent) return;
        ws.sent = json;
        tell(ws, JSON.stringify({ ...shared, lang, v, now: c.now }));
      };
      if (!guard(ws.tv ? 'tv' : 'phone', () => show(false))) attempt('view', () => show(true));
    }
  }
  // Returns whether everything is on disk. If not, the game goes on, and the next call tries again.
  let saved = '';
  function save() {
    const json = JSON.stringify(S);
    if (!maySave(!!S.stranger)) return false;
    if (newGames) newGames = !writeSafely(gamesFile, JSON.stringify(finished));
    if (json !== saved && writeSafely(file, json)) saved = json;
    return json === saved && !newGames;
  }

  function fillInAll() {
    // Until 2026-12-30 every setting was in there, also the ones nobody had touched. S.chosen came with that change.
    if (!S.chosen) Object.assign(S, { settings: parts.options.onlyChosen(S.settings), chosen: {} });
    // What PG means changed with version 2 (noKids).
    S.settings = parts.options.noKids(S.settings, !(S.version >= 2));
    // "Lots of them" was a switch of its own for an evening.
    const was = Object(S.chosen.packs);
    for (const id of Object.keys(was).filter(id => id.endsWith('_lots'))) {
      const pack = id.slice(0, -5);
      if (was[id] && was[pack] !== false) was[pack] = 'lots';
      delete was[id];
    }
    S.version = Math.max(S.version || 0, 2);
    S.players.forEach(fillIn);
  }
  // Call after the hot-reloaded code changes.
  function reloaded() {
    fillInAll();
    // The game that's on, or that was about to start, isn't there any more: taken out, or renamed.
    const result = S.screen === 'menu' && S.menu && S.menu.result,
      id = result ? result.id : S.screen === 'game' || S.screen === 'final' ? S.gameId : null;
    if (!id || parts.games[id]) return;
    log(code, id, 'is gone');
    toMenu(S.screen === 'game');
  }
  reloaded();
  if (wasStuck) toMenu(true); // whatever screen was saved: it may have got stuck before that
  attempt('old memory', shareOldMemory);
  save();

  return {
    code,
    join,
    connect(ws) {
      clients.add(ws);
      if (counts(ws)) wakeUp();
      guard('flush', flushSoon);
    },
    disconnect(ws) {
      clients.delete(ws);
      if (counts(ws) && !someone()) emptySince = Date.now();
      const p = player(ws.pid);
      if (p) guard('close', () => stick(p, { x: 0, y: 0 })); // don't keep rolling
      if (p && ![...clients].some(x => x.pid === p.id)) p.left = Date.now();
      ws.pid = null;
      ws.tv = ws.bot = ws.peek = false;
    },
    message: (ws, m) => void guard('message', () => message(ws, m)),
    // The game that's on, also while it's paused, or null.
    game: () => (['game', 'final'].includes(S.screen) ? S.gameId : null),
    nameOf: ws => (player(ws.pid) || {}).name,
    tvNets: () => [...clients].filter(ws => ws.tv && counts(ws)).map(ws => ws.net),
    players: () => S.players.filter(online).length,
    hasToken: token => !!token && S.players.some(p => p.token === token),
    saved: save, // tries once more if something isn't
    emptyFor: () => ([...clients].some(ws => !ws.peek) ? 0 : Date.now() - emptySince),
    // It's going out of memory. A peek that's still here has lost its phone, and would keep looking at a room that isn't there.
    close: () => clients.forEach(ws => ws.terminate()),
    // The bots that should be playing: none while the room is asleep. They keep their seats.
    bots: () =>
      someone() || Date.now() - emptySince < PAUSE_AFTER
        ? hostsBots().map(({ id, token, name, run }) => ({
            id,
            token,
            name,
            skill: run,
            ...(again[id] && { again: again[id] }),
          }))
        : [],
    // Is there something it should stay in memory for? Its bots count for the limits until they go home, and who was removed isn't saved.
    needed: () => hostsBots().length > 0 || [...removed.values()].some(until => Date.now() < until),
    botOwners: () => hostsBots().map(p => p.by),
    // About 5 times a second: clocks and phases.
    tick() {
      attempt('memory', keepMemory);
      for (const ws of clients) if (ws.pid) seen[ws.pid] = Date.now();
      attempt('bots', checkBots);
      if (!someone()) {
        if (running() && Date.now() - emptySince > PAUSE_AFTER) {
          setPaused(true);
          S.pausedAt = emptySince; // nothing has happened since then
          S.asleep = true;
          guard('flush', flush);
        }
        return;
      }
      dropOldBots();
      guard('tick', () => {
        if (running()) {
          let at; // the time this step went by
          const step = () => {
            const c = ctx();
            at = c.now;
            mayFail('tick', running().tick(c));
            mend();
            if (S.screen === 'game') parts.bets.tick(ctx());
          };
          if (parts.items.above(ctx())) S.g.deadline = 0; // the level went down: on to the next one
          const few = tooFew();
          if (few) finish(few);
          else if (!S.g.held) step();
          // A breather of 0 seconds is over before anybody sees it. By the time it began, not by now: if the computer was busy for longer
          // than a short one lasts, everybody still gets to see it.
          if (S.screen === 'game' && S.g.breather && !S.g.held && S.g.deadline <= at) step();
          if (S.screen === 'game') letIn();
          if (S.screen === 'game') parts.items.remember(ctx());
        } else if (S.screen === 'menu') {
          const id = parts.menu.tick(ctx());
          if (id && startGame(id)) parts.menu.open(ctx());
        }
      });
      guard('flush', flushSoon);
      endIfFailing();
    },
    // About 30 times a second: movement, for the TVs only.
    frame(seconds) {
      const g = running();
      if (!g || !g.frame) return;
      guard('frame', () => {
        const f = g.frame(ctx(), seconds * speed);
        if (!f) return;
        const json = JSON.stringify({ t: 'f', f });
        for (const ws of clients) if (ws.tv && ws.readyState === 1 && ws.bufferedAmount < 20000) ws.send(json);
      });
    },
    flush: () => guard('flush', flush),
    reloaded,
    setClientVersion(v) {
      clientVersion = v;
    },
    outdated() {
      outdated = true;
      const h = host();
      if (h) toPlayer(h.id, { t: 'say', m: parts.menu.UPDATED });
      flush();
    },
  };
};
