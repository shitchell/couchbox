// For a game that never returns, such as one with an endless loop: nothing in this program can do anything then, for any room. So
// another thread looks whether the main one still moves. If it doesn't, it writes down which game it was, in stuck.json in the rooms
// folder, and kills the program. Whatever started that (systemd, termux.sh) starts it again, and the room goes to the menu.
const { Worker, isMainThread, workerData } = require('worker_threads'),
  fs = require('fs'),
  path = require('path');
const { isObject, writeSafely } = require('./files');
const SECS = 10, // this long without moving
  LOOKS = 10, // and how often to look in that time
  // It also has to have worked for half of that time. A loop does. A program that's paused doesn't: a laptop that slept, Android
  // freezing the app, a debugger, a disk that doesn't answer. Nor does one that has to wait for a busy computer.
  WORKED = 0.5,
  TEXT = 200; // bytes, for what it's doing
const fileIn = dir => path.join(dir, 'stuck.json'); // {games: [ids], rooms: {code: the game it was in}}, until that's dealt with

function read(dir) {
  let all;
  try {
    all = JSON.parse(fs.readFileSync(fileIn(dir), 'utf8'));
  } catch {
    // there is none, or it's damaged: then nothing is known to be stuck
  }
  return {
    games: Array.isArray(all && all.games) ? all.games : [],
    rooms: isObject(all && all.rooms) ? all.rooms : {},
  };
}
// ---- the main thread's side
let shared = null, // [how often it has moved, how long the text is], then the text: what it's doing, '<room> <game>'
  worker = null,
  told = '{}';
const say = text => {
  if (!shared) return;
  const n = Buffer.from(shared, 8).write(text);
  Atomics.store(new Int32Array(shared, 0, 2), 1, n);
};

// Once the server is up: starting may take a while.
exports.start = (dir, log, secs = SECS) => {
  if (!(secs > 0)) return;
  shared = new SharedArrayBuffer(8 + TEXT);
  worker = new Worker(__filename, {
    workerData: { shared, secs, dir },
    resourceLimits: { maxOldGenerationSizeMb: 16 },
  });
  worker.on('error', e => log('!! the watchdog stopped:', e.message)); // the games go on without it
  worker.unref();
  const moves = new Int32Array(shared, 0, 2);
  Atomics.add(moves, 0, 1); // a game can get stuck before the first of these, as one that was on does when a room comes back
  setInterval(() => Atomics.add(moves, 0, 1), 100).unref();
};
// This room is about to run something of this game's. at(): it's done.
exports.at = (code = '', game = '') => say(code && game ? code + ' ' + game : '');
// {code: game} of all that are on. For when it isn't in a room, but in a timer that a game started: then it can be any of them.
exports.playing = games => {
  const json = JSON.stringify(games);
  if (worker && json !== told) worker.postMessage((told = json));
};
// Games that got us killed last time. leaveOut(id, why): see drafts.js. Call it before the games are loaded.
exports.leaveOut = (dir, leaveOut) => {
  const all = read(dir);
  if (!all.games.length) return;
  for (const id of all.games) leaveOut(id, 'it never returned');
  writeSafely(fileIn(dir), JSON.stringify({ ...all, games: [] }));
};
// The game that this room was in when it got stuck, if it did. Asked once: it's forgotten with that.
exports.wasIn = (dir, code) => {
  const all = read(dir),
    game = all.rooms[code];
  if (!game) return null;
  delete all.rooms[code];
  writeSafely(fileIn(dir), JSON.stringify(all));
  return game;
};

// ---- the other thread
function look({ shared, secs, dir }) {
  const [state, words] = [new Int32Array(shared, 0, 2), Buffer.from(shared, 8)],
    used = () => process.cpuUsage().user + process.cpuUsage().system; // of the whole program, in microseconds
  let on = {},
    moves = 0,
    still = 0, // looks since it last moved. Counted, as a clock also runs while everything is asleep
    before = 0;
  require('worker_threads').parentPort.on('message', json => (on = JSON.parse(json)));
  setInterval(
    () => {
      const now = Atomics.load(state, 0);
      if (!now || now !== moves) {
        [moves, still, before] = [now, 0, used()];
        return;
      }
      if (++still < LOOKS || used() - before < secs * 1e6 * WORKED) return;
      const [code, game] = words.toString('utf8', 0, Atomics.load(state, 1)).split(' '),
        rooms = game ? { [code]: game } : on,
        games = [...new Set(Object.values(rooms))],
        all = read(dir);
      const line = `!! nothing moved for ${secs} seconds, so this stops. ${game ? 'It was' : 'It may have been'}: ${games.join(', ') || 'no game'}`;
      writeSafely(fileIn(dir), JSON.stringify({ games: [...all.games, ...games], rooms: { ...all.rooms, ...rooms } }));
      try {
        // console.log would wait for the main thread
        fs.writeSync(1, new Date().toISOString().slice(11, 19) + ' ' + line + '\n');
      } catch {
        // nobody is reading
      }
      process.kill(process.pid, 'SIGKILL'); // anything gentler waits for the main thread too
    },
    (secs * 1000) / LOOKS
  );
}
if (!isMainThread && workerData && workerData.shared) look(workerData);
