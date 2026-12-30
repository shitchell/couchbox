// Scribble Swap: everybody draws any little start, the starts are dealt out as cards, and everybody turns theirs into something else.
const { enter, breathe, late, shuffle, chips, drawing, pastGrace, allDone, award, note, who, valid } = require('./lib');
const setup = require('./setup'),
  say = require('./say'),
  STARTS = require('./scribble-starts');
const START = 15, // seconds for a start
  PICK = 15, // ...and to pick one
  LAST = 1.5, // the only one left goes to whoever's turn it is by itself, after a look at it
  ALONE = { cards: 4, rounds: 3 }, // with nobody to swap with, our own starts are the cards
  JOIN = 20, // whoever jumps in with less time left than this waits for the next round
  SMALL = 1200, // numbers in a start: all of them are on the TV at once. See drawing() in lib.js
  WALL = 2500, // ...and in the copy of a finished drawing for the end of the round, for the same reason
  POINTS = { made: 300, heart: 100 }; // mostly for taking part, so the hearts are a present and not a verdict
const OPTIONS = {
  rounds: {
    1: { label: say('1 round') },
    2: { label: say('2 rounds') },
    3: { label: say('3 rounds') },
    all: { label: say('A round per player') },
  },
  minutes: {
    1: { label: say('1 minute') },
    2: { label: say('2 minutes') },
    3: { label: say('3 minutes') },
    5: { label: say('5 minutes') },
  },
  deal: { random: { label: say('Deal at random') }, pick: { label: say('Take turns picking') } },
};
exports.name = 'Scribble Swap';
exports.min = 1;
exports.color = '#7b4fd0';
exports.blurb = say('Turn each other’s scribbles into something else');
const rules = picking => [
  say('Everybody draws a little something. Anything!'),
  picking
    ? say('Then you take turns picking one of the cards.')
    : say('Then the cards are shuffled, and everybody gets somebody else’s.'),
  say('Turn the page, draw on it, and make it into something else.'),
  say('We look at every one of them. Tap the heart if you like it!'),
];
exports.rules = rules(false);
exports.rulesNow = c => rules(c.g.opt.deal === 'pick');
exports.start = c => {
  Object.assign(c.g, { n: 0, starts: [], hand: {}, work: {}, sent: {}, show: [] });
  setup.open(c, 'scribble', OPTIONS, { rounds: 'all', minutes: '3', deal: 'random' });
};
const rounds = c => {
  const { rounds: n } = c.g.opt;
  return n !== 'all' ? +n : c.here.length > 1 ? c.here.length : ALONE.rounds;
};
// Roughly, in whole minutes, if everybody uses all the time there is: drawing it, and then looking at each.
const howLong = c => Math.round(rounds(c) * (+c.g.opt.minutes + 0.7 + c.here.length * 0.3));

