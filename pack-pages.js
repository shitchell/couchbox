// What packs bring for the pages, from a pack's folder public/: scripts, pictures, sounds. A page asks for /p/PACK/VERSION/FILE.
//   tv*.js      for the TV, play*.js for phones, any other .js for both (such as lang-tl.js). A page loads them when a game of the pack comes on:
//               bring() in public/common.js. Each is in a function of its own, so its names are nobody else's, and PACK in it is the address of
//               the pack's other files: img.src = PACK + 'apple.png'
//   tv*.css, play*.css, any other .css   the same for styles. They come after ours, and aren't kept apart: name things after your game
//   anything else  is asked for by those, or by us: shot-GAME.jpg
// The version is a hash of all there is, so browsers may keep a file for a year, and a new version has a new address. Only what was in the
// folder when we looked can be asked for: files are kept here, and found by name. No folders in it, and no links to somewhere else.
const crypto = require('crypto'),
  fs = require('fs'),
  path = require('path');
const css = require('./css');
const VARS = path.join(__dirname, 'public/vars.css'),
  NAME = /^\w[\w.-]*$/;
const known = new Map(); // pack -> {stamp, waiting, base, files: {name: what we send}}
const wrapped = (text, base) => '(function (PACK) {' + text + '\n})(' + JSON.stringify(base) + ');\n'; // on one line, so that line numbers stay true

function list(dir) {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter(f => f.isFile() && NAME.test(f.name))
      .map(f => f.name)
      .sort();
  } catch {
    return []; // it has none
  }
}
function stampOf(dir, names) {
  return [VARS, ...names.map(f => path.join(dir, f))]
    .map(f => {
      const { mtimeMs, size, ino } = fs.statSync(f);
      return [f, mtimeMs, size, ino].join(' ');
    })
    .join('\n');
}
function read(pack, dir, names, complain) {
  const vars = css.read(fs.readFileSync(VARS, 'utf8'), () => {}), // server.js says what's wrong in there
    files = { __proto__: null },
    hash = crypto.createHash('sha256');
  for (const f of names) {
    files[f] = fs.readFileSync(path.join(dir, f));
    if (/\.(js|css)$/.test(f))
      files[f] = css.fill(files[f].toString(), vars, v => complain(path.join(dir, f) + ': no variable ' + v));
    hash.update(f + '\n').update(f.endsWith('.js') ? wrapped(files[f], '') : files[f]);
  }
  const base = '/p/' + pack + '/' + hash.digest('hex').slice(0, 12) + '/';
  for (const f of names) if (f.endsWith('.js')) files[f] = wrapped(files[f], base);
  return { base, files };
}
// Looks at packs: {id: {dir}}, the ones there are now. Call it now and then. A file that changes under our eyes isn't read until everything is
// the same twice, as it may only be half there; the first time doesn't wait. Gives {id: {base, files: [name]}}, without packs that have none.
exports.look = (packs, complain) => {
  for (const id of known.keys()) if (!packs[id]) known.delete(id);
  const out = { __proto__: null };
  for (const [id, { dir: its }] of Object.entries(packs)) {
    const dir = path.join(its, 'public'),
      x = known.get(id) || { files: {} };
    known.set(id, x);
    try {
      const names = list(dir),
        stamp = stampOf(dir, names);
      if (x.stamp !== stamp) {
        if (x.stamp && x.waiting !== stamp) x.waiting = stamp;
        else Object.assign(x, read(id, dir, names, complain), { stamp });
      }
    } catch (e) {
      if (e.code !== 'ENOENT') complain(dir + ' can’t be read: ' + e.message); // or it went just now
    }
    const files = Object.keys(x.files);
    if (files.length) out[id] = { base: x.base, files };
  }
  return out;
};
// {data, current: is it from this version?}, or null. A page that's a moment behind still gets the file, but mustn't keep it under that address.
exports.find = (pack, version, file) => {
  const x = known.get(pack);
  if (!x || !Object.hasOwn(x.files, file)) return null;
  return { data: x.files[file], current: x.base === '/p/' + pack + '/' + version + '/' };
};
