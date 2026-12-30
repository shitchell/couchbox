// Hold a sandwich to eat it. Ducks steal it and run: catch that duck, or find another sandwich.
module.exports = ({ rounds, arena, say }) => {
  // A duck with a sandwich in its beak, so that everybody sees which one to chase
  const THIEF =
    '<ellipse cx="38" cy="62" rx="33" ry="24" fill="#ffd23f"/>' +
    '<path d="M8 56 L0 38 L24 46 Z" fill="#ffd23f"/>' +
    '<ellipse cx="34" cy="62" rx="17" ry="11" fill="#e8a90c"/>' +
    '<circle cx="58" cy="32" r="19" fill="#ffd23f"/>' +
    '<circle cx="62" cy="26" r="4" fill="#222"/>' +
    '<path d="M72 30 L86 36 L72 43 Z" fill="#ff8c1a"/>' +
    '<rect x="72" y="25" width="28" height="9" rx="4" fill="#d99a4e"/>' +
    '<rect x="71" y="34" width="29" height="5" fill="#5dbb46"/>' +
    '<rect x="72" y="39" width="28" height="9" rx="4" fill="#d99a4e"/>';

  // `calm`: until when a duck leaves people alone. `safe`: until when a thief can't be caught.
  // `full`: when a thief has eaten its sandwich.
  const swap = (c, o, kind) => {
    o.gone = true;
    return field.add(c, kind, { x: o.x, y: o.y });
  };

  const field = arena({
    back: 'grass',
    hint: say('Push to run'),
    kinds: {
      sandwich: { picture: 'sandwich', r: 36, good: true },
      duck: { picture: 'duck', r: 40, bad: true, walls: 'bounce' },
      thief: { svg: THIEF, r: 50, good: true, walls: 'bounce' },
    },
    step(c) {
      const t = c.g.t;
      const people = field.people(c);

      // Always enough sandwiches around, so nobody has to wait for one
      const hungry = people.filter(b => !b.holds).length;
      if (field.every(c, 'more', 1.2) && field.things(c, 'sandwich').length < Math.min(12, 1 + Math.ceil(hungry / 2)))
        field.add(c, 'sandwich');

      for (const s of field.things(c, 'sandwich')) {
        const b = field.touching(c, s).find(x => !x.holds);
        if (!b) continue;
        s.gone = true;
        b.holds = 'sandwich';
        field.score(c, b, 10);
        field.sound(c, 'pop');
      }

      for (const duck of field.things(c, 'duck')) {
        const calm = t < (duck.calm || 0);
        const near = field.nearest(
          people.filter(b => b.holds),
          duck,
        );
        if (near && !calm && field.far(near, duck) < 650) field.chase(duck, near, 230 + 40 * c.g.n);
        else field.wander(c, duck, 180);
        if (calm) continue;
        const b = field.touching(c, duck).find(x => x.holds);
        if (!b) continue;
        b.holds = null;
        field.push(b, duck);
        field.freeze(c, b, 1);
        field.float(c, b, '!');
        field.sound(c, 'quack');
        const thief = swap(c, duck, 'thief');
        thief.safe = t + 0.8;
        thief.full = t + 9;
      }

      for (const thief of field.things(c, 'thief')) {
        const near = field.nearest(people, thief);
        if (near && field.far(near, thief) < 400) field.flee(thief, near, 340);
        else field.wander(c, thief, 220);
        if (t < thief.safe) continue;
        const b = field.touching(c, thief).find(x => !x.holds);
        if (b) {
          b.holds = 'sandwich';
          field.score(c, b, 50);
          field.burst(c, thief, '#ffd23f');
          field.sound(c, 'boing');
          swap(c, thief, 'duck').calm = t + 2;
        } else if (t > thief.full) {
          field.sound(c, 'silly');
          swap(c, thief, 'duck').calm = t + 1;
        }
      }

      if (field.every(c, 'bite', 2)) {
        const eating = people.filter(b => b.holds);
        for (const b of eating) field.score(c, b, 20);
        if (eating.length) field.sound(c, 'crunch');
      }
    },
  });

  return {
    ...rounds({
      total: 3,
      secs: 30,
      begin(c) {
        field.begin(c);
        const n = c.here.length;
        for (let i = 0; i < Math.min(20, n + 1); i++) field.add(c, 'sandwich');
        // More ducks every round, and more when there are more people
        const ducks = Math.min(16, 1 + c.g.n + Math.floor(n / 3));
        for (let i = 0; i < ducks; i++) {
          const duck = field.add(c, 'duck', { x: (1600 * (i + 0.5)) / ducks, y: 80 });
          duck.calm = 2;
        }
      },
      tv: field.tv,
      phone: field.phone,
    }),
    ...field.parts,
    name: 'Duck Thieves',
    min: 1,
    color: '#f2b705',
    blurb: say('Ducks want your sandwich!'),
    legend: [
      { picture: 'sandwich', word: '+20' },
      { picture: 'duck', word: '!' },
    ],
    rules: [
      say('Grab a sandwich. As long as you have it, you get points.'),
      say('Ducks steal it and run away!'),
      say('Catch that duck to get it back: +50.'),
    ],
  };
};
