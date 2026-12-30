// Presses anything at random, at once: for test/sim.js, and as the opponent any real brain has to beat.
// This is the only place that knows how to answer each control: whoever plays something at random gets it from here.
//   play(c, speed)     all of it, for every view. c: a client (see client.js). speed is the server's SPEED, so sticks move at a human rate
//   play.answers(c)    only what's asked on the page, once. For this and the next two, {v, name, send} will do as c
//   play.bar(c)        only betting and buying
//   play.thumbs(c, ms) one move of each control that's played with the thumb. ms: how long since the last time, so that some calls do nothing
//   play.CONTROLS      the names of them all: which of these are in a view?
//   play.moving(c, speed)  those moves by themselves from now on, while the control is there. play.stop(c) ends that
// A control that comes with a game of a pack has its answer there: exports.answers.
const { games } = require('../games');
let n = 0;
const any = k => Math.floor(Math.random() * k);

// Controls that are used all the time. every: ms between two moves; move(value): the messages of one, value being the control in the
// view; again: the same move twice counts twice (a joystick is just still held the same way).
const THUMBS = {
  stick: {
    every: 800,
    move({ dash }) {
      const a = Math.random() * 6.28,
        push = { t: 'j', x: Math.cos(a), y: Math.sin(a) };
      return dash ? [push, { t: 'j', d: 1 }] : [push];
    },
  },
  swipe: {
    every: 1200,
    again: true,
    move() {
      const k = any(4);
      return [{ t: 'j', x: [1, 0, -1, 0][k], y: [0, 1, 0, -1][k] }];
    },
  },
  tap: { every: 1500, again: true, move: ({ key }) => [{ t: 'j', tap: 1, k: key, ms: 300 }] },
};

// Controls that are answered, by their name in the view: (value, {act, v, name, send, next}), with act() for a message to the game, and next()
// for a number that's one more each time.
const ANSWERS = {
  input: ({ key }, { act, name }) => act({ text: name + ' says ' + n++, key }),
  map: ({ n: round }, { act }) => act({ n: round, pin: [((n * 777) % 8000) - 4000, ((n++ * 1333) % 8000) - 4000] }),
  sling({ k, weapons }, { act }) {
    const a = -Math.PI * Math.random(),
      w = weapons.filter(x => x.left !== 0);
    act({ fire: 1, k, weapon: w[n++ % w.length].id, x: Math.cos(a) * 0.7, y: Math.sin(a) * 0.7 });
  },
  paper(_, { act, v }) {
    if (!v.sheet) return;
    const { k, do: what, draws, turn, me, left, shot, ink, doodles } = v.sheet,
      flick = m => ({ m, a: Math.random() * 6.28, v: 0.5 + Math.random() * 2 }),
      at = (w, h) => [Math.round(Math.random() * w), Math.round(Math.random() * h)];
    if (draws || (doodles && Math.random() < 0.1))
      act({ [draws ? 'line' : 'pencil']: [...at(1440, 900), ...at(1440, 900)] });
    if (turn === me && what === 'place') act({ k, at: at(1440, 900) });
    if (turn === me && what === 'turn') {
      const gone = ink.filter(x => x[0] === 'x').map(x => x[2]),
        [m] = ink.filter(x => x[0] === 'c' && x[1] === me && !gone.includes(x[2])).map(x => x[2]);
      if (!shot) act({ k, fire: flick(m) });
      else if (left > 3 && Math.random() < 0.8) act({ k, dash: flick(m) });
      else act({ k, done: 1 });
    }
  },
  poker({ turn, stake, draw }, { act }) {
    const x = Math.random();
    if (turn)
      act({
        k: turn.k,
        do: x < 0.1 && turn.owes ? 'fold' : x < 0.75 || !turn.raise ? 'call' : 'raise',
        to: turn.min,
      });
    if (stake) act({ k: stake.k, bet: stake.min + Math.floor((x * (stake.max - stake.min)) / 3) });
    if (draw) act({ swap: [0, 2] });
  },
  // Only a game's own moves, as in blackjack. Others do things to the room.
  buttons(list, { send }) {
    const moves = list.filter(x => x.send && x.send.a && x.send.a.do);
    if (moves.length) send(moves[any(moves.length)].send);
  },
  draw: ({ key }, { act }) => act({ key, drawing: [{ c: 1, p: [10, 10, 500, 900, 990, 20] }] }),
  pictures({ k, hearts, list }, { act }) {
    const free = list.filter(x => !x.off);
    if (free.length) act({ k, [hearts ? 'heart' : 'take']: free[n++ % free.length].i, taps: 1 + (n % 3) });
  },
  options(list, { act, v }) {
    const o = list.filter(x => !x.mine);
    if (!o.length) return; // the only answer is our own
    const x = /about YOU|Guess what/.test(v.note)
      ? o[Math.random() < 0.7 ? 0 : 1] // so they agree sometimes
      : o[n++ % o.length];
    act({ pick: x.pick, q: x.q });
  },
};

for (const { answers } of Object.values(games)) for (const k in answers) if (answers[k]) ANSWERS[k] = answers[k];

function answers({ v, name, send }) {
  const tools = { v, name, send, act: a => send({ t: 'act', a }), next: () => n++ };
  for (const k in ANSWERS) if (v[k]) ANSWERS[k](v[k], tools);
}
function bar({ v, send }) {
  if (v.bet && !v.bet.mine) {
    const { id, who, min, max } = v.bet;
    send({ t: 'bet', id, who: who[n++ % who.length].id, amt: n % 2 ? min : max });
  }
  if (v.shop && v.shop.length && Math.random() < 0.3) {
    const i = v.shop[n++ % v.shop.length];
    send({ t: 'buy', item: i.id, who: i.who && i.who[0].id });
  }
}
function thumbs({ v, send }, ms = Infinity) {
  for (const k in THUMBS)
    if (v[k] && Math.random() < ms / THUMBS[k].every) for (const m of THUMBS[k].move(v[k])) send(m);
}
function moving(c, speed = 1) {
  const timers = (c.timers = c.timers || {});
  for (const k in THUMBS) {
    const { every, move } = THUMBS[k];
    if (c.v[k] && !timers[k])
      timers[k] = setInterval(() => c.v[k] && move(c.v[k]).forEach(m => c.send(m)), every / speed);
    if (c.v[k] && !c.closed) continue;
    clearInterval(timers[k]);
    timers[k] = null;
  }
}
const stop = c => Object.values(c.timers || {}).forEach(clearInterval);
function play(c, speed) {
  moving(c, speed);
  bar(c);
  answers(c);
}
const CONTROLS = [...Object.keys(ANSWERS), ...Object.keys(THUMBS)];
module.exports = Object.assign(play, { answers, bar, thumbs, moving, stop, ANSWERS, THUMBS, CONTROLS });
