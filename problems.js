// Logs each problem once, with its stack, however often it comes back: a game that fails does so 5 to 60 times a second.
const EVERY = 1000, // ...and then a line each time it has come back this often
  MOST = 50; // different ones. More than that is noise

// Anything can be thrown, also null, or something that fails when it's looked at.
function describe(e) {
  try {
    return String((e && e.stack) || e);
  } catch {
    return 'something that can’t be shown';
  }
}
module.exports = function openProblems(log) {
  let times = new Map(), // which -> how often
    all = 0;
  return {
    note(what, e) {
      const text = describe(e),
        // where it happened, as the words may be different each time
        which = what + (/\n\s+at .*/.exec(text) || [text])[0],
        n = (times.get(which) || 0) + 1;
      all++;
      if (n === 1 && times.size >= MOST) return;
      times.set(which, n);
      if (n === 1) log('!!', what, text);
      else if (n % EVERY === 0) log('!!', what, 'failed ' + n + ' times:', text.split('\n')[0]);
    },
    // How many there were since the last time this was asked, and then they're new again.
    count() {
      const n = all;
      times = new Map();
      all = 0;
      return n;
    },
  };
};
