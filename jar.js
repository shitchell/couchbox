// The cookie jar: everybody secretly takes 1, 3 or 5. When it's more than there are, the greediest get nothing.
module.exports = ({ rounds, say, allDone, award, choices, picked, chips }) => {
  const TAKE = [1, 3, 5],
    done = c => p => p.id in c.g.took,
    // Who goes home with cookies: from the smallest hand up, for as long as there are enough for everybody who took as much.
    lucky = c => {
      let left = c.g.jar;
      const out = [];
      for (const n of TAKE) {
        const ids = Object.keys(c.g.took).filter(id => TAKE[c.g.took[id]] === n);
        if (ids.length * n > left) break;
        left -= ids.length * n;
        out.push(...ids);
      }
      return out;
    };
  return {
    ...rounds({
      total: 5,
      ready: 0,
      secs: 20,
      show: 8,
      begin: c => {
        c.g.took = {};
        c.g.jar = Math.max(2, Math.round(c.here.length * (1.6 + Math.random() * 1.6)));
      },
      over: c => allDone(c, done(c)),
      end: c => lucky(c).forEach(id => award(c, c.g.gain, id, TAKE[c.g.took[id]] * 100)),
      tv: c => ({
        title: say('{n} cookies in the jar', { n: c.g.jar }),
        big: { picture: 'cookie', word: c.g.jar },
        chips: chips(c, c.players, done(c)),
      }),
      title: c =>
        lucky(c).length === Object.keys(c.g.took).length ? say('Enough for everybody!') : say('Too greedy! The jar is empty'),
      after: c => ({
        lines: TAKE.map((n, i) => {
          const names = c.players.filter(p => c.g.took[p.id] === i).map(p => p.name);
          return names.length ? say('{n}: {names}', { n, names: names.join(', ') }) : null;
        }).filter(Boolean),
      }),
      phone: (c, p) =>
        p.id in c.g.took
          ? { title: say('Shh! You took {n}', { n: TAKE[c.g.took[p.id]] }), note: say('Look at the TV!') }
          : { title: say('How many do you take?'), options: choices(c, TAKE.map(String)) },
    }),
    action(c, p, a) {
      const i = picked(c, a, TAKE);
      if (i >= 0 && !(p.id in c.g.took)) c.g.took[p.id] = i;
    },
    name: 'Cookie Jar',
    min: 2,
    blurb: say('Take a few, but don’t be greedy'),
    legend: [{ picture: 'cookie', word: '+100' }],
    rules: [say('Everybody secretly takes 1, 3 or 5 cookies.'), say('If there aren’t enough, the greediest get nothing!')],
  };
};
