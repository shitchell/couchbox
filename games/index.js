// Add a game: drop a file here and list it. Saving any file in games/ goes live immediately. (A draft game isn't listed: see drafts.js.)
exports.games = {
  __proto__: null,
  comeback: require('./comeback'),
  doodle: require('./doodle'),
  fib: require('./fib'),
  trivia: require('./trivia'),
  brawl: require('./brawl'),
  telephone: require('./telephone'),
  oddone: require('./oddone'),
  pin: require('./pin'),
  mindreader: require('./mindreader'),
  maze: require('./maze'),
  blast: require('./blast'),
  poker: require('./poker'),
  snake: require('./snake'),
  farm: require('./farm'),
  hop: require('./hop'),
  scribble: require('./scribble'),
  battle: require('./battle'),
  tag: require('./tag'),
  catch: require('./catch'),
  frog: require('./frog'),
};
exports.screens = require('./screens');
exports.menu = require('./menu');
exports.bets = require('./bets');
exports.shop = require('./shop');
exports.points = require('./points');
exports.settings = require('./settings');
exports.options = require('./options');
exports.optionsCheck = require('./options-check');
exports.items = require('./items');
exports.labels = require('./labels');
exports.censor = require('./censor');
exports.say = require('./say');
exports.people = require('./people');
exports.lists = require('./lists');
exports.kit = require('./kit'); // what draft games are given: see drafts.js
exports.INTRO = require('./lib').INTRO;
exports.skipping = require('./lib').skipping;
