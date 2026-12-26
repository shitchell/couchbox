// A group of bots in one room, sharing one look at the TV. index.js is the command line for this.
const connect = require('./client'),
  createPlayer = require('./player'),
  { NAMES, isBot } = require('./names');
const SKILLS = { easy: 0.25, normal: 0.6, hard: 0.95 };
// How many people are playing? Only some screens list everybody in the game; null for the others.
function countPeople(v) {
  const all = v.who || (v.poker && v.poker.seats) || (v.title === 'Scores so far' && v.rows);
  return all ? all.filter(x => !isBot(x.name)).length : null;
}

// options: {url, code, n, skill, speed, claude, jumpIn (into games with several people), idle (minutes), log, done(why)}
module.exports = function startBots(options) {
  const {
      url,
      code,
      n = 3,
      skill = 'normal',
      speed = 1,
      claude,
      jumpIn,
      idle = 10,
      log = () => {},
      done = () => {},
    } = options,
    players = new Set(),
    names = NAMES.slice();
  let lastSeen = Date.now(), // a person
    ended = false;
  // The server tells sockets without a room how many are in each one, people sitting out included. Everybody but the bots is a
  // person; bots of another window are counted from the last screen that listed everyone.
  const outside = connect({ url, visit: true });
  let strangers = 0; // those other bots
  function someoneIn() {
    const room = outside.up && outside.v.near.find(r => r.code === code.toUpperCase());
    return !!room && room.players > [...players].filter(p => p.client.up).length + strangers;
  }
  // It never opens in a room that doesn't exist (that would create one): it waits for the first bot to be in.
  const board = { v: null, f: null, at: 0, people: null, close() {} };
  function openBoard() {
    if (board.open) return;
    board.open = true;
    const tv = connect({
      url,
      code,
      tv: true,
      bot: true,
      ready: () => [...players].some(p => p.client.up), // again after a restart: the room may be gone
      on: {
        view(m) {
          if (board.game !== m.uid || !m.v.arena) board.f = null; // don't steer by the previous round
          if (board.game !== m.uid) board.people = null;
          board.people = countPeople(m.v) ?? board.people;
          board.game = m.uid;
          board.v = m.v;
          if (m.v.lobby || m.v.menu) {
            const ours = [...players].map(p => p.client.name);
            strangers = m.v.chips.filter(x => !x.off && isBot(x.name) && !ours.some(n => x.name.startsWith(n))).length;
          }
          for (const p of players) p.look();
        },
        frame(f) {
          board.f = f;
          board.at = Date.now();
        },
      },
    });
    board.close = tv.close;
  }
  const watch = setInterval(() => {
    if (someoneIn()) lastSeen = Date.now();
    if (Date.now() - lastSeen > idle * 60000) stop('nobody else has been here for ' + idle + ' minutes');
  }, 1000);
  function add() {
    const name = names.shift(),
      p = createPlayer({
        url,
        code,
        name,
        board,
        skill: skill === 'random' ? skill : SKILLS[skill],
        speed,
        claude,
        jumpIn,
        on: {
          joined(me) {
            log(me.name + ' is in');
            openBoard();
          },
          error(text) {
            if (/already has that name/.test(text) && names.length) return p.client.join(names.shift());
            drop(text);
          },
          gone: reason => drop(reason),
          problem: e => log(e.stack),
        },
      });
    const drop = why => {
      p.leave();
      players.delete(p);
      log(p.client.name + ' left: ' + why);
      if (!players.size) stop('no bots left');
    };
    players.add(p);
  }
  function stop(why) {
    if (ended) return;
    ended = true;
    clearInterval(watch);
    for (const p of players) p.leave();
    players.clear();
    board.close();
    outside.close();
    done(why);
  }
  for (let i = 0; i < Math.min(n, NAMES.length); i++) add();
  return { players, board, stop };
};
module.exports.SKILLS = SKILLS;
