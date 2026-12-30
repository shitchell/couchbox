// A brain is asked only in the games it lists. In a game that has none, anything.js does something at random.
const room = require('./room'),
  anything = require('./anything');
const brains = [
  require('./brawl'),
  require('./maze'),
  require('./snake'),
  require('./farm'),
  require('./hop'),
  require('./blast'),
  require('./battle'),
  require('./poker'),
  require('./trivia'),
  require('./pin'),
  require('./mindreader'),
  require('./bluff'),
  require('./comeback'),
  require('./telephone'),
  require('./oddone'),
  require('./scribble'),
  require('./tag'),
  require('./frog'),
];
module.exports = brains;
// Who plays this game (an id, or null between games)? The first of these that recognizes a screen answers it.
module.exports.of = game => {
  const own = brains.filter(x => x.games.includes(game));
  return [room, ...(own.length || !game ? own : [anything])];
};
