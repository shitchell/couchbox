// Catch It: things fall from the sky, and everybody slides a basket along the bottom. Each round falls faster, and brings something new.
module.exports = ({ arena, rounds, say }) => {
  // feel: tweak these live
  const POINTS = { apple: 20, cake: 50, star: 100, bomb: -50 },
    FALL = 240, // how fast the first ones fall...
    FASTER = 45, // ...and more each round
    RUSH = 8, // seconds at the end when much more comes down
    STUN = 1.2;

  // What falls now: mostly apples.
  function next({ g }) {
    const x = Math.random();
    if (x < (g.t > g.secs - RUSH ? 0.14 : 0.05)) return 'star';
    if (x < 0.14 + g.n * 0.05) return 'bomb'; // more of them each round
    return x < 0.42 ? 'cake' : 'apple';
  }
  const field = arena({
    back: 'page', // the sky and the meadow of the look below
    speed: 680,
    ways: 'x',
    body: 'basket',
    r: 56,
    place: c => (c.here.length > 7 ? { size: 0.8 } : {}), // or they'd be on top of each other
    kinds: {
      apple: { picture: 'apple', r: 34, good: true },
      cake: { picture: 'cake', r: 36, good: true },
      star: { picture: 'star', r: 38, good: true },
      bomb: { picture: 'bomb', r: 36, bad: true },
    },
    step(c) {
      const { g } = c,
        rush = g.t > g.secs - RUSH,
        many = field.people(c).length;
      // More people, more to catch.
      if (field.every(c, 'drop', (rush ? 0.5 : 0.9) / (1 + many * 0.28)))
        field.drop(c, next(c), (FALL + FASTER * g.n) * (0.8 + Math.random() * 0.5));
      for (const kind of ['apple', 'cake', 'star'])
        field.collect(c, kind, b => {
          field.score(c, b, POINTS[kind]);
          field.sound(c, kind === 'star' ? 'ding' : 'pop');
          if (kind === 'star') field.burst(c, b, '#ffd23f', 24);
        });
      field.collect(c, 'bomb', (b, o) => {
        field.score(c, b, POINTS.bomb);
        field.freeze(c, b, STUN);
        field.burst(c, o, '#ff8c2b', 30);
        field.sound(c, 'boom');
      });
    },
  });
  const pictures = Object.keys(POINTS).map(k => ({
    picture: k,
    word: (POINTS[k] > 0 ? '+' : '−') + Math.abs(POINTS[k]),
  }));
  return {
    ...rounds({ total: 3, secs: 30, begin: field.begin, tv: field.tv, phone: field.phone }),
    ...field.parts,
    name: 'Catch It',
    min: 1,
    color: '#c2410c',
    icon: '<path d="M6 26h36l-5 17H11z"/><path d="M12 26a12 11 0 0 1 24 0"/><circle cx="14" cy="8" r="3.5"/><circle cx="34" cy="7" r="3.5"/>',
    blurb: say('Catch the good stuff, dodge the bombs'),
    legend: pictures,
    thumb: 'stick',
    // A picnic: see look.js. Only what falls can be under the round or the clock, and it comes out again.
    look: {
      page: ['#4fb3ea', '#58a83e'],
      pattern: 'meadow',
      round: 'chip',
      clock: 'round',
      field: 'full',
      phone: '#1f4d63',
    },
    shot: true,
    rules: [
      { text: say('Slide your basket to catch what falls.'), pic: 'catching' },
      { text: say('Stay away from the bombs!'), pic: 'noBombs' },
    ],
  };
};
