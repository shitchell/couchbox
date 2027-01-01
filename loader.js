// Loads games that aren't listed in games/index.js, one file each, while the server runs: drafts (drafts.js) and those of packs (packs.js).
//
// A bad one can't hurt the others: each is loaded by itself, and when a new version doesn't load, the one from before stays. If one of its
// functions doesn't return within SECS, it's stopped and left out until its file changes. But only if it was busy itself for that time: a phone
// that starts slowly, or sleeps halfway, isn't the game's fault, and it would be missing for good, also after a restart. That works for all of
// them except input(), which is called too often: for those there's watchdog.js. This file isn't in games/, so that it stays as it is, with
// what it remembers, when those are loaded again.
const crypto = require('crypto'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const { isObject, readJson, writeSafely } = require('./files');
const SECS = 2, // far more than any of them needs, also on a phone
  NAME = /^[a-z][a-z0-9-]{0,30}\.js$/i, // not what an editor or a download leaves behind
  COLORS = ['#be185d', '#0f766e', '#7c3aed', '#b45309', '#1d4ed8', '#4d7c0f'];
const AGAIN = [1, 10, 60], // seconds until the next try to load one, when the computer was too busy
  SOON = 60000; // twice within this many ms, and it's left out until the next start even if it could have been the computer
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const hashOf = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 16);
// The games in a folder, from A to Z: [path]. None if it isn't there, or not yet.
exports.gamesIn = dir => {
  try {
    return fs
      .readdirSync(dir)
      .filter(f => NAME.test(f))
      .sort()
      .map(f => path.join(dir, f));
  } catch {
    return [];
  }
};
// ---- a time limit for one call. Node can stop a script that it runs itself, and everything that calls.
const HERE = Symbol.for('couchbox game'),
  script = new vm.Script('globalThis[Symbol.for("couchbox game")]()');
let inside = false, // one limit is enough for whatever is called from there
  busy = ''; // the function that was called last
function within(secs, fn) {
  if (inside) return fn();
  const { user } = process.cpuUsage();
  inside = true;
  globalThis[HERE] = fn;
  try {
    return script.runInThisContext({ timeout: secs * 1000 });
  } catch (e) {
    if (!e || e.code !== 'ERR_SCRIPT_EXECUTION_TIMEOUT') throw e;
    const slow = Error('it didn’t return within ' + secs + ' seconds: is there a loop that never ends?');
    slow.slow = true;
    slow.endless = process.cpuUsage().user - user > secs * 0.4e6; // or was the computer asleep, or busy with something else?
    throw slow;
  } finally {
    inside = false;
  }
}

