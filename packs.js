// Packs: games that belong together and can be switched on and off as one. A pack is a folder in packs/, or in one of the folders that PACKS
// names (separated by ":"), with a pack.json:
//   { "name": "Arcade", "about": "Quick thumbs", "version": "1.2", "needs": { "farm": ">=1.1" }, "on": true, "games": ["snake"] }
//   name, about   on the host's phone. Their translations are in lang/
//   on            what it is at first: true (or nothing), false, or a condition, such as "room.level == 'G'". See docs/expr.md
//   games         games in games/ that belong to it. What's in no pack is the core, and always on
//   version       its own, for packs that need it
//   needs         other packs it can't do without, and couchbox itself, with the versions that will do: see needs.js. If one isn't here, the
//                 pack is set aside: it's off, and Settings say why. What merely adds to another pack, such as questions for a game of its,
//                 needs nothing: without that game they wait
//   share         of its questions: at least that part of all that are asked, as long as there are some that nobody here has seen, so that a
//                 small pack is noticed. 0.2 without it, 0 for no more than chance
// Questions are in questions/, as text without code: how is in games/pools.js.
// Games of its own are in its folder games/, one file each, written as drafts are: module.exports = kit => ({ ... }). They're loaded by
// loader.js, also while the server runs, together with what they require from its folder lib/. What the TV and phones need for them is in
// public/ (pack-pages.js), and their texts in other languages in lang/xx.js: module.exports = { 'English': 'Translation' }.
// What a pack does in a room is in games/packs.js, and why it's all like this in
// docs/plans/2026-12-30-packs-design.md.
const fs = require('fs'),
  path = require('path');
const { isObject } = require('./files'),
  { gamesIn, open } = require('./loader'),
  { explain, range, read: versionOf, unmet } = require('./needs'),
  pages = require('./pack-pages'),
  { version: OURS } = require('./package.json');
const SHARE = 0.2,
  ID = /^[a-z][a-z0-9]{0,30}$/, // it's used in conditions: packs.arcade
  TAKEN = ['room', 'packs', 'rules', 'evenings'], // these mean something else in options.json, so no game
  OUR_ID = 'couchbox'; // in "needs", so no pack
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const folders = () =>
  [path.join(__dirname, 'packs'), ...(process.env.PACKS || '').split(path.delimiter)].filter(Boolean);

const told = new Set();
// Once each. note: nothing is wrong, but whoever added it may wonder.
const note = (what, mark = 'packs:') => {
  if (!told.has(what)) log(mark, what);
  told.add(what);
};
const complain = what => note(what, '!! packs:');
const isText = v => typeof v === 'string' && !!v.trim();
// What pack.json says, or an error that says what's wrong with it.
function read(file) {
  const p = JSON.parse(fs.readFileSync(file, 'utf8')),
    { name, about = '', on = true, games = [], share = SHARE, version, needs = {} } = isObject(p) ? p : {};
  if (!isText(name)) throw Error('it needs a "name"');
  if (typeof about !== 'string') throw Error('"about" should be a text');
  if (typeof on !== 'boolean' && !isText(on)) throw Error('"on" should be true, false or a condition');
  if (!Array.isArray(games) || !games.every(isText)) throw Error('"games" should be a list of games in games/');
  if (typeof share !== 'number' || !(share >= 0 && share <= 0.5))
    throw Error('"share" should be a number from 0 to 0.5');
  if (version !== undefined) versionOf(version);
  if (!isObject(needs)) throw Error('"needs" should be like { "arcade": ">=1.2" }');
  for (const [id, wanted] of Object.entries(needs)) {
    if (!ID.test(id)) throw Error('it needs “' + id + '”, which can’t be the name of a folder with a pack');
    range(wanted);
  }
  return { name, about, on, games, share, version, needs };
}
// The questions a pack brings, as text: [{pack, pool, file}]. What's in them: games/pools.js
exports.questions = (packs = list()) =>
  Object.entries(packs).flatMap(([pack, { dir }]) => {
    try {
      return fs
        .readdirSync(path.join(dir, 'questions'))
        .filter(f => /^[^.].*\.txt$/.test(f))
        .sort()
        .map(f => ({ pack, pool: path.basename(f, '.txt'), file: path.join(dir, 'questions', f) }));
    } catch {
      return []; // it has none
    }
  });
// {English: its translation} of all packs, for say.js. Of two packs that translate the same text the first counts.
const wordsIn = (dir, lang) => path.join(dir, 'lang', lang + '.js');
exports.words = (lang, packs = list()) => {
  const out = {};
  for (const { dir } of Object.values(packs)) {
    const file = wordsIn(dir, lang);
    if (!fs.existsSync(file)) continue;
    try {
      const real = fs.realpathSync(file);
      delete require.cache[real];
      for (const [text, theirs] of Object.entries(require(real))) out[text] = out[text] || theirs;
    } catch (e) {
      complain(file + ' can’t be used: ' + e.message);
    }
  }
  return out;
};
const wordFiles = dir => {
  try {
    return fs.readdirSync(path.join(dir, 'lang')).map(f => path.join(dir, 'lang', f));
  } catch {
    return []; // it has none
  }
};
const stampOf = file => {
  try {
    const { mtimeMs, size } = fs.statSync(file);
    return [file, mtimeMs, size].join(' ');
  } catch {
    return file;
  }
};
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
          if (id === OUR_ID) throw Error('that’s what we’re called in "needs", so it needs another name');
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
let listed = [], // the games in games/index.js: those count first
  there = {}, // list(), looked at once each time
  aside = {}, // which of those can't be used, and why: unmet() in needs.js
  loaded = {}; // the games there were the last time
