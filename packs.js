// Packs: games that belong together and can be switched on and off as one. A pack is a folder in packs/, or in one of the folders that PACKS
// names (separated by ":"), with a pack.json:
//   { "name": "Arcade", "about": "Quick thumbs", "kit": 1, "on": true, "games": ["snake"] }
//   name, about   on the host's phone. Their translations are in games/lang/
//   on            what it is at first: true (or nothing), false, or a condition, such as "room.level == 'G'". See docs/expr.md
//   games         games in games/ that belong to it. What's in no pack is the core, and always on
//   kit           1, for as long as what packs get to use (games/kit.js) stays the same
// Games of its own are in its folder games/, one file each, written as drafts are: module.exports = kit => ({ ... }). They're loaded by
// loader.js, also while the server runs. What a pack does in a room is in games/packs.js, and why it's all like this in
// docs/plans/2026-12-30-packs-design.md.
const fs = require('fs'),
  path = require('path');
const { isObject } = require('./files'),
  { gamesIn, open } = require('./loader');
const KIT = 1,
  ID = /^[a-z][a-z0-9]{0,30}$/, // it's used in conditions: packs.arcade
  TAKEN = ['room', 'packs', 'rules']; // these mean something else in options.json
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const folders = () =>
  [path.join(__dirname, 'packs'), ...(process.env.PACKS || '').split(path.delimiter)].filter(Boolean);

const told = new Set();
const complain = what => {
  if (!told.has(what)) log('!! packs:', what);
  told.add(what);
};
const isText = v => typeof v === 'string' && !!v.trim();
// What pack.json says, or an error that says what's wrong with it.
function read(file) {
  const p = JSON.parse(fs.readFileSync(file, 'utf8')),
    { name, about = '', on = true, games = [], kit } = isObject(p) ? p : {};
  if (!isText(name)) throw Error('it needs a "name"');
  if (kit !== KIT) throw Error('it’s made for kit ' + kit + ', and this is ' + KIT);
  if (typeof about !== 'string') throw Error('"about" should be a text');
  if (typeof on !== 'boolean' && !isText(on)) throw Error('"on" should be true, false or a condition');
  if (!Array.isArray(games) || !games.every(isText)) throw Error('"games" should be a list of games in games/');
  return { name, about, on, games };
}
// ms that a pack.json may be missing, as whatever fetches a new version may take the old one away first. The server looks once a second.
const AWAY = 900;
const known = new Map(); // folder -> {stamp, pack: what its pack.json says, or null if it can't be used, gone: since when it's missing, or 0}
// {id: {name, about, on, games, dir}}. Of two with the same id the first counts. A pack.json that's no good any more: the one from before stays.
function list() {
  const out = { __proto__: null };
  for (const all of folders()) {
    let ids = [];
    try {
      ids = fs.readdirSync(all);
    } catch {
      // it isn't there, or not yet
    }
    // Also those that were there a moment ago
    for (const dir of known.keys()) if (path.dirname(dir) === path.join(all)) ids.push(path.basename(dir));
    for (const id of [...new Set(ids)].sort()) {
      const dir = path.join(all, id),
        file = path.join(dir, 'pack.json');
      const x = known.get(dir) || { pack: null, gone: 0 };
      let stamp = x.stamp;
      try {
        const s = fs.statSync(file);
        stamp = [s.mtimeMs, s.size, s.ino].join(' ');
        x.gone = 0;
      } catch {
        x.gone = x.gone || Date.now();
        if (!x.pack || Date.now() - x.gone >= AWAY) {
          known.delete(dir);
          continue; // not a pack, or not any more
        }
      }
      if (x.stamp !== stamp) {
        x.stamp = stamp;
        try {
          if (!ID.test(id)) throw Error('a pack’s folder has only small letters and digits in its name');
          x.pack = read(file);
        } catch (e) {
          complain(file + ' can’t be used: ' + e.message);
        }
        known.set(dir, x);
      }
      if (!x.pack) continue;
      if (out[id]) complain(dir + ' is left out: there’s another pack called ' + id);
      else out[id] = { ...x.pack, dir };
    }
  }
  return out;
}
// The games that packs bring: {id: file}
const owners = {}; // id -> pack. Also of a file that has just gone, as it may be back in a moment (loader.js)
let listed = []; // the games in games/index.js: those count first
function files() {
  const out = {};
  for (const [pack, { dir }] of Object.entries(list()))
    for (const file of gamesIn(path.join(dir, 'games'))) {
      const id = path.basename(file, '.js').toLowerCase();
      if (TAKEN.includes(id) || id.startsWith('draft-')) complain(file + ' needs another name');
      else if (listed.includes(id)) complain(file + ' is left out: there’s a game called ' + id + ' already');
      else if (out[id]) complain(file + ' is left out: ' + owners[id] + ' has a game called that');
      else [out[id], owners[id]] = [file, pack];
    }
  return out;
}
const { load, leaveOut } = open({ files, kept: 'packs-left-out.json' });
let before = '';
// {packs: {id: {name, about, on, games: also its own}}, games: {id: game}, changed}
// ours: the games in games/index.js. Without it, the same ones as last time
exports.load = (kit, ours = listed) => {
  listed = ours;
  const { games, changed } = load(kit),
    there = list(),
    packs = { __proto__: null };
  // Without its pack a game would be in the core.
  for (const g of Object.keys(games)) if (!there[owners[g]]) delete games[g];
  for (const [id, { name, about, on, games: its }] of Object.entries(there))
    packs[id] = {
      name,
      about,
      on,
      games: [...new Set([...its, ...Object.keys(games).filter(g => owners[g] === id)])],
    };
  const now = JSON.stringify(packs),
    other = now !== before;
  before = now;
  return { packs, games, changed: changed || other };
};
exports.leaveOut = leaveOut;
exports.complain = complain;