// ---- one game
// What's wrong with it, in words for whoever is writing it. Only what would keep it from working at all.
function wrongWith(g) {
  if (!isObject(g)) return ['it has to be module.exports = kit => ({ ... }), or an object: this gives ' + typeof g];
  const out = [];
  for (const f of ['start', 'tick', 'tv', 'phone'])
    if (typeof g[f] !== 'function')
      out.push('it has no ' + f + '(). ...rounds({ ... }) makes start, tick, tv and phone');
  if (g.name != null && typeof g.name !== 'string') out.push('name has to be plain text, without say()');
  if (g.min != null && !(Number.isInteger(g.min) && g.min >= 1 && g.min <= 12))
    out.push('min has to be 1 to 12 players');
  if (g.rules != null && !Array.isArray(g.rules)) out.push('rules has to be a list: [say(...), say(...)]');
  if (g.icon != null && !/^</.test(g.icon)) out.push('icon has to be what goes inside an svg, such as <path d="..."/>');
  return out;
}
// files(): {id: file} of all there are now. kept: the name of a file in the rooms folder, for those that are left out. draft: they're drafts.
// also(id): more that it's loaded again for when it changes, as text.
exports.open = ({ files, kept, draft = false, also = () => '' }) => {
  const known = new Map(), // id -> {file, stamp, hash, game, waiting}
    leftOut = new Map(); // id -> {hash, why}: until its file is another one
  let remembered = false;
  // Which version of a game this is, with whatever else it's made of: one that's left out gets another chance when any of that changes.
  const whole = (id, file) => {
    const more = also(id);
    return hashOf(file) + (more ? crypto.createHash('sha256').update(more).digest('hex').slice(0, 16) : '');
  };
  const memory = () => path.join(process.env.ROOMS || path.join(__dirname, 'rooms'), kept);
  function remember() {
    if (remembered) return;
    remembered = true;
    // sure: that it was the game. Until 1 Jan 2027 that wasn't asked when one was loaded, so those from before get another chance.
    for (const [id, x] of Object.entries(readJson(memory(), isObject) || {})) if (x && x.sure) leftOut.set(id, x);
  }

  // The game as the rest of the program sees it: complete, marked, and with a time limit on its functions.
  function dress(id, made) {
    const g = { ...made, ...(draft && { draft }) };
    g.name =
      g.name ||
      id
        .replace(/^draft-/, '')
        .replace(/-/g, ' ')
        .replace(/^./, x => x.toUpperCase());
    g.color = /^#[\da-f]{6}$/i.test(g.color) ? g.color : COLORS[id.length % COLORS.length];
    let slow = -Infinity; // when it was last, and could have been the computer
    for (const [k, fn] of Object.entries(g))
      if (typeof fn === 'function' && k !== 'input')
        g[k] = (...args) => {
          if (leftOut.has(id)) throw Error(id + ' was left out');
          try {
            busy = k + '()';
            return within(SECS, () => fn.apply(g, args));
          } catch (e) {
            if (e && e.slow) {
              if (e.endless || performance.now() - slow < SOON) leaveOut(id, k + '(): ' + e.message, e.endless);
              slow = performance.now();
            }
            throw e;
          }
        };
    return require('./games/every-game').complete(g); // the one from the last time games/ was loaded
  }
  function read(id, file, kit) {
    const real = fs.realpathSync(file);
    delete require.cache[real];
    const made = within(SECS, () => {
        const m = require(real);
        return typeof m === 'function' ? m(kit) : m;
      }),
      wrong = wrongWith(made);
    if (wrong.length) throw Error(wrong.join('\n'));
    return dress(id, made);
  }

  // Looks at the folders, and loads what is new or different, or all of them when there's a new kit (games/kit.js). Call it now and then: it's
  // quick when nothing happened. A file that changes under our eyes isn't read until it's the same twice, as it may only be half there. The
  // first time doesn't wait. Returns {games: {id: game}, changed}
  let first = true,
    lastKit = null;
  const load = kit => {
    remember();
    const now = files();
    let changed = false;
    for (const [id, x] of known) {
      if (now[id]) continue;
      // Some editors take the old file away for a moment before they put the new one there.
      if (x.waiting !== 'gone') x.waiting = 'gone';
      else {
        known.delete(id);
        changed = true;
        log(id, 'is gone');
      }
    }
    for (const [id, file] of Object.entries(now)) {
      const x = known.get(id) || { game: null };
      known.set(id, x);
      let stamp;
      try {
        const s = fs.statSync(file);
        stamp = [file, s.mtimeMs, s.size, s.ino, also(id)].join(' ');
      } catch {
        continue; // it went just now
      }
      const same = x.stamp === stamp;
      if (!same) x.tries = 0;
      if (same && kit === lastKit && !(x.again <= performance.now())) {
        x.waiting = null;
        continue;
      }
      if (!same && !first && x.waiting !== stamp) {
        x.waiting = stamp;
        continue;
      }
      try {
        const hash = whole(id, file);
        Object.assign(x, { file, stamp, waiting: null, hash, again: Infinity });
        const out = leftOut.get(id);
        if (out && out.hash === hash) {
          if (!same) log('!!', id, 'is left out until its file changes:', out.why);
          continue;
        }
        if (leftOut.delete(id)) save();
        x.game = read(id, file, kit);
        changed = true;
        if (draft || (!first && !same)) log(id, 'loaded');
      } catch (e) {
        log(
          '!!',
          id,
          (x.game ? 'doesn’t load, so the one from before stays: ' : 'doesn’t load: ') + ((e && e.stack) || e)
        );
        if (e && e.slow && e.endless) leaveOut(id, 'loading it: ' + e.message);
        else if (e && e.slow) {
          const secs = AGAIN[x.tries++];
          if (secs) x.again = performance.now() + secs * 1000;
          log(
            id,
            'wasn’t busy itself, so this computer was.',
            secs ? 'Again in ' + secs + ' s' : 'No more tries until the next start'
          );
        }
      }
    }
    for (const [id, x] of known)
      if (x.game && leftOut.has(id)) {
        x.game = null;
        changed = true;
      }
    first = false;
    lastKit = kit;
    const games = {};
    for (const [id, { game }] of known) if (game) games[id] = game;
    return { games, changed };
  };

  function save() {
    try {
      fs.mkdirSync(path.dirname(memory()), { recursive: true });
    } catch {
      // then it's only until the next start
    }
    writeSafely(memory(), JSON.stringify(Object.fromEntries([...leftOut].filter(([, x]) => x.sure))));
  }
  // This one got the server stuck: don't load it again, also after a restart, until its file changes. If we aren't sure that it was the game, only
  // until the next start. Returns whether it's one of these.
  function leaveOut(id, why, sure = true) {
    const file = typeof id === 'string' && files()[id];
    if (!file) return false;
    remember();
    leftOut.set(id, { hash: whole(id, file), why: String(why), sure });
    save();
    log('!!', id, 'is left out until its file changes:', why);
    return true;
  }
  return { load, leaveOut, read };
};
exports.within = within;
exports.busy = () => busy;
