// A player's id and private key (token). The id follows from the key, so nobody can come in with somebody else's id.
const crypto = require('crypto');
const randomHex = bytes => crypto.randomBytes(bytes).toString('hex'),
  idOf = token => crypto.createHash('sha256').update(token).digest('hex').slice(0, 16),
  isHex = (s, digits) => typeof s === 'string' && s.length === digits && /^[0-9a-f]+$/.test(s);
// Do they belong together? Players from before ids followed from keys have a short one, which only the room they're in can check.
const isTheirs = ({ id, token }) => isHex(token, 24) && (isHex(id, 8) || id === idOf(token));
// The hearts a phone brings: ids of games, each once. Also of a game that isn't here: another server has it, or a pack that comes back, and
// without this the phone would forget it.
const HEARTS = 100,
  hearts = list =>
    Array.isArray(list)
      ? [...new Set(list.slice(0, HEARTS))].filter(id => typeof id === 'string' && /^[a-z][a-z0-9-]{0,40}$/.test(id))
      : [];
module.exports = { hearts, idOf, isTheirs, randomHex };
