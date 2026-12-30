// The tide comes in: be on an island before it does. An island holds as many people as its number says, and with one more it sinks.
module.exports = ({ rounds, arena, say, shuffle }) => {
  const DRY = 5, // seconds to find one
    WET = 2; // ...and that the water stays
  const field = arena({
    back: 'water',
    speed: 520,
kinds: { island: { color: '#5cb85c', r: 120, under: true } },
    step(c) {
      const g = c.g,
        people = field.people(c);
      field.countdown(c, g.wet ? 0 : g.next - g.t);
      if (g.t >= g.next) {
        if (g.wet) {
          // New islands, with room for most people but not for all.
          g.wet = false;
          field.backdrop(c, 'sand');
          g.next = g.t + DRY;
          g.o = [];
          let room = Math.max(1, people.length - 1);
          const spots = shuffle([[260, 230], [800, 200], [1340, 230], [260, 680], [800, 700], [1340, 680], [530, 450], [1070, 450]]);
          while (room > 0 && spots.length) {
            const n = Math.min(room, 1 + Math.floor(Math.random() * 3)),
              [x, y] = spots.pop();
            field.add(c, 'island', { x, y, word: n });
            room -= n;
          }
        } else {
          g.wet = true;
          field.backdrop(c, 'water');
          g.next = g.t + WET;
          field.sound(c, 'splash');
          for (const o of field.things(c, 'island')) {
            const on = field.on(c, o);
            const fine = on.length > 0 && on.length <= o.word;
            for (const b of on) if (fine) { b.dry = g.t; field.score(c, b, 50); }
            if (on.length > o.word) { o.gone = true; field.burst(c, o, '#d9b36a', 30); field.sound(c, 'silly'); }
          }
          for (const b of people) if (b.dry !== g.t) { field.freeze(c, b, WET); field.burst(c, b, '#bfe6ff', 20); }
        }
      }
    },
  });
  return {
    ...rounds({
      total: 3,
      secs: 35,
      begin(c) {
        field.begin(c);
        Object.assign(c.g, { wet: true, next: 0 });
      },
      tv: field.tv,
      phone: field.phone,
    }),
    ...field.parts,
    name: 'Islands',
    min: 1,
    blurb: say('Get on an island before the tide'),
    rules: [say('Be on an island when the water comes.'), say('The number is how many people it holds. One more, and it sinks!')],
  };
};
