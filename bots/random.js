// Presses anything at random, at once: for test/sim.js, and as the opponent any real brain has to beat.
// c: a client (see client.js). Call play(c) for every view. speed is the server's SPEED, so sticks move at a human rate.
let n = 0;
module.exports = function play(c, speed = 1) {
  const v = c.v,
    act = a => c.send({ t: 'act', a });
  const every = (name, on, ms, fn) => {
    if (on && !c[name]) c[name] = setInterval(fn, ms / speed);
    if (!on || c.closed) {
      clearInterval(c[name]);
      c[name] = null;
    }
  };
  every('roll', v.stick, 800, () => {
    const a = Math.random() * 6.28;
    c.send({ t: 'j', x: Math.cos(a), y: Math.sin(a) });
    c.send({ t: 'j', d: 1 });
  });
  every('swipes', v.swipe, 1200, () => {
    const k = Math.floor(Math.random() * 4);
    c.send({ t: 'j', x: [1, 0, -1, 0][k], y: [0, 1, 0, -1][k] });
  });
  every('taps', v.tap, 1500, () => c.v.tap && c.send({ t: 'j', tap: 1, k: c.v.tap.key, ms: 300 }));
  if (v.input) act({ text: c.name + ' says ' + n++, key: v.input.key });
  if (v.map) act({ n: v.map.n, pin: [((n * 777) % 8000) - 4000, ((n++ * 1333) % 8000) - 4000] });
  if (v.bet && !v.bet.mine) {
    const { id, who, min, max } = v.bet;
    c.send({ t: 'bet', id, who: who[n++ % who.length].id, amt: n % 2 ? min : max });
  }
  if (v.shop && v.shop.length && Math.random() < 0.3) {
    const i = v.shop[n++ % v.shop.length];
    c.send({ t: 'buy', item: i.id, who: i.who && i.who[0].id });
  }
  if (v.sling) {
    const a = -Math.PI * Math.random(),
      w = v.sling.weapons.filter(x => x.left !== 0);
    act({ fire: 1, k: v.sling.k, weapon: w[n++ % w.length].id, x: Math.cos(a) * 0.7, y: Math.sin(a) * 0.7 });
  }
  if (v.paper && v.sheet) {
    const { k, do: what, draws, turn, me, left, shot, mover, ink, doodles } = v.sheet,
      flick = m => ({ m, a: Math.random() * 6.28, v: 0.5 + Math.random() * 2 }),
      at = (w, h) => [Math.round(Math.random() * w), Math.round(Math.random() * h)];
    if (draws || (doodles && Math.random() < 0.1))
      act({ [draws ? 'line' : 'pencil']: [...at(1440, 900), ...at(1440, 900)] });
    if (turn === me && what === 'place') act({ k, at: at(1440, 900) });
    if (turn === me && what === 'turn') {
      const gone = ink.filter(x => x[0] === 'x').map(x => x[2]),
        [m] = ink.filter(x => x[0] === 'c' && x[1] === me && !gone.includes(x[2])).map(x => x[2]);
      if (!shot) act({ k, fire: flick(m) });
      else if (left > 3 && Math.random() < 0.8) act({ k, dash: flick(mover === null ? m : mover) });
      else act({ k, done: 1 });
    }
  }
  if (v.poker && v.poker.turn) {
    const t = v.poker.turn,
      x = Math.random();
    act({ k: t.k, do: x < 0.1 && t.owes ? 'fold' : x < 0.75 || !t.raise ? 'call' : 'raise', to: t.min });
  }
  if (v.poker && v.poker.stake) {
    const { k, min, max } = v.poker.stake;
    act({ k, bet: min + Math.floor((Math.random() * (max - min)) / 3) });
  }
  const moves = (v.buttons || []).filter(x => x.send && x.send.a && x.send.a.do); // blackjack
  if (moves.length) c.send(moves[Math.floor(Math.random() * moves.length)].send);
  if (v.poker && v.poker.draw) act({ swap: [0, 2] });
  if (v.draw) act({ key: v.draw.key, drawing: [{ c: 1, p: [10, 10, 500, 900, 990, 20] }] });
  if (v.pictures) {
    const free = v.pictures.list.filter(x => !x.off);
    act({ k: v.pictures.k, take: free[n++ % free.length].i });
  }
  if (v.heart && !v.heart.on && n++ % 2) act({ heart: v.heart.k });
  if (v.options) {
    const o = v.options.filter(x => !x.mine);
    if (!o.length) return; // the only answer is our own
    if (/about YOU|Guess what/.test(v.note)) {
      const x = o[Math.random() < 0.7 ? 0 : 1]; // so they agree sometimes
      return act({ pick: x.pick, q: x.q });
    }
    act({ pick: o[n % o.length].pick, q: o[n++ % o.length].q });
  }
};
