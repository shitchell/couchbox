// Jeepney Crew: now and then somebody gets on with a rooster. It crows at the worst moment (while everybody has to be quiet, or while an
// order is nearly too late), and goes on until somebody has calmed it: an order like any other, but the button only exists while it's there.
// It really happened.
const { HOP } = require('./jeepney-look');
// kit: games/kit.js. The rest is the game's own: its numbers, its field, and what it does to people. ROOSTER: which of the THINGS it is.
module.exports = (
  { played },
  { TWEAK, ROOSTER, THINGS, field, here, time, wanted, sleeps, best, give, free, goes, buzz }
) => {
  // c.g.rooster is null, or { at: the time() when it gets on, on: when it did, hush: it waits for that, crows: how often so far, next: the
  // next one, wait: no order before that, tries: orders that were too late, calm: since when }. Without "time()" they're as played().
  const T = TWEAK.rooster,
    loud = c => !!(c.g.rooster && c.g.rooster.crows && c.g.rooster.calm === undefined),
    aboard = c => field.things(c, 'passenger').find(o => !o.loose);
  // Whose button it is. Somebody gets it, if nobody has it or their phone is gone
  function owner(c, people) {
    const { has } = c.g,
      now = people.find(p => has[p.id].includes(ROOSTER));
    if (now) return now;
    const spot = p => {
        const mine = has[p.id],
          [n] = best(
            mine.filter(x => !wanted(c).includes(x)),
            x => (THINGS[x].pair ? 1 : 0)
          );
        return mine.indexOf(n);
      },
      [to] = best(
        people.filter(p => spot(p) >= 0),
        p => (sleeps(c, p) ? 1 : 0)
      );
    if (!to) return null;
    remove(c);
    give(c, has[to.id], ROOSTER, spot(to));
    buzz(c, to.id);
    return to;
  }
  // Something else on that button again
  function remove(c) {
    for (const p of c.here) {
      const mine = c.g.has[p.id] || [],
        at = mine.indexOf(ROOSTER);
      if (at < 0) continue;
      const fresh = free(c).find(n => goes(n, mine, p));
      if (fresh === undefined) mine.splice(at, 1);
      else give(c, mine, fresh, at);
    }
  }
  function crow(c) {
    const r = c.g.rooster;
    r.crows++;
    r.next = played(c) + T.again;
    c.g.hops.passenger = c.g.t + HOP.secs;
    if (aboard(c)) field.add(c, 'crow', { x: 150, y: 150 }); // jeepney-tv puts it where it belongs
    field.sound(c, 'cluck');
    field.sound(c, 'slideUp');
  }
  const worst = c => {
    const { event: e, rooster: r, asks } = c.g;
    if (e) return e.kind === 'hush' && played(c) > e.from + T.quiet;
    return !r.hush && Object.values(asks).some(a => a.due - time(c) < a.secs * T.hurry);
  };
  return {
    loud,
    // A new round: does it come along, and when?
    begin(c, last) {
      const { g } = c,
        hush = here(c).events.indexOf('hush'),
        [from, to] = T.at;
      g.rooster = null;
      if (Math.random() >= T.often && !(last && !g.roosters)) return; // at least once in a trip
      g.roosters = (g.roosters || 0) + 1;
      g.rooster = {
        at: hush < 0 ? from + Math.random() * (to - from) : TWEAK.events[hush] - T.before,
        hush: hush >= 0,
        crows: 0,
        tries: 0,
      };
    },
    during(c, people) {
      const { g } = c,
        r = g.rooster,
        now = played(c);
      if (!r || !people.length) return;
      if (r.on === undefined) {
        if (g.event || time(c) < r.at || !owner(c, people)) return;
        r.on = now;
        field.add(c, 'passenger', { x: -60, y: 322 });
        return field.sound(c, 'hop');
      }
      if (r.calm !== undefined) {
        if (g.event || now < r.calm + T.stays) return;
        g.rooster = null;
        remove(c);
        const o = aboard(c);
        if (o) Object.assign(o, { loose: true, vy: -420 }); // off it hops
        return;
      }
      if (!g.event) owner(c, people);
      if (r.crows ? now >= r.next : worst(c) || now > r.on + T.patience) crow(c);
    },
    // Who has to calm it, and who yells for that: { p, by }, or nothing
    order(c, people, pressing, since) {
      const { g } = c;
      if (!loud(c) || wanted(c).includes(ROOSTER) || time(c) < (g.rooster.wait || 0)) return;
      const by = people.find(p => g.has[p.id].includes(ROOSTER));
      if (!by || pressing(by) > 1) return;
      const [p] = best(
        people.filter(x => !g.asks[x.id] && (x !== by || people.length === 1)),
        x => (sleeps(c, x) ? 1 : 0),
        since
      );
      return p && { p, by };
    },
    calmed(c) {
      if (!c.g.rooster) return; // a game from before there was one
      c.g.rooster.calm = played(c);
      field.things(c, 'crow').forEach(o => (o.gone = true));
    },
    // Too slow. True: it goes on crowing. After some of those it has had enough by itself.
    late(c) {
      const r = c.g.rooster;
      if (!loud(c)) return false;
      if (++r.tries >= T.tries) {
        r.calm = played(c);
        return false;
      }
      r.wait = time(c) + TWEAK.pause;
      crow(c);
      return true;
    },
  };
};