// ---- a round, step by step
function begin(c) {
  const g = c.g;
  g.n++;
  Object.assign(g, { starts: [], hand: {}, work: {}, sent: {}, show: [], gain: {} });
  if (c.here.length > 1) enter(c, 'start', START);
  else gallery(c);
}
// One of ours, not one that has been in this game if we can help it.
function ours(g) {
  const all = STARTS.map((_, i) => i),
    left = all.filter(i => !(g.used || []).includes(i)),
    [i] = shuffle(left.length ? left : all);
  g.used = [...(left.length ? g.used || [] : []), i];
  return { by: null, d: STARTS[i] };
}
function gallery(c) {
  const g = c.g;
  g.starts = c.here.length > 1 ? c.here.map(({ id }) => (g.work[id] ? { by: id, d: g.work[id].d } : ours(g))) : [];
  while (g.starts.length < (c.here.length > 1 ? c.here.length : ALONE.cards)) g.starts.push(ours(g));
  g.work = {};
  g.sent = {};
  breathe(c, 'gallery', 5 + g.starts.length * 0.4);
}
// Everybody gets a card, and nobody their own. Only somebody whose friends have all just left could end up with it.
function dealOut(c) {
  const g = c.g,
    ids = c.here.map(p => p.id);
  let cards;
  for (let i = 0; i < 300; i++) {
    cards = shuffle(g.starts.map((_, k) => k));
    if (ids.every((id, k) => !(k in cards) || g.starts[cards[k]].by !== id)) break;
  }
  ids.forEach((id, k) => {
    if (k < cards.length) g.hand[id] = cards[k];
  });
  breathe(c, 'deal', 4.1 + g.starts.length * 0.22); // as long as it takes in public/tv-deal.js
}
// The circle begins one further each round: with the next one round the table after whoever began the last.
function openPicking(c) {
  const g = c.g,
    ids = g.ids.filter(id => !c.byId(id).sit),
    from = g.ids.indexOf(g.leader),
    first = Math.max(
      0,
      ids.findIndex(id => g.ids.indexOf(id) > from)
    );
  g.order = [...ids.slice(first), ...ids.slice(0, first)];
  g.leader = g.order[0];
  g.at = -1;
  nextPick(c);
}
const free = g => g.starts.map((_, i) => i).filter(i => !Object.values(g.hand).includes(i));
// Your own only if it's the last one.
const choices = (g, id) => {
  const left = free(g),
    others = left.filter(i => g.starts[i].by !== id);
  return others.length ? others : left;
};
function nextPick(c) {
  const g = c.g;
  do g.at++;
  while (g.at < g.order.length && (c.byId(g.order[g.at]).sit || !free(g).length));
  const id = g.order[g.at];
  g.only = !id || choices(g, id).length < 2;
  if (g.only) breathe(c, 'pick', LAST);
  else enter(c, 'pick', PICK); // after the last one: time for its card to leave the TV
}
function take(c, i) {
  c.g.hand[c.g.order[c.g.at]] = i;
  nextPick(c);
}
// Whoever jumped in, or came back, after the cards were laid out gets one of ours, if there's still time to do something with it.
function catchUp(c) {
  const g = c.g;
  if (g.deadline - c.now < (JOIN * 1000) / c.speed) return;
  for (const { id } of c.here)
    if (!(id in g.hand)) {
      g.starts.push(ours(g));
      g.hand[id] = g.starts.length - 1;
    }
}
const make = c => {
  c.g.key = c.g.uid + c.g.n;
  enter(c, 'make', c.g.opt.minutes * 60);
  catchUp(c);
};
// Whatever is there counts, also half a drawing, and just turning the page if that was on purpose.
function looks(c) {
  const g = c.g;
  g.show = shuffle(Object.keys(g.work).filter(id => g.sent[id] || g.work[id].d.length));
  for (const id of g.show) {
    g.work[id].small = drawing(g.work[id].d, WALL) || [];
    g.work[id].hearts = [];
    award(c, g.gain, id, POINTS.made);
  }
  look(c, 0);
}
function look(c, i) {
  const g = c.g,
    last = g.n >= g.total;
  g.i = i;
  if (i < g.show.length) {
    const w = g.work[g.show[i]],
      points = w.d.reduce((n, s) => n + s.p.length / 2, 0);
    w.secs = Math.min(7, 2 + points / 250); // how long it plays
    // Then time to laugh and to tell about it, a bit less when there are many.
    breathe(c, 'show', 3 + w.secs + (g.show.length > 6 ? 8 : 11));
  } else if (g.show.length && g.phase === 'show') breathe(c, 'wall', 9, last);
  else if (last) c.finish();
  else begin(c);
}

// ---- what phones send
const startKey = g => 'scr s' + g.uid + g.n,
  makeKey = g => 'scr m' + g.key;
