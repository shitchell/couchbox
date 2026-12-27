// Fib Factory and Doodle Bluff: believable fakes, and spotting the truth about as often as the skill says.
const FACTS = require('../../games/fib-facts'),
  TITLES = require('../../games/doodle-prompts'),
  { norm } = require('../../games/lib'),
  { FAKES, kindOf, once, sentence } = require('../words'),
  { draw, rank } = require('../doodles'),
  { ask, choice, drawingPrompt, line, readDrawing } = require('../claude'),
  picture = require('../picture'),
  { board, choices, sharp, sketch, write } = require('../forms');
const lying = b => b.v.input && b.v.input.key.startsWith('lie'),
  voting = b => b.v.options && b.v.title === 'Which one is real?',
  drawing = b => b.v.draw && b.v.draw.key.startsWith('art');
const secret = b => b.v.title.replace(/^Draw: /, '');
const factFor = title => FACTS.find(f => f.q === title);

// What the fact's own decoys look like, or else answers to the facts most like this one.
function fib(b, question) {
  const f = factFor(question),
    refused = f ? [f.a, ...f.alts].map(norm) : [],
    like = f ? f.a : /how many|\d|only ____/i.test(question) ? '7' : '',
    plural = s => /s$/.test(s),
    shared = q => q.split(/\W+/).filter(w => w.length > 3 && w !== '____' && question.includes(w)).length;
  const others = FACTS.filter(
    x => x !== f && (!like || kindOf(x.a) === kindOf(like)) && plural(x.a) === plural(like || x.a)
  )
    // "A group of pugs is called" helps with "A group of flamingos is called"; one word in common says nothing.
    .filter(x => !f || shared(x.q) > 1)
    .sort((x, y) => shared(y.q) - shared(x.q))
    .slice(0, 5)
    .flatMap(x => [x.a, ...x.decoys]);
  const good = list => list.filter(x => !refused.includes(norm(x)) && x.length <= b.v.input.max),
    list = good([...(f ? f.decoys : []), ...others]);
  return once(b, b.tries > 2 || !list.length ? good(FAKES[kindOf(like)]) : list);
}
// A title that suits the drawing: a few it might be, and the one that looks most like it.
function fakeTitle(b) {
  const list = [...TITLES, ...Array.from({ length: 12 }, () => sentence(b))].filter(x => x.length <= b.v.input.max);
  return once(b, rank(b.v.drawing, list, b.skill * 0.7).slice(0, 4));
}
function guess(b) {
  const list = choices(b),
    f = factFor(board(b).title),
    seen = board(b).drawing,
    truth = f
      ? list.find(x => norm(x.label) === norm(f.a))
      : seen &&
        list.find(
          x =>
            x.label ===
            rank(
              seen,
              list.map(o => o.label)
            )[0]
        );
  if (truth && sharp(b)) return truth;
  const rest = list.filter(x => x !== truth);
  return b.pick(rest.length ? rest : list);
}
module.exports = {
  games: ['fib', 'doodle'],
  delay: b => (b.v.draw ? [10, 28] : b.v.input ? [4, 15] : [3, 10]),
  asks(b) {
    if (drawing(b)) return b.v.draw.key;
    if (lying(b)) return b.v.input.key;
    if (voting(b)) return 'bluff ' + b.v.options.map(x => x.label).join('|');
  },
  answer(b) {
    if (drawing(b)) return sketch(b, draw(secret(b), { mono: b.v.draw.mono }));
    if (voting(b)) return { t: 'act', a: { pick: guess(b).pick } };
    // Claude gave us a second one, for when the first is taken or (it knows a lot) true.
    const { spare } = b.mem;
    b.mem.spare = null;
    return write(
      b,
      (spare && spare.key === b.v.input.key && spare.text) || (b.v.drawing ? fakeTitle(b) : fib(b, b.v.title))
    );
  },
  claude(b) {
    if (drawing(b))
      return { prompt: drawingPrompt(secret(b)), read: text => sketch(b, readDrawing(text, b.v.draw.mono)) };
    const seen = b.v.drawing || (voting(b) && board(b).drawing),
      image = seen && picture(seen);
    if (voting(b))
      return {
        image,
        ...choice(
          b,
          seen
            ? 'A guest drew this from a secret title. One of these is that title, the others were made up by guests to fool you. Which is real?'
            : `One of these truly completes this strange fact, the others were made up by guests to fool you: ${ask(board(b).title)}\nWhich is real?`
        ),
      };
    const { max, key } = b.v.input;
    return {
      image,
      prompt:
        (seen
          ? 'Party game: a guest drew this from a silly secret title, such as "a snail winning a race". Invent two different titles that ' +
            'suit what you see so well that the others take them for the real one. All lowercase, 3 to 6 words, one on each line.'
          : `Party game: this strange fact is true:\n${ask(b.v.title)}\nOn the first line, write what you think ` +
            'really belongs in the blank. On the next two, two FAKE answers that people will believe: strange but plausible, the same kind of ' +
            'thing and the same grammar, 1 to 3 words, and with quite another meaning than the first line.') +
        `\nReply with only those lines, at most ${max - 5} characters each.`,
      read(text) {
        // It knows many of these facts, so its guess at the truth is only there to keep it out of the fakes. Real answers have no "a".
        const list = text.split('\n').map(x => line(x, max)),
          bare = list.filter(Boolean).map(x => (seen ? x : x.replace(/^(an?|the) /i, ''))),
          [first, second] = seen ? bare : bare.slice(1).filter(x => norm(x) !== norm(bare[0]));
        b.mem.spare = { key, text: second };
        return write(b, first);
      },
    };
  },
};
