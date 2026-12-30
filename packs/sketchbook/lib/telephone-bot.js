// Doodle Telephone: write something silly, draw it, say what a drawing shows, and vote for the best moment.
module.exports = ({
  claude: { ask, choice, drawingPrompt, line, readDrawing },
  doodles: { draw, rank },
  forms: { board, choices, sketch, write },
  picture,
  pool,
  words: { once, sentence },
}) => {
  const IDEAS = pool('doodle');
  const mine = x => x && x.key.startsWith('tel'),
    voting = b => b.v.options && b.v.title === 'Best moment in this chain?',
    blank = b => /fell asleep/.test(b.v.title), // the artist left us nothing
    secret = b => b.v.title.replace(/^Draw: /, '').replace(/^“|”$/g, '');
  // The drawings of the chain that's on the TV, by the name of whoever drew them; they're gone once it's time to vote.
  function remember(b) {
    const v = board(b),
      by = v.drawing && /^(.*) drew$/.exec(v.title || '');
    if (!by) return;
    if (!b.mem.chain || b.mem.chain.name !== v.kicker) b.mem.chain = { name: v.kicker, art: [] };
    const { art } = b.mem.chain;
    if (!art.some(x => x.by === by[1])) art.push({ by: by[1], drawing: v.drawing });
  }
  // What a hasty person would say: something like it, not always the right thing.
  function describe(b) {
    const list = [...IDEAS, ...Array.from({ length: 30 }, () => sentence(b))],
      best = rank(b.v.drawing, list, 0.3 + b.skill * 0.5);
    return best[b.chance(0.6) ? 0 : 1];
  }
  return {
    delay: b => (b.v.draw ? [10, 28] : b.v.input ? [4, 14] : [2.5, 8]),
    asks(b) {
      remember(b);
      if (mine(b.v.draw)) return b.v.draw.key;
      if (mine(b.v.input)) return b.v.input.key;
      if (voting(b)) return 'tel vote ' + b.v.options.map(x => x.label).join('|');
    },
    answer(b) {
      if (b.v.draw) return sketch(b, draw(secret(b), { mono: b.v.draw.mono }));
      if (b.v.input) return write(b, b.v.drawing ? describe(b) : b.chance(0.3) ? once(b, IDEAS) : sentence(b));
      // The fun is in the drawings and in how it ended, not in how it began.
      const worth = x => Math.random() * 2 + (/blank page$/.test(x.label) ? -1 : x.pick ? x.pick / 4 : -0.5),
        best = choices(b)
          .map(x => ({ x, n: worth(x) }))
          .sort((p, q) => q.n - p.n)[0];
      return best && { t: 'act', a: { pick: best.x.pick } };
    },
    claude(b) {
      if (b.v.draw)
        return { prompt: drawingPrompt(secret(b)), read: text => sketch(b, readDrawing(text, b.v.draw.mono)) };
      if (voting(b)) {
        const art = b.mem.chain && board(b).kicker === b.mem.chain.name ? b.mem.chain.art : [];
        return {
          image: art.length ? picture(art.map(x => x.drawing)) : null,
          ...choice(
            b,
            'A sentence was drawn, the drawing described, that drawn again, and so on, going wrong along the way.' +
              (art.length
                ? ` The picture shows the drawings by ${art.map(x => ask(x.by)).join(' and ')}, left to right.`
                : '') +
              ' Which moment is the funniest?'
          ),
        };
      }
      const { max } = b.v.input,
        tail = ` At most ${max - 10} characters, all lowercase, nothing else.`;
      if (b.v.drawing)
        return {
          image: picture(b.v.drawing),
          prompt:
            'Party game: a guest drew this from a silly sentence. What was the sentence? Name who is in it and what is going on, ' +
            'like "a snail winning a race"; never mention the drawing itself.' +
            tail,
          read: text => write(b, line(text, max)),
        };
      return {
        prompt:
          'Party game: write one silly sentence that the next guest has to draw. Somebody doing something they never should, both easy ' +
          `to draw. Think of ${blank(b) ? 'anything' : 'a job, a sport or a chore'} and of an animal, food or famous figure starting with ` +
          `"${b.pick([...'bcdfghlmprstw'])}".` +
          tail,
        read: text => write(b, line(text, max)),
      };
    },
  };
};