exports.action = (c, p, a) => {
  const g = c.g,
    { id } = p;
  if (g.phase === 'setup') return setup.action(c, p, a, 'scribble', OPTIONS);
  if (g.phase === 'start' || (g.phase === 'make' && id in g.hand)) {
    if (a.key !== (g.phase === 'start' ? startKey(g) : makeKey(g))) return;
    if (a.more) {
      delete g.sent[id];
      return;
    }
    if (g.sent[id]) return;
    const d = drawing(a.drawing, g.phase === 'start' ? SMALL : undefined);
    if (g.phase === 'start' && !d) return a.part ? undefined : say('Draw something first!');
    g.work[id] = { d: d || [], turn: [1, 2, 3].includes(a.turn) ? a.turn : 0 };
    if (!a.part) g.sent[id] = true; // part: only to be safe, in case their phone or the host ends it early
  }
  if (g.phase === 'pick' && !g.only && g.order[g.at] === id && a.k === g.at)
    if (valid(g.starts, a.take) && choices(g, id).includes(a.take)) take(c, a.take);
  if (g.phase === 'show' && a.heart === g.i) {
    const by = g.show[g.i],
      { hearts } = g.work[by];
    if (by === id || hearts.includes(id)) return;
    hearts.push(id);
    note(c, 'like', id, by);
  }
};
// Nobody waits for somebody whose phone is gone: what it sent so far counts. Small children (the child lock) don't press Done: once everybody
// else has, they can go on for half a minute, and theirs counts as it is.
const waitingFor = c => {
  const { phase, sent, hand } = c.g,
    done = p => !c.isOn(p) || !!sent[p.id] || (phase !== 'start' && !(p.id in hand));
  return !allDone(c, done, { grace: phase === 'start' ? 0 : 30 });
};
exports.tick = c => {
  const g = c.g;
  if (g.phase === 'setup') setup.tick(c);
  else if (g.phase === 'intro') {
    if (!late(c)) return;
    g.total = rounds(c);
    begin(c);
  } else if (g.phase === 'start') {
    if (!waitingFor(c) || pastGrace(c)) gallery(c);
  } else if (g.phase === 'gallery') {
    if (late(c)) (g.opt.deal === 'pick' ? openPicking : dealOut)(c);
  } else if (g.phase === 'pick') {
    const id = g.order[g.at];
    if (!id) {
      if (late(c)) make(c);
    } else if (c.byId(id).sit) nextPick(c);
    else if (late(c) || (!g.only && !c.isOn(c.byId(id)))) take(c, shuffle(choices(g, id))[0]);
  } else if (g.phase === 'deal') {
    if (late(c)) make(c);
  } else if (g.phase === 'make') {
    catchUp(c);
    if (!waitingFor(c) || pastGrace(c)) looks(c);
  } else if (g.phase === 'show') {
    if (!late(c)) return;
    const by = g.show[g.i];
    award(c, g.gain, by, POINTS.heart * g.work[by].hearts.length); // now, as what somebody does never changes a score by itself
    look(c, g.i + 1);
  } else if (g.phase === 'wall' && late(c)) look(c, g.i);
};
// While the cards are on the table there's none for a newcomer. While people draw they get one: see catchUp.
exports.busy = c => ['gallery', 'pick', 'deal'].includes(c.g.phase);
// ---- screens. Numbers of a drawing are always in a field called "drawing", which say.js leaves alone.
const maker = (c, id) => (id ? who(c.byId(id)) : null);
const startOf = (g, id) => ({ drawing: g.starts[g.hand[id]].d });
const table = (c, step) => {
  const g = c.g,
    to = {};
  if (step === 1) for (const id in g.hand) to[g.hand[id]] = maker(c, id);
  const dealt = Object.values(g.hand);
  return {
    key: g.uid + g.n,
    step, // 0: with whose they are, 1: picking, 2: shuffled and dealt
    cards: g.starts.map((s, i) => ({
      start: { drawing: s.d },
      who: maker(c, s.by),
      to: to[i] || null,
      spare: step === 2 && !dealt.includes(i),
    })),
  };
};
exports.tv = c => {
  const g = c.g,
    kicker = say('Round {n} of {total}', { n: g.n, total: g.total });
  if (g.phase === 'setup')
    return {
      kicker: exports.name,
      title: setup.choosing(c),
      note: say('This takes up to {n} minutes', { n: howLong(c) }),
    };
  if (g.phase === 'start')
    return {
      kicker,
      title: say('Draw something small. Anything!'),
      note: say('Somebody else will turn it into something'),
      chips: chips(c, c.here, p => g.sent[p.id]),
    };
  if (g.phase === 'gallery') return { kicker, title: say('What could these become?'), deal: table(c, 0) };
  if (g.phase === 'deal') return { kicker, title: say('Shuffling…'), deal: table(c, 2) };
  if (g.phase === 'pick') {
    const p = g.order[g.at] && c.byId(g.order[g.at]);
    return {
      kicker,
      title: !p
        ? say('Everybody has one!')
        : g.only
          ? say('{name} gets this one', { name: p.name })
          : say('{name} picks', { name: p.name }),
      deal: table(c, 1),
    };
  }
  if (g.phase === 'make')
    return {
      kicker,
      title: say('Make it into something else!'),
      note: say('Turn the page around. Do you see something?'),
      chips: chips(
        c,
        c.here.filter(p => p.id in g.hand),
        p => g.sent[p.id]
      ),
    };
  if (g.phase === 'wall')
    return {
      kicker,
      title: say('Look what you made!'),
      deal: {
        key: g.uid + g.n + 'w',
        step: 0,
        cards: g.show.map(id => ({
          drawing: g.work[id].small,
          turn: g.work[id].turn,
          start: startOf(g, id),
          who: maker(c, id),
          hearts: g.work[id].hearts.length,
        })),
      },
    };
  const id = g.show[g.i],
    w = g.work[id],
    { by } = g.starts[g.hand[id]],
    names = { name: c.byId(id).name, who: by && c.byId(by).name };
  return {
    kicker,
    title: say('{name} made this', names),
    note: by && by !== id ? say('{who} drew the start', names) : null,
    art: { drawing: w.d, turn: w.turn, secs: w.secs / c.speed, start: startOf(g, id), who: maker(c, id) },
    hearts: w.hearts.map(x => maker(c, x)),
  };
};
exports.phone = (c, p) => {
  const g = c.g,
    { id } = p,
    look = { title: say('Look at the TV!') };
  if (g.phase === 'setup')
    return c.lead !== p
      ? { title: exports.name, note: setup.choosing(c) }
      : {
          title: say('How should it play?'),
          picks: setup.picks(c, OPTIONS),
          note: say('This takes up to {n} minutes', { n: howLong(c) }),
          buttons: [setup.go()],
        };
  if (g.phase === 'start')
    return g.sent[id]
      ? { title: say('Done!'), note: say('Waiting for everyone else…') }
      : { title: say('Draw something small. Anything!'), draw: { key: startKey(g), plain: true, save: 3 } };
  if (g.phase === 'pick') {
    if (g.order[g.at] !== id || g.only) return look;
    const can = choices(g, id);
    return {
      title: say('Pick one!'),
      pictures: {
        k: g.at,
        list: free(g).map(i => ({ i, start: { drawing: g.starts[i].d }, off: !can.includes(i) })),
      },
    };
  }
  if (g.phase === 'make') {
    if (!(id in g.hand)) return { title: say('You’re in the next round'), note: say('They’re drawing now') };
    if (g.sent[id])
      return {
        title: say('Done!'),
        art: { drawing: g.work[id].d, turn: g.work[id].turn, start: startOf(g, id) },
        buttons: [{ label: say('Draw some more'), send: { t: 'act', a: { more: 1, key: makeKey(g) } }, quiet: true }],
      };
    return {
      title: say('Make it into something else!'),
      draw: { key: makeKey(g), start: startOf(g, id), turns: true, save: 5 },
    };
  }
  if (g.phase === 'show') {
    const by = g.show[g.i],
      { hearts } = g.work[by];
    if (by === id) return { title: say('This one is yours!'), note: '❤️ ' + hearts.length };
    return { title: say('{name} made this', { name: c.byId(by).name }), heart: { k: g.i, on: hearts.includes(id) } };
  }
  if (g.phase === 'wall') return g.gain[id] ? { title: '+' + g.gain[id], note: say('Look at the TV!') } : look;
  return look;
};
exports._ = { POINTS, OPTIONS };
