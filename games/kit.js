// Everything a new game is made of, in one place: for a draft it's what the file gets, as module.exports = kit => ({ ... }), so that it
// works from any folder. In here, use require('./kit'). How to use it all: docs/NEW-GAME.md
const lib = require('./lib'),
  rounds = require('./rounds'),
  { fx, flip, mono, has, soon, until } = require('./shop'),
  { pick } = require('./items'),
  { pool } = require('./pools');
module.exports = {
  say: require('./say'),
  rounds,
  played: rounds.played,
  quick: require('./quick'),
  arena: require('./arena'),
  setup: require('./setup'), // what the host can choose before the game
  shop: { fx, flip, mono, has, soon, until }, // for power-ups and sabotage
  pool, // the questions of a kind that's there already: pool('doodle')
  items: { pick }, // one of them that these people haven't seen, or not for long
  ...lib,
  // One of a list
  any: list => list[Math.floor(Math.random() * list.length)],
};
