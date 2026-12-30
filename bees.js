// Pick flowers for points, and stay away from the bees. More of them every round.
module.exports = ({ rounds, arena, say }) => {
  const field = arena({
    back: 'grass',
    kinds: {
      flower: { picture: 'flower', r: 34, good: true },
      bee: { picture: 'bee', r: 36, bad: true, walls: 'bounce' },
    },
    // 60 times a second, after everything has moved
    step(c) {
      if (field.every(c, 'flower', 0.7) && field.things(c, 'flower').length < 12) field.add(c, 'flower');
      for (const bee of field.things(c, 'bee')) {
        const near = field.nearest(field.people(c), bee);
        if (near && field.far(near, bee) < 350) field.chase(bee, near, 210);
        else field.wander(c, bee, 200);
        for (const b of field.touching(c, bee)) {
          field.score(c, b, -30);
          field.freeze(c, b, 1.5);
          field.push(b, bee);
          field.sound(c, 'silly');
        }
      }
      field.collect(c, 'flower', b => {
        field.score(c, b, 20);
        field.sound(c, 'pop');
      });
    },
  });
  return {
    ...rounds({
      total: 3,
      secs: 30,
      begin(c) {
        field.begin(c);
        for (let i = 0; i <= c.g.n; i++) field.add(c, 'bee', { y: 120 }); // 2, 3, 4
      },
      tv: field.tv,
      phone: field.phone,
    }),
    ...field.parts,
    name: 'Busy Bees',
    min: 1,
    blurb: say('Pick flowers, dodge the bees'),
    rules: [say('Run around and pick flowers.'), say('A bee stings! That costs you 30.')],
  };
};
