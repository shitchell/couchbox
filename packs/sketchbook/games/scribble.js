// Scribble Swap: everybody draws any little start, the starts are dealt out as cards, and everybody turns theirs into something else.
const STARTS = require('../lib/scribble-starts');
module.exports = ({
  allDone,
  award,
  breathe,
  chips,
  drawing,
  enter,
  late,
  note,
  pastGrace,
  say,
  setup,
  shuffle,
  valid,
  who,
}) => {
  const exports = {};
  const START = 15, // seconds for a start
    PICK = 15, // ...and to pick one
    LAST = 1.5, // the only one left goes to whoever's turn it is by itself, after a look at it
    ALONE = { cards: 4, rounds: 3 }, // with nobody to swap with, our own starts are the cards
    JOIN = 20, // whoever jumps in with less time left than this waits for the next round
    SMALL = 1200, // numbers in a start: all of them are on the TV at once. See drawing() in lib.js
    ALL = 24000, // ...and in all finished drawings together, as every screen gets them, though no more than MOST in one
    MOST = 8000,
    DRAWS = 6.5, // seconds the finished ones take to draw themselves on the TV: see public/tv-scribble.js
    QUIET = 5, // seconds without a new heart before everybody counts as ready
    POINTS = { made: 300, heart: 50, super: 100 }; // mostly for taking part, so the hearts are a present and not a verdict
  const before = setup('scribble', {
    rounds: {
      type: 'choice',
      values: { 1: say('1 round'), 2: say('2 rounds'), 3: say('3 rounds'), all: say('A round per player') },
      default: 'all',
    },
    minutes: {
      type: 'choice',
      values: { 1: say('1 minute'), 2: say('2 minutes'), 3: say('3 minutes'), 5: say('5 minutes') },
      default: '3',
    },
    deal: { type: 'choice', values: { random: say('Deal at random'), pick: say('Take turns picking') } },
  });
  exports.options = before.options;
  exports.name = 'Scribble Swap';
  exports.min = 1;
  exports.color = '#7b4fd0';
  exports.icon =
    '<path d="M6 12h22v28H6z"/><path d="M12 32c0-10 9-14 9-7s-7 5-4-3"/><path d="M34 9a13 13 0 0 1 8 13M42 22l-5-4M42 22l3-6"/>';
  exports.blurb = say('Turn each other’s scribbles into something else');
  exports.rules = [
    { text: say('Everybody draws a little something. Anything!'), pic: 'pencil' },
    { text: say('Everybody gets somebody else’s'), pic: 'deal', when: o => o.deal !== 'pick' },
    { text: say('Take turns picking one of the cards'), pic: 'choose', when: o => o.deal === 'pick' },
    { text: say('Turn it around, and make it into something else'), pic: 'turnpage' },
    { text: say('Tap the drawings you love: a heart! Three quick taps: a super heart'), pic: 'heart' },
  ];
  exports.scoring = [
    { n: '+300', what: say('a finished drawing') },
    { n: '+50', what: say('a heart') },
    { n: '+100', what: say('a super heart') },
  ];
  exports.thumb = 'draw';
  // A table full of drawings: see look.js
  exports.look = {
    page: ['#fff1d6', '#f6d9a8'],
    pattern: 'doodles',
    text: 'dark',
    font: 'hand',
    round: 'label',
    clock: 'label',
    phone: '#43285f',
  };
  exports.shot = true;
  exports.brain = require('../lib/scribble-bot');
  exports.start = c => {
    Object.assign(c.g, { n: 0, starts: [], hand: {}, work: {}, sent: {}, show: [] });
    before.open(c);
  };
  const rounds = c => {
    const { rounds: n } = c.g.opt;
    return n !== 'all' ? +n : c.here.length > 1 ? c.here.length : ALONE.rounds;
  };
  // Roughly, in whole minutes, if everybody uses all the time there is: drawing it, and then looking at all of them.
  const howLong = c => Math.round(rounds(c) * (+c.g.opt.minutes + 1 + c.here.length * 0.02));

  // ---- a round, step by step
  function begin(c) {
    const g = c.g;
    g.n++;
    Object.assign(g, { starts: [], hand: {}, work: {}, sent: {}, show: [], gain: {}, taps: [] });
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
    breathe(c, 'deal', 4.1 + g.starts.length * 0.22); // as long as it takes in public/tv-scribble.js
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
    if (!g.show.length) return onward(c);
    g.hearts = {}; // artist -> {who: 1 for a heart, 2 for a super heart}
    const most = Math.min(MOST, ALL / g.show.length);
    for (const id of g.show) {
      const w = g.work[id];
      w.d = drawing(w.d, most) || [];
      g.hearts[id] = {};
      award(c, g.gain, id, POINTS.made);
    }
    const n = g.show.length;
    enter(c, 'show', DRAWS + 12 + 1.2 * n);
    g.ready = c.now + ((DRAWS + 5 + 0.5 * n) * 1000) / c.speed; // not over before that, however quick everybody is
  }
  // Everybody has given at least one, and nobody is still at it. Whoever has nothing to tap is ready anyway.
  const looked = c => {
    const { ready, show, hearts } = c.g,
      done = ({ id }) => show.every(by => by === id) || show.some(by => id in hearts[by]);
    return c.now >= ready && allDone(c, p => !c.isOn(p) || done(p));
  };
  // The points come now, as what somebody does never changes a score by itself.
  function thanks(c) {
    const g = c.g;
    for (const by of g.show)
      for (const [from, kind] of Object.entries(g.hearts[by])) {
        award(c, g.gain, by, kind === 2 ? POINTS.super : POINTS.heart);
        note(c, 'like', from, by);
      }
    breathe(c, 'thanks', 6, g.n >= g.total);
  }
  function onward(c) {
    if (c.g.n >= c.g.total) c.finish();
    else begin(c);
  }

  // ---- what phones send
  const startKey = g => 'scr s' + g.uid + g.n,
    makeKey = g => 'scr m' + g.key;
  exports.action = (c, p, a) => {
    const g = c.g,
      { id } = p;
    if (g.phase === 'setup') return before.action(c, p, a);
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
    if (g.phase === 'show' && a.k === g.n && valid(g.show, a.heart)) {
      const by = g.show[a.heart],
        kind = a.taps >= 3 ? 2 : 1; // the phone knows best how quick they were
      if (by === id) return;
      if (!((g.hearts[by][id] || 0) >= kind)) {
        g.hearts[by][id] = kind;
        const quiet = c.now + (QUIET * 1000) / c.speed;
        g.ready = Math.max(g.ready, Math.min(quiet, g.deadline));
      }
      // Every tap flies up on the TV, and a super heart once in a row of quick ones.
      if (g.taps.length < 30) g.taps.push([a.heart, p.color, a.taps === 3 ? 2 : 1]);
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
    if (g.phase === 'setup') before.tick(c);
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
      if (late(c) || looked(c)) thanks(c);
    } else if (g.phase === 'thanks' && late(c)) onward(c);
  };
  // While the cards are on the table there's none for a newcomer. While people draw they get one: see catchUp.
  exports.busy = c => ['gallery', 'pick', 'deal'].includes(c.g.phase);
  // Hearts go to the TV this way and not in tv(), or all drawings would go with each of them.
  exports.frame = c => {
    const { taps } = c.g;
    if (!taps || !taps.length) return null;
    c.g.taps = [];
    return { hearts: taps };
  };

  // ---- screens. Numbers of a drawing are always in a field called "drawing", which say.js leaves alone.
  const maker = (c, id) => (id ? who(c.byId(id)) : null);
  const startOf = (g, id) => ({ drawing: g.starts[g.hand[id]].d });
  const finished = c =>
    c.g.show.map(id => ({
      drawing: c.g.work[id].d,
      turn: c.g.work[id].turn,
      start: startOf(c.g, id),
      who: maker(c, id),
    }));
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
    // The same for both, so nothing is sent or drawn again in between.
    return {
      kicker: say.join('  ·  ', kicker, say('Look what you made!')),
      deal: { key: g.uid + g.n + 'w', step: 0, plays: true, cards: finished(c) },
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
            picks: before.picks(c),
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
    // This must stay the same all through, or all drawings go again: a phone keeps by itself what it gave.
    if (g.phase === 'show')
      return {
        title: say('Tap the ones you like!'),
        note: say('Three quick taps: a super heart!'),
        pictures: { k: g.n, hearts: true, list: finished(c).map((x, i) => ({ ...x, i, off: g.show[i] === id })) },
      };
    if (g.phase === 'thanks' && g.gain[id]) {
      const kinds = Object.values(g.hearts[id] || {}),
        many = kind => kinds.filter(k => k === kind).length;
      return {
        title: '+' + g.gain[id],
        note: [many(1) && '❤️ ' + many(1), many(2) && '💖 ' + many(2)].filter(Boolean).join('   '),
      };
    }
    return look;
  };
  // Its own controls on the phone: public/play-scribble.js
  exports.answers = {
    art: null,
    pictures({ k, hearts, list }, { act, next }) {
      const free = list.filter(x => !x.off);
      if (!free.length) return;
      const n = next();
      act({ k, [hearts ? 'heart' : 'take']: free[n % free.length].i, taps: 1 + ((n + 1) % 3) });
    },
  };
  exports._ = { POINTS };
  return exports;
};
