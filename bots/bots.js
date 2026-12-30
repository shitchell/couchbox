// A group of bots in one room, sharing one look at the TV. index.js is the command line for this, and crew.js runs the ones a
// host adds.
const connect = require('./client'),
  createPlayer = require('./player'),
  { NAMES, isBot } = require('./names');
const SKILLS = { easy: 0.25, normal: 0.6, hard: 0.95 };
// How many people are playing? Only some screens list everybody in the game; null for the others.
function countPeople(v) {
  const table = Object.values(v).find(x => x && Array.isArray(x.seats)), // such as poker's
    all = v.who || (table && table.seats) || (v.title === 'Scores so far' && v.rows);
  return all ? all.filter(x => !isBot(x.name)).length : null;
}

// options: {url, code, n, skill, speed, claude, jumpIn (into games with several people), idle (minutes, 0: never go home by themselves),
// log, problem(error), lost(player, why) when one leaves by itself or is sent away, done(why)}. add({name, me, skill}) brings one more.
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
      problem = e => log(e.stack),
      lost = () => {},
      done = () => {},
    } = options,
    players = new Set(),
    names = NAMES.slice();
  let lastSeen = Date.now(), // a person
    ended = false;
  // The server tells sockets without a room how many are in each one, people sitting out included. Everybody but the bots is a
  // person; bots of another window are counted from the last screen that listed everyone.
  const outside = idle ? connect({ url, visit: true }) : { close() {} };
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
  // Not at all without idle: the clock can move on between two looks at it, and then even 0 minutes had passed. That's how the host's
  // bots used to leave, every few minutes and without a word.
  const watch =
    idle &&
    setInterval(() => {
      if (someoneIn()) lastSeen = Date.now();
      if (Date.now() - lastSeen > idle * 60000) stop('nobody else has been here for ' + idle + ' minutes');
    }, 1000);
  function add({ name = names.shift(), me, skill: level = skill } = {}) {
    const p = createPlayer({
      url,
      code,
      name,
      me,
      board,
      skill: level === 'random' ? level : SKILLS[level],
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
          drop(text, 'the room refused it');
        },
        gone: reason => drop(reason, 'the room sent it away'),
        problem,
      },
    });
    // plain: the same without names, for the server's log
    const drop = (why, plain) => {
      p.leave();
      players.delete(p);
      lost(p, plain);
      log(p.client.name + ' left: ' + why);
      if (!players.size) stop('no bots left');
    };
    players.add(p);
    return p;
  }
  // stay: only disconnect, and keep the seats
  function stop(why, stay) {
    if (ended) return;
    ended = true;
    clearInterval(watch);
    for (const p of players) {
      if (stay) p.stop();
      else {
        p.leave();
        lost(p, why);
      }
    }
    players.clear();
    board.close();
    outside.close();
    done(why);
  }
  for (let i = 0; i < Math.min(n, NAMES.length); i++) add();
  return { players, board, add, stop };
};
module.exports.SKILLS = SKILLS;
