// Where somebody's points came from, so they count once for a player who is on several phones ("Move my player"). A number alone
// can't tell: when two phones both bring 500 more than last time, that may be the same 500, brought along through another room.
// {id, base, made: {room code: {n, net}}}: they started with base, and each room says what it has added in all since then, or taken
// (net). Only that room changes its own line, and counts up n when it does, so of two copies the one with the higher n is newer.
// Always: base + every net = the bank. A phone gets it with its points, and brings it along.
const { randomBytes } = require('crypto'),
  { isObject } = require('./files');
const MOST = 200, // rooms. After that it starts over, and copies from before go by the older rule once (bringBank in room.js)
  LIMIT = 1e9; // as MAX_BANK in room.js
const whole = (n, min) => Number.isInteger(n) && n >= min && n <= LIMIT;
const sum = ({ base, made }) => Object.values(made).reduce((all, { net }) => all + net, base);

// What a phone sent, or null when it's no use: an older page sends none, and one that doesn't add up isn't this bank's.
exports.read = (raw, bank) => {
  if (!isObject(raw) || !/^[0-9a-f]{8}$/.test(raw.id) || !whole(raw.base, 0) || !isObject(raw.made)) return null;
  const lines = Object.entries(raw.made);
  if (lines.length > MOST) return null;
  const made = {};
  for (const [code, line] of lines) {
    if (!/^[A-Z]{4}$/.test(code) || !isObject(line) || !whole(line.n, 1) || !whole(line.net, -LIMIT)) return null;
    made[code] = { n: line.n, net: line.net };
  }
  const ledger = { id: raw.id, base: raw.base, made };
  return sum(ledger) === bank ? ledger : null;
};
// The ledger (or a new one) with this room's line up to date. bank: what they have here now.
exports.settle = (ledger, code, bank) => {
  if (!ledger || Object.keys(ledger.made).length > MOST)
    return { id: randomBytes(4).toString('hex'), base: bank, made: {} };
  const { n, net } = ledger.made[code] || { n: 0, net: 0 },
    now = net + bank - sum(ledger);
  if (now === net) return ledger;
  return { ...ledger, made: { ...ledger.made, [code]: { n: n + 1, net: now } } };
};
// Two copies of the same one: {ledger: with the newest line of each room, news: how many points that adds}
exports.merge = (ours, theirs) => {
  const made = { ...ours.made };
  for (const [code, line] of Object.entries(theirs.made))
    if (!(made[code] && made[code].n >= line.n)) made[code] = line;
  const ledger = { ...ours, made };
  return { ledger, news: sum(ledger) - sum(ours) };
};
