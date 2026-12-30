// Everything a new game is made of, in one place: for a draft it's what the file gets, as module.exports = kit => ({ ... }), so that it
// works from any folder. In here, use require('./kit'). How to use it all: docs/NEW-GAME.md
const lib = require('./lib'),
  rounds = require('./rounds'),
  { fx, flip, mono, has, soon, until } = require('./shop'),
  { mark, oldest, pick, rotate, unasked } = require('./items'),
  { distance, radius } = require('./units'),
  { tooFew } = require('./menu'),
  { pool } = require('./pools');
module.exports = {
  say: require('./say'),
  rounds,
  played: rounds.played,
  quick: require('./quick'),
  arena: require('./arena'),
  setup: require('./setup'), // what the host can choose before the game
  tooFew, // the text for when that needs more players: tooFew(3)
  shop: { fx, flip, mono, has, soon, until }, // for power-ups and sabotage
  pool, // the questions of a kind that's there already: pool('doodle')
  // pick: one of them that these people haven't seen, or not for long. The rest is for things that aren't questions, such as streets
  items: { mark, oldest, pick, rotate, unasked },
  units: { distance, radius }, // how far, as text: in miles or kilometers, as they like
  ...lib,
  // One of a list
  any: list => list[Math.floor(Math.random() * list.length)],
};
