// Jeepney Crew: everybody drives one jeepney to the fiesta. Your phone says what it needs, but the button for that is on somebody else's
// phone, so you have to yell it. Too slow, and pieces fall off, for the rest of the trip. Each round is another place, where something
// happens that needs everybody at once. Now and then the button is on your own phone after all, and on the last stretch some things look
// alike.
//
// In here are its numbers, its rules and what the screens get. The rest is in ../lib:
//   jeepney-words    the places, all that can be yelled (add a line, and it's in the game), and the awards
//   jeepney-events   what happens to everybody at once
//   jeepney-rooster  somebody who gets on with a rooster
//   jeepney-tv       what moves on the TV, with where everything is in jeepney-look, and the drawings in jeepney-art
//   jeepney-bot      how bots play it
// and in ../public the large words on the TV, as those have to be in its language.
const { ART } = require('../lib/jeepney-art'),
  {
    ALL,
    ANIMALS,
    BACK,
    BAR,
    BITS,
    HOP,
    JEEP,
    POSTER,
    RED,
    ROAD,
    STARS,
    YELLOW,
    portrait,
  } = require('../lib/jeepney-look'),
  eventsOf = require('../lib/jeepney-events'),
  roosterOf = require('../lib/jeepney-rooster'),
  brain = require('../lib/jeepney-bot'),
  tvField = require('../lib/jeepney-tv'),
  wordsOf = require('../lib/jeepney-words');

// ---- all the numbers to play with
const TWEAK = {
  secs: 52, // a round. How many there are: TRIP
  ready: 5, // seconds before each round, to have a look at your buttons

  // How many orders there are at once, so that people can still hear each other. Whoever waited longest is next.
  atOnce: { few: 3, many: 4, from: 7 }, // few, or many from so many people on
  // Seconds you get for one order: from the first one of the game to the last. It goes down evenly.
  order: { first: 10, last: 5.5 },
  few: { upTo: 4, less: 1 }, // up to 4 people: this many seconds less, as they hear each other well
  crowd: { from: 4, extra: 0.25, most: 1 }, // more than 4 people: this many seconds longer for each of them, up to 1
  grace: 0.5, // seconds after that in which a press still counts: it may have been on its way
  own: 1 / 8, // how often the button is on your own phone. Never in the first few orders:
  ownAfter: 4,
  pause: 1, // seconds between an order and your next one, at least

  buttons: [3, 4, 4], // on each phone, in round 1, 2 and 3. Fewer when there are so many people that the things run out
  fewest: 2, // but no fewer than this, up to 24 people
  spare: 4, // things that nobody has, so that there's something new to swap in
  swap: [15, 11, 8], // every so many seconds one button of everybody becomes another one, in round 1, 2 and 3

  out: 3, // seconds without buttons after pressing what nobody asked for
  calm: 1.2, // seconds that a wrong press is forgiven: that order was only just over, or the button is only just there
  cheer: 1.1, // seconds that the right button says so
  // Somebody seems to have put their phone down: they had a part in so many orders in a row that came too late, and haven't touched it for so
  // many seconds. Then what they miss costs nothing, and they only get a part in one now and then, until they press something.
  sleepy: { late: 2, secs: 10 },
  nudge: 7, // seconds between those

  // A phone with the child lock on: never out, and what's late there breaks nothing. But no points for a right press when there was a wrong
  // one since that order came, or in the last so many seconds
  // longer: times as much time when they ask or press. turns: how much one of their turns counts, so they get a few more
  little: { buttons: 2, longer: 1.6, mash: 2, turns: 0.8 },

  // What the host can choose: seconds more or less for each order, and how much more it takes until a bit falls off
  traffic: { easy: { secs: 3, tough: 1.5 }, normal: { secs: 0, tough: 1 }, rush: { secs: -1.5, tough: 0.8 } },

  // What happens to everybody at once, so many seconds into the orders of a round. Orders wait meanwhile, and then get all their time again.
  // If it doesn't work out, a bit falls off. If it goes really well, one is back.
  events: [11, 25],
  hush: { secs: [6, 8], notice: 1.7, noisy: 0.2 }, // from 6 to 8. notice: seconds until a press counts. noisy: how many of all may press
  // taps: how many each has to give, on average. back: how many of those it rolls back each second. most: what one person can give in a
  // second. great: when it's that quick
  push: { secs: 9, taps: 13, back: 1, most: 5, great: 5.5 },
  // each: seconds more for each who has to have it. slip: after so long it goes on by itself. people: one lechon for so many. great: with
  // this part of the time left
  lechon: { secs: 2.5, each: 1.2, slip: 3, people: 6, great: 0.25 },
  bump: { secs: 2.8, miss: 0.2, hang: 4 }, // miss: how many of all may let go. hang: seconds behind the jeepney for who did

  // Somebody with a rooster gets on. often: in how many of the rounds, but at least once a trip. It crows while everybody has to be quiet:
  // before: it gets on so many seconds before that, quiet: and waits so long in it. Where there's no such moment it gets on at some second of
  // at, and crows when an order has less than this part of its time left (hurry), or after so many seconds (patience). again: seconds
  // between two crows. tries: after so many orders that came too late it stops by itself. stays: seconds until it's off, once it's calm
  rooster: { often: 0.6, before: 5, quiet: 2.5, at: [13, 19], hurry: 0.45, patience: 14, again: 4, tries: 2, stays: 3 },

  press: 30, // points for pressing what somebody asked for
  yell: 20, // points for getting your order done
  helped: 10, // points for having helped in one of those events
  bonus: 10, // points for everybody, for each bit that's still on the jeepney at each stop
  // Stars at the end: the lower one of what's left of the jeepney, and of how many orders were in time. From which part of them on there
  // are 5, 4, 3 and 2
  stars: [0.95, 0.85, 0.7, 0.5],
  awards: 5, // people who get one, at most
  toughness: 0.5, // misses until a bit falls off, for each order that there can be at once. Higher is easier
};

