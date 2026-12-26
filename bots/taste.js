// The same names always give the same number from 0 to 1, so a bot keeps its likes and strong points from game to game.
const crypto = require('crypto');
module.exports = (...names) => crypto.createHash('md5').update(names.join('|')).digest().readUInt32BE(0) / 2 ** 32;
