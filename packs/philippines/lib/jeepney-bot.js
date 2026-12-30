// Jeepney Crew: a bot can't hear anybody yell, so its phone tells it which of its buttons are asked for (wanted), and it's about as quick as
// somebody who has to listen first. What it needs itself is over its head on the TV. Lower skills are slower, press the wrong one now and
// then, and can't keep their hands off when they should.
module.exports = ({ between, clock }) => {
  const options = b => b.v.options || [],
    wanted = b => options(b).filter(o => o.wanted && !o.mine),
    others = b => options(b).filter(o => !o.wanted && !o.mine),
    start = b => (b.v.picks ? (b.v.buttons || []).find(x => x.send && x.send.a && x.send.a.go) : null),
    lechon = b => options(b).length === 1 && options(b)[0].label === 'Pass it on!',
    hush = b => options(b).some(o => o.dim);
  return {
    // Which screen this is, so it thinks again when that changes
    asks(b) {
      if (start(b)) return 'jeepney traffic';
      if (lechon(b)) return 'jeepney lechon ' + options(b)[0].q;
      if (hush(b)) return 'jeepney hush';
      const now = wanted(b);
      return now.length ? 'jeepney ' + now.map(o => o.q + '.' + o.pick).join() : undefined;
    },
    delay(b) {
      if (start(b)) return [3, 8]; // only when there's no person to choose
      if (lechon(b)) return [between(b, 0.9, 0.5), between(b, 2, 1.1)];
      return [between(b, 2.4, 1.4), between(b, 6, 3.4)];
    },
    answer(b) {
      if (start(b)) return start(b).send;
      const wrong = others(b),
        [right] = lechon(b) ? options(b) : wanted(b),
        slips = b.chance(between(b, 0.2, 0.03));
      const press = o => o && { t: 'act', a: { pick: o.pick, q: o.q } };
      if (hush(b)) return slips ? press(b.pick(options(b))) : undefined;
      return press(slips && wrong.length && !lechon(b) && !b.tries ? b.pick(wrong) : right);
    },
    // The mud, and the bump: one big button
    steers: b => !!b.v.tap,
    steer(b) {
      const now = clock(b),
        m = b.mem;
      if (m.tap !== b.v.title)
        Object.assign(m, { tap: b.v.title, next: now + between(b, 1.6, 0.8) * (0.6 + Math.random() * 0.8) });
      if (now < m.next) return;
      m.next = now + between(b, 0.55, 0.25) * (0.7 + Math.random() * 0.6);
      return { tap: 1 };
    },
  };
};
