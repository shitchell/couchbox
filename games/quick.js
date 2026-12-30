// For games where it counts who is quickest to press the big button after something came on the TV. Everybody watches the TV, and messages
// take a different time to each screen. So the TV says when it was really on there, each phone when it was pressed, all of them on this
// server's clock (public/clock.js), and here we work out who pressed what when. Phones aren't told that it's there: nobody needs that, and
// it would be the easiest way to cheat. Only without a TV do they change by themselves, and each measures from what it showed.
//
//   const q = quick({ locked: 1.5 })   locked: seconds without a button, for whoever pressed too early
//   begin(c)         q.start(c)
//   during(c)        call q.show(c) from when it's there, and always q.settle(c)
//   tv(c)            q.isOut(c) is whether it's there. If so, add ...q.mark(c), or the TV won't say when
//   phone(c, p)      tap: { ...who(p), picture, ...q.button(c, p) }, unless q.isLocked(c, p) or p.id in c.g.ms.
//                    q.tells(c): without a TV, whether this phone has to show that it's there. With one: null
//   next to rounds   input: q.input, shown: q.shown
// c.g.ms is what comes of it: {player id: ms}. It's all in g, so a restart goes on where it was.
const { asking, believed, reaction } = require('./lib'),
  { played } = require('./rounds');
const LIMIT = 2000, // ms that presses wait to hear from the TV when it was there. After that it counts from when we sent it
  OTHERS = 500, // ...and for the other TVs, once one has said so. The first one counts, so nobody was too early who wasn't
  GONE = 3000; // a TV that's away for longer isn't just loading again: from then on phones do without
module.exports = ({ locked = 1.5 } = {}) => {
  // out: when we sent it, or 0. at: when it was on the TV, once that's settled. stamps: what TVs said, the first of them at time first.
  // paused: what c.g.pausedFor was when all of these were right.
  // waiting: presses from after out, {player id: {at, said}}. locked: until when, in seconds of this round
  const start = c =>
      Object.assign(c.g, {
        ms: {},
        quick: {
          phones: !c.tv,
          gone: 0,
          out: 0,
          at: 0,
          stamps: [],
          first: 0,
          waiting: {},
          locked: {},
          paused: c.g.pausedFor || 0,
        },
      }),
    // A round from before this file was here has none yet
    of = c => {
      const q = c.g.quick || start(c).quick,
        { pausedFor = 0 } = c.g,
        paused = pausedFor - (q.paused || 0);
      // None of that is time that somebody took.
      if (paused > 0) {
        for (const k of ['gone', 'out', 'at', 'first']) if (q[k]) q[k] += paused;
        q.stamps = q.stamps.map(at => at + paused);
        for (const w of Object.values(q.waiting)) Object.assign(w, { at: w.at + paused, said: w.said + paused });
      }
      q.paused = pausedFor;
      return q;
    },
    isOut = c => !!of(c).out,
    tells = c => (of(c).phones ? isOut(c) : null),
    key = c => asking(c) + (!of(c).phones ? ' tv' : isOut(c) ? ' go' : ' wait'),
    isLocked = (c, p) => of(c).locked[p.id] > played(c),
    tooEarly = (c, id) => (of(c).locked[id] = Math.round((played(c) + locked) * 10) / 10);

  function show(c) {
    const q = of(c);
    if (!q.out) q.out = c.now;
  }
  function settle(c) {
    const q = of(c);
    if (q.phones) return;
    if (c.tv) q.gone = 0;
    else if (!q.gone) q.gone = c.now;
    else if (c.now - q.gone > GONE / c.speed) {
      Object.assign(q, { phones: true, waiting: {}, out: q.out && c.now });
      return;
    }
    if (!q.out) return;
    if (!q.at) {
      const all = q.stamps.length >= Math.max(1, c.tvs) || (q.first && c.now - q.first >= OTHERS / c.speed);
      if (!all && c.now - q.out < LIMIT / c.speed) return;
      q.at = q.stamps.length ? Math.min(...q.stamps) : q.out;
    }
    for (const [id, { at, said }] of Object.entries(q.waiting)) {
      if (said < q.at) tooEarly(c, id);
      else c.g.ms[id] = Math.max(0, Math.round(at - q.at));
    }
    q.waiting = {};
  }
  return {
    start,
    show,
    settle,
    isOut,
    isLocked,
    tells,
    button: c => ({ key: key(c) }), // so that it says when it was pressed
    mark: c => (of(c).phones ? {} : { mark: asking(c) }),
    // A TV had it on the screen: m.at on our clock, or none if it doesn't know that yet. delay: ms to that TV and back
    shown(c, m, delay) {
      const q = of(c);
      if (c.g.phase !== 'play' || m.k !== asking(c) || !q.out || q.at) return;
      const at = Number.isFinite(m.at) ? m.at : c.now - delay / 2;
      q.stamps.push(Math.round(Math.max(q.out, Math.min(c.now, at))));
      q.first = q.first || c.now;
      settle(c);
    },
    input(c, p, m) {
      const { g } = c,
        q = of(c);
      if (!m.tap || g.phase !== 'play' || p.id in g.ms || p.id in q.waiting || isLocked(c, p)) return;
      if (q.phones) {
        // Only what was pressed on the button as it is now: what's on its way when it changes was too early.
        if (m.k === asking(c) + ' wait') tooEarly(c, p.id);
        if (m.k !== key(c) || !q.out) return;
        // From when they could press: after a press that was too early, that's later.
        const since = Math.max(q.out, c.now - ((played(c) - (q.locked[p.id] || 0)) * 1000) / c.speed);
        g.ms[p.id] = Math.round(since - q.out + reaction(c, p, m, since));
      } else if (m.k === key(c)) {
        // What a phone says is always enough to be too early: nobody lies about that. A phone that doesn't know the time gets the benefit
        // of the doubt.
        const said = Number.isFinite(m.at) ? m.at : c.now;
        if (!q.out || said < q.out) return void tooEarly(c, p.id);
        q.waiting[p.id] = { said, at: believed(c, p, m.at) };
        settle(c);
      }
    },
  };
};
