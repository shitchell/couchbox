// What happens to everybody at once in Jeepney Crew: a carabao sleeps on the road, the mud, a bump, and the lechon.
const { ART } = require('./jeepney-art'),
  { RED } = require('./jeepney-look');
// kit: games/kit.js. The rest is the game's own: its numbers, its field, and what it does to people.
module.exports = (
  { say, choices, played, shuffle, who },
  { TWEAK, LABELS, PASS, field, buzz, connected, count, flash, most, noise, sleeps }
) => {
  // ---- what happens to everybody at once. c.g.event is { kind, at: the time() it began, from: the same as played(), until, did: { id: how
  // much } } and whatever begin adds. Each has:
  //   begin(c, e, people)   returns how many seconds it takes at most
  //   during(c, e, people)  5 times a second. True: it worked out, false: it didn't, nothing: it goes on
  //   ended(c, e, people)   the same, when time is up. 'great' instead of true: a bit is back
  //   press(c, p, n, e)     somebody pressed one of their buttons
  //   phone(c, p, e, view)  their page. view: what it would be, with their own buttons
  const locked = view => ({ ...view, options: view.options.map(o => ({ ...o, mine: true })) });
  const EVENTS = {
    // A carabao sleeps on the road. Hands off, and not a sound.
    hush: {
      begin(c, e) {
        const [least, longest] = TWEAK.hush.secs;
        field.add(c, 'asleep', { x: 1360, y: 745, event: true });
        const secs = least + Math.random() * (longest - least);
        e.tease = e.from + secs * 0.6;
        return secs;
      },
      // A buzz in the middle, when it isn't over yet at all
      during(c, e, people) {
        if (e.teased || played(c) < e.tease) return;
        e.teased = true;
        people.forEach(p => buzz(c, p.id));
      },
      ended(c, e, people) {
        const loud = people.filter(p => e.did[p.id] === 0).length;
        return loud ? loud <= people.length * TWEAK.hush.noisy : 'great';
      },
      press(c, p, n, e) {
        if (played(c) < e.from + TWEAK.hush.notice) return;
        flash(c, p.id, n, false, 1);
        noise(c, p.little ? 'silly' : 'raspberry');
        count(c, p.id, 'noise');
        if (e.did[p.id] === undefined && c.g.b[p.id]) field.float(c, c.g.b[p.id], '!!', RED);
        if (!p.little) e.did[p.id] = 0;
        else e.kid = { ...e.kid, [p.id]: 1 }; // no harm done, but no points either
      },
      did: (e, p) => e.did[p.id] !== 0 && !(e.kid && e.kid[p.id]),
      phone: (c, p, e, view) => ({
        ...view,
        options: view.options.map(o => ({ ...o, mine: false, dim: true })), // they only look off
        title: e.teased ? say('Not yet… shhh!') : say('Shhh! Hands off!'),
        show: { svg: ART.asleep },
      }),
    },
    // Stuck in the mud: everybody pushes, as often as they can.
    push: {
      begin(c, e) {
        for (const x of [330, 1365]) field.add(c, 'mud', { x, y: 790, event: true });
        Object.assign(e, { force: 0, far: 0, last: e.from, fresh: {} });
        return TWEAK.push.secs;
      },
      during(c, e, people) {
        const { taps, back, most, great } = TWEAK.push,
          now = played(c),
          secs = now - e.last,
          real = people.filter(p => !p.bot),
          all = real.length ? real : people,
          // Whoever put their phone down doesn't count, up to half of them
          n = Math.max(1, Math.ceil(all.length / 2), all.filter(p => e.did[p.id]).length);
        for (const p of people) {
          // What's too quick for one person waits a little, and the rest is lost
          const had = Math.min(e.fresh[p.id] || 0, most),
            now = Math.min(had, most * secs);
          e.force += now;
          e.fresh[p.id] = had - now;
        }
        e.last = now;
        e.force = Math.max(0, e.force - back * n * secs);
        e.far = Math.min(1, e.force / (taps * n));
        if (e.far >= 1) return now - e.from < great ? 'great' : true;
      },
      ended: () => false,
      tap(c, p, e) {
        e.did[p.id] = (e.did[p.id] || 0) + 1;
        e.fresh[p.id] = (e.fresh[p.id] || 0) + 1;
        count(c, p.id, 'taps');
      },
      did: (e, p) => e.did[p.id] > 0,
      phone: (c, p) => ({ title: say('Stuck! Push, push, push!'), tap: { ...who(p), picture: 'hand' } }),
    },
    // A hole in the road. Whoever doesn't hold on flies out of the window, and hangs on behind for a moment.
    bump: {
      begin: () => TWEAK.bump.secs,
      during: (c, e, people) => people.every(p => e.did[p.id] || p.little) || undefined,
      ended(c, e, people) {
        const away = people.filter(p => !e.did[p.id]);
        for (const p of away) {
          c.g.hang[p.id] = c.g.t + TWEAK.bump.hang;
          count(c, p.id, 'fell');
        }
        if (away.length) field.sound(c, 'whistleFall');
        return away.filter(p => !p.little && !sleeps(c, p)).length <= people.length * TWEAK.bump.miss;
      },
      tap: (c, p, e) => (e.did[p.id] = 1),
      did: (e, p) => e.did[p.id] > 0,
      phone: (c, p, e, view) =>
        e.did[p.id]
          ? { ...locked(view), title: say('Hold on tight!'), show: { picture: 'hand' } }
          : { title: say('BUMP! Hold on!'), tap: { ...who(p), picture: 'hand' } },
    },
    // The lechon has to get to everybody, once. Whoever has it passes it on.
    lechon: {
      begin(c, e, people) {
        const list = shuffle(people.map(p => p.id)),
          many = Math.max(1, Math.ceil(list.length / TWEAK.lechon.people));
        Object.assign(e, { far: 0, many, left: list, hold: [], since: {}, had: {} });
        for (let i = 0; i < many; i++) hand(c, e);
        return TWEAK.lechon.secs + (TWEAK.lechon.each * people.length) / many;
      },
      during(c, e, people) {
        // Also for who has only just come
        for (const { id } of people)
          if (!e.had[id] && !e.left.includes(id)) {
            e.left.push(id);
            e.until += TWEAK.lechon.slip;
          }
        for (const id of e.hold.slice()) {
          const p = people.find(x => x.id === id),
            secs = played(c) - e.since[id];
          if (p && secs < TWEAK.lechon.slip) continue;
          // Their phone died, or it's lying somewhere: it slips on by itself, and that costs no time.
          e.until += Math.max(0, secs - TWEAK.lechon.each);
          pass(c, e, id);
        }
        while (e.hold.length < e.many && e.left.length) if (!hand(c, e)) break;
        e.far = (Object.keys(e.had).length - e.hold.length) / Math.max(1, Object.keys(e.had).length + e.left.length);
        if (e.hold.length || e.left.length) return;
        return e.until - played(c) > (e.until - e.from) * TWEAK.lechon.great ? 'great' : true;
      },
      ended: () => false,
      press(c, p, n, e) {
        if (n !== PASS || !e.hold.includes(p.id)) return;
        e.did[p.id] = 1;
        pass(c, e, p.id);
      },
      did: (e, p) => e.did[p.id] > 0,
      phone(c, p, e, view) {
        const lechon = { svg: ART.lechon };
        if (e.hold.includes(p.id))
          return {
            title: say('You have the lechon!'),
            options: [{ ...choices(c, LABELS)[PASS], ...lechon }],
            buzz: view.buzz,
          };
        return {
          ...locked(view),
          title: e.had[p.id] ? say('Yum! Hurry them up!') : say('The lechon is coming!'),
          show: lechon,
        };
      },
    },
  };
  // To the next one who hasn't had it. False if there's nobody
  function hand(c, e) {
    const there = connected(c).map(p => p.id);
    e.left = e.left.filter(id => there.includes(id));
    const to = e.left.shift();
    if (!to) return false;
    e.hold.push(to);
    e.had[to] = 1;
    e.since[to] = played(c);
    buzz(c, to);
    return true;
  }
  function pass(c, e, id) {
    e.hold = e.hold.filter(x => x !== id);
    most(c, id, 'hog', played(c) - e.since[id]);
    field.sound(c, 'hop');
    hand(c, e);
  }
  return EVENTS;
};