function files() {
  const out = {};
  for (const [pack, { dir }] of Object.entries(there))
    for (const file of gamesIn(path.join(dir, 'games'))) {
      const id = path.basename(file, '.js').toLowerCase();
      // Without what it needs it may not even load. One that's here already stays, off the menu, as somebody may be playing it.
      if (aside[pack] && !(loaded[id] && owners[id] === pack)) continue;
      if (TAKEN.includes(id) || id.startsWith('draft-')) complain(file + ' needs another name');
      else if (listed.includes(id)) complain(file + ' is left out: there’s a game called ' + id + ' already');
      else if (out[id]) complain(file + ' is left out: ' + owners[id] + ' has a game called that');
      else [out[id], owners[id]] = [file, pack];
    }
  return out;
}
// What the games of a pack are made of besides their own file: scripts next to games/, such as lib/waves.js, and all of the packs it needs. When
// something there changes, the games are loaded again, and those files too.
const others = new Map(); // folder -> what its scripts were like the last time
function scriptsIn(dir, all = []) {
  let list = [];
  try {
    list = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    // it has just gone
  }
  for (const f of list.sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const at = path.join(dir, f.name);
    if (f.isDirectory() && !['node_modules', 'public', 'questions'].includes(f.name) && f.name[0] !== '.')
      scriptsIn(at, all);
    else if (/\.(js|json)$/.test(f.name) && f.name !== 'pack.json') all.push(at);
  }
  return all;
}
const scriptsOf = dir => {
  const now = scriptsIn(dir).map(stampOf).join('\n');
  if (others.has(dir) && others.get(dir) !== now) {
    const real = fs.existsSync(dir) ? fs.realpathSync(dir) + path.sep : null;
    for (const file of Object.keys(require.cache)) if (real && file.startsWith(real)) delete require.cache[file];
  }
  others.set(dir, now);
  return now;
};
function neededBy(pack, all = new Set()) {
  for (const id of Object.keys(there[pack].needs))
    if (there[id] && !all.has(id)) {
      all.add(id);
      neededBy(id, all);
    }
  return all;
}
let made = {}; // pack -> what its games are made of
const lookInside = () => {
  const of = {};
  for (const [id, { dir }] of Object.entries(there)) {
    // Without games of its own, or somebody who needs it, that's of no use
    if (gamesIn(path.join(dir, 'games')).length || Object.values(there).some(p => p.needs[id])) of[id] = scriptsOf(dir);
  }
  made = {};
  for (const id of Object.keys(of)) made[id] = [id, ...neededBy(id)].map(x => of[x]).join('\n');
};
const { load, leaveOut } = open({ files, kept: 'packs-left-out.json', also: id => made[owners[id]] });
let missed = {}; // id -> what the log said about it
const look = () => {
  there = list();
  aside = unmet(there, OURS);
  const now = {};
  for (const id of Object.keys(aside)) {
    now[id] = explain(there[id].name, aside[id]);
    if (now[id] !== missed[id]) log('!! packs:', now[id]);
  }
  for (const id of Object.keys(missed))
    if (!now[id] && there[id]) log('packs:', there[id].name, 'has all it needs now');
  missed = now;
};
let before = '';
// {packs: {id: {name, about, on, games: also its own, no: what it needs and isn't here, pages: {base, files} (pack-pages.js)}}, games: {id: game}, changed}
// ours: the games in games/index.js. Without it, the same ones as last time
exports.load = (kit, ours = listed) => {
  listed = ours;
  look();
  lookInside();
  const { games, changed } = load(kit),
    brought = pages.look(there, complain),
    packs = { __proto__: null };
  // Without its pack a game would be in the core.
  for (const g of Object.keys(games)) if (!there[owners[g]]) delete games[g];
  loaded = games;
  for (const [id, { name, about, on, share, version, needs, games: its }] of Object.entries(there))
    packs[id] = {
      name,
      about,
      on,
      share,
      version,
      no: aside[id],
      needs,
      pages: brought[id],
      games: [...new Set([...its, ...Object.keys(games).filter(g => owners[g] === id)])],
    };
  latest = packs;
  const texts = [...exports.questions(there).map(q => q.file), ...Object.values(there).flatMap(p => wordFiles(p.dir))],
    now = JSON.stringify([packs, texts.map(stampOf)]),
    other = now !== before;
  before = now;
  return { packs, games, changed: changed || other };
};
exports.leaveOut = (id, why) => {
  look(); // it's asked before anything is loaded
  lookInside();
  return leaveOut(id, why);
};
exports.complain = complain;
exports.note = note;
// For check-packs.js: what load() gave the last time, where a pack is, and the games it wants to bring, also if they don't load.
let latest = {};
exports.now = () => latest;
exports.dirOf = id => there[id].dir;
exports.gameFiles = id => gamesIn(path.join(there[id].dir, 'games')).map(f => path.basename(f, '.js').toLowerCase());
