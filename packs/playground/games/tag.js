// Tag: whoever is it runs after the others. Everybody else gets points for every second they get away, and a catch is worth something
// too, so being it isn't bad luck. Lightning makes anybody fast for a moment. With many people there are two or three of them.
module.exports = ({ arena, rounds, say, any, award }) => {
  // feel: tweak these live
  const SPEED = 480,
    FASTER = 80, // whoever is it
    HURRY = 14, // ...and this much more for each second without a catch, so it never takes forever
    BOLT = 260, // with lightning
    BOLT_SECS = 2.5,
    HEADSTART = 1.2, // seconds that somebody who was just caught stands still
    SAFE = 2.5, // ...and that the one who caught them can't be caught back
    EACH = 5, // one is it for so many players
    CATCH = 50,
    SECOND = 10; // points

  const its = c => field.people(c).filter(b => b.it),
    name = (c, b) => c.byId(b.id).name;
  function dress(b, it) {
    Object.assign(b, { it, ring: it, size: it ? 1.2 : 1, since: 0 });
  }
  const field = arena({
    back: 'page', // the lawn of the look below
    speed: SPEED,
    kinds: { bolt: { picture: 'bolt', color: '#7c3aed', r: 34, good: true, secs: 9 } },
    step(c, dt) {
      const { g } = c,
        people = field.people(c);
      // At the start, and when somebody who was it has left.
      while (its(c).length < Math.min(people.length - 1, Math.ceil(people.length / EACH))) {
        const b = any(people.filter(x => !x.it));
        dress(b, true);
        field.freeze(c, b, HEADSTART);
      }
      if (field.every(c, 'bolt', 6) && g.t > 3) field.add(c, 'bolt');
      field.collect(c, 'bolt', b => {
        b.fast = g.t + BOLT_SECS;
        field.sound(c, 'zap');
        field.burst(c, b, '#c9a6ff');
      });
      for (const b of people) {
        if (b.it) b.since += dt;
        else b.free = (b.free || 0) + dt;
        b.speed = SPEED + (b.it ? FASTER + HURRY * b.since : 0) + (b.fast > g.t ? BOLT : 0);
        if (!b.it && b.free >= 1) {
          b.free -= 1;
          award(c, g.gain, b.id, SECOND);
          b.tag = g.gain[b.id];
        }
      }
      for (const b of its(c)) {
        const caught = !field.frozen(c, b) && field.touching(c, b).find(x => !x.it && !(x.safe > g.t));
        if (!caught) continue;
        dress(b, false);
        b.safe = g.t + SAFE;
        dress(caught, true);
        field.freeze(c, caught, HEADSTART);
        field.score(c, b, CATCH);
        field.burst(c, caught, c.byId(caught.id).color, 24);
        field.sound(c, 'silly');
      }
    },
  });
  return {
    ...rounds({
      total: 3,
      secs: 30,
      begin: field.begin,
      title(c) {
        const [b] = its(c);
        return b ? say('{name} is it!', { name: name(c, b) }) : null;
      },
      tv: field.tv,
      phone: field.phone,
    }),
    ...field.parts,
    name: 'Tag',
    min: 2,
    color: '#7c3aed',
    icon: '<circle cx="35" cy="9" r="4.5"/><path d="M22 14l8 4-6 10 8 5-2 11M24 28l-6 7H8M30 18l5 6h7M22 14l-7 5"/>',
    blurb: say('Run! Don’t get caught'),
    legend: [
      { shape: 'ring', color: '#ffd23f', word: say('it!') },
      { picture: 'bolt', color: '#7c3aed', word: say('fast!') },
    ],
    thumb: 'stick',
    look: {
      page: ['#4c9f45', '#2f7d3a'],
      pattern: 'lawn',
      round: 'chip',
      clock: 'round',
      field: 'wide',
      phone: '#1d4a26',
    },
    shot: true,
    brain: require('../lib/tag-bot'),
    rules: [
      { text: say('Whoever has the yellow ring is it. Run away!'), pic: 'runAway' },
      { text: say('If you’re it, catch somebody!'), pic: 'gotYou' },
    ],
    scoring: [
      { n: '+10', what: say('each second you’re free') },
      { n: '+50', what: say('catching somebody') },
    ],
  };
};