// 1 to 5, for how the whole trip went
const starsFor = ({ lost, done, late }) => {
  const inTime = done / Math.max(1, done + late),
    missed = TWEAK.stars.findIndex(least => inTime >= least);
  return Math.min(1 + Math.floor(((STARS - 1) * (ALL - lost)) / ALL), missed < 0 ? 1 : STARS - missed);
};

module.exports = kit => {
  const { rounds, played, say, choices, picked, award, shuffle, any, who, setup } = kit,
    { TRIP, THINGS, ENDS, ON_FOOT, AWARDS, TRAFFIC } = wordsOf(say);
  const EVERY = THINGS.map((_, i) => i), // in the state a thing is its number
    PAIRS = [...new Set(THINGS.map(x => x.pair).filter(Boolean))].map(k => EVERY.filter(n => THINGS[n].pair === k)),
    INSTEAD = THINGS.map(x => x.instead).filter(Boolean),
    ROOSTER = THINGS.findIndex(x => x.rides),
    ALONE = EVERY.filter(n => !THINGS[n].pair && n !== ROOSTER),
    AT_LAST = EVERY.filter(n => !INSTEAD.includes(THINGS[n].id) && n !== ROOSTER),
    PASS = THINGS.length, // the one button of who has the lechon
    LABELS = [...THINGS.map(x => x.label), say('Pass it on!')];

  // ---- who has which buttons, and who asks for what. All of it by player id, in c.g:
  //   has     the things on their buttons
  //   asks    their order: { n: the thing, by: who has that button, from, due }
  //   next    when they can get their next order       out     until when they have no buttons
  //   busyAt  when they last had something to do       calls   how often their buttons were asked for
  //   missed  how many in a row came too late with them
  //   touched when they last pressed anything         mashed  when that was something wrong (child lock)
  //   news    how their last order went                buzzes  counts up for each buzz
  //   flash   what came of their last press: { n: counts up, thing, good, until }
  // and by thing: calm, until when a wrong press on it is forgiven. For the whole trip: lost, how many bits are off, and hurt, how far the
  // next one is. event: what's going on for everybody, see EVENTS. Times are seconds of the round without those (time()).
  const connected = c => c.here.filter(p => c.connected(p)), // a phone that died is still in c.here
    time = c => (c.g.event ? c.g.event.at : played(c) - c.g.away),
    traffic = c => TWEAK.traffic[(c.g.opt && c.g.opt.traffic) || 'normal'],
    isOut = (c, p) => c.g.out[p.id] > time(c),
    wanted = c => Object.values(c.g.asks).map(a => a.n),
    buzz = (c, id) => (c.g.buzzes[id] = (c.g.buzzes[id] || 0) + 1),
    calm = (c, n) => (c.g.calm[n] = time(c) + TWEAK.calm),
    here = c => TRIP[Math.min(c.g.n, TRIP.length) - 1],
    inRound = (c, list) => list[Math.min(c.g.n, list.length) - 1],
    sleeps = (c, { id }) => c.g.missed[id] >= TWEAK.sleepy.late && time(c) - (c.g.touched[id] || 0) > TWEAK.sleepy.secs,
    touch = (c, p) => {
      c.g.missed[p.id] = 0;
      c.g.touched[p.id] = time(c);
    },
    atOnce = (c, n) => Math.min(n, n >= TWEAK.atOnce.from ? TWEAK.atOnce.many : TWEAK.atOnce.few),
    helped = p => p.little || p.bot; // can't be counted on to yell, so the TV shows what they need
  // On the button itself, for as long as it's there
  const flash = (c, id, thing, good, secs) => {
    const { n = 0 } = c.g.flash[id] || {};
    c.g.flash[id] = { n: n + 1, thing, good, until: played(c) + secs };
  };

  // What counts for the awards, for the whole trip: a number for each of these, by player id
  const count = (c, id, what, n = 1) => {
      const all = (c.g.stats[id] = c.g.stats[id] || {});
      all[what] = (all[what] || 0) + n;
    },
    most = (c, id, what, n) => {
      const all = (c.g.stats[id] = c.g.stats[id] || {});
      all[what] = Math.max(all[what] || 0, n);
    };
  const isLast = c => c.g.n >= c.g.total,
    inPlay = c => (isLast(c) ? AT_LAST : ALONE),
    // Two that look alike are never on the same phone, and small children are spared
    goes = (n, mine, p) => !THINGS[n].pair || (!p.little && !mine.some(x => THINGS[x].pair === THINGS[n].pair));

  // Things on nobody's phone, those that people have had least first. If there are none, those of phones that aren't there.
  function free(c) {
    const { has } = c.g,
      left = inPlay(c).filter(n => !Object.values(has).some(list => list.includes(n)));
    if (left.length) return best(left, n => c.g.dealt[n] || 0);
    const there = connected(c).map(p => p.id),
      gone = Object.keys(has).find(id => !there.includes(id) && has[id].length);
    if (!gone) return [];
    const list = has[gone].filter(n => n !== ROOSTER);
    has[gone] = [];
    return shuffle(list);
  }
  // Everybody has as many buttons as they should, also who has just come.
  function deal(c, people) {
    const n = Math.max(1, c.here.length),
      things = inPlay(c).length,
      fits = Math.floor((things - TWEAK.spare) / n),
      fewest = Math.max(1, Math.min(TWEAK.fewest, Math.floor(things / n))), // 1 when it's really crowded
      many = Math.max(fewest, Math.min(inRound(c, TWEAK.buttons), fits));
    for (const p of people) {
      const mine = (c.g.has[p.id] = c.g.has[p.id] || []),
        most = p.little ? Math.min(TWEAK.little.buttons, many) : many;
      if (mine.length >= most) continue;
      for (const n of free(c)) {
        if (mine.length >= most) break;
        if (goes(n, mine, p)) give(c, mine, n);
      }
    }
  }
  function give(c, mine, n, at = mine.length) {
    mine[at] = n;
    c.g.dealt[n] = (c.g.dealt[n] || 0) + 1;
    calm(c, n);
  }
  // The ones that look alike go first, one after the other to different people, and to nobody more than two. Not to small children, unless
  // there's hardly anybody else.
  function dealPairs(c) {
    const big = c.here.filter(p => !p.little),
      people = shuffle(big.length > 1 ? big : c.here).map(p => (c.g.has[p.id] = c.g.has[p.id] || []));
    if (people.length < 2) return;
    shuffle(PAIRS)
      .slice(0, people.length)
      .forEach(([a, b], i) => {
        give(c, people[(2 * i) % people.length], a);
        give(c, people[(2 * i + 1) % people.length], b);
      });
  }
  // One button of everybody becomes another one, unless somebody is yelling for it.
  function swap(c, people) {
    for (const p of people) {
      const mine = c.g.has[p.id],
        old = any(mine.filter(n => !wanted(c).includes(n) && !THINGS[n].pair && n !== ROOSTER)),
        fresh = free(c).find(n => goes(n, mine, p));
      if (old === undefined || fresh === undefined) continue;
      give(c, mine, fresh, mine.indexOf(old));
      buzz(c, p.id);
    }
    field.sound(c, 'spring');
  }
  // The list with the best first. Each of by gives a number for one of them, and the lowest counts; the next one is for when they're equal.
  const best = (list, ...by) => shuffle(list).sort((a, b) => by.reduce((found, f) => found || f(a) - f(b), 0));
  // A new order, for whoever has had nothing to do for longest. The button is on the phone of who's next in that, so with a few orders at
  // once nearly everybody has a part in one.
  function order(c, people) {
    const { g } = c,
      now = time(c),
      taken = [...wanted(c), ROOSTER],
      pressing = p => Object.values(g.asks).filter(a => a.by === p.id).length,
      since = p => Math.round(g.busyAt[p.id] || 0),
      asleep = p => (sleeps(c, p) && now - since(p) < TWEAK.nudge ? 1 : 0),
      loud = rooster.order(c, people, pressing, since);
    if (loud) return ask(c, people, loud.p, loud.by, ROOSTER);
    const [p] = best(
      people.filter(x => !g.asks[x.id] && now >= (g.next[x.id] || 0)),
      asleep,
      pressing,
      since
    );
    if (!p) return false;
    const others = people.filter(q => q !== p),
      awake = others.filter(q => !asleep(q)),
      able = q => pressing(q) < 2 && g.has[q.id].some(n => !taken.includes(n)),
      mine = g.orders >= TWEAK.ownAfter && Math.random() < TWEAK.own && able(p),
      // With nobody else there, for a moment, it's one of your own too
      [by] = best(
        (mine ? [[p]] : [awake, others, [p]]).map(list => list.filter(able)).find(list => list.length) || [],
        q => (isOut(c, q) ? 1 : 0),
        q => 2 * pressing(q) + (g.asks[q.id] ? 1 : 0),
        q => g.calls[q.id] || 0,
        since
      );
    if (!by) return false;
    const [n] = best(
      g.has[by.id].filter(x => !taken.includes(x)),
      x => g.used[x] || 0
    );
    return ask(c, people, p, by, n);
  }
  // p has to yell for this, and by has the button
  function ask(c, people, p, by, n) {
    const { g } = c,
      now = time(c);
    const { first, last } = TWEAK.order,
      { from, extra, most } = TWEAK.crowd,
      far = Math.min(1, (g.n - 1 + played(c) / TWEAK.secs) / g.total), // through the game, from 0 to 1
      secs =
        first +
        (last - first) * far +
        Math.min(most, extra * Math.max(0, people.length - from)) -
        (people.length <= TWEAK.few.upTo ? TWEAK.few.less : 0) +
        traffic(c).secs,
      all = secs * (p.little || by.little ? TWEAK.little.longer : 1);
    g.orders++;
    g.calls[by.id] = (g.calls[by.id] || 0) + (by.little ? TWEAK.little.turns : 1);
    g.asks[p.id] = {
      n,
      by: by.id,
      from: now,
      due: now + all,
      secs: all,
    };
    g.used[n] = (g.used[n] || 0) + 1;
    buzz(c, p.id);
    return true;
  }
  // This order is over. news: 'done', 'late', or nothing when it's nobody's fault
  function over(c, id, news) {
    const { g } = c,
      { n, by } = g.asks[id];
    calm(c, n);
    delete g.asks[id];
    g.news[id] = news;
    g.next[id] = time(c) + (news ? TWEAK.pause : 0);
    g.busyAt[id] = g.busyAt[by] = time(c);
  }
  function late(c, id) {
    const { g } = c,
      { n, by } = g.asks[id],
      b = g.b[id];
    const absent = [id, by].some(x => sleeps(c, { id: x }));
    over(c, id, n === ROOSTER && rooster.late(c) ? 'crows' : 'late');
    for (const x of new Set([id, by])) g.missed[x] = (g.missed[x] || 0) + 1;
    if (b) {
      fly(c, b, n, { faint: true });
      field.float(c, b, '!', RED);
    }
    field.sound(c, 'sad');
    if (absent || [id, by].some(x => c.byId(x).little)) return;
    g.late++;
    g.hurt += 1 / (TWEAK.toughness * traffic(c).tough * Math.max(1, atOnce(c, connected(c).length)));
    if (g.hurt < 1) return;
    g.hurt--;
    loseBit(c);
  }
  function loseBit(c) {
    if (c.g.lost >= ALL) return;
    const bit = field.things(c, Object.keys(BITS)[c.g.lost++])[0];
    field.sound(c, c.g.lost === ALL ? 'boom' : 'silly');
    if (!bit) return;
    Object.assign(bit, { loose: true, vy: -420 });
    field.burst(c, bit, YELLOW, 24);
  }
  // Somebody found it on the road.
  function bitBack(c) {
    if (!c.g.lost) return;
    const kind = Object.keys(BITS)[--c.g.lost];
    field.things(c, kind).forEach(o => (o.gone = true)); // still falling
    field.add(c, kind, { x: BITS[kind].x, y: -BACK.high, lands: c.g.t + BACK.secs });
  }
  // The thing itself jumps up from somebody.
  const fly = (c, b, n, more) =>
    field.add(c, THINGS[n].id, {
      x: b.x,
      y: b.y - 70,
      vx: (Math.random() - 0.5) * 300,
      vy: -520,
      flies: c.g.t,
      ...more,
    });

  function startEvent(c, people) {
    const { g } = c,
      { events } = here(c),
      kind = events[(g.events - 1) % events.length],
      e = { kind, at: time(c), from: played(c), did: {} };
    g.event = e;
    e.until = e.from + EVENTS[kind].begin(c, e, people);
    field.add(c, 'say' + kind, { x: 800, y: 112, event: true });
    if (e.far !== undefined) for (let nr = 0; nr < BAR.boxes; nr++) field.add(c, 'todo', { x: 800 + (nr - (BAR.boxes - 1) / 2) * BAR.wide, y: BAR.y, event: true, nr }); // prettier-ignore
    people.forEach(p => buzz(c, p.id));
    field.sound(c, kind === 'hush' ? 'slideDown' : kind === 'bump' ? 'spring' : 'toot');
  }
  function endEvent(c, good, people) {
    const { g } = c,
      e = g.event,
      { did } = EVENTS[e.kind];
    g.event = null;
    g.away += played(c) - e.from;
    EVERY.forEach(n => calm(c, n)); // they were pressing something else until now
    // Nobody remembers what they were yelling, so there's time to do it again.
    for (const ask of Object.values(g.asks)) Object.assign(ask, { from: e.at, due: e.at + ask.secs });
    field.things(c).forEach(o => o.event && (o.gone = true));
    for (const p of people) if (did(e, p) && g.b[p.id]) field.score(c, g.b[p.id], TWEAK.helped);
    if (good) {
      field.sound(c, 'hooray');
      field.burst(c, { x: 800, y: 300 }, YELLOW, 40);
      if (good === 'great') bitBack(c);
    } else loseBit(c);
  }
  // A sound that somebody could make many times a second
  function noise(c, name) {
    if (played(c) < (c.g.noiseAt || 0)) return;
    c.g.noiseAt = played(c) + 0.7;
    field.sound(c, name);
  }

  // What the TV shows above somebody: the lechon, or what they need, if they can't be counted on to yell that themselves
  function wishOf(c, b) {
    const { event: e, asks } = c.g;
    if (e) return e.hold && e.hold.includes(b.id) ? 'lechon' : null;
    return asks[b.id] && helped(c.byId(b.id)) ? THINGS[asks[b.id].n].id : null;
  }

  const field = tvField(kit, { THINGS, here, time, wishOf }),
    rooster = roosterOf(kit, {
      ...{ TWEAK, ROOSTER, THINGS, field, here, time, wanted, sleeps, best, give, free, goes, buzz },
    }),
    EVENTS = eventsOf(kit, {
      ...{ TWEAK, LABELS, PASS, field, buzz, connected, count, flash, most, noise, sleeps },
    });

  // ---- the game
  // Who gets which: [{ id, i: which one, n }]. Nobody gets two.
  function awards(c) {
    const out = [];
    AWARDS.forEach(({ of }, i) => {
      const [first] = best(
        c.here
          .filter(p => !out.some(x => x.id === p.id))
          .map(p => ({ id: p.id, i, n: of(c.g.stats[p.id] || {}) }))
          .filter(x => x.n),
        x => -x.n
      );
      if (first && out.length < TWEAK.awards) out.push(first);
    });
    return out;
  }
  const before = setup('jeepney', {
    traffic: { type: 'choice', label: say('Traffic'), values: TRAFFIC, default: 'normal' },
  });
  const game = rounds({
    total: TRIP.length,
    secs: TWEAK.secs,
    ready: TWEAK.ready,
    show: 7,
    screens: c => (isLast(c) && c.g.awards.length ? 2 : 1), // how we got there, and then the awards
    begin(c) {
      const { g } = c;
      field.begin(c);
      Object.assign(g, { has: {}, asks: {}, next: {}, out: {}, busyAt: {}, calls: {}, mashed: {} });
      Object.assign(g, { hang: {}, orders: 0 });
      Object.assign(g, {
        news: {},
        flash: {},
        calm: {},
        hops: {},
        event: null,
        events: 0,
        away: 0,
        noiseAt: 0,
        driven: 0,
      });
      g.swapAt = inRound(c, TWEAK.swap);
      g.buzzes = g.buzzes || {};
      g.lost = g.lost || 0; // one trip: what's off stays off
      g.hurt = g.hurt || 0;
      g.done = g.done || 0;
      g.late = g.late || 0;
      g.was = { done: g.done, late: g.late }; // before this round
      // How often something was on a phone and asked for, so that others come next
      g.dealt = g.dealt || {};
      g.used = g.used || {};
      g.stats = g.stats || {};
      // Whoever has put their phone down has still put it down
      g.touched = Object.fromEntries(
        c.here.map(p => [p.id, (g.missed || {})[p.id] >= TWEAK.sleepy.late ? -TWEAK.secs : 0])
      );
      g.missed = g.missed || {};
      for (let i = 0; i < ROAD.tiles; i++) field.add(c, 'road', { x: i * ROAD.wide - ROAD.wide / 2, y: ROAD.y, nr: i });
      const off = Object.keys(BITS).slice(0, g.lost);
      for (const kind in JEEP) if (!off.includes(kind)) field.add(c, kind, { x: JEEP[kind].x, y: JEEP[kind].y });
      if (isLast(c)) dealPairs(c);
      deal(c, shuffle(c.here));
      rooster.begin(c, isLast(c));
    },
    during(c) {
      const { g } = c,
        people = connected(c),
        there = id => people.some(p => p.id === id);
      deal(c, people);
      rooster.during(c, people);
      if (g.event) {
        const e = g.event,
          { during, ended } = EVENTS[e.kind],
          good = during && during(c, e, people);
        if (good !== undefined) endEvent(c, good, people);
        else if (played(c) >= e.until) endEvent(c, ended(c, e, people), people);
        return;
      }
      const now = time(c);
      for (const id in g.asks) {
        const ask = g.asks[id];
        // Somebody has gone, or their phone died: that's nobody's fault.
        if (!there(id) || !there(ask.by) || !g.has[ask.by].includes(ask.n)) over(c, id);
        else if (now >= ask.due + TWEAK.grace) late(c, id);
      }
      if (now >= TWEAK.events[g.events] && people.length) {
        g.events++;
        return startEvent(c, people);
      }
      if (now >= g.swapAt) {
        g.swapAt = now + inRound(c, TWEAK.swap);
        swap(c, people);
      }
      while (Object.keys(g.asks).length < atOnce(c, people.length) && order(c, people));
    },
    end(c) {
      const left = ALL - c.g.lost;
      if (left) for (const p of c.here) award(c, c.g.gain, p.id, left * TWEAK.bonus);
      if (isLast(c)) c.g.awards = awards(c);
    },
    title: c =>
      !isLast(c)
        ? say('Next stop: {place}!', { place: TRIP[c.g.n].place })
        : c.g.page
          ? say('And the awards go to…')
          : say('We made it to the fiesta!'),
    // The crew first: at the end the whole TV is for how the jeepney got there. Then the awards, and who won comes after that.
    after(c) {
      const { lost, done, late, page, was } = c.g,
        look = here(c).look,
        gone = lost
          ? say('{lost} of {all} pieces of the jeepney are gone', { lost, all: ALL })
          : say('Every piece of the jeepney is still on!');
      if (!isLast(c))
        return {
          lines: [
            say('This round: {done} orders in time, {late} too late', { done: done - was.done, late: late - was.late }),
          ],
          note: gone,
          look,
        };
      if (page)
        return {
          rows: c.g.awards.map(({ id, i, n }) => ({
            ...who(c.byId(id)),
            tag: AWARDS[i].why(n),
            score: AWARDS[i].name,
          })),
          look,
        };
      const stars = starsFor(c.g);
      return {
        rows: null,
        big: { svg: portrait(lost, stars), wide: true },
        lines: [lost >= ALL ? ON_FOOT : ENDS[stars - 1]],
        note: say.join('  ·  ', say('The whole trip: {done} orders in time, {late} too late', { done, late }), gone),
        look,
      };
    },
    told(c, p) {
      const mine = isLast(c) && c.g.page && c.g.awards.find(x => x.id === p.id);
      if (mine) return { title: AWARDS[mine.i].name, note: AWARDS[mine.i].why(mine.n), show: { picture: 'crown' } };
    },
    tv: c => ({
      ...field.tv(c),
      kicker: say('Round {n} of {total}: {place}', { n: c.g.n, total: c.g.total, place: here(c).place }),
      look: here(c).look,
    }),
    phone(c, p) {
      const { g } = c,
        ask = g.asks[p.id],
        e = g.event,
        out = isOut(c, p),
        f = g.flash[p.id],
        all = choices(c, LABELS, () => out),
        mine = g.has[p.id] || [],
        // A bot can't hear anybody, so its phone says which ones are asked for
        asked = n =>
          p.bot && !e && Object.values(g.asks).some(a => a.n === n && a.by === p.id) ? { wanted: true } : {},
        says = n =>
          f && f.thing === n && f.until > played(c)
            ? {
                flash: {
                  n: g.n + '.' + f.n,
                  good: f.good,
                  text: f.good ? say('YES!') : p.little ? say('Boing!') : say('Oops!'),
                },
              }
            : {},
        view = {
          options: mine.map(n => ({ ...all[n], ...THINGS[n].look, ...says(n), ...asked(n) })),
          buzz: g.buzzes[p.id] || 0,
        };
      if (g.phase === 'ready') return { ...view, title: say('These are your buttons'), show: { picture: 'hand' } };
      if (e) return EVENTS[e.kind].phone(c, p, e, view);
      if (ask) return { ...view, title: THINGS[ask.n].order, show: THINGS[ask.n].look };
      if (g.news[p.id] && time(c) < g.next[p.id])
        return g.news[p.id] === 'own'
          ? { ...view, title: say('You had it all along!'), show: { picture: 'star' } }
          : g.news[p.id] === 'done'
            ? { ...view, title: say('Yes! Well yelled!'), show: { picture: 'star' } }
            : g.news[p.id] === 'crows'
              ? { ...view, title: say('It’s crowing again!'), show: THINGS[ROOSTER].look }
              : { ...view, title: say('Too late!'), show: { picture: 'rock' } };
      return { ...view, title: say('Listen!'), show: { svg: ART.ear } };
    },
  });

  return {
    ...game,
    ...field.parts,
    options: before.options,
    start(c) {
      game.start(c);
      before.open(c);
    },
    tick: c => (c.g.phase === 'setup' ? before.tick(c) : game.tick(c)),
    tv: c =>
      c.g.phase === 'setup'
        ? {
            kicker: 'Jeepney Crew',
            title: say('Traffic: {how}', { how: TRAFFIC[c.g.opt.traffic].label }),
            note: setup.choosing(c),
          }
        : game.tv(c),
    phone(c, p) {
      if (c.g.phase !== 'setup') return game.phone(c, p);
      if (c.lead !== p) return { title: 'Jeepney Crew', note: say('The host is choosing the traffic') };
      return { title: say('How bad is the traffic?'), picks: before.picks(c), buttons: [setup.go()] };
    },
    input(c, p, m) {
      const e = c.g.event;
      if (!m.tap || c.g.phase !== 'play' || !e || !EVENTS[e.kind].tap) return;
      touch(c, p);
      EVENTS[e.kind].tap(c, p, e);
    },
    join(c, p) {
      field.parts.join(c, p);
      if (!c.g.has) return;
      deal(c, [p]);
      c.g.busyAt[p.id] = time(c);
    },
    leave(c, p) {
      field.parts.leave(c, p);
      if (!c.g.has) return;
      delete c.g.has[p.id];
      delete c.g.asks[p.id];
    },
    action(c, p, a) {
      if (c.g.phase === 'setup') return before.action(c, p, a);
      const { g } = c,
        n = picked(c, a, LABELS),
        e = g.event,
        b = g.b && g.b[p.id];
      if (n < 0) return;
      if (e) touch(c, p);
      if (e) return void (EVENTS[e.kind].press && EVENTS[e.kind].press(c, p, n, e));
      if (isOut(c, p) || !(g.has[p.id] || []).includes(n)) return;
      const now = time(c),
        id = Object.keys(g.asks).find(x => g.asks[x].n === n && g.asks[x].by === p.id),
        slept = sleeps(c, p);
      touch(c, p);
      if (id === undefined && n === ROOSTER && rooster.loud(c)) {
        // Heard it before anybody could yell
        rooster.calmed(c);
        flash(c, p.id, n, true, TWEAK.cheer);
        if (b && !p.little) field.score(c, b, TWEAK.press);
        if (b) fly(c, b, n);
        return field.sound(c, THINGS[n].sound);
      }
      if (id === undefined) {
        if (g.calm[n] > now || slept) return;
        flash(c, p.id, n, false, p.little ? 0.6 : TWEAK.out);
        count(c, p.id, 'wrong');
        if (p.little) {
          g.mashed[p.id] = now;
          return noise(c, 'silly');
        }
        g.out[p.id] = now + TWEAK.out;
        field.sound(c, 'raspberry');
        if (b) field.float(c, b, '?!', RED);
        return;
      }
      const mashed = p.little && g.mashed[p.id] >= Math.min(g.asks[id].from, now - TWEAK.little.mash);
      const own = id === p.id,
        secs = now - g.asks[id].from;
      over(c, id, own ? 'own' : 'done');
      if (n === ROOSTER) rooster.calmed(c);
      // It was heard, so whoever yelled is awake too, even if they never press anything
      touch(c, { id });
      g.done++;
      if (own) most(c, p.id, 'own', secs);
      else {
        count(c, id, 'yelled');
        count(c, p.id, 'pressed');
        count(c, p.id, 'secs', secs);
      }
      flash(c, p.id, n, true, TWEAK.cheer);
      if (b) {
        if (!mashed) field.score(c, b, TWEAK.press);
        fly(c, b, n);
      }
      if (g.b[id] && !own) field.score(c, g.b[id], TWEAK.yell);
      for (const kind in ANIMALS) if (ANIMALS[kind].of === THINGS[n].id) g.hops[kind] = g.t + HOP.secs;
      field.sound(c, own ? 'laugh' : THINGS[n].sound);
    },
    name: 'Jeepney Crew',
    min: 2,
    color: '#c2263f',
    icon: ART.icon,
    blurb: say('Yell what the jeepney needs!'),
    poster: { svg: POSTER },
    shot: true,
    brain,
    _: { TWEAK, THINGS, AWARDS, TRIP, starsFor },
    rules: [
      { text: say('Your phone says what the jeepney needs. Yell it!'), pic: 'frog' },
      { text: say('The button is on somebody else’s phone (mostly…). Listen!'), pic: 'hand' },
      { text: say('Too slow? A piece of the jeepney falls off! A face that shakes needs help fast.'), pic: 'crash' },
      { text: say('Wrong button? Then yours are locked for {n} seconds.', { n: TWEAK.out }), pic: 'stop' },
    ],
    scoring: [
      { n: '+' + TWEAK.press, what: say('press what’s needed') },
      { n: '+' + TWEAK.yell, what: say('get your order done') },
      { n: '+' + TWEAK.bonus, what: say('for everybody, for each piece still on') },
    ],
    look: { ...TRIP[0].look, field: 'cover', round: 'label', clock: 'label', phone: '#2b1b3d' },
  };
};
