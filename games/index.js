// Add a game: drop a file here and list it. Saving any file in games/ goes live immediately. (A draft game isn't listed: see drafts.js.
// Nor is one that lies in a pack: see packs.js.)
const loader = require('../packs'),
  { complete, DEFAULTS } = require('./every-game');
const listed = {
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
exports.kit = require('./kit'); // what drafts and the games of packs are given: see loader.js
exports.NO_GAME = DEFAULTS; // instead of one whose file has gone
exports.INTRO = require('./lib').INTRO;
exports.skipping = require('./lib').skipping;
// Now everything else is fine, so these can be made anew with this kit.
exports.packs = require('./packs');
const { packs, games } = loader.load(exports.kit, Object.keys(listed));
for (const id in listed) listed[id] = complete(listed[id]);
exports.games = { __proto__: null, ...listed, ...games };
exports.packs.use(packs, exports.games, loader.complain, loader.note);
