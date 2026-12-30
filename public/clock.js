// What time is it on the server? Every screen has a clock of its own, and they can be minutes apart. So we ask the server for its time now
// and then. Its answer was written after we asked and before we got it, so each one says between what and what the difference is. Together,
// the latest KEEP say it to within half of the quickest way there and the quickest way back: one that took long does no harm.
// ask: sends {t: 'clock', at}, and the answer goes to heard(). mine: this screen's clock, in ms
function serverClock(ask, mine) {
  var KEEP = 10,
    answers = []; // [the least it can differ, the most]
  mine =
    mine ||
    function () {
      return performance.now(); // never set right in between, as Date can be
    };
  // {least, most} by all of them, or null if they can't all be true
  function together() {
    var least = -Infinity,
      most = Infinity;
    answers.forEach(function (a) {
      least = Math.max(least, a[0]);
      most = Math.min(most, a[1]);
    });
    return least <= most ? { least: least, most: most } : null;
  }
  return {
    ask: function () {
      ask({ t: 'clock', at: mine() });
    },
    // A few at once, for when we don't know it yet
    start: function () {
      var i;
      for (i = 0; i < 5; i++) setTimeout(this.ask, i * 120);
    },
    heard: function (m) {
      var now = mine();
      if (typeof m.at !== 'number' || typeof m.now !== 'number' || m.at > now) return;
      answers.push([m.now - now - 1, m.now - m.at + 1]); // 1: these are whole ms
      if (answers.length > KEEP) answers.shift();
      if (!together()) answers = [answers.pop()]; // one of the clocks was changed, or stood still while this screen slept
    },
    forget: function () {
      answers = [];
    },
    // ms, as Date.now() on the server, or null as long as we don't know
    now: function () {
      var d = answers.length ? together() : null;
      return d && mine() + (d.least + d.most) / 2;
    },
  };
}
