// A brain is asked only in the games it lists. In a game that has none, anything.js does something at random. A game in a pack brings its own:
// see kit.js in the folder above.
const room = require('./room'),
  anything = require('./anything'),
  { games } = require('../../games'),
  kit = require('../kit');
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
  require('./frog'),
];
for (const [id, { brain }] of Object.entries(games))
  if (brain)
    try {
      brains.push({ ...brain(kit), games: [id] });
    } catch (e) {
      console.log('!! bots play', id, 'at random:', e.stack);
    }
module.exports = brains;
// Who plays this game (an id, or null between games)? The first of these that recognizes a screen answers it.
module.exports.of = game => {
  const own = brains.filter(x => x.games.includes(game));
  return [room, ...(own.length || !game ? own : [anything])];
};
