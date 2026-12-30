// When Couchbox is updated while it runs. games/, packs/ and public/ take effect at once, but the files next to server.js are only read at the
// start. The new ones of those may need new ones of these: a TV then drew an empty field, as the server didn't know that a game's drawing had
// moved. So as soon as one of these is another, nothing new is taken in any more (see server.js), and it's all as it was until the server is
// started again. If something starts it by itself, it ends between two games, and is back a second later.
const crypto = require('crypto'),
  fs = require('fs'),
  path = require('path');
const LIVE = ['games', 'packs', 'public', 'node_modules'].map(d => path.join(__dirname, d) + path.sep),
  LOCK = path.join(__dirname, '.git/index.lock'), // git has it while it changes files
  STALE = 60000; // ms, or it's one that was left behind
const mark = file => {
  try {
    const { mtimeMs, size, ino } = fs.statSync(file);
    return [mtimeMs, size, ino].join(' ');
  } catch {
    return null; // away. Whatever replaces it may take it away first
  }
};
const hash = file => {
  try {
    return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  } catch {
    return null;
  }
};
const known = new Map(); // file -> {mark, hash}, as it was when we started
// Call it when everything is loaded that is loaded at the start.
exports.remember = (files = Object.keys(require.cache)) => {
  for (const file of files)
    if (file.startsWith(__dirname + path.sep) && !LIVE.some(d => file.startsWith(d)))
      known.set(file, { mark: mark(file), hash: hash(file) });
};
// The files that aren't what's running, by name.
exports.changed = () => {
  const out = [];
  for (const [file, x] of known) {
    const now = mark(file);
    if (now === x.mark || now === null) continue;
    // Touched, or written again as it was: git does that
    if (hash(file) === x.hash) x.mark = now;
    else out.push(path.relative(__dirname, file));
  }
  return out;
};
// Is git changing files right now? Then it's too early to look at any of them.
exports.busy = () => {
  try {
    return Date.now() - fs.statSync(LOCK).mtimeMs < STALE;
  } catch {
    return false;
  }
};
// Is there something that starts us again when we end? termux.sh and whoever else does says so with RESTARTS=1. systemd tells its services
// which process it started; those need Restart=always or on-failure, as ours have.
exports.comesBack = (env = process.env) =>
  env.RESTARTS ? env.RESTARTS !== '0' : env.SYSTEMD_EXEC_PID === String(process.pid);
exports.CODE = 75; // what it ends with. Not 0, so that "on-failure" is enough
