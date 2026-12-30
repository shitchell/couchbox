// The first one that recognizes a screen answers it, so asks() and steers() must not claim another game's.
module.exports = [
  require('./room'),
  require('./brawl'),
  require('./maze'),
  require('./snake'),
  require('./farm'),
  require('./hop'),
  require('./blast'),
  require('./poker'),
  require('./trivia'),
  require('./pin'),
  require('./mindreader'),
  require('./bluff'),
  require('./comeback'),
  require('./telephone'),
  require('./oddone'),
];
