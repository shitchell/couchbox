// Comeback: a canned punchline that suits the prompt, or Claude's; votes for what looks like the best joke.
const words = require('../words'),
  { ask, choice, line } = require('../claude'),
  { board, choices, write } = require('../forms');
const DULL = '(stunned silence)'; // games/comeback.js
const voting = b => b.v.options && board(b).note === 'Vote for your favorite' && board(b).title === b.v.title;
const writing = b => b.v.input && /^cb\d/.test(b.v.input.key);
// Jokes about the people here and lines with some meat on them do better. A person's own words beat a canned line.
const funny = (b, text) =>
  text === DULL
    ? 0
    : 1 +
      (text.length > 12 && text.length < 60 ? 0.5 : 0) +
      (words.canned(text) ? 0 : 0.7) +
      (board(b).chips || []).some(x => text.includes(x.name)) +
      Math.random() * 3;
module.exports = {
  games: ['comeback'],
  delay: b => (b.v.input ? [4, 14] : [2.5, 8]),
  asks(b) {
    if (writing(b)) return b.v.input.key;
    if (voting(b)) return 'cb vote ' + b.v.title;
  },
  answer(b) {
    if (writing(b)) return write(b, words.comeback(b, b.v.title, b.v.input.max));
    const [best] = choices(b)
      .map(x => ({ x, fun: funny(b, x.label) }))
      .sort((p, q) => q.fun - p.fun);
    return best && { t: 'act', a: { pick: best.x.pick } };
  },
  claude(b) {
    if (voting(b)) return choice(b, 'Which answer to ' + ask(b.v.title) + ' is the funniest?');
    const { max } = b.v.input;
    return {
      prompt:
        `Party game: write three very different funny answers to this prompt.\n${ask(b.v.title)}\n` +
        'Good ones are short and end on the surprise: "The worst name for a cruise ship": Titanic, But Smaller. "What dogs think about ' +
        'fetch": If you wanted it, why did you throw it? "A bad thing to hear from your pilot": Does anyone have a charger?\n' +
        `Everyday words, one idea each, and it has to really answer the prompt. ${STYLES[b.me.name.charCodeAt(4) % STYLES.length]}\n` +
        `Reply with only the three answers, one on each line: 2 to 10 words, at most ${max - 15} characters, no quotes around them.`,
      // Not the first if we can help it: that's the one everybody thinks of. Some repeat the question.
      read(text) {
        const jokes = text
          .split('\n')
          .map(x => line(x.replace(b.v.title + ':', ''), max))
          .filter(Boolean);
        return write(b, b.pick(jokes.length > 1 ? jokes.slice(1) : jokes));
      },
    };
  },
};
// So three bots with the same prompt don't make the same joke.
const STYLES = [
  'Your style: deadpan and very short.',
  'Your style: absurd, but easy to picture.',
  'Your style: a small, sad, oddly specific detail from everyday life.',
  'Your style: wildly overconfident.',
];
