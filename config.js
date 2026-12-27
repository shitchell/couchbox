// What config.json can set, with the defaults: a server's own file may be older than some of these. Read once, when the server starts.
const yesNo = v => typeof v === 'boolean',
  secs = most => v => typeof v === 'number' && v >= 0 && v <= most;
const SETTINGS = {
  url: [null, v => v === null || (typeof v === 'string' && v !== '')], // null: this machine's own address
  trustProxy: [false, yesNo],
  webapp: [true, yesNo], // false takes our service worker off the phones that have it (public/sw-off.js)
  heartCount: [false, yesNo], // how many hearts a game has, on the TV's menu
  breatherClock: [false, yesNo], // show the clock during breathers too
  lastBreather: [5, secs(60)], // seconds, at most, between the last round and the winner. 0 skips it
  betsClosedSecs: [1.5, secs(30)], // how long an open bet sheet says that betting is closed
};
// given: what's in the file. Anything missing or odd gets its default, and odd(name) hears about the odd ones.
exports.read = (given, odd = () => {}) => {
  const all = Object(given);
  return Object.fromEntries(
    Object.entries(SETTINGS).map(([name, [standard, fine]]) => {
      if (!Object.hasOwn(all, name)) return [name, standard];
      if (fine(all[name])) return [name, all[name]];
      odd(name);
      return [name, standard];
    })
  );
};
exports.STANDARD = exports.read();
